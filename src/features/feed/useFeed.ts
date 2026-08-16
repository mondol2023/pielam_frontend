import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
  FEED_PAGE_SIZE,
  feedClient as defaultClient,
  feedItemKey,
  queryKeys,
  type FeedClient,
  type FeedItem,
  type FeedPage,
  type FeedType,
} from '../../api';

/**
 * The activity feed, paged.
 *
 * `home.html` hand-rolled this: a `state.posts` array, a `state.nextCursor`
 * string, a `state.loading` boolean, a `state.errored` boolean, and a
 * `renderAll()` that wrote `innerHTML` over the whole stream on every change.
 * Three bugs came straight out of that shape and are gone here by construction:
 *
 * **Re-rendering the stream destroyed every DOM node in it.** A `<video>` mid-
 * playback stopped, an `<iframe>` embed re-fetched, and scroll position jumped,
 * every time a filter chip was clicked or a page arrived. React reconciles
 * instead, and `feedItemKey` gives it the identity to do that with.
 *
 * **Pages could be requested twice.** `loadMore` guarded on `state.loading`, but
 * the guard was set *after* an `await`-free entry check, so two intersection
 * callbacks in the same tick both passed it. TanStack serialises fetches per key.
 *
 * **Duplicate rows.** Keyset pagination over a table that is still being written
 * to returns overlapping rows when a post is inserted at the boundary; the
 * template concatenated blindly and rendered the same card twice. {@link
 * dedupeItems} below drops the repeat, keeping the first occurrence so the
 * order the server chose is preserved.
 */

export interface UseFeedOptions {
  readonly client?: FeedClient | undefined;
  /**
   * Filtered feeds go through the `{success, results}` endpoint, which is the
   * only one that understands `?type=`. Omitting this uses the public,
   * CDN-cached list — correct for signed-out visitors and cheaper for everyone.
   */
  readonly type?: FeedType | undefined;
  readonly pageSize?: number | undefined;
  readonly enabled?: boolean | undefined;
}

export interface FeedState {
  readonly items: readonly FeedItem[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly error: unknown;
  /** True while a *subsequent* page is in flight — not the first one. */
  readonly isLoadingMore: boolean;
  readonly hasMore: boolean;
  readonly loadMore: () => void;
  readonly refetch: () => void;
}

/**
 * Keeps the first occurrence of each `svc_id`.
 *
 * A `Set` of seen keys rather than the more obvious `filter` + `findIndex`,
 * which is O(n²) — at 12 items a page and an unbounded scroll, that is a real
 * cost by the time somebody has read a few hundred posts.
 */
export function dedupeItems(items: readonly FeedItem[]): readonly FeedItem[] {
  const seen = new Set<string>();
  const out: FeedItem[] = [];

  for (const item of items) {
    const key = feedItemKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }

  return out;
}

export function useFeed(options: UseFeedOptions = {}): FeedState {
  const { client = defaultClient, type, pageSize = FEED_PAGE_SIZE, enabled = true } = options;

  const query = useInfiniteQuery({
    queryKey:
      type === undefined
        ? queryKeys.feed.public(pageSize)
        : queryKeys.feed.personalized(type, pageSize),

    queryFn: ({ pageParam, signal }): Promise<FeedPage> => {
      const cursor = pageParam ?? undefined;
      if (type === undefined) {
        return client.fetchPublicPage({ cursor, pageSize, signal });
      }
      return client.fetchFiltered({ cursor, pageSize, type, signal });
    },

    initialPageParam: null as string | null,

    /*
     * `next_cursor`, never `items.length`. A page can come back short — rows are
     * filtered out after the query — without being the last one, and stopping on
     * a short page silently truncates the feed. `undefined` is what tells
     * TanStack there is no next page; `null` would be passed along as a cursor.
     */
    getNextPageParam: (lastPage) => lastPage.next_cursor ?? undefined,

    enabled,
    /*
     * Twenty seconds, matching the backend's own `Cache-Control: max-age=20` on
     * the public feed. A shorter window would just re-request something the
     * browser cache answers anyway; a longer one would out-live the CDN's copy
     * and make our staleness the binding constraint rather than the server's.
     */
    staleTime: 20_000,
    gcTime: 5 * 60_000,
    /*
     * A feed that silently re-orders under the reader when they switch back to
     * the tab is worse than a slightly stale one; refreshing is an explicit
     * action here (`refetch`), not an incidental effect of focus.
     */
    refetchOnWindowFocus: false,
  });

  const items = useMemo(
    () => dedupeItems(query.data?.pages.flatMap((page) => page.items) ?? []),
    [query.data],
  );

  return {
    items,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
    isLoadingMore: query.isFetchingNextPage,
    hasMore: query.hasNextPage,
    /*
     * Guarded here rather than at the sentinel. The observer fires repeatedly
     * while the element stays in view, and every caller would otherwise need to
     * repeat this check — which is exactly the guard the template got wrong.
     */
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    },
    refetch: () => {
      void query.refetch();
    },
  };
}
