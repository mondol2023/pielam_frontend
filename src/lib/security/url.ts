/**
 * URL hardening for third-party content.
 *
 * Everything the feed renders — `og_thumbnail`, `extracted_images[].url`,
 * `extracted_links[].href`, `service_url`, `video_info.embed_url` — was scraped
 * from a page whose address a *user* supplied. The backend stores those strings
 * verbatim, so the frontend is the last line of defence before one of them
 * lands in an `href`, `src`, or `window.open`.
 *
 * React escapes text, but it does **not** validate URL schemes: a
 * `javascript:` value in an `href` is a live XSS sink, and `data:text/html`
 * navigations run in the origin they were opened from. So the rule here is an
 * allowlist of schemes, never a blocklist of bad ones.
 */

/** Schemes permitted to reach an `href`, `src`, or navigation. */
const ALLOWED_PROTOCOLS: ReadonlySet<string> = new Set(['http:', 'https:']);

/** Additionally permitted for `src` on images only — inline previews/blobs. */
const ALLOWED_MEDIA_PROTOCOLS: ReadonlySet<string> = new Set([
  'http:',
  'https:',
  'data:',
  'blob:',
]);

/** Images encoded inline must actually be images, not `data:text/html`. */
const SAFE_DATA_IMAGE = /^data:image\/(png|jpe?g|gif|webp|avif|svg\+xml);base64,/i;

const DEL = 0x7f;
const C1_END = 0x9f;
const LINE_SEPARATOR = 0x2028;
const PARAGRAPH_SEPARATOR = 0x2029;

/**
 * Rejects C0/C1 controls, DEL, and the Unicode line separators.
 *
 * Embedding a newline or tab inside a scheme is the classic way past a naive
 * check: the URL parser strips those characters before resolving the scheme, so
 * a string that reads as harmless to a substring test resolves to `javascript:`
 * once parsed. Anything carrying them is refused rather than normalised.
 */
function hasControlChars(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f) return true;
    if (code >= DEL && code <= C1_END) return true;
    if (code === LINE_SEPARATOR || code === PARAGRAPH_SEPARATOR) return true;
  }
  return false;
}

function parse(raw: string | null | undefined, base?: string): URL | null {
  if (typeof raw !== 'string') return null;

  const trimmed = raw.trim();
  if (trimmed === '') return null;
  if (hasControlChars(trimmed)) return null;

  try {
    return new URL(trimmed, base ?? window.location.origin);
  } catch {
    return null;
  }
}

/**
 * Returns the URL as a string if it is safe to navigate to, else `null`.
 *
 * Callers should treat `null` as "render this as inert text", never as "fall
 * back to the raw value".
 */
export function safeHttpUrl(raw: string | null | undefined): string | null {
  const url = parse(raw);
  if (url === null) return null;
  return ALLOWED_PROTOCOLS.has(url.protocol) ? url.toString() : null;
}

/**
 * Same allowlist as {@link safeHttpUrl}, plus `data:` (images only) and `blob:`
 * for locally-generated previews.
 */
export function safeImageUrl(raw: string | null | undefined): string | null {
  const url = parse(raw);
  if (url === null) return null;

  if (!ALLOWED_MEDIA_PROTOCOLS.has(url.protocol)) return null;
  if (url.protocol === 'data:' && !SAFE_DATA_IMAGE.test(url.toString())) return null;

  return url.toString();
}

/** True when the URL points somewhere other than this app's own origin. */
export function isExternalUrl(raw: string | null | undefined): boolean {
  const url = parse(raw);
  if (url === null) return false;
  return url.origin !== window.location.origin;
}

/**
 * Registrable-ish display host: strips `www.` so feed cards read "example.com"
 * rather than "www.example.com". Display only — never use for a security
 * decision, since a subdomain is not the same origin.
 */
export function displayHost(raw: string | null | undefined): string {
  const url = parse(raw);
  if (url === null) return '';
  return url.hostname.replace(/^www\./i, '');
}

/**
 * Props for an anchor pointing at untrusted content.
 *
 * `noopener` severs `window.opener`, which otherwise lets the opened page
 * navigate this tab to a phishing clone. `noreferrer` keeps our URLs out of the
 * destination's analytics. `nofollow` stops the platform vouching for scraped
 * links it never reviewed.
 */
export function externalLinkProps(href: string): {
  href: string;
  target: '_blank';
  rel: string;
} {
  return { href, target: '_blank', rel: 'noopener noreferrer nofollow' };
}
