import { z } from 'zod';

import {
  count,
  cursor,
  flag,
  imageUrl,
  isoTimestamp,
  lenientArray,
  looseString,
  safeUrl,
} from './common';

/**
 * The activity feed — `_serialize_service()` in `apps/ponno/views/home.py`.
 *
 * Almost everything in a feed item was **scraped from a page a user pasted**:
 * `og_title`, `og_thumbnail`, `text`, and every entry in `images`, `videos` and
 * `links`. That makes this the least trustworthy payload in the app, and the
 * reason the URL fields here run through the scheme allowlist rather than
 * arriving as plain strings. `home.html` piped several of them into `innerHTML`
 * and into `href`/`src` unchecked; the React port cannot repeat the first
 * mistake, and this file closes the second.
 *
 * The backend is also deliberately forgiving about its own data — `_coerce_image`
 * and `_coerce_link` accept a bare string where a dict was expected, so rows
 * written by older scraper versions still render. The schemas mirror that
 * tolerance instead of fighting it: `lenientArray` drops a corrupt row rather
 * than failing the page it belongs to.
 */

/* ── Extracted media ─────────────────────────────────────────────────── */

/**
 * One scraped image. `href` is where clicking it should go — often empty, in
 * which case the card renders it as a plain image rather than a link.
 */
export const feedImageSchema = z.object({
  url: imageUrl,
  alt: looseString,
  href: safeUrl,
});

export type FeedImage = z.infer<typeof feedImageSchema>;

export const feedLinkSchema = z.object({
  href: safeUrl,
  text: looseString,
});

export type FeedLink = z.infer<typeof feedLinkSchema>;

/**
 * A video normalised by `megamind.utils.video_info.get_video_info_cached`.
 *
 * The shape is `{platform, embed_url, watch_url, thumbnail, type, mime_type?}`,
 * and `type` is what the card branches on: an embeddable platform gets an
 * `<iframe src={embed_url}>`, a direct file gets `<video>`. The template guessed
 * this with a YouTube/Vimeo regex and silently broke on every other platform —
 * reading the backend's own answer is both correct and one less regex.
 *
 * `embed_url` feeds an iframe `src`, which is a script-execution sink, so it is
 * scheme-checked like every other URL here. Our CSP additionally pins
 * `frame-src https:`, so an embed that somehow slipped through still cannot load
 * over plain HTTP.
 */
export const videoInfoSchema = z.object({
  platform: looseString,
  embed_url: safeUrl,
  watch_url: safeUrl,
  thumbnail: imageUrl,
  /** `'iframe' | 'file' | …` — treated as an open string, since the backend adds platforms. */
  type: looseString,
  mime_type: looseString.optional(),
  /**
   * True when this is the deterministic service-type placeholder rather than a
   * real video. Present on `video_info`, absent from `videos[]` entries.
   */
  is_fallback: flag.optional(),
  /**
   * Set to `false` only for Facebook entries the backend could not confirm via
   * oEmbed. Absent means "assume it embeds" — the backend writes this key
   * exclusively on the negative branch of `video_info.py`, so treating a missing
   * value as `false` would suppress every working embed on every other platform.
   */
  embeddable: flag.optional(),
});

export type VideoInfo = z.infer<typeof videoInfoSchema>;

/* ── The item ────────────────────────────────────────────────────────── */

/**
 * One feed card.
 *
 * Kept flat, exactly as the backend sends it, rather than reshaped into nested
 * `user`/`service`/`meta` objects. Regrouping would read better but would put a
 * translation layer between the two files that have to agree — when the
 * serializer changes, one flat schema is the single place that fails, with the
 * renamed key in the error.
 */
export const feedItemSchema = z.object({
  /* User */
  user_id: count,
  user_uuid: looseString,
  /** The backend's `email_or_phone`; it is also the profile URL segment. */
  username: looseString,
  user_role: looseString,
  user_email: looseString,

  /* Profile */
  profile_name: looseString,
  profile_photo: imageUrl,
  profile_tagline: looseString,
  profile_location: looseString,
  profile_verified: flag,
  profile_type: looseString,
  profile_url: safeUrl,
  follower_count: count,

  /* Service */
  svc_id: count,
  svc_name: looseString,
  /** The user-supplied source URL. External by definition — never opened without `rel`. */
  svc_url: safeUrl,
  svc_type: looseString,
  svc_status: looseString,
  fetch_status: looseString,
  fetch_error: looseString,
  /** Pre-composed verb phrase, e.g. "shared a video". Mapped from `svc_type` server-side. */
  action_label: looseString,

  /* Open Graph / meta */
  og_title: looseString,
  og_description: looseString,
  og_thumbnail: imageUrl,
  og_site_name: looseString,
  og_type: looseString,
  /** `urlparse(...).netloc` — a bare host, already stripped of scheme and path. */
  service_domain: looseString,

  /* Extracted content */
  images: lenientArray(feedImageSchema),
  videos: lenientArray(videoInfoSchema),
  /** Guaranteed present by `resolve_post_video`; falls back to a themed placeholder. */
  video_info: videoInfoSchema,
  links: lenientArray(feedLinkSchema),
  text: looseString,

  /*
   * Counts, and one that is deliberately not `videos.length`: `videos_count`
   * is computed from the *raw* list, before entries with unparseable URLs are
   * dropped. A post with three videos the normaliser could not read still
   * reports three. Recomputing it here would quietly disagree with the badge
   * the server-rendered page showed.
   */
  images_count: count,
  videos_count: count,
  links_count: count,
  has_text: flag,

  is_stale: flag,

  posted_at: isoTimestamp,
  /** Server-formatted relative time ("3d ago"). Rendered as-is so SSR and CSR agree. */
  posted_at_human: looseString,
  last_fetch: isoTimestamp,
  last_fetch_human: looseString,

  /** Opaque keyset cursor for the row. Carried, never decoded. */
  _cursor: looseString,

  /*
   * Personalisation. Present only on `/engine/load-more/`, which is
   * `login_required` — the public `/engine/feed/` is CDN-cached with
   * `public, max-age=20`, so it must not carry viewer-specific state, and
   * `_personalize_feed` is never applied to it. Optional here rather than in a
   * separate schema, because the card renders identically either way and
   * treats "absent" as "not signed in".
   */
  is_following: flag.optional(),
  is_own_post: flag.optional(),
});

export type FeedItem = z.infer<typeof feedItemSchema>;

/* ── Envelopes ───────────────────────────────────────────────────────── */

/**
 * `/engine/feed/` and `/engine/load-more/` — `get_feed_page()`'s shape.
 *
 * `next_cursor` is `null` on the last page; that, not `items.length`, is the
 * end-of-list signal. A short page in the middle is possible whenever a row is
 * filtered out after the query.
 */
export const feedPageSchema = z.object({
  items: lenientArray(feedItemSchema),
  next_cursor: cursor,
});

export type FeedPage = z.infer<typeof feedPageSchema>;

/**
 * `engine_feed_api` — the same data behind a `{success, …}` envelope.
 *
 * A third response shape for one concept is not something to normalise away in
 * the component; `feed.ts`'s client flattens all three into `FeedPage` so
 * pagination has one contract regardless of which endpoint served it.
 */
export const engineFeedResponseSchema = z.object({
  success: flag,
  results: lenientArray(feedItemSchema),
  count: count,
  has_more: flag,
  next_cursor: cursor,
});

export type EngineFeedResponse = z.infer<typeof engineFeedResponseSchema>;

/** Feed filter, matching the backend's `?type=` values exactly. */
export const FEED_TYPES = ['all', 'image', 'video', 'link'] as const;
export type FeedType = (typeof FEED_TYPES)[number];

export function isFeedType(value: string): value is FeedType {
  return (FEED_TYPES as readonly string[]).includes(value);
}
