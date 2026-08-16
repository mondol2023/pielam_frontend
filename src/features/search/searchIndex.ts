import type { SearchResult } from '../../api';
import { RingBuffer, Trie, type TrieMatch } from '../../lib/ds';

/**
 * A session-local suggestion index.
 *
 * The typeahead in `search.html` had exactly one source of suggestions: a
 * network round trip per keystroke, debounced. That leaves a 300ms hole after
 * every character where the panel shows either nothing or the previous query's
 * results, and it means backspacing to a prefix the user has already searched
 * costs another query against an unindexed `icontains`.
 *
 * This fills that hole locally. Every result the server has already returned
 * this session contributes its name, brand and category to a {@link Trie}; every
 * query the user actually committed goes into a {@link RingBuffer} of recents
 * and into the trie at a much higher weight. Prefix lookup is O(k) in the length
 * of what has been typed, so it runs on every keystroke with no debounce and the
 * panel is never empty while the network catches up.
 *
 * **It is an index, not a cache, and never the source of truth.** It stores
 * terms, not products — a hit here becomes "search for this", never "here is a
 * product", so a stale entry can at worst suggest a query that returns nothing.
 * That distinction is why it can be this aggressive about keeping data.
 *
 * Two deliberate constraints:
 *
 * **Nothing is persisted.** No `localStorage`, no `sessionStorage`. Search
 * history on a shared or public machine is exactly the sort of thing that
 * should not outlive the tab, and storage that survives a reload is storage
 * whose contents have to be re-validated on read — data an attacker with a
 * prior XSS foothold could have written. Keeping it in memory means there is
 * no read path to harden.
 *
 * **It is bounded.** Product names are attacker-supplied (any seller can name a
 * product) and a scripted scroll through a large result set would otherwise
 * grow the trie without limit. At {@link MAX_TERMS} the index is cleared and
 * re-seeded from the recent queries, which are user-authored and few. Losing
 * the learned vocabulary is a cosmetic regression; an unbounded structure fed
 * by remote input is a memory-exhaustion vector.
 */

/** Trie entries retained before the index resets. Roughly 100 pages of results. */
const MAX_TERMS = 2_000;

/** Committed queries kept for the empty-input panel. */
const RECENT_CAPACITY = 8;

/**
 * Relative weights, and why they are ordered this way.
 *
 * A term the user typed and pressed Enter on is evidence about *this* user; a
 * product name is evidence about the catalogue. Ranking the first far above the
 * second means someone who searches "canon" daily sees it first, ahead of the
 * forty product names that happen to start with the same letters. Categories
 * rank lowest because there are few of them and they match too broadly to be
 * useful early in a prefix.
 */
const WEIGHT = {
  query: 100,
  name: 10,
  brand: 4,
  category: 2,
} as const;

/** Terms shorter than this match almost everything and are not worth indexing. */
const MIN_TERM_LENGTH = 2;

/** Longer than this is a description masquerading as a name. */
const MAX_TERM_LENGTH = 60;

const trie = new Trie();
const recents = new RingBuffer<string>(RECENT_CAPACITY);

function add(term: string, weight: number): void {
  const trimmed = term.trim();
  if (trimmed.length < MIN_TERM_LENGTH || trimmed.length > MAX_TERM_LENGTH) return;
  trie.insert(trimmed, weight);
}

/**
 * Clears and re-seeds from recents when the trie outgrows its budget.
 *
 * Called after inserts rather than before, so a single page of results is never
 * split across a reset.
 */
function enforceBudget(): void {
  if (trie.size <= MAX_TERMS) return;
  trie.clear();
  for (const query of recents) add(query, WEIGHT.query);
}

/**
 * Folds a page of server results into the index.
 *
 * Called from the query's success path. Idempotent — the trie's insert keeps
 * the higher of the two weights, so re-learning the same page after a refetch
 * cannot demote a term the user has since searched for.
 */
export function learn(results: readonly SearchResult[]): void {
  for (const result of results) {
    add(result.name, WEIGHT.name);
    add(result.brand, WEIGHT.brand);
    add(result.category, WEIGHT.category);
  }
  enforceBudget();
}

/**
 * Records a query the user committed — pressed Enter on, or picked from the
 * panel. Typing alone does not count: every prefix of every abandoned query
 * would drown the useful entries.
 */
export function remember(query: string): void {
  const trimmed = query.trim();
  if (trimmed.length < MIN_TERM_LENGTH || trimmed.length > MAX_TERM_LENGTH) return;

  /*
   * De-duplicated by rewriting the buffer rather than by checking membership and
   * skipping: re-searching a term should move it to the front, not leave it
   * buried under seven newer ones.
   */
  const previous = recents.toArray().filter((entry) => entry !== trimmed);
  recents.clear();
  for (const entry of previous) recents.push(entry);
  recents.push(trimmed);

  add(trimmed, WEIGHT.query);
  enforceBudget();
}

/** Prefix suggestions, best first. Empty for an empty prefix. */
export function suggest(prefix: string, limit = 5): TrieMatch[] {
  return trie.search(prefix, { limit });
}

/** Committed queries, most recent first. Drives the panel before anything is typed. */
export function recent(): string[] {
  return recents.toArrayNewestFirst();
}

/** Drops everything. Exists for tests and for a future sign-out hook. */
export function reset(): void {
  trie.clear();
  recents.clear();
}

/**
 * The index as one object.
 *
 * Module-scope state with a named facade rather than a class: there is exactly
 * one of these per tab by definition, and the functions above are already the
 * whole interface. Components import the object so the dependency reads as a
 * collaborator, and tests import {@link reset} directly.
 */
export const searchIndex = { learn, remember, suggest, recent, reset } as const;

export type SearchIndex = typeof searchIndex;
