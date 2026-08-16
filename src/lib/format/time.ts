/**
 * Relative time.
 *
 * The backend already sends a formatted string for every timestamp it exposes
 * (`posted_at_human`, `last_fetch_human`), and that string is what the card
 * renders. This module is the fallback for the rows where it is missing, and for
 * anything computed client-side after the page has loaded.
 *
 * Preferring the server's rendering is not laziness — it is the only way the
 * server-rendered Django pages and the SPA can agree. Two implementations of
 * "3 days ago" drift the moment one of them rounds differently, and the drift
 * shows up as the same post reading "2d ago" on one page and "3d ago" on the
 * next.
 *
 * The clock is injectable. `Date.now()` in a formatter makes every test of
 * anything that renders a timestamp time-dependent, and the usual workaround —
 * faking timers globally — leaks into unrelated assertions.
 */

export type Clock = () => number;

const systemClock: Clock = () => Date.now();

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

/**
 * `home.html`'s `timeAgo`, with its `fallback`-wins behaviour preserved.
 *
 * Returns `''` for an unparseable or absent timestamp rather than a placeholder,
 * so the caller can drop the element entirely instead of rendering a stray dash.
 */
export function timeAgo(
  iso: string | null | undefined,
  options: { readonly fallback?: string | undefined; readonly clock?: Clock | undefined } = {},
): string {
  const { fallback, clock = systemClock } = options;
  if (fallback !== undefined && fallback !== '') return fallback;
  if (iso === null || iso === undefined || iso === '') return '';

  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return '';

  /*
   * Clamped at zero. A client clock a few minutes behind the server turns a
   * post that has just been created into "-2m ago"; "just now" is both truer
   * and the only reading that does not look broken.
   */
  const seconds = Math.max(0, (clock() - parsed) / 1000);

  if (seconds < MINUTE) return 'just now';
  if (seconds < HOUR) return `${Math.floor(seconds / MINUTE)}m ago`;
  if (seconds < DAY) return `${Math.floor(seconds / HOUR)}h ago`;
  if (seconds < WEEK) return `${Math.floor(seconds / DAY)}d ago`;
  return `${Math.floor(seconds / WEEK)}w ago`;
}

/**
 * The machine-readable value for a `<time dateTime>` attribute.
 *
 * Pairing this with the human string above is what makes the relative label
 * accessible: a screen reader announcing "3d ago" gives no absolute date, and
 * `dateTime` is where assistive tech and crawlers look for one.
 */
export function isoDateTime(iso: string | null | undefined): string | undefined {
  if (iso === null || iso === undefined || iso === '') return undefined;
  return Number.isNaN(Date.parse(iso)) ? undefined : iso;
}
