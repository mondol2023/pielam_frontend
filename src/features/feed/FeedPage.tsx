import { useCallback, useState } from 'react';

import type { FeedItem, FeedType } from '../../api';

import styles from './Feed.module.css';
import { FeedFilters } from './FeedFilters';
import { FeedRail } from './FeedRail';
import { FeedStream } from './FeedStream';
import { PostModal, type PostFocus, type PostTab } from './PostModal';
import { useFeed } from './useFeed';

/**
 * The activity feed page — `backend/templates/ponno/home.html`.
 *
 * This component is the only owner of mutable state on the page: the filter,
 * the query, and which post (if any) is open. Everything below it is
 * presentational and told what to draw. That is what lets the filter bar go
 * `busy` off the same `isLoading` the stream renders skeletons from, and the
 * rail rank the same `items` array the stream is showing, without any of them
 * issuing a second request or holding a second copy.
 */

/** `all` means "no filter", which is the cheap public endpoint — see `useFeed`. */
function toQueryType(filter: FeedType): FeedType | undefined {
  return filter === 'all' ? undefined : filter;
}

export function FeedPage() {
  const [filter, setFilter] = useState<FeedType>('all');
  const [focus, setFocus] = useState<PostFocus | null>(null);

  const feed = useFeed({ type: toQueryType(filter) });

  const openMedia = useCallback((post: FeedItem, index: number) => {
    setFocus({ post, tab: 'media', index });
  }, []);

  const openDetail = useCallback((post: FeedItem, tab: PostTab) => {
    setFocus({ post, tab, index: 0 });
  }, []);

  const closeModal = useCallback(() => {
    setFocus(null);
  }, []);

  return (
    <div className={styles.wrap}>
      <FeedFilters value={filter} onChange={setFilter} busy={feed.isLoading} />

      <div className={styles.layout}>
        <main className={styles.main}>
          <FeedStream
            state={feed}
            onOpenMedia={openMedia}
            onOpenDetail={openDetail}
            emptyHint={
              filter === 'all'
                ? undefined
                : 'Nothing matches this filter yet. Try “Everything”.'
            }
          />
        </main>

        {/*
          * `aria-label` rather than a visible heading: the rail's two panels each
          * carry their own `h2`, so a third heading above them would add a level
          * to the outline without adding information.
          */}
        <aside className={styles.rail} aria-label="Feed activity">
          <FeedRail items={feed.items} />
        </aside>
      </div>

      <PostModal focus={focus} onClose={closeModal} />
    </div>
  );
}
