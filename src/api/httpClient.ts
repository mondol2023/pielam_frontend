import { env } from '../config/env';
import { FetchHttpClient, type HttpClient } from '../lib/http';

/**
 * The composition root for the transport.
 *
 * Exactly one place constructs a `FetchHttpClient`; everything else in the app
 * receives an `HttpClient`. That is the whole reason the interface exists — the
 * resource clients below never learn that fetch, CSRF cookies, or retry policies
 * are involved, and a test hands them an object with a `get` method.
 *
 * `basePath` comes from `env`, which defaults to `''` — same origin. That is not
 * a convenience default: the session cookie is `SameSite=Lax` and Django's CSRF
 * check compares the `Referer` against the request host, so a cross-origin base
 * would require loosening both on the backend. In dev the Vite proxy makes the
 * Django server *be* our origin; in production a reverse proxy does the same.
 */

type UnauthorizedHandler = () => void;

/**
 * Session-expiry listeners.
 *
 * The transport detects an expired session (Django redirects to the sign-in
 * page with a 200, so it cannot be spotted by status alone) and needs to tell
 * the app. It must not do that by importing the router — the direction of
 * dependency would then run from the transport up into the UI, and the transport
 * would be untestable without a router.
 *
 * A set of callbacks inverts it: the app registers, the transport publishes, and
 * neither knows the other's type. `Set` rather than an array so a double
 * registration under React 18's StrictMode double-effect is idempotent.
 */
const unauthorizedHandlers = new Set<UnauthorizedHandler>();

/**
 * Registers a session-expiry listener. Returns its unsubscribe function, which
 * makes it directly usable as a `useEffect` cleanup.
 */
export function onUnauthorized(handler: UnauthorizedHandler): () => void {
  unauthorizedHandlers.add(handler);
  return () => {
    unauthorizedHandlers.delete(handler);
  };
}

function notifyUnauthorized(): void {
  for (const handler of unauthorizedHandlers) {
    /*
     * One listener throwing must not stop the others from hearing that the
     * session ended — the ones that get skipped would be the ones that clear
     * cached user data. Reported rather than swallowed silently.
     */
    try {
      handler();
    } catch (error) {
      console.error('[api] unauthorized handler threw', error);
    }
  }
}

export const httpClient: HttpClient = new FetchHttpClient({
  basePath: env.apiBasePath,
  /*
   * 15s covers the slowest endpoint here — the feed's first uncached page does
   * a JOIN with a GROUP BY over follower counts. Long enough that a cold cache
   * is not a visible failure; short enough that a hung request does not leave a
   * spinner up indefinitely. Per-request overrides exist for the two calls that
   * genuinely differ: search wants ~5s, mutations disable retry entirely.
   */
  defaultTimeoutMs: 15_000,
  onUnauthorized: notifyUnauthorized,
  debug: env.isDev,
});
