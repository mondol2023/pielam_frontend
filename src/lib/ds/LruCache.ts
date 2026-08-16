/**
 * Capacity-bounded cache with least-recently-used eviction and optional entry
 * expiry.
 *
 * Why not just a plain `Map`: a Map that is only ever written to grows without
 * bound. The search typeahead and the video-metadata resolver both key on
 * user-supplied strings, so an unbounded map is a memory-exhaustion vector as
 * much as it is a leak.
 *
 * Complexity: `get`, `set`, `has`, `delete` are all O(1).
 *
 * The trick is that a JS `Map` guarantees insertion-order iteration, so
 * `map.keys().next().value` is the oldest key in O(1) and re-inserting a key
 * moves it to the newest position. That gives LRU ordering without maintaining
 * a separate doubly-linked list.
 */

interface Entry<V> {
  value: V;
  /** Epoch ms after which the entry is stale, or `null` when it never expires. */
  expiresAt: number | null;
}

export interface LruCacheOptions {
  /** Maximum number of live entries. Must be >= 1. */
  capacity: number;
  /** Time-to-live per entry in ms. Omit for entries that never expire. */
  ttlMs?: number;
  /** Injected clock, so tests can advance time without waiting. */
  now?: () => number;
}

export class LruCache<K, V> {
  readonly #map = new Map<K, Entry<V>>();
  readonly #capacity: number;
  readonly #ttlMs: number | null;
  readonly #now: () => number;

  constructor({ capacity, ttlMs, now = Date.now }: LruCacheOptions) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError(`LruCache capacity must be a positive integer, got ${capacity}`);
    }
    if (ttlMs !== undefined && (!Number.isFinite(ttlMs) || ttlMs <= 0)) {
      throw new RangeError(`LruCache ttlMs must be a positive number, got ${ttlMs}`);
    }
    this.#capacity = capacity;
    this.#ttlMs = ttlMs ?? null;
    this.#now = now;
  }

  get size(): number {
    return this.#map.size;
  }

  get capacity(): number {
    return this.#capacity;
  }

  /**
   * Returns the value and marks it most-recently-used, or `undefined` when the
   * key is absent or expired. Expired entries are evicted on read, which is
   * cheaper than a sweep timer and precise enough for a client cache.
   */
  get(key: K): V | undefined {
    const entry = this.#map.get(key);
    if (entry === undefined) return undefined;

    if (this.#isExpired(entry)) {
      this.#map.delete(key);
      return undefined;
    }

    // Re-insert to move to the most-recent end of the iteration order.
    this.#map.delete(key);
    this.#map.set(key, entry);
    return entry.value;
  }

  /** Membership test that respects expiry but does *not* affect LRU ordering. */
  has(key: K): boolean {
    const entry = this.#map.get(key);
    if (entry === undefined) return false;
    if (this.#isExpired(entry)) {
      this.#map.delete(key);
      return false;
    }
    return true;
  }

  set(key: K, value: V): this {
    // Delete first so an update also refreshes recency rather than keeping the
    // key pinned at its original insertion position.
    this.#map.delete(key);
    this.#map.set(key, {
      value,
      expiresAt: this.#ttlMs === null ? null : this.#now() + this.#ttlMs,
    });

    if (this.#map.size > this.#capacity) {
      this.#evictOldest();
    }
    return this;
  }

  delete(key: K): boolean {
    return this.#map.delete(key);
  }

  clear(): void {
    this.#map.clear();
  }

  /**
   * Read-through helper: returns the cached value, or computes it with
   * `factory`, stores it, and returns that.
   *
   * Keeps the "check cache, miss, compute, write back" ceremony in one place
   * instead of repeating it at every call site.
   */
  getOrSet(key: K, factory: (key: K) => V): V {
    const cached = this.get(key);
    if (cached !== undefined) return cached;

    const created = factory(key);
    this.set(key, created);
    return created;
  }

  #isExpired(entry: Entry<V>): boolean {
    return entry.expiresAt !== null && this.#now() >= entry.expiresAt;
  }

  #evictOldest(): void {
    // First key in insertion order is the least recently used.
    const oldest = this.#map.keys().next();
    if (!oldest.done) {
      this.#map.delete(oldest.value);
    }
  }
}
