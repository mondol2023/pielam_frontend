import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useCallback } from 'react';

import { profileClient, queryKeys, type FeedPage } from '../../api';
import { useToast } from '../../components/ui';

/**
 * Follow / unfollow, with the feed's own cache as the source of truth for the
 * button's state.
 *
 * Two things `home.html` got wrong that are structural rather than cosmetic:
 *
 * 1. **The button flipped its own label and nothing else.** A card for the same
 *    author further down the feed kept the old state, so the page showed the
 *    person as both followed and not followed. Here the optimistic update patches
 *    *every* cached item by that username, which is the only way the invariant
 *    "one author, one follow state" can hold across a paginated list.
 *
 * 2. **A failed request left the flipped label in place.** The rollback below is
 *    the whole reason the previous cache snapshot is captured in `onMutate`;
 *    without it an offline click permanently lies to the user.
 *
 * Deliberately *not* an invalidation. `invalidateQueries({queryKey: feed.all})`
 * would refetch every loaded page of an infinite list — dozens of requests, a
 * scroll jump, and a re-mount of any playing video — to change one boolean.
 */

/** The infinite-list shape TanStack stores for `useFeed`. */
type FeedCache = InfiniteData<FeedPage, string | null>;

export interface FollowState {
  readonly isPending: boolean;
  readonly toggle: () => void;
}

export interface UseFollowOptions {
  readonly following: boolean;
  /** Injected for tests; defaults to the app's profile client. */
  readonly client?: Pick<typeof profileClient, 'follow' | 'unfollow'> | undefined;
}

export function useFollow(username: string, options: UseFollowOptions): FollowState {
  const { following, client = profileClient } = options;
  const queryClient = useQueryClient();
  const toast = useToast();

  const patch = useCallback(
    (next: boolean): readonly [readonly unknown[], FeedCache | undefined][] => {
      /*
       * `setQueriesData` returns the *new* values, not the old ones, so the
       * snapshot has to be taken first — this array is the rollback.
       */
      const previous = queryClient.getQueriesData<FeedCache>({ queryKey: queryKeys.feed.all });

      queryClient.setQueriesData<FeedCache>({ queryKey: queryKeys.feed.all }, (data) => {
        if (data === undefined) return data;
        return {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            items: page.items.map((item) =>
              item.username === username ? { ...item, is_following: next } : item,
            ),
          })),
        };
      });

      return previous;
    },
    [queryClient, username],
  );

  const mutation = useMutation({
    mutationFn: (next: boolean) =>
      next ? client.follow(username) : client.unfollow(username),

    onMutate: (next: boolean) => ({ previous: patch(next) }),

    onError: (error, _next, context) => {
      for (const [key, value] of context?.previous ?? []) {
        queryClient.setQueryData(key, value);
      }
      toast.error(error instanceof Error ? error.message : 'Could not update follow.');
    },

    onSuccess: (result) => {
      /*
       * The server's answer wins over the optimistic guess — it can legitimately
       * disagree, e.g. a second tab already followed, or the account was blocked
       * between render and click.
       */
      patch(result.following);
      /*
       * The profile page's counts are now wrong, but it is not mounted; marking
       * it stale is enough and costs no request until it is next viewed.
       */
      void queryClient.invalidateQueries({
        queryKey: queryKeys.profile.byUser(username),
        refetchType: 'none',
      });
    },
  });

  return {
    isPending: mutation.isPending,
    toggle: useCallback(() => {
      if (mutation.isPending) return;
      mutation.mutate(!following);
    }, [following, mutation]),
  };
}
