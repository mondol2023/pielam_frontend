import { endpoints } from '../endpoints';
import { httpClient } from '../httpClient';
import {
  engineFeedResponseSchema,
  feedPageSchema,
  type FeedItem,
  type FeedPage,
  type FeedType,
} from '../schemas/feed';
import type { HttpClient } from '../../lib/http';

/**
 * The activity feed.
 *
 * Three backend endpoints serve one concept, with three different envelopes and
 * three different cache policies. This client is where that stops being the
 * UI's problem: every method resolves to a `FeedPage`, so the infinite-scroll
 * hook has one shape to page through no matter which route answered.
 *
 * Which endpoint to call is a real decision, not an implementation detail:
 *
 *   `/engine/feed/`      public, `Cache-Control: public, max-age=20`. Served
 *                        from a shared cache, so it carries no viewer state —
 *                        `is_following` is absent by construction. Correct for
 *                        signed-out visitors and for the first paint.
 *   `/engine/load-more/` `login_required`, `private, max-age=15`. Personalised.
 *                        Requires a cursor, so it cannot serve the first page.
 *   `/engine/feed/` (API) the `{success, results, …}` variant, which is the only
 *                        one that supports the `type` filter.
 *
 * Asking the public endpoint for personalised data would not fail — it would
 * quietly serve one user's feed to another out of the CDN. Keeping the choice
 * here, with the reason written down, is the guard.
 */

export interface FeedPageOptions {
  readonly cursor?: string | undefined;
  readonly pageSize?: number | undefined;
  readonly signal?: AbortSignal | undefined;
}

export interface EngineFeedOptions extends FeedPageOptions {
  readonly type?: FeedType | undefined;
}

export interface FeedClient {
  /** Public, cacheable. No viewer-specific fields. */
  fetchPublicPage(options?: FeedPageOptions): Promise<FeedPage>;
  /** Personalised. Requires a cursor — the first page must come from elsewhere. */
  fetchPersonalizedPage(cursor: string, options?: FeedPageOptions): Promise<FeedPage>;
  /** The filterable variant. Personalised when signed in. */
  fetchFiltered(options?: EngineFeedOptions): Promise<FeedPage>;
}

/** Backend default (`FEED_PAGE_SIZE`). Requests outside 1–30 are clamped server-side. */
export const FEED_PAGE_SIZE = 12;
export const FEED_PAGE_SIZE_MAX = 30;

function clampPageSize(size: number | undefined): number {
  if (size === undefined) return FEED_PAGE_SIZE;
  return Math.min(Math.max(Math.floor(size), 1), FEED_PAGE_SIZE_MAX);
}

export function createFeedClient(http: HttpClient): FeedClient {
  return {
    async fetchPublicPage(options = {}) {
      return http.get(endpoints.feedPage, {
        query: { cursor: options.cursor, page_size: clampPageSize(options.pageSize) },
        schema: feedPageSchema,
        signal: options.signal,
      });
    },

    async fetchPersonalizedPage(cursor, options = {}) {
      return http.get(endpoints.feedLoadMore, {
        query: { cursor, page_size: clampPageSize(options.pageSize) },
        schema: feedPageSchema,
        signal: options.signal,
      });
    },

    async fetchFiltered(options = {}) {
      const response = await http.get(endpoints.feedPage, {
        query: {
          cursor: options.cursor,
          limit: clampPageSize(options.pageSize),
          type: options.type ?? 'all',
        },
        schema: engineFeedResponseSchema,
        signal: options.signal,
      });

      /*
       * Flattened to the common shape. `has_more` is dropped deliberately: it
       * is derivable from `next_cursor !== null` and the two can disagree — the
       * backend computes `has_more` from the row count and `next_cursor` from
       * the last row, so a page filtered down to zero rows reports
       * `has_more: false` while still holding a usable cursor. The cursor is
       * the one that can actually be acted on.
       */
      return { items: response.results, next_cursor: response.next_cursor };
    },
  };
}

export const feedClient = createFeedClient(httpClient);

/**
 * The cursor for the next page, or `null` at the end.
 *
 * Exported so the pagination hook and the client agree on one definition of
 * "done" — an infinite scroll that computes this itself is an infinite scroll
 * that eventually loops on the last page.
 */
export function nextCursorOf(page: FeedPage): string | null {
  return page.items.length === 0 ? null : page.next_cursor;
}

/** Stable identity for a feed row, for React keys and for de-duplication across pages. */
export function feedItemKey(item: FeedItem): string {
  return `${item.svc_id}`;
}
