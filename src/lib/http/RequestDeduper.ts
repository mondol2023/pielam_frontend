/**
 * Coalesces identical in-flight requests into a single network call.
 *
 * Three components mounting at once and each asking for the unread-notification
 * count should produce one request, not three. Without this, every shared
 * widget pays for its own copy of the same GET on every navigation.
 *
 * A plain `Map` rather than the LRU: entries are removed when the underlying
 * promise settles, so the map is bounded by concurrency, not by session length.
 * An LRU here would be able to *evict a live entry*, silently un-deduplicating
 * requests while looking like it was helping.
 *
 * The subtle part is cancellation. Naively passing one caller's `AbortSignal`
 * to a shared request lets the first component to unmount cancel the response
 * everyone else is waiting on. So each participant is tracked, the shared
 * request runs on its own controller, and the network call is only aborted once
 * *every* participant has walked away.
 */

interface Entry<T> {
  readonly controller: AbortController;
  readonly promise: Promise<T>;
  participants: number;
}

export class RequestDeduper<T = unknown> {
  readonly #inFlight = new Map<string, Entry<T>>();

  get size(): number {
    return this.#inFlight.size;
  }

  /**
   * Runs `operation` under `key`, or joins the in-flight run if one exists.
   *
   * @param operation receives the shared signal — pass it to `fetch`, not the
   *   caller's own signal.
   * @param signal the individual caller's cancellation. Aborting it rejects
   *   this caller's promise immediately and withdraws them from the shared run.
   */
  run(
    key: string,
    operation: (signal: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    if (signal?.aborted === true) {
      return Promise.reject(signal.reason as Error);
    }

    let entry = this.#inFlight.get(key);

    if (entry === undefined) {
      const controller = new AbortController();
      const created: Entry<T> = {
        controller,
        participants: 0,
        // Started eagerly so late joiners attach to a request already in flight.
        promise: (async () => operation(controller.signal))().finally(() => {
          // Only clear if this entry is still the current one; a request that
          // started after this settled must not be evicted by its predecessor.
          if (this.#inFlight.get(key) === created) this.#inFlight.delete(key);
        }),
      };
      this.#inFlight.set(key, created);
      entry = created;
    }

    entry.participants += 1;
    return this.#attach(entry, signal);
  }

  /** Wires one caller's cancellation to the shared entry's refcount. */
  #attach(entry: Entry<T>, signal: AbortSignal | undefined): Promise<T> {
    let withdrawn = false;
    const withdraw = (): void => {
      if (withdrawn) return;
      withdrawn = true;
      entry.participants -= 1;
      if (entry.participants <= 0) entry.controller.abort();
    };

    if (signal === undefined) {
      return entry.promise.finally(withdraw);
    }

    return new Promise<T>((resolve, reject) => {
      const onAbort = (): void => {
        withdraw();
        reject(signal.reason as Error);
      };
      signal.addEventListener('abort', onAbort, { once: true });

      entry.promise.then(
        (value) => {
          signal.removeEventListener('abort', onAbort);
          withdraw();
          resolve(value);
        },
        (error: unknown) => {
          signal.removeEventListener('abort', onAbort);
          withdraw();
          reject(error as Error);
        },
      );
    });
  }

  /** Aborts every in-flight request. For teardown and tests. */
  clear(): void {
    for (const entry of this.#inFlight.values()) entry.controller.abort();
    this.#inFlight.clear();
  }
}
