import type { FeedItem, VideoInfo } from '../../api';

/**
 * What a card actually has to show, resolved from the several places the
 * backend puts it.
 *
 * The rules here are the template's, kept because they encode real backend
 * behaviour rather than a rendering preference:
 *
 * Extracted `videos` win. When there are none, `video_info` stands in — but
 * *only* when `is_fallback === false`, because `resolve_post_video()` always
 * returns something, and what it returns when nothing resolved is a themed
 * placeholder clip. Rendering that as if it were the post's media is how the
 * feed ended up showing the same stock video under a dozen unrelated links.
 */

/*
 * `url` and `href` are `string | null` because the schemas already ran them
 * through the scheme allowlist — `null` is "this URL did not survive it", and
 * carrying that through the type is what stops a renderer from emitting an
 * `src` it never checked.
 */
export interface MediaImage {
  readonly kind: 'image';
  readonly url: string | null;
  readonly alt: string;
  /** Where clicking should go; often absent, in which case the card links to the source. */
  readonly href: string | null;
}

export interface MediaVideo extends VideoInfo {
  readonly kind: 'video';
}

export type MediaEntry = MediaImage | MediaVideo;

/** The complete, unsliced set. The mosaic shows the first four; the modal shows all. */
export function buildMediaSet(post: FeedItem): readonly MediaEntry[] {
  const videos: readonly VideoInfo[] =
    post.videos.length > 0
      ? post.videos
      : post.video_info.is_fallback === false
        ? [post.video_info]
        : [];

  return [
    ...videos.map((video): MediaVideo => ({ kind: 'video', ...video })),
    ...post.images.map(
      (image): MediaImage => ({
        kind: 'image',
        url: image.url,
        alt: image.alt,
        href: image.href,
      }),
    ),
  ];
}

/**
 * How many videos the badges should claim.
 *
 * Deliberately not `videos.length`, and deliberately not `videos_count` alone.
 * `videos_count` is the *raw* count from before unparseable entries were
 * dropped, so it is the honest number when there are extracted videos; when
 * there are none, the count is 1 only if `video_info` resolved to something
 * real. Getting this wrong in either direction was visible: a badge reading
 * "1 video" that opened a placeholder, or "0" on a post that was about to
 * render one.
 */
export function effectiveVideoCount(post: FeedItem): number {
  if (post.videos.length > 0) return post.videos_count || post.videos.length;
  return post.video_info.is_fallback === false ? 1 : 0;
}

/**
 * Platforms whose cross-origin iframe can fail with no error the parent page
 * can observe — private video, region block, missing app-domain association.
 * These get a "Watch on X" escape hatch under the embed, because a blank black
 * rectangle is otherwise a dead end.
 */
const SILENT_FAIL_PLATFORMS: ReadonlySet<string> = new Set([
  'facebook',
  'tiktok',
  'twitter',
  'twitch',
  'twitch_clip',
  'unknown',
]);

const PLATFORM_LABELS: Readonly<Record<string, string>> = {
  youtube: 'YouTube',
  vimeo: 'Vimeo',
  dailymotion: 'Dailymotion',
  rumble: 'Rumble',
  streamable: 'Streamable',
  twitch: 'Twitch',
  twitch_clip: 'Twitch',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  twitter: 'X',
  direct: 'source',
  unknown: 'source',
};

/**
 * Native player shape, for embeds only.
 *
 * A cross-origin iframe exposes no intrinsic size, so there is nothing to
 * measure — without this table a portrait TikTok is squashed into the same
 * landscape box as a YouTube video. Only platforms whose shape differs from the
 * CSS default need an entry.
 */
const PLATFORM_ASPECT_RATIOS: Readonly<Record<string, string>> = {
  youtube: '16 / 9',
  vimeo: '16 / 9',
  dailymotion: '16 / 9',
  rumble: '16 / 9',
  streamable: '16 / 9',
  twitch: '16 / 9',
  twitch_clip: '16 / 9',
  facebook: '16 / 9',
  twitter: '16 / 9',
  tiktok: '9 / 16',
};

export function platformLabel(platform: string): string {
  return PLATFORM_LABELS[platform] ?? 'source';
}

export function platformAspectRatio(platform: string): string | undefined {
  return PLATFORM_ASPECT_RATIOS[platform];
}

export function isSilentFailPlatform(platform: string): boolean {
  return SILENT_FAIL_PLATFORMS.has(platform);
}

/** `true` when the backend explicitly said the embed will not load. */
export function isUnembeddable(video: VideoInfo): boolean {
  return video.embeddable === false;
}
