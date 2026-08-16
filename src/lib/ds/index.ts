/**
 * Data structures, as a single import surface.
 *
 * These are deliberately generic and dependency-free — no React, no zod, no
 * app types. Each one exists because a plain array or object was the wrong
 * shape for a hot path, and each one carries its complexity in its own doc
 * block rather than in a comment at the call site.
 */

export { LruCache, type LruCacheOptions } from './LruCache';
export { RingBuffer } from './RingBuffer';
export { MinHeap, topK, type Comparator } from './topK';
export { normalizeTerm, Trie, type TrieMatch } from './Trie';
