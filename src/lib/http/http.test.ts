import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { CookieCsrfTokenSource, StaticCsrfTokenSource, readCookie } from './csrf';
import {
  AbortedError,
  InvalidRequestError,
  NetworkError,
  RateLimitError,
  SchemaError,
  ServerError,
  UnauthorizedError,
} from './errors';
import { FetchHttpClient } from './FetchHttpClient';
import { buildQueryString, buildUrl } from './query';
import { RequestDeduper } from './RequestDeduper';
import { computeBackoffDelay } from './retry';
import type { RetryPolicy } from './types';

/**
 * A minimal stand-in for `Response`, covering exactly the surface the client
 * touches. Constructing real `Response` objects would couple these tests to
 * whichever fetch implementation the runtime happens to expose.
 */
interface FakeResponseInit {
  status?: number;
  body?: unknown;
  contentType?: string;
  redirectedTo?: string;
}

function fakeResponse(init: FakeResponseInit = {}): Response {
  const status = init.status ?? 200;
  const contentType = init.contentType ?? 'application/json';
  const body = typeof init.body === 'string' ? init.body : JSON.stringify(init.body ?? {});

  return {
    status,
    ok: status >= 200 && status < 300,
    redirected: init.redirectedTo !== undefined,
    url: init.redirectedTo ?? 'http://localhost/api/thing/',
    headers: new Headers({ 'content-type': contentType }),
    text: () => Promise.resolve(body),
  } as unknown as Response;
}

interface Recorded {
  url: string;
  init: RequestInit;
}

/**
 * Marks a rejected fetch. An explicit sentinel rather than an `instanceof Error`
 * check, because jsdom's `DOMException` — the very thing an abort test needs to
 * throw — does not satisfy that check, and the helper would silently treat it as
 * a response instead.
 */
interface Rejection {
  readonly rejectWith: unknown;
}

function rejects(error: unknown): Rejection {
  return { rejectWith: error };
}

function recordingFetch(
  responder: (call: number) => Response | Rejection,
): { fetchImpl: typeof fetch; calls: Recorded[] } {
  const calls: Recorded[] = [];
  const fetchImpl = ((url: string, init: RequestInit) => {
    calls.push({ url, init });
    const result = responder(calls.length);
    return 'rejectWith' in result ? Promise.reject(result.rejectWith) : Promise.resolve(result);
  }) as unknown as typeof fetch;

  return { fetchImpl, calls };
}

const NO_RETRY: RetryPolicy = { maxAttempts: 1, baseDelayMs: 0, maxDelayMs: 0, jitter: false };
const FAST_RETRY: RetryPolicy = { maxAttempts: 3, baseDelayMs: 1, maxDelayMs: 2, jitter: false };

function clientWith(fetchImpl: typeof fetch, retry: RetryPolicy = NO_RETRY): FetchHttpClient {
  return new FetchHttpClient({
    fetchImpl,
    defaultRetry: retry,
    csrf: new StaticCsrfTokenSource('a'.repeat(64)),
  });
}

describe('query building', () => {
  it('percent-encodes values and drops nullish ones', () => {
    expect(buildQueryString({ q: 'a&b=c', page: 2, missing: null, absent: undefined })).toBe(
      '?q=a%26b%3Dc&page=2',
    );
  });

  it('repeats a key for array values', () => {
    expect(buildQueryString({ tag: ['a', 'b'] })).toBe('?tag=a&tag=b');
  });

  it('refuses absolute URLs, which could only come from untrusted data', () => {
    expect(() => buildUrl('', 'https://evil.example/steal')).toThrow(TypeError);
    expect(() => buildUrl('', '//evil.example/steal')).toThrow(TypeError);
  });

  it('normalises a missing leading slash', () => {
    expect(buildUrl('/api', 'feed/', { cursor: 'x' })).toBe('/api/feed/?cursor=x');
  });
});

describe('CSRF', () => {
  it('reads an exact cookie name, not a suffix match', () => {
    const jar = 'other=1; xcsrftoken=wrong; csrftoken=right; another=2';
    expect(readCookie('csrftoken', jar)).toBe('right');
  });

  it('rejects a cookie value that is not shaped like a Django token', () => {
    document.cookie = 'csrftoken=<script>';
    expect(new CookieCsrfTokenSource().read()).toBeNull();
  });

  it('sends the token on unsafe methods only', async () => {
    const { fetchImpl, calls } = recordingFetch(() => fakeResponse({ body: { ok: true } }));
    const client = clientWith(fetchImpl);

    await client.get('/thing/');
    await client.post('/thing/', { json: { a: 1 } });

    const headersOf = (index: number): Headers => calls[index]?.init.headers as Headers;
    expect(headersOf(0).get('X-CSRFToken')).toBeNull();
    expect(headersOf(1).get('X-CSRFToken')).toBe('a'.repeat(64));
  });

  it('never sends credentials cross-origin', async () => {
    const { fetchImpl, calls } = recordingFetch(() => fakeResponse());
    await clientWith(fetchImpl).get('/thing/');

    expect(calls[0]?.init.credentials).toBe('same-origin');
    expect(calls[0]?.init.mode).toBe('same-origin');
  });
});

describe('error mapping', () => {
  const cases = [
    { status: 400, type: InvalidRequestError },
    { status: 401, type: UnauthorizedError },
    { status: 429, type: RateLimitError },
    { status: 503, type: ServerError },
  ] as const;

  for (const { status, type } of cases) {
    it(`maps ${status} to ${type.name}`, async () => {
      const { fetchImpl } = recordingFetch(() => fakeResponse({ status, body: { detail: 'nope' } }));
      await expect(clientWith(fetchImpl).get('/thing/')).rejects.toBeInstanceOf(type);
    });
  }

  it('treats a redirect to the sign-in page as unauthorized, not as a 200', async () => {
    const { fetchImpl } = recordingFetch(() =>
      fakeResponse({
        body: '<html>sign in</html>',
        contentType: 'text/html',
        redirectedTo: 'http://localhost/customer/signin/?next=/engine/feed/',
      }),
    );

    await expect(clientWith(fetchImpl).get('/engine/feed/')).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('surfaces field errors from a Django validation response', async () => {
    const { fetchImpl } = recordingFetch(() =>
      fakeResponse({ status: 400, body: { email: ['Already taken.'], detail: 'Invalid' } }),
    );

    await expect(clientWith(fetchImpl).post('/signup/')).rejects.toMatchObject({
      fieldErrors: { email: ['Already taken.'] },
      userMessage: 'Invalid',
    });
  });

  it('reports a failed fetch as a network error, and an abort as an abort', async () => {
    const { fetchImpl: failing } = recordingFetch(() => rejects(new TypeError('Failed to fetch')));
    await expect(clientWith(failing).get('/thing/')).rejects.toBeInstanceOf(NetworkError);

    const { fetchImpl: aborting } = recordingFetch(() =>
      rejects(new DOMException('aborted', 'AbortError')),
    );
    await expect(clientWith(aborting).get('/thing/')).rejects.toBeInstanceOf(AbortedError);
  });

  it('never leaks server text into the user-facing message for a 500', async () => {
    const { fetchImpl } = recordingFetch(() =>
      fakeResponse({ status: 500, body: { detail: 'psycopg2.OperationalError at /engine/feed/' } }),
    );

    await expect(clientWith(fetchImpl).get('/thing/')).rejects.toMatchObject({
      userMessage: 'The server had a problem. Please try again in a moment.',
    });
  });
});

describe('schema validation', () => {
  const schema = z.object({ id: z.string(), count: z.number() });

  it('returns parsed data on a match', async () => {
    const { fetchImpl } = recordingFetch(() => fakeResponse({ body: { id: 'x', count: 2, extra: 1 } }));
    await expect(clientWith(fetchImpl).get('/thing/', { schema })).resolves.toEqual({
      id: 'x',
      count: 2,
    });
  });

  it('rejects a mismatched payload instead of letting it into the UI', async () => {
    const { fetchImpl } = recordingFetch(() => fakeResponse({ body: { id: 5 } }));
    const error = await clientWith(fetchImpl)
      .get('/thing/', { schema })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(SchemaError);
    expect((error as SchemaError).issues.join(' ')).toContain('id');
  });

  it('rejects an HTML body where JSON was expected', async () => {
    const { fetchImpl } = recordingFetch(() =>
      fakeResponse({ body: '<!doctype html>', contentType: 'text/html' }),
    );

    await expect(clientWith(fetchImpl).get('/thing/', { schema })).rejects.toBeInstanceOf(SchemaError);
  });
});

describe('retry', () => {
  it('grows the delay exponentially and caps it', () => {
    const policy: RetryPolicy = { maxAttempts: 5, baseDelayMs: 100, maxDelayMs: 500, jitter: false };
    expect(computeBackoffDelay(1, policy)).toBe(100);
    expect(computeBackoffDelay(2, policy)).toBe(200);
    expect(computeBackoffDelay(3, policy)).toBe(400);
    expect(computeBackoffDelay(4, policy)).toBe(500);
  });

  it('spreads jittered delays across the window rather than synchronising clients', () => {
    const policy: RetryPolicy = { maxAttempts: 5, baseDelayMs: 100, maxDelayMs: 5_000, jitter: true };
    expect(computeBackoffDelay(3, policy, () => 0)).toBe(0);
    expect(computeBackoffDelay(3, policy, () => 0.5)).toBe(200);
    expect(computeBackoffDelay(3, policy, () => 0.999)).toBeLessThan(400);
  });

  it('retries a failed GET and succeeds on a later attempt', async () => {
    const { fetchImpl, calls } = recordingFetch((call) =>
      call < 3 ? fakeResponse({ status: 503 }) : fakeResponse({ body: { ok: true } }),
    );

    await expect(clientWith(fetchImpl, FAST_RETRY).get('/thing/')).resolves.toEqual({ ok: true });
    expect(calls).toHaveLength(3);
  });

  it('never replays a POST, which the server may already have applied', async () => {
    const { fetchImpl, calls } = recordingFetch(() => fakeResponse({ status: 503 }));

    await expect(clientWith(fetchImpl, FAST_RETRY).post('/wishlist/toggle/1/')).rejects.toBeInstanceOf(
      ServerError,
    );
    expect(calls).toHaveLength(1);
  });

  it('gives up on a non-retryable status without a second attempt', async () => {
    const { fetchImpl, calls } = recordingFetch(() => fakeResponse({ status: 404 }));

    await expect(clientWith(fetchImpl, FAST_RETRY).get('/thing/')).rejects.toThrow();
    expect(calls).toHaveLength(1);
  });
});

describe('deduplication', () => {
  it('collapses concurrent identical GETs into one network call', async () => {
    const { fetchImpl, calls } = recordingFetch(() => fakeResponse({ body: { n: 1 } }));
    const client = clientWith(fetchImpl);

    const [a, b] = await Promise.all([client.get('/count/'), client.get('/count/')]);

    expect(calls).toHaveLength(1);
    expect(a).toEqual(b);
  });

  it('does not collapse requests that differ by query string', async () => {
    const { fetchImpl, calls } = recordingFetch(() => fakeResponse());
    const client = clientWith(fetchImpl);

    await Promise.all([
      client.get('/feed/', { query: { cursor: 'a' } }),
      client.get('/feed/', { query: { cursor: 'b' } }),
    ]);

    expect(calls).toHaveLength(2);
  });

  it('starts a fresh request once the previous one has settled', async () => {
    const { fetchImpl, calls } = recordingFetch(() => fakeResponse());
    const client = clientWith(fetchImpl);

    await client.get('/count/');
    await client.get('/count/');

    expect(calls).toHaveLength(2);
  });

  it('one participant aborting does not cancel the request others are waiting on', async () => {
    const deduper = new RequestDeduper<string>();
    const controller = new AbortController();
    const operation = vi.fn(
      (signal: AbortSignal) =>
        new Promise<string>((resolve, reject) => {
          signal.addEventListener('abort', () => reject(new Error('shared request was cancelled')));
          setTimeout(() => resolve('done'), 5);
        }),
    );

    const abandoned = deduper.run('k', operation, controller.signal);
    const patient = deduper.run('k', operation);

    controller.abort(new DOMException('gone', 'AbortError'));

    await expect(abandoned).rejects.toThrow();
    await expect(patient).resolves.toBe('done');
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it('aborts the shared request once every participant has withdrawn', async () => {
    const deduper = new RequestDeduper<string>();
    const first = new AbortController();
    const second = new AbortController();
    let sharedSignal: AbortSignal | undefined;

    const pending = [
      deduper.run('k', (signal) => {
        sharedSignal = signal;
        return new Promise<string>(() => undefined);
      }, first.signal),
      deduper.run('k', () => new Promise<string>(() => undefined), second.signal),
    ].map((promise) => promise.catch(() => 'cancelled'));

    first.abort(new DOMException('gone', 'AbortError'));
    expect(sharedSignal?.aborted).toBe(false);

    second.abort(new DOMException('gone', 'AbortError'));
    expect(sharedSignal?.aborted).toBe(true);

    await expect(Promise.all(pending)).resolves.toEqual(['cancelled', 'cancelled']);
  });
});
