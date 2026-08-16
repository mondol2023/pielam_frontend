import { endpoints } from '../endpoints';
import { httpClient } from '../httpClient';
import { searchResponseSchema, type SearchResult } from '../schemas/search';
import type { HttpClient } from '../../lib/http';

/**
 * Typeahead search.
 *
 * The client is a factory over `HttpClient` rather than a module of free
 * functions bound to a global. That is dependency inversion doing real work
 * here: the SearchBar's tests drive it with a stub that returns fixtures
 * synchronously, with no fetch mock, no MSW, and no jsdom cookie setup.
 */
export interface SearchOptions {
  readonly signal?: AbortSignal | undefined;
}

export interface SearchClient {
  search(query: string, options?: SearchOptions): Promise<SearchResult[]>;
}

/** Below this, the backend returns `[]` — see `MAX_QUERY_LEN`/min length in `search.py`. */
export const MIN_SEARCH_LENGTH = 2;
/** The backend truncates at 100; trimming here saves a pointless round trip. */
export const MAX_SEARCH_LENGTH = 100;

export function createSearchClient(http: HttpClient): SearchClient {
  return {
    async search(query, options = {}) {
      const trimmed = query.trim().slice(0, MAX_SEARCH_LENGTH);

      /*
       * Short-circuit rather than call. The backend answers `[]` for anything
       * under two characters, so the request is guaranteed useless — and a
       * typeahead fires this on every keystroke, which makes "guaranteed
       * useless" expensive. Returning a resolved promise keeps the caller's
       * control flow uniform.
       */
      if (trimmed.length < MIN_SEARCH_LENGTH) return [];

      return http.get(endpoints.search, {
        query: { q: trimmed },
        schema: searchResponseSchema,
        signal: options.signal,
        /*
         * Tighter than the client default. A typeahead result that arrives
         * after 15s is worse than no result — the user has typed four more
         * characters by then, and the response would be for a query they have
         * already abandoned.
         */
        timeoutMs: 5_000,
        /*
         * One retry, not the default three. Search is cheap to re-issue by
         * typing, and stacking backoff behind a keystroke-driven endpoint
         * queues up work for queries nobody is waiting on any more.
         */
        retry: { maxAttempts: 2 },
      });
    },
  };
}

export const searchClient = createSearchClient(httpClient);
