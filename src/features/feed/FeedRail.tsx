import { useMemo } from 'react';
import { Link } from 'react-router-dom';

import type { FeedItem } from '../../api';
import { routes } from '../../app/routes';
import { safeImageUrl } from '../../lib/security/url';

import { distinctSources, rankContributors } from './contributors';
import styles from './Feed.module.css';

/**
 * The right-hand rail: who is posting, and how much is loaded.
 *
 * Both panels are derived from the feed the client already has — see
 * `contributors.ts` for why — so the rail costs no extra request and can never
 * disagree with the stream beside it.
 */

/** Five rows. Enough to be a ranking, short enough not to become the page. */
const RANK_LIMIT = 5;

export interface FeedRailProps {
  readonly items: readonly FeedItem[];
}

export function FeedRail({ items }: FeedRailProps) {
  const contributors = useMemo(() => rankContributors(items, RANK_LIMIT), [items]);
  const sources = useMemo(() => distinctSources(items), [items]);

  if (items.length === 0) return null;

  return (
    <>
      <section className={styles.railCard} aria-labelledby="rail-contributors">
        <h2 className={styles.railTitle} id="rail-contributors">
          Most active in this feed
        </h2>
        <ol className={styles.contribList}>
          {contributors.map((contributor, position) => {
            const photo = safeImageUrl(contributor.photo);
            return (
              <li key={contributor.username} className={styles.contribRow}>
                {/* Zero-padded so the column stays aligned past rank nine. */}
                <span className={styles.contribRank}>
                  {String(position + 1).padStart(2, '0')}
                </span>
                {photo === null ? (
                  <span className={styles.contribAvatar} aria-hidden="true" />
                ) : (
                  <img
                    className={styles.contribAvatar}
                    src={photo}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <Link
                  className={styles.contribName}
                  to={routes.publicProfile.build(contributor.username)}
                >
                  {contributor.name}
                </Link>
                <span className={styles.contribCount}>{contributor.count}</span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className={styles.railCard} aria-labelledby="rail-stats">
        <h2 className={styles.railTitle} id="rail-stats">
          Loaded
        </h2>
        <div className={styles.statGrid}>
          <div>
            <div className={styles.statNum}>{items.length}</div>
            <div className={styles.statLabel}>Posts</div>
          </div>
          <div>
            <div className={styles.statNum}>{sources}</div>
            <div className={styles.statLabel}>Sources</div>
          </div>
        </div>
      </section>
    </>
  );
}
