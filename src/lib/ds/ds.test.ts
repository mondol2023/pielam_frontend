import { describe, expect, it } from 'vitest';

import { LruCache } from './LruCache';
import { RingBuffer } from './RingBuffer';
import { Trie, normalizeTerm } from './Trie';
import { MinHeap, topK } from './topK';

describe('LruCache', () => {
  it('evicts the least recently used entry at capacity', () => {
    const cache = new LruCache<string, number>({ capacity: 2 });
    cache.set('a', 1).set('b', 2);

    cache.get('a'); // 'b' is now the least recently used
    cache.set('c', 3);

    expect(cache.get('a')).toBe(1);
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('c')).toBe(3);
    expect(cache.size).toBe(2);
  });

  it('treats an overwrite as a use, not a fresh insert at the old position', () => {
    const cache = new LruCache<string, number>({ capacity: 2 });
    cache.set('a', 1).set('b', 2).set('a', 10);
    cache.set('c', 3);

    expect(cache.get('a')).toBe(10);
    expect(cache.get('b')).toBeUndefined();
  });

  it('expires entries once ttl has elapsed', () => {
    let clock = 1_000;
    const cache = new LruCache<string, string>({ capacity: 4, ttlMs: 500, now: () => clock });

    cache.set('k', 'v');
    expect(cache.get('k')).toBe('v');

    clock += 499;
    expect(cache.get('k')).toBe('v');

    clock += 1;
    expect(cache.get('k')).toBeUndefined();
    expect(cache.has('k')).toBe(false);
    expect(cache.size).toBe(0);
  });

  it('computes and stores on a getOrSet miss, then reuses on a hit', () => {
    const cache = new LruCache<string, number>({ capacity: 2 });
    let calls = 0;
    const factory = () => {
      calls += 1;
      return 42;
    };

    expect(cache.getOrSet('k', factory)).toBe(42);
    expect(cache.getOrSet('k', factory)).toBe(42);
    expect(calls).toBe(1);
  });

  it('rejects a non-positive capacity rather than silently accepting it', () => {
    expect(() => new LruCache({ capacity: 0 })).toThrow(RangeError);
  });
});

describe('Trie', () => {
  it('matches on prefix and ignores case, accents, and surrounding space', () => {
    const trie = new Trie();
    trie.insert('Café Latte');

    expect(normalizeTerm('  CAFE   latte ')).toBe('cafe latte');
    expect(trie.search('cafe').map((m) => m.term)).toEqual(['Café Latte']);
    expect(trie.search('CAF').map((m) => m.term)).toEqual(['Café Latte']);
  });

  it('orders by weight, then prefers the shorter term', () => {
    const trie = new Trie();
    trie.insert('phone case', 1);
    trie.insert('phone', 5);
    trie.insert('phone charger', 5);

    expect(trie.search('pho').map((m) => m.term)).toEqual([
      'phone',
      'phone charger',
      'phone case',
    ]);
  });

  it('never lowers an existing weight on re-insert', () => {
    const trie = new Trie();
    trie.insert('laptop', 9);
    trie.insert('laptop', 1);

    expect(trie.search('lap')[0]?.weight).toBe(9);
    expect(trie.size).toBe(1);
  });

  it('returns nothing for an empty prefix or an unmatched one', () => {
    const trie = new Trie();
    trie.insertAll(['alpha', 'beta']);

    expect(trie.search('')).toEqual([]);
    expect(trie.search('   ')).toEqual([]);
    expect(trie.search('zzz')).toEqual([]);
  });

  it('honours the result limit', () => {
    const trie = new Trie();
    trie.insertAll(['ab', 'abc', 'abcd', 'abcde']);

    expect(trie.search('ab', { limit: 2 })).toHaveLength(2);
  });
});

describe('MinHeap / topK', () => {
  const numeric = (a: number, b: number) => a - b;

  it('drains in ascending order', () => {
    const heap = new MinHeap<number>(numeric);
    for (const n of [5, 3, 8, 1, 9, 2]) heap.push(n);

    const drained: number[] = [];
    while (heap.size > 0) drained.push(heap.pop() as number);

    expect(drained).toEqual([1, 2, 3, 5, 8, 9]);
  });

  it('replaceTop returns the old root and restores heap order', () => {
    const heap = new MinHeap<number>(numeric);
    for (const n of [1, 4, 7]) heap.push(n);

    expect(heap.replaceTop(6)).toBe(1);
    expect(heap.peek()).toBe(4);
  });

  it('selects the k greatest items, greatest first', () => {
    const items = [5, 1, 9, 3, 7, 8, 2];
    expect(topK(items, 3, numeric)).toEqual([9, 8, 7]);
  });

  it('returns everything when k exceeds the input size', () => {
    expect(topK([2, 1], 10, numeric)).toEqual([2, 1]);
  });

  it('returns nothing for a non-positive k', () => {
    expect(topK([1, 2, 3], 0, numeric)).toEqual([]);
  });

  it('works on objects via a field comparator', () => {
    const rows = [
      { id: 'a', score: 3 },
      { id: 'b', score: 10 },
      { id: 'c', score: 7 },
    ];
    expect(topK(rows, 2, (x, y) => x.score - y.score).map((r) => r.id)).toEqual(['b', 'c']);
  });
});

describe('RingBuffer', () => {
  it('overwrites the oldest entry once full', () => {
    const buffer = new RingBuffer<number>(3);
    for (const n of [1, 2, 3, 4, 5]) buffer.push(n);

    expect(buffer.toArray()).toEqual([3, 4, 5]);
    expect(buffer.toArrayNewestFirst()).toEqual([5, 4, 3]);
    expect(buffer.size).toBe(3);
    expect(buffer.isFull).toBe(true);
  });

  it('reports partial fill before reaching capacity', () => {
    const buffer = new RingBuffer<string>(4);
    buffer.push('x');

    expect(buffer.size).toBe(1);
    expect(buffer.isFull).toBe(false);
    expect([...buffer]).toEqual(['x']);
  });

  it('clears back to empty', () => {
    const buffer = new RingBuffer<number>(2);
    buffer.push(1);
    buffer.clear();

    expect(buffer.size).toBe(0);
    expect(buffer.toArray()).toEqual([]);
  });

  it('rejects a non-positive capacity', () => {
    expect(() => new RingBuffer(0)).toThrow(RangeError);
  });
});
