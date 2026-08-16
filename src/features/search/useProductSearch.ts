import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import {
  MAX_SEARCH_LENGTH,
  MIN_SEARCH_LENGTH,
  queryKeys,
  searchClient as defaultClient,
  type SearchClient,
  type SearchResult,
} from '../../api';
import { useDebouncedValue } from '../../hooks';
import { searchIndex } from './searchIndex';

/** What `search.html` used, and a reasonable floor for an unindexed `icontains`. */
export const SEARCH_DEBOUNCE_MS = 300;

export interface UseProductSearchOptions {
  /** Overridable for tests and for a future admin-scoped search. Defaults to the app client. */
  readonly client?: SearchClient | undefined;
  /** Set to `0` in tests to apply input synchronously. */
  readonly debounceMs?: number | undefined;
  /** When `false`, nothing is fetched — used to stand the query down while the panel is closed. */
  readonly enabled?: boolean | undefined;
}

export interface ProductSearchState {
  /** The term actually sent to the server. Trails the input by the debounce. */
  readonly term: string;
  readonly results: readonly SearchResult[];
  /** True from the first keystroke until the debounced request settles. */
  readonly isLoading: boolean;
  readonly isError: boolean;
  /** True when the term is long enough to search and the request came back empty. */
  readonly isEmpty: boolean;
}

/**
 * Debounced product typeahead.
 *
 * Three decisions here are not obvious.
 *
 * **The cache key is `term.toLowerCase()`, not `normalizeTerm(term)`.** The trie
 * normalises aggressively — NFKD decomposition, diacritics stripped — because
 * for *suggestions* "café" and "cafe" should find each other. The cache key
 * cannot do that, because Django's `icontains` does not: `café` and `cafe` are
 * different queries server-side and return different rows. Folding them onto one
 * key would serve one query's results for the other. ASCII case folding is the
 * subset that matches `icontains`'s own behaviour, so it is the subset that is
 * safe to fold.
 *
 * **`retry: false`.** The transport already retries this endpoint (`maxAttempts:
 * 2`, full-jitter backoff). Leaving TanStack's default three retries on top
 * would make one keystroke worth up to six requests, each one for a query the
 * user has probably already typed past.
 *
 * **`placeholderData: keepPreviousData`.** Without it the panel empties on every
 * keystroke and refills, which reads as flicker. Holding the previous page while
 * the next resolves is why `isLoading` above is derived rather than passed
 * through — `isFetching` with previous data present is "refining", not "empty".
 */
export function useProductSearch(
  input: string,
  options: UseProductSearchOptions = {},
): ProductSearchState {
  const {
    client = defaultClient,
    debounceMs = SEARCH_DEBOUNCE_MS,
    enabled = true,
  } = options;

  const term = useDebouncedValue(input.trim().slice(0, MAX_SEARCH_LENGTH), debounceMs);
  const canSearch = enabled && term.length >= MIN_SEARCH_LENGTH;

  const query = useQuery({
    queryKey: queryKeys.search.byQuery(term.toLowerCase()),
    queryFn: ({ signal }) => client.search(term, { signal }),
    enabled: canSearch,
    /*
     * A minute. Search results are not sensitive to the second, and a user
     * backspacing through a word re-visits every prefix they just typed — those
     * should come from cache, not from the database.
     */
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    placeholderData: keepPreviousData,
    retry: false,
  });

  const results = canSearch ? (query.data ?? []) : [];

  /*
   * Learning happens in an effect keyed on the data identity rather than inside
   * `queryFn`. `queryFn` runs once per fetch; this runs once per distinct result
   * set the component actually observes, including cache hits — which is the
   * behaviour that matters, since a cache hit is still a page of vocabulary
   * this session has seen. It is also a side effect on a module singleton, and
   * those belong in effects, not in render or in a fetcher.
   */
  useEffect(() => {
    if (results.length > 0) searchIndex.learn(results);
  }, [results]);

  return {
    term,
    results,
    /*
     * "Loading" covers the debounce gap too. Between the keystroke and the
     * request there is no query in flight at all, but from the user's side it is
     * one continuous wait, and showing an idle panel for 300ms then a spinner
     * is worse than showing the spinner throughout.
     */
    isLoading:
      canSearch && (query.isPending || query.isFetching || term !== input.trim().slice(0, MAX_SEARCH_LENGTH)),
    isError: query.isError,
    isEmpty: canSearch && !query.isPending && !query.isError && results.length === 0,
  };
}
