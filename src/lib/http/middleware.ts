import { CSRF_HEADER_NAME, isSameOrigin, type CsrfTokenSource } from './csrf';
import { HttpError, TimeoutError, isUnauthorized } from './errors';
import { RequestDeduper } from './RequestDeduper';
import { computeBackoffDelay, sleep } from './retry';
import { isSafeMethod, type HttpRequest, type HttpResponse, type Middleware } from './types';

/**
 * Builds the request pipeline: each middleware wraps the next, the last one
 * wraps `terminal`.
 *
 * Note there is no "next() called twice" guard here, unlike Koa. Dispatch is a
 * pure function of `(index, request)` with no shared cursor, which makes the
 * chain re-entrant — and re-entrancy is precisely what lets the retry stage
 * invoke everything downstream of it more than once.
 */
export function composeMiddleware(
  middlewares: readonly Middleware[],
): (request: HttpRequest, terminal: (request: HttpRequest) => Promise<HttpResponse>) => Promise<HttpResponse> {
  return (request, terminal) => {
    const dispatch = (index: number, current: HttpRequest): Promise<HttpResponse> => {
      const middleware = middlewares[index];
      if (middleware === undefined) return terminal(current);
      return middleware(current, (next) => dispatch(index + 1, next));
    };
    return dispatch(0, request);
  };
}

/**
 * Attaches the CSRF token to unsafe, same-origin requests.
 *
 * Both conditions matter. Safe methods have nothing to forge, so sending the
 * token only widens its exposure; and a cross-origin request must never carry
 * it, since that would hand the value to whoever owns the other host.
 */
export function csrfMiddleware(source: CsrfTokenSource): Middleware {
  return (request, next) => {
    if (isSafeMethod(request.method)) return next(request);
    if (!isSameOrigin(request.url)) return next(request);

    const token = source.read();
    if (token === null) return next(request);

    const headers = new Headers(request.headers);
    headers.set(CSRF_HEADER_NAME, token);
    return next({ ...request, headers });
  };
}

/**
 * Enforces a per-attempt deadline.
 *
 * Sits *inside* the retry stage so each attempt gets a full budget rather than
 * the three of them sharing one. Translates its own abort back into a
 * `TimeoutError`, so a timeout is never mistaken for the user navigating away.
 */
export function timeoutMiddleware(): Middleware {
  return async (request, next) => {
    if (request.timeoutMs <= 0) return next(request);

    const controller = new AbortController();
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort(new DOMException('Request timed out', 'TimeoutError'));
    }, request.timeoutMs);

    const unlink = forwardAbort(request.signal, controller);

    try {
      return await next({ ...request, signal: controller.signal });
    } catch (error) {
      if (timedOut) {
        throw new TimeoutError(request.timeoutMs, {
          method: request.method,
          url: request.url,
          cause: error,
        });
      }
      throw error;
    } finally {
      clearTimeout(timer);
      unlink();
    }
  };
}

/**
 * Retries transient failures with jittered exponential backoff.
 *
 * Restricted to safe methods on purpose. A `POST /wishlist/toggle/<id>/` that
 * times out may well have been applied server-side; replaying it would flip the
 * state back. Without idempotency keys on the backend, silently retrying an
 * unsafe method trades a visible error for invisible data corruption.
 */
export function retryMiddleware(random: () => number = Math.random): Middleware {
  return async (request, next) => {
    const policy = request.retry;
    if (policy === null || policy.maxAttempts <= 1) return next(request);
    if (!isSafeMethod(request.method)) return next(request);

    let attempt = 1;
    for (;;) {
      try {
        return await next(request);
      } catch (error) {
        const isLastAttempt = attempt >= policy.maxAttempts;
        const retryable = error instanceof HttpError && error.retryable;
        if (isLastAttempt || !retryable || request.signal?.aborted === true) throw error;

        // A server that told us when to come back knows better than our curve,
        // but it does not get to hold the tab open indefinitely.
        const serverHint = (error as HttpError).retryAfterMs;
        const delay = Math.min(
          serverHint ?? computeBackoffDelay(attempt, policy, random),
          policy.maxDelayMs,
        );

        await sleep(delay, request.signal);
        attempt += 1;
      }
    }
  };
}

/**
 * Coalesces concurrent identical safe requests.
 *
 * Method and URL fully identify a safe request here: safe methods carry no
 * body, and every request in this app sends the same headers apart from the
 * CSRF token, which safe methods do not get.
 */
export function dedupeMiddleware(
  deduper: RequestDeduper<HttpResponse> = new RequestDeduper<HttpResponse>(),
): Middleware {
  return (request, next) => {
    if (!request.dedupe || !isSafeMethod(request.method)) return next(request);

    return deduper.run(
      `${request.method} ${request.url}`,
      (signal) => next({ ...request, signal }),
      request.signal,
    );
  };
}

/**
 * Fires a callback the first time a request comes back unauthenticated.
 *
 * Kept as a stage rather than a branch inside the client so the session-expiry
 * reaction (clear cached user, redirect to sign-in) lives with the auth feature
 * that owns it, not with the transport.
 */
export function authMiddleware(onUnauthorized: () => void): Middleware {
  return async (request, next) => {
    try {
      return await next(request);
    } catch (error) {
      if (isUnauthorized(error)) onUnauthorized();
      throw error;
    }
  };
}

/**
 * Dev-only request log.
 *
 * Logs method, path and duration — never headers or bodies. A console line
 * containing a CSRF token or a session identifier outlives the request in the
 * devtools buffer and in any screen recording of it.
 */
export function loggingMiddleware(enabled: boolean, log: typeof console.debug = console.debug): Middleware {
  return async (request, next) => {
    if (!enabled) return next(request);

    const startedAt = performance.now();
    try {
      const response = await next(request);
      log(`[http] ${request.method} ${stripQuery(request.url)} → ${response.status} (${elapsed(startedAt)})`);
      return response;
    } catch (error) {
      const kind = error instanceof HttpError ? error.kind : 'unknown';
      log(`[http] ${request.method} ${stripQuery(request.url)} → ${kind} (${elapsed(startedAt)})`);
      throw error;
    }
  };
}

function elapsed(startedAt: number): string {
  return `${Math.round(performance.now() - startedAt)}ms`;
}

/** Query strings carry search terms and cursors; keep them out of the log. */
function stripQuery(url: string): string {
  const index = url.indexOf('?');
  return index === -1 ? url : url.slice(0, index);
}

/** Propagates an upstream abort onto a derived controller, cleaning up after itself. */
function forwardAbort(source: AbortSignal | undefined, target: AbortController): () => void {
  if (source === undefined) return () => undefined;

  if (source.aborted) {
    target.abort(source.reason);
    return () => undefined;
  }

  const onAbort = (): void => target.abort(source.reason);
  source.addEventListener('abort', onAbort, { once: true });
  return () => source.removeEventListener('abort', onAbort);
}
