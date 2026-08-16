/**
 * Prefix tree over normalized search terms.
 *
 * The product typeahead hits `GET /ajax/search/` which is debounced and network
 * bound. This trie holds every term the user has already seen — their own past
 * queries plus the names, brands, and categories of products already returned —
 * so the suggestion list can paint *before* the request resolves, then merge in
 * the server's answer. It is a latency-hiding index, never the source of truth.
 *
 * Complexity for a prefix of length `k` holding `n` terms:
 *   insert            O(k)
 *   search(prefix)    O(k + m) where `m` is the size of the matched subtree
 *
 * A linear `.filter(t => t.startsWith(p))` over the term list would be O(n·k)
 * on every keystroke. At a few hundred terms that is survivable; the trie keeps
 * it flat as the session's vocabulary grows.
 */

/** Terms are matched case- and accent-insensitively, on collapsed whitespace. */
export function normalizeTerm(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export interface TrieMatch {
  /** The stored term, in its original casing. */
  term: string;
  /** Higher wins. Callers set this from recency, frequency, or result count. */
  weight: number;
}

class TrieNode {
  readonly children = new Map<string, TrieNode>();
  /** Present only on nodes that terminate a stored term. */
  match: TrieMatch | null = null;
}

export interface TrieSearchOptions {
  /** Cap on returned matches. Defaults to 10. */
  limit?: number;
}

export class Trie {
  #root = new TrieNode();
  #size = 0;

  get size(): number {
    return this.#size;
  }

  /**
   * Inserts a term, or raises the weight of one already present.
   *
   * Re-inserting never *lowers* a weight: a term the user has picked twice
   * should not fall back down the list because a later, lower-weight source
   * (say a generic category name) happened to mention it again.
   */
  insert(term: string, weight = 1): void {
    const key = normalizeTerm(term);
    if (key === '') return;

    let node = this.#root;
    for (const char of key) {
      let next = node.children.get(char);
      if (next === undefined) {
        next = new TrieNode();
        node.children.set(char, next);
      }
      node = next;
    }

    if (node.match === null) {
      node.match = { term, weight };
      this.#size += 1;
    } else if (weight > node.match.weight) {
      node.match = { term, weight };
    }
  }

  insertAll(terms: Iterable<string>, weight = 1): void {
    for (const term of terms) this.insert(term, weight);
  }

  /**
   * Returns terms starting with `prefix`, heaviest first, ties broken by the
   * shorter (more likely to be what was meant) term.
   *
   * An empty prefix returns nothing rather than the whole vocabulary — showing
   * every known term on an empty input is noise, not a suggestion.
   */
  search(prefix: string, { limit = 10 }: TrieSearchOptions = {}): TrieMatch[] {
    const key = normalizeTerm(prefix);
    if (key === '' || limit < 1) return [];

    let node = this.#root;
    for (const char of key) {
      const next = node.children.get(char);
      if (next === undefined) return [];
      node = next;
    }

    const collected: TrieMatch[] = [];
    this.#collect(node, collected);

    collected.sort((a, b) => b.weight - a.weight || a.term.length - b.term.length);
    return collected.slice(0, limit);
  }

  clear(): void {
    this.#root = new TrieNode();
    this.#size = 0;
  }

  /**
   * Iterative DFS rather than recursion. A pathological term (a very long
   * pasted string) would otherwise put one stack frame per character on the
   * call stack, and this runs on every keystroke.
   */
  #collect(start: TrieNode, out: TrieMatch[]): void {
    const stack: TrieNode[] = [start];
    while (stack.length > 0) {
      const node = stack.pop() as TrieNode;
      if (node.match !== null) out.push(node.match);
      for (const child of node.children.values()) stack.push(child);
    }
  }
}
