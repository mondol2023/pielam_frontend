import type { CSSProperties } from 'react';

import type { FeedItem, VideoInfo } from '../../api';
import { Icon } from '../../components/icons';
import { externalLinkProps, safeHttpUrl, safeImageUrl } from '../../lib/security/url';

import styles from './Feed.module.css';
import {
  buildMediaSet,
  isSilentFailPlatform,
  isUnembeddable,
  platformAspectRatio,
  platformLabel,
  type MediaEntry,
} from './media';

/**
 * The media block of a feed card.
 *
 * Three deliberate departures from `home.html`:
 *
 * 1. **The solo case is the only one that embeds.** The template mounted an
 *    `<iframe>` per video in the mosaic, so a card with three videos opened
 *    three cross-origin players — three script contexts, three autoplay
 *    negotiations — while showing each of them at a quarter of card width.
 *    A mosaic cell is a thumbnail button; the player is what the modal is for.
 *
 * 2. **Nothing is rendered from a URL that did not survive the allowlist.**
 *    Every `src` and `href` here is scraped from a page a stranger pasted.
 *    `safeImageUrl`/`safeHttpUrl` returning `null` removes the element rather
 *    than emitting an empty `src` (which browsers resolve against the current
 *    document and re-request the page).
 *
 * 3. **The dead-embed escape hatch is unconditional for the platforms that
 *    need it.** An iframe that fails cross-origin fires no event the parent can
 *    see, so there is nothing to react to — the "Watch on X" link has to be
 *    there before the failure, not after it.
 */

/** How many cells the mosaic shows before collapsing the rest into a "+N". */
const MOSAIC_MAX = 4;

const GRID_CLASS = [styles.mediaSolo, styles.mediaTwo, styles.mediaThree, styles.mediaFour];

export interface PostMediaProps {
  readonly post: FeedItem;
  /** Opens the lightbox at a given index into the *full* media set. */
  readonly onOpen: (index: number) => void;
}

/* ── Video ───────────────────────────────────────────────────────────── */

export interface VideoEmbedProps {
  readonly video: VideoInfo;
}

/**
 * One playable video, or the closest honest approximation of one.
 *
 * `type` comes from the backend's own normaliser rather than a URL regex, so a
 * direct `.mp4` gets a real `<video>` with controls and every platform gets its
 * documented embed URL.
 */
export function VideoEmbed({ video }: VideoEmbedProps) {
  const watch = safeHttpUrl(video.watch_url);
  const poster = safeImageUrl(video.thumbnail);
  const label = platformLabel(video.platform);

  /*
   * The backend told us this one will not load — usually a Facebook video whose
   * oEmbed lookup came back empty. Rendering the iframe anyway produces a black
   * rectangle, so the thumbnail plus an outbound link is strictly more useful.
   */
  if (isUnembeddable(video)) {
    return <VideoPoster poster={poster} watch={watch} label={label} />;
  }

  if (video.type === 'file') {
    const src = safeHttpUrl(video.embed_url);
    if (src === null) return <VideoPoster poster={poster} watch={watch} label={label} />;
    return (
      <video
        className={styles.player}
        src={src}
        {...(poster === null ? {} : { poster })}
        controls
        /*
         * `metadata`, not `auto`: a feed can hold a dozen of these, and `auto`
         * lets the browser start buffering all of them the moment they mount.
         */
        preload="metadata"
        playsInline
      />
    );
  }

  const src = safeHttpUrl(video.embed_url);
  if (src === null) return <VideoPoster poster={poster} watch={watch} label={label} />;

  return (
    <>
      <iframe
        className={styles.player}
        src={src}
        title={`${label} video`}
        loading="lazy"
        /*
         * Allowlist, not a blanket `allow`. `autoplay` is absent on purpose:
         * feed video that starts itself is the single most complained-about
         * behaviour of the page this replaces.
         */
        allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        /*
         * The embed is third-party script. It gets scripts and same-origin
         * storage because players need them, and nothing else — notably not
         * `allow-top-navigation`, which is how an embed hijacks the tab.
         */
        sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
      {isSilentFailPlatform(video.platform) && watch !== null ? (
        <a className={styles.watchOut} {...externalLinkProps(watch)}>
          <Icon name="external-link" />
          Watch on {label}
        </a>
      ) : null}
    </>
  );
}

interface VideoPosterProps {
  readonly poster: string | null;
  readonly watch: string | null;
  readonly label: string;
}

/** The no-embed state: whatever still image we have, over a link to the source. */
function VideoPoster({ poster, watch, label }: VideoPosterProps) {
  const body = (
    <>
      {poster === null ? (
        <div className={styles.posterBlank} />
      ) : (
        <img src={poster} alt="" loading="lazy" decoding="async" />
      )}
      <span className={styles.playBadge}>
        <Icon name="play-filled" size="2.5rem" />
      </span>
      <span className={styles.posterCta}>Watch on {label}</span>
    </>
  );

  if (watch === null) return <div className={styles.poster}>{body}</div>;

  return (
    <a className={styles.poster} {...externalLinkProps(watch)} aria-label={`Watch on ${label}`}>
      {body}
    </a>
  );
}

/* ── Mosaic cells ────────────────────────────────────────────────────── */

interface CellProps {
  readonly entry: MediaEntry;
  readonly index: number;
  readonly remaining: number;
  readonly onOpen: (index: number) => void;
}

function Cell({ entry, index, remaining, onOpen }: CellProps) {
  const src = entry.kind === 'video' ? safeImageUrl(entry.thumbnail) : safeImageUrl(entry.url);
  const alt = entry.kind === 'video' ? '' : entry.alt;

  return (
    <button
      type="button"
      className={remaining > 0 ? `${styles.cell} ${styles.cellOverlay}` : styles.cell}
      /* The "+N" is drawn by CSS `content: attr(data-more)`, so it stays out of the DOM text. */
      {...(remaining > 0 ? { 'data-more': `+${String(remaining)}` } : {})}
      onClick={() => {
        onOpen(index);
      }}
      aria-label={
        remaining > 0
          ? `Open media, ${String(remaining)} more`
          : entry.kind === 'video'
            ? `Play ${platformLabel(entry.platform)} video`
            : alt === ''
              ? 'Open image'
              : alt
      }
    >
      {src === null ? (
        <span className={styles.posterBlank} />
      ) : (
        <img src={src} alt={alt} loading="lazy" decoding="async" />
      )}
      {entry.kind === 'video' && remaining === 0 ? (
        <span className={styles.playBadge}>
          <Icon name="play-filled" size="1.75rem" />
        </span>
      ) : null}
    </button>
  );
}

/* ── The block ───────────────────────────────────────────────────────── */

export function PostMedia({ post, onOpen }: PostMediaProps) {
  const entries = buildMediaSet(post);

  /*
   * No extracted media, but the scrape found an OG image. That is still the
   * post's picture, so it renders — as a plain image, not a lightbox trigger,
   * because there is no set behind it to page through.
   */
  if (entries.length === 0) {
    const og = safeImageUrl(post.og_thumbnail);
    if (og === null) return null;
    const href = safeHttpUrl(post.svc_url);
    const image = <img src={og} alt="" loading="lazy" decoding="async" />;
    return (
      <div className={`${styles.media} ${styles.mediaSolo}`}>
        {href === null ? image : <a {...externalLinkProps(href)}>{image}</a>}
      </div>
    );
  }

  const shown = entries.slice(0, MOSAIC_MAX);
  const first = shown[0];
  if (first === undefined) return null;

  /* One item: show it for real. A lone video is playable in place. */
  if (shown.length === 1) {
    const ratio = first.kind === 'video' ? platformAspectRatio(first.platform) : undefined;
    return (
      <div
        className={`${styles.media} ${styles.mediaSolo}`}
        style={ratio === undefined ? undefined : ({ '--media-ar': ratio } as CSSProperties)}
      >
        {first.kind === 'video' ? (
          <VideoEmbed video={first} />
        ) : (
          <Cell entry={first} index={0} remaining={0} onOpen={onOpen} />
        )}
      </div>
    );
  }

  const gridClass = GRID_CLASS[shown.length - 1] ?? styles.mediaSolo;
  const hidden = entries.length - shown.length;

  return (
    <div className={`${styles.media} ${gridClass}`}>
      {shown.map((entry, index) => (
        <Cell
          key={entry.kind === 'video' ? `v:${entry.embed_url}` : `i:${entry.url}`}
          entry={entry}
          index={index}
          remaining={index === shown.length - 1 ? hidden : 0}
          onOpen={onOpen}
        />
      ))}
    </div>
  );
}
