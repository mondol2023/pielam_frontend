/**
 * Bounded min-heap and the top-K selection built on it.
 *
 * The feed ranks contributors and the search box merges two candidate lists
 * (local trie hits + server results) down to a handful of visible rows. Sorting
 * the whole candidate array to then throw away all but `k` entries is O(n log n)
 * of work for an O(n log k) problem, and it happens on every keystroke.
 *
 * Keeping a min-heap of size `k` and evicting the smallest as better items
 * arrive means the comparison count stays bounded by how much we intend to
 * *show*, not by how much we received.
 */

export type Comparator<T> = (a: T, b: T) => number;

/**
 * Binary min-heap over a flat array. Parent of `i` is `(i - 1) >> 1`, children
 * are `2i + 1` and `2i + 2` — no node objects, no pointer chasing.
 */
export class MinHeap<T> {
  readonly #items: T[] = [];
  readonly #compare: Comparator<T>;

  constructor(compare: Comparator<T>) {
    this.#compare = compare;
  }

  get size(): number {
    return this.#items.length;
  }

  /** The smallest item under the comparator, without removing it. O(1). */
  peek(): T | undefined {
    return this.#items[0];
  }

  /** O(log n). */
  push(item: T): void {
    this.#items.push(item);
    this.#siftUp(this.#items.length - 1);
  }

  /** O(log n). */
  pop(): T | undefined {
    if (this.#items.length === 0) return undefined;

    const top = this.#items[0] as T;
    const last = this.#items.pop() as T;

    if (this.#items.length > 0) {
      this.#items[0] = last;
      this.#siftDown(0);
    }
    return top;
  }

  /**
   * Replace the root in a single O(log n) pass.
   *
   * `pop()` then `push()` would sift twice; the whole point of the bounded heap
   * is that this is the hot operation once it is full.
   */
  replaceTop(item: T): T | undefined {
    if (this.#items.length === 0) {
      this.push(item);
      return undefined;
    }
    const previous = this.#items[0] as T;
    this.#items[0] = item;
    this.#siftDown(0);
    return previous;
  }

  /** Heap order is not sorted order — drain if you need the latter. */
  toArray(): T[] {
    return [...this.#items];
  }

  #siftUp(startIndex: number): void {
    let index = startIndex;
    const item = this.#items[index] as T;

    while (index > 0) {
      const parentIndex = (index - 1) >> 1;
      const parent = this.#items[parentIndex] as T;
      if (this.#compare(item, parent) >= 0) break;

      this.#items[index] = parent;
      index = parentIndex;
    }
    this.#items[index] = item;
  }

  #siftDown(startIndex: number): void {
    let index = startIndex;
    const length = this.#items.length;
    const item = this.#items[index] as T;

    for (;;) {
      const left = 2 * index + 1;
      if (left >= length) break;

      const right = left + 1;
      let smallest = left;
      if (right < length && this.#compare(this.#items[right] as T, this.#items[left] as T) < 0) {
        smallest = right;
      }

      if (this.#compare(this.#items[smallest] as T, item) >= 0) break;

      this.#items[index] = this.#items[smallest] as T;
      index = smallest;
    }
    this.#items[index] = item;
  }
}

/**
 * The `k` greatest items under `compare`, returned greatest-first.
 *
 * O(n log k) time, O(k) space — the heap only ever holds the current best `k`,
 * so a long candidate list never materializes a second full-size array.
 */
export function topK<T>(items: Iterable<T>, k: number, compare: Comparator<T>): T[] {
  if (k < 1) return [];

  const heap = new MinHeap(compare);

  for (const item of items) {
    if (heap.size < k) {
      heap.push(item);
      continue;
    }
    // Heap root is the weakest of the current best k. Anything not better than
    // it cannot make the final list, so it costs a single comparison to reject.
    const weakest = heap.peek() as T;
    if (compare(item, weakest) > 0) {
      heap.replaceTop(item);
    }
  }

  const out: T[] = [];
  while (heap.size > 0) out.push(heap.pop() as T);
  return out.reverse();
}
