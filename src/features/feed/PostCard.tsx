import { memo, useCallback, useState } from 'react';
import { Link } from 'react-router-dom';

import type { FeedItem } from '../../api';
import { Icon } from '../../components/icons';
import { useToast } from '../../components/ui';
import { routes } from '../../app/routes';
import { timeAgo, isoDateTime } from '../../lib/format';
import { displayHost, externalLinkProps, safeHttpUrl, safeImageUrl } from '../../lib/security/url';
import { useFollow } from '../social';

import styles from './Feed.module.css';
import { effectiveVideoCount } from './media';
import { PostMedia } from './PostMedia';
import { serviceType, type StampTone } from './serviceTypes';

/**
 * One feed card — the `renderCard()` template literal from `home.html`, which
 * built its markup by string concatenation and assigned it with `innerHTML`.
 *
 * That is the single most consequential change in this port. Every text field on
 * a feed item (`og_title`, `og_description`, `svc_name`, `text`, each link's
 * label, each image's `alt`) is **scraped from a page a stranger submitted**, and
 * the template interpolated all of them into HTML unescaped. React's default
 * escaping closes that; there is no `dangerouslySetInnerHTML` anywhere in this
 * feature, and there must never be.
 *
 * The card is memoised because a feed is a long list of them and the parent
 * re-renders on every page append. `FeedItem` objects are stable references out
 * of the query cache, so the shallow compare is genuinely effective — apart from
 * `onOpenMedia`, which the stream memoises for exactly this reason.
 */

/** Link rows shown inline. The rest live behind the modal's Links tab. */
const INLINE_LINKS = 3;

/* `string | undefined` because a CSS-module lookup is indexed access, and the
 * build is on `noUncheckedIndexedAccess`. `className={undefined}` is valid. */
const STAMP_CLASS: Readonly<Record<StampTone, string | undefined>> = {
  green: styles.stampGreen,
  amber: styles.stampAmber,
  blue: styles.stampBlue,
  violet: styles.stampViolet,
  red: styles.stampRed,
};

/**
 * The activity bars beside the byline.
 *
 * Purely an at-a-glance density cue — three bars whose heights encode how much
 * of each kind of content the post carries. Marked `aria-hidden` because the
 * counts footer states the same thing in words, and a screen reader announcing
 * "graphic, activity" twice per card is noise.
 */
function SignalBars({ images, videos }: { readonly images: number; readonly videos: number }) {
  const bars = [
    { key: 'i', filled: images > 0, className: styles.signalBarImage, height: Math.min(14, 5 + images * 3) },
    { key: 'v', filled: videos > 0, className: styles.signalBarVideo, height: Math.min(14, 5 + videos * 4) },
    { key: 'b', filled: images + videos > 2, className: styles.signalBarImage, height: Math.min(14, 4 + (images + videos) * 2) },
  ];

  return (
    <span className={styles.signalBars} aria-hidden="true">
      {bars.map((bar) => (
        <span
          key={bar.key}
          className={bar.filled ? `${styles.signalBar} ${bar.className}` : styles.signalBar}
          style={{ height: `${String(bar.height)}px` }}
        />
      ))}
    </span>
  );
}

export interface PostCardProps {
  readonly post: FeedItem;
  /** Opens the lightbox for this post at a given index into its media set. */
  readonly onOpenMedia: (post: FeedItem, index: number) => void;
  /** Opens the modal on a non-media tab. */
  readonly onOpenDetail: (post: FeedItem, tab: 'links' | 'text') => void;
}

export const PostCard = memo(function PostCard({
  post,
  onOpenMedia,
  onOpenDetail,
}: PostCardProps) {
  const toast = useToast();
  const [textExpanded, setTextExpanded] = useState(false);

  const descriptor = serviceType(post.svc_type);
  const sourceUrl = safeHttpUrl(post.svc_url);
  const avatar = safeImageUrl(post.profile_photo);
  const videoCount = effectiveVideoCount(post);

  /*
   * `is_following` is absent on the public feed, which is not signed-in state —
   * it is *unknown* state. The button is therefore hidden rather than rendered
   * in a guessed position, which is what the template did (defaulting to
   * "Follow" and 401-ing on click).
   */
  const canFollow = post.is_following !== undefined && post.is_own_post !== true;
  const follow = useFollow(post.username, { following: post.is_following === true });

  const openMedia = useCallback(
    (index: number) => {
      onOpenMedia(post, index);
    },
    [onOpenMedia, post],
  );

  const copyLink = useCallback(() => {
    if (sourceUrl === null) return;
    /*
     * `navigator.clipboard` is undefined on insecure origins and in older
     * browsers. The template assumed it and threw into the console; here the
     * failure is reported to the person who clicked.
     */
    void navigator.clipboard
      ?.writeText(sourceUrl)
      .then(() => {
        toast.success('Link copied.');
      })
      .catch(() => {
        toast.error('Could not copy the link.');
      });
  }, [sourceUrl, toast]);

  const title = post.og_title === '' ? post.svc_name : post.og_title;
  const host = post.service_domain === '' ? displayHost(post.svc_url) : post.service_domain;
  const inlineLinks = post.links.slice(0, INLINE_LINKS);
  const hiddenLinks = post.links.length - inlineLinks.length;

  return (
    <article className={styles.card} aria-label={title === '' ? 'Feed post' : title}>
      <header className={styles.cardHead}>
        <Link className={styles.attrib} to={routes.publicProfile.build(post.username)}>
          {avatar === null ? (
            <span className={styles.avatar} aria-hidden="true" />
          ) : (
            <img className={styles.avatar} src={avatar} alt="" loading="lazy" decoding="async" />
          )}
          <span className={styles.who}>
            <span className={styles.nameRow}>
              {post.profile_name === '' ? post.username : post.profile_name}
              {post.profile_verified ? (
                <Icon
                  className={styles.verified}
                  name="circle-check"
                  title="Verified"
                  size="0.85em"
                />
              ) : null}
            </span>
            <span className={styles.metaRow}>
              {post.action_label === '' ? descriptor.action : post.action_label}
              {' · '}
              <time dateTime={isoDateTime(post.posted_at)}>
                {timeAgo(post.posted_at, { fallback: post.posted_at_human })}
              </time>
              {host === '' ? null : ` · ${host}`}
            </span>
          </span>
        </Link>

        <div className={styles.cardHeadRight}>
          {post.is_stale ? <span className={styles.staleFlag}>Stale</span> : null}
          <SignalBars images={post.images_count} videos={videoCount} />
          {post.is_own_post === true ? <span className={styles.ownBadge}>Yours</span> : null}
          {canFollow ? (
            <button
              type="button"
              className={
                post.is_following === true ? `${styles.followBtn} ${styles.followBtnOn}` : styles.followBtn
              }
              onClick={follow.toggle}
              disabled={follow.isPending}
              aria-pressed={post.is_following === true}
            >
              {post.is_following === true ? 'Following' : 'Follow'}
            </button>
          ) : null}
        </div>
      </header>

      <span className={`${styles.stamp} ${STAMP_CLASS[descriptor.tone]}`}>
        <Icon name={descriptor.icon} size="0.9em" />
        {descriptor.label}
      </span>

      <div className={styles.cardBody}>
        <FetchStatus post={post} />

        {title === '' ? null : (
          <h3 className={styles.title}>
            {sourceUrl === null ? title : <a {...externalLinkProps(sourceUrl)}>{title}</a>}
          </h3>
        )}

        {post.og_description === '' ? null : <p className={styles.desc}>{post.og_description}</p>}

        <PostMedia post={post} onOpen={openMedia} />

        {inlineLinks.length === 0 ? null : (
          <div className={styles.links}>
            {inlineLinks.map((link) => {
              const href = safeHttpUrl(link.href);
              if (href === null) return null;
              return (
                <a key={href} className={styles.linkRow} {...externalLinkProps(href)}>
                  <span className={styles.linkIcon}>
                    <Icon name="link" size="0.8em" />
                  </span>
                  <span className={styles.linkBody}>
                    <span className={styles.linkText}>
                      {link.text === '' ? displayHost(href) : link.text}
                    </span>
                    <span className={styles.linkHost}>{displayHost(href)}</span>
                  </span>
                </a>
              );
            })}
            {hiddenLinks > 0 ? (
              <button
                type="button"
                className={styles.textPrevExpand}
                onClick={() => {
                  onOpenDetail(post, 'links');
                }}
              >
                Show {hiddenLinks} more link{hiddenLinks === 1 ? '' : 's'}
              </button>
            ) : null}
          </div>
        )}

        {post.text === '' ? null : (
          <div className={styles.textPrev}>
            {/*
             * The clamp is CSS, so the full text is always in the DOM and always
             * selectable/searchable; "Show more" removes the clamp class rather
             * than swapping the content, which means no layout thrash and no
             * second copy of the string to keep in sync.
             */}
            <p className={textExpanded ? undefined : styles.textPrevBody}>{post.text}</p>
            <button
              type="button"
              className={styles.textPrevExpand}
              onClick={() => {
                setTextExpanded((open) => !open);
              }}
              aria-expanded={textExpanded}
            >
              {textExpanded ? 'Show less' : 'Show more'}
            </button>
          </div>
        )}

        <footer className={styles.counts}>
          <div className={styles.countsLeft}>
            {post.images_count > 0 ? (
              <button
                type="button"
                className={`${styles.countPill} ${styles.countImage}`}
                onClick={() => {
                  openMedia(0);
                }}
              >
                <Icon name="image" size="0.9em" />
                {post.images_count}
              </button>
            ) : null}
            {videoCount > 0 ? (
              <button
                type="button"
                className={`${styles.countPill} ${styles.countVideo}`}
                onClick={() => {
                  openMedia(0);
                }}
              >
                <Icon name="video" size="0.9em" />
                {videoCount}
              </button>
            ) : null}
            {post.links_count > 0 ? (
              <button
                type="button"
                className={styles.countPill}
                onClick={() => {
                  onOpenDetail(post, 'links');
                }}
              >
                <Icon name="link" size="0.9em" />
                {post.links_count}
              </button>
            ) : null}
            {post.follower_count > 0 ? (
              <span className={styles.countPill} style={{ cursor: 'default' }}>
                <Icon name="users" size="0.9em" />
                {post.follower_count}
              </span>
            ) : null}
          </div>

          <div className={styles.countsRight}>
            {sourceUrl === null ? null : (
              <>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={copyLink}
                  aria-label="Copy source link"
                >
                  <Icon name="copy" size="0.85em" />
                </button>
                <a className={styles.visitSource} {...externalLinkProps(sourceUrl)}>
                  <Icon name="external-link" size="0.85em" />
                  Visit source
                </a>
              </>
            )}
          </div>
        </footer>
      </div>
    </article>
  );
});

/* ── Fetch status ────────────────────────────────────────────────────── */

/**
 * The scrape's health, shown only when it is not "ok".
 *
 * `fetch_error` is a server-side exception string. It is rendered as text — it
 * can and does contain URLs and angle brackets — and never as markup.
 */
function FetchStatus({ post }: { readonly post: FeedItem }) {
  if (post.fetch_status === 'error' || post.fetch_status === 'failed') {
    return (
      <div className={`${styles.statusRow} ${styles.statusError}`} role="status">
        <Icon name="triangle-exclamation" size="0.95em" />
        <span className={styles.statusText}>
          {post.fetch_error === '' ? 'Could not read this source.' : post.fetch_error}
        </span>
      </div>
    );
  }

  if (post.fetch_status === 'pending' || post.fetch_status === 'processing') {
    return (
      <div className={`${styles.statusRow} ${styles.statusPending}`} role="status">
        <Icon name="spinner" size="0.95em" spin />
        <span className={styles.statusText}>Still reading this source…</span>
      </div>
    );
  }

  return null;
}
