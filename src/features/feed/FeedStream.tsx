import { motion } from 'motion/react';

import { feedItemKey, type FeedItem } from '../../api';
import { Icon } from '../../components/icons';
import { useIntersection } from '../../hooks';
import { fadeUpItem, staggerContainer } from '../../lib/motion';

import styles from './Feed.module.css';
import { PostCard } from './PostCard';
import type { FeedState } from './useFeed';

/**
 * The list itself: skeletons, cards, the error and empty states, and the
 * bottom-of-list sentinel.
 *
 * Deliberately *presentational* — it is handed a {@link FeedState} rather than
 * calling `useFeed` itself. The filter bar has to be disabled while the first
 * page of a new filter is in flight, which means the page above already needs
 * the state; fetching here too would either duplicate the query or force the
 * busy flag back up through a callback. One owner, passed down.
 *
 * Three states the template never distinguished are separated here: nothing
 * loaded yet (skeletons), loaded and genuinely empty (a message), and failed
 * (a message *with a retry*). `home.html` rendered the same "No activity yet"
 * for the last two, so a network failure looked like an empty database.
 */

/** Cards drawn while the first page is in flight. Two rows at the desktop width. */
const SKELETON_COUNT = 4;

export interface FeedStreamProps {
  readonly state: FeedState;
  readonly onOpenMedia: (post: FeedItem, index: number) => void;
  readonly onOpenDetail: (post: FeedItem, tab: 'links' | 'text') => void;
  /** Shown under the empty-state heading — the page knows why it might be empty. */
  readonly emptyHint?: string | undefined;
}

export function FeedStream({ state, onOpenMedia, onOpenDetail, emptyHint }: FeedStreamProps) {
  const { items, isLoading, isError, isLoadingMore, hasMore, loadMore, refetch } = state;

  /*
   * The observer is disabled unless there is something to fetch, so it is not
   * even created on the last page. `loadMore` owns the in-flight guard (see
   * `useFeed`), which is why the callback here is unconditional.
   */
  const sentinelRef = useIntersection<HTMLDivElement>(loadMore, {
    enabled: hasMore && !isLoading && !isError,
  });

  if (isLoading) {
    return (
      <div className={styles.stream} aria-busy="true" aria-live="polite">
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <CardSkeleton key={index} />
        ))}
        <span className="sr-only">Loading the feed…</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className={styles.empty} role="alert">
        <Icon className={styles.emptyIcon} name="circle-exclamation" size="2rem" />
        <p>We could not load the feed. It is usually the connection, not you.</p>
        <p>
          <button type="button" className={styles.sentinelBtn} onClick={refetch}>
            Try again
          </button>
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        <Icon className={styles.emptyIcon} name="satellite-dish" size="2rem" />
        <p>{emptyHint ?? 'Nothing here yet. Share a link and it will show up in the feed.'}</p>
      </div>
    );
  }

  return (
    <>
      {/*
       * Variants on the container rather than per-card props: a card appended by
       * a later page inherits `visible` from the parent and animates from its own
       * `hidden`, so page two entrances come for free without the parent
       * re-running the stagger over cards that are already on screen.
       */}
      <motion.div
        className={styles.stream}
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
      >
        {items.map((item) => (
          <motion.div key={feedItemKey(item)} variants={fadeUpItem}>
            <PostCard post={item} onOpenMedia={onOpenMedia} onOpenDetail={onOpenDetail} />
          </motion.div>
        ))}
      </motion.div>

      <div className={styles.sentinel} ref={sentinelRef}>
        {isLoadingMore ? (
          <>
            <Icon name="spinner" size="1em" spin />
            Loading more…
          </>
        ) : hasMore ? (
          /*
           * Rendered even though the observer normally fires first. It is the
           * only route forward for a keyboard user, for a browser without
           * `IntersectionObserver`, and whenever a fetch fails silently and the
           * observer has already stopped reporting a still-visible sentinel.
           */
          <button type="button" className={styles.sentinelBtn} onClick={loadMore}>
            Load more
          </button>
        ) : (
          <span>That is everything.</span>
        )}
      </div>
    </>
  );
}

/* ── Skeleton ────────────────────────────────────────────────────────── */

/**
 * A card-shaped placeholder.
 *
 * `aria-hidden`, because the shape is meaningless read aloud — the wrapper's
 * live region announces "Loading the feed" once, which is the whole message.
 */
function CardSkeleton() {
  return (
    <div className={styles.skeleton} aria-hidden="true">
      <div className={styles.skelHead}>
        <div className={styles.skelCircle} />
        <div className={styles.skelLines}>
          <div className={`${styles.skelLine} ${styles.w40}`} />
          <div className={`${styles.skelLine} ${styles.w70}`} />
        </div>
      </div>
      <div className={`${styles.skelLine} ${styles.w90}`} />
      <div className={styles.skelBlock} />
    </div>
  );
}
