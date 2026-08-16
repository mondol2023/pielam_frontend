/**
 * CSRF token handling for Django's double-submit scheme.
 *
 * Django sets a `csrftoken` cookie (readable by JS, by design) and requires the
 * same value echoed in the `X-CSRFToken` header on unsafe methods. An attacker
 * on another origin can cause the browser to *send* our session cookie, but the
 * same-origin policy stops them from *reading* the CSRF cookie, so they cannot
 * produce the header. That is the whole defence, and it only holds if:
 *
 *  1. the token is attached to same-origin requests only — sending it to a
 *     third-party host would hand an attacker the value directly; and
 *  2. it is never persisted anywhere longer-lived than the cookie itself.
 *
 * Session and CSRF cookies are the only credential store here. Nothing is put
 * in `localStorage`, which is readable by any injected script and survives long
 * after the session it belonged to.
 */

export const CSRF_COOKIE_NAME = 'csrftoken';
export const CSRF_HEADER_NAME = 'X-CSRFToken';

/**
 * Where a token comes from. An interface, so tests inject a fixed token instead
 * of writing to `document.cookie`, and a future backend that returns the token
 * from an endpoint is a new implementation rather than an edit here.
 */
export interface CsrfTokenSource {
  read(): string | null;
}

/** Django's own token alphabet. Anything else did not come from Django. */
const TOKEN_PATTERN = /^[A-Za-z0-9]{32,128}$/;

/**
 * Reads a cookie by exact name.
 *
 * Written as an explicit scan rather than a regex over `document.cookie`: a
 * name-anchored regex is easy to get subtly wrong, and a cookie named
 * `xcsrftoken` matching a pattern intended for `csrftoken` is a real bug class.
 */
export function readCookie(name: string, cookieString = document.cookie): string | null {
  if (cookieString === '') return null;

  for (const part of cookieString.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;

    const key = part.slice(0, separator).trim();
    if (key !== name) continue;

    const raw = part.slice(separator + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch {
      // A malformed percent-escape means the value is not a token we set.
      return null;
    }
  }
  return null;
}

export class CookieCsrfTokenSource implements CsrfTokenSource {
  readonly #cookieName: string;

  constructor(cookieName: string = CSRF_COOKIE_NAME) {
    this.#cookieName = cookieName;
  }

  read(): string | null {
    const value = readCookie(this.#cookieName);
    if (value === null) return null;
    // Reject anything that is not shaped like a Django token rather than
    // forwarding an attacker-influenced cookie value into a request header.
    return TOKEN_PATTERN.test(value) ? value : null;
  }
}

/** Test double; also the seed for a future "fetch the token from an endpoint" source. */
export class StaticCsrfTokenSource implements CsrfTokenSource {
  readonly #token: string | null;

  constructor(token: string | null) {
    this.#token = token;
  }

  read(): string | null {
    return this.#token;
  }
}

/**
 * True when `url` resolves to this page's own origin.
 *
 * Guards the token attachment: every call in this app is same-origin by
 * construction (relative paths through the proxy), so a `false` here means
 * something built an absolute URL to somewhere else — exactly the case where
 * the token must not travel.
 */
export function isSameOrigin(url: string, origin: string = window.location.origin): boolean {
  try {
    return new URL(url, origin).origin === origin;
  } catch {
    return false;
  }
}
