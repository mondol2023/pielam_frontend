/**
 * Fixed-capacity circular buffer.
 *
 * Backs the "recently viewed" trail and the in-memory request log. Both are
 * append-heavy, read-rarely, and must never grow: a long browsing session
 * would otherwise accumulate an unbounded array of every product ever opened.
 *
 * `push` is O(1) with no allocation and no `shift()` — `Array.prototype.shift`
 * is O(n) because it reindexes the whole array, which is exactly the cost this
 * structure exists to avoid.
 */
export class RingBuffer<T> implements Iterable<T> {
  readonly #slots: (T | undefined)[];
  readonly #capacity: number;
  #start = 0;
  #size = 0;

  constructor(capacity: number) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError(`RingBuffer capacity must be a positive integer, got ${capacity}`);
    }
    this.#capacity = capacity;
    this.#slots = new Array<T | undefined>(capacity).fill(undefined);
  }

  get size(): number {
    return this.#size;
  }

  get capacity(): number {
    return this.#capacity;
  }

  get isFull(): boolean {
    return this.#size === this.#capacity;
  }

  /** Appends, overwriting the oldest entry once full. O(1). */
  push(item: T): void {
    const writeIndex = (this.#start + this.#size) % this.#capacity;
    this.#slots[writeIndex] = item;

    if (this.#size === this.#capacity) {
      // Buffer was full: the write above consumed the oldest slot, so the
      // window slides forward instead of growing.
      this.#start = (this.#start + 1) % this.#capacity;
    } else {
      this.#size += 1;
    }
  }

  /** Oldest first. */
  toArray(): T[] {
    const out: T[] = [];
    for (let offset = 0; offset < this.#size; offset += 1) {
      out.push(this.#slots[(this.#start + offset) % this.#capacity] as T);
    }
    return out;
  }

  /** Newest first — the order a "recently viewed" strip actually renders in. */
  toArrayNewestFirst(): T[] {
    return this.toArray().reverse();
  }

  clear(): void {
    this.#slots.fill(undefined);
    this.#start = 0;
    this.#size = 0;
  }

  *[Symbol.iterator](): Iterator<T> {
    for (let offset = 0; offset < this.#size; offset += 1) {
      yield this.#slots[(this.#start + offset) % this.#capacity] as T;
    }
  }
}
