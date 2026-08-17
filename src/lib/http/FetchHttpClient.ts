import {
  AbortedError,
  NetworkError,
  SchemaError,
  UnauthorizedError,
  statusErrorFor,
  type HttpErrorContext,
} from './errors';
import { CookieCsrfTokenSource, type CsrfTokenSource } from './csrf';
import {
  authMiddleware,
  composeMiddleware,
  csrfMiddleware,
  dedupeMiddleware,
  loggingMiddleware,
  retryMiddleware,
  timeoutMiddleware,
} from './middleware';
import { buildUrl } from './query';
import { DEFAULT_RETRY_POLICY, resolveRetryPolicy } from './retry';
import {
  isSafeMethod,
  type HttpClient,
  type HttpMethod,
  type HttpRequest,
  type HttpResponse,
  type RequestSpec,
  type RetryPolicy,
} from './types';

/**
 * Paths Django redirects to when `login_required` rejects a request.
 *
 * `fetch` follows redirects transparently, so an expired session does not
 * surface as a 401 — it surfaces as a **200 containing the sign-in page's
 * HTML**. Left undetected, that HTML flows into a zod decoder and reports as a
 * schema error, which is both a confusing bug and a security-relevant one: the
 * app would keep behaving as though the user were signed in.
 */
const AUTH_REDIRECT_PATHS: readonly string[] = ['/customer/signin', '/customer/signup', '/accounts/login'];

export interface FetchHttpClientOptions {
  /** Prefix for every path. Empty (same origin) is the secure default. */
  readonly basePath?: string | undefined;
  readonly csrf?: CsrfTokenSource | undefined;
  readonly defaultTimeoutMs?: number | undefined;
  readonly defaultRetry?: RetryPolicy | undefined;
  /** Injected for tests; also the seam for a non-fetch transport. */
  readonly fetchImpl?: typeof fetch | undefined;
  /** Extra stages, applied outside the built-in ones. */
  readonly middlewares?: readonly import('./types').Middleware[] | undefined;
  readonly onUnauthorized?: (() => void) | undefined;
  readonly debug?: boolean | undefined;
}

export class FetchHttpClient implements HttpClient {
  readonly #basePath: string;
  readonly #defaultTimeoutMs: number;
  readonly #defaultRetry: RetryPolicy;
  readonly #fetch: typeof fetch;
  readonly #run: ReturnType<typeof composeMiddleware>;

  constructor(options: FetchHttpClientOptions = {}) {
    this.#basePath = options.basePath ?? '';
    this.#defaultTimeoutMs = options.defaultTimeoutMs ?? 15_000;
    this.#defaultRetry = options.defaultRetry ?? DEFAULT_RETRY_POLICY;
    // Bound to globalThis: an unbound `fetch` reference throws "Illegal invocation".
    this.#fetch = options.fetchImpl ?? globalThis.fetch.bind(globalThis);

    // Order is the design. Outermost sees the whole operation; innermost sees a
    // single network attempt:
    //   logging   – one line per logical request, retries included
    //   auth      – reacts once per operation, not once per attempt
    //   dedupe    – coalesces before any work is done
    //   retry     – re-runs everything below it
    //   timeout   – a fresh budget per attempt
    //   csrf      – a token read at the last moment, after any rotation
    this.#run = composeMiddleware([
      ...(options.middlewares ?? []),
      loggingMiddleware(options.debug ?? false),
      ...(options.onUnauthorized ? [authMiddleware(options.onUnauthorized)] : []),
      dedupeMiddleware(),
      retryMiddleware(),
      timeoutMiddleware(),
      csrfMiddleware(options.csrf ?? new CookieCsrfTokenSource()),
    ]);
  }

  async request<T>(spec: RequestSpec<T>): Promise<T> {
    const request = this.#build(spec);
    const response = await this.#run(request, (final) => this.#execute(final));
    return decode(spec.schema, response.data, { method: request.method, url: request.url });
  }

  get<T>(path: string, spec: Omit<RequestSpec<T>, 'path' | 'method'> = {}): Promise<T> {
    return this.request<T>({ ...spec, path, method: 'GET' });
  }

  post<T>(path: string, spec: Omit<RequestSpec<T>, 'path' | 'method'> = {}): Promise<T> {
    return this.request<T>({ ...spec, path, method: 'POST' });
  }

  patch<T>(path: string, spec: Omit<RequestSpec<T>, 'path' | 'method'> = {}): Promise<T> {
    return this.request<T>({ ...spec, path, method: 'PATCH' });
  }

  put<T>(path: string, spec: Omit<RequestSpec<T>, 'path' | 'method'> = {}): Promise<T> {
    return this.request<T>({ ...spec, path, method: 'PUT' });
  }

  delete<T>(path: string, spec: Omit<RequestSpec<T>, 'path' | 'method'> = {}): Promise<T> {
    return this.request<T>({ ...spec, path, method: 'DELETE' });
  }

  /** Normalises a caller's spec into the immutable request the pipeline sees. */
  #build<T>(spec: RequestSpec<T>): HttpRequest {
    const method: HttpMethod = spec.method ?? 'GET';
    const headers = new Headers({ Accept: 'application/json' });

    for (const [key, value] of Object.entries(spec.headers ?? {})) headers.set(key, value);

    // Django's `request.is_ajax()`-era views and several of this backend's own
    // handlers branch on this header to return JSON instead of a rendered page.
    headers.set('X-Requested-With', 'XMLHttpRequest');

    let body: BodyInit | null = null;
    if (spec.json !== undefined) {
      body = JSON.stringify(spec.json);
      headers.set('Content-Type', 'application/json');
    } else if (spec.form !== undefined) {
      const encoded = new URLSearchParams();
      for (const [key, value] of Object.entries(spec.form)) encoded.append(key, String(value));
      body = encoded.toString();
      headers.set('Content-Type', 'application/x-www-form-urlencoded');
    } else if (spec.formData !== undefined) {
      // No explicit Content-Type: the platform sets `multipart/form-data;
      // boundary=...` itself, and a fixed header here would omit the boundary
      // and make Django's multipart parser reject the body outright.
      body = spec.formData;
    }

    return {
      url: buildUrl(this.#basePath, spec.path, spec.query),
      method,
      headers,
      body,
      signal: spec.signal,
      timeoutMs: spec.timeoutMs ?? this.#defaultTimeoutMs,
      retry: resolveRetryPolicy(spec.retry, this.#defaultRetry),
      dedupe: spec.dedupe ?? isSafeMethod(method),
    };
  }

  /** The terminal stage: one network attempt, and the parsing of its result. */
  async #execute(request: HttpRequest): Promise<HttpResponse> {
    const context: HttpErrorContext = { method: request.method, url: request.url };

    let response: Response;
    try {
      response = await this.#fetch(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.body,
        signal: request.signal ?? null,
        // Send cookies to our own origin only. Explicit rather than relying on
        // the default, because the default has changed across spec revisions.
        credentials: 'same-origin',
        // Hard-fails any cross-origin request instead of attempting CORS. If a
        // bug ever built a URL from server-supplied data, the browser refuses
        // to send it rather than leaking a credentialed request off-origin.
        mode: 'same-origin',
        redirect: 'follow',
        referrerPolicy: 'strict-origin-when-cross-origin',
      });
    } catch (error) {
      if (isAbortLike(error)) throw new AbortedError({ ...context, cause: error });
      throw new NetworkError({ ...context, cause: error });
    }

    if (isLoginRedirect(response)) {
      throw new UnauthorizedError({
        ...context,
        status: 401,
        payload: { detail: 'Session expired' },
        headers: response.headers,
      });
    }

    const data = await parseBody(response, context);

    if (!response.ok) {
      throw statusErrorFor({
        ...context,
        status: response.status,
        payload: data,
        headers: response.headers,
      });
    }

    return { status: response.status, headers: response.headers, data };
  }
}

/**
 * Detects the "redirected to the sign-in page" case described above.
 *
 * Checks the final URL rather than the status, because by the time we see the
 * response the 302 has already been followed and its status replaced.
 */
function isLoginRedirect(response: Response): boolean {
  if (!response.redirected) return false;
  try {
    const path = new URL(response.url).pathname;
    return AUTH_REDIRECT_PATHS.some((prefix) => path.startsWith(prefix));
  } catch {
    return false;
  }
}

async function parseBody(response: Response, context: HttpErrorContext): Promise<unknown> {
  if (response.status === 204 || response.status === 205) return null;

  const contentType = response.headers.get('content-type') ?? '';
  const text = await response.text();
  if (text === '') return null;

  if (contentType.includes('application/json')) {
    try {
      return JSON.parse(text);
    } catch (error) {
      throw new SchemaError(['Response claimed to be JSON but could not be parsed'], {
        ...context,
        cause: error,
      });
    }
  }

  // Not JSON. Returned as text so an error path can still surface a status,
  // but never handed to a decoder as though it were structured data.
  return text;
}

/** `fetch` reports cancellation as a `DOMException`, not as our own error type. */
function isAbortLike(error: unknown): boolean {
  return error instanceof DOMException && (error.name === 'AbortError' || error.name === 'TimeoutError');
}

/**
 * The trust boundary.
 *
 * Everything past this line is typed as if it were correct, so this is the one
 * place that must actually check. A missing schema yields `unknown` rather than
 * a convenient cast — a caller wanting types has to say what they expect.
 */
function decode<T>(
  schema: RequestSpec<T>['schema'],
  data: unknown,
  context: HttpErrorContext,
): T {
  if (schema === undefined) return data as T;

  const result = schema.safeParse(data);
  if (result.success) return result.data;

  throw new SchemaError(describeIssues(result.error), { ...context, cause: result.error });
}

/** Pulls readable paths out of a zod-shaped error without importing zod. */
function describeIssues(error: unknown): string[] {
  if (typeof error !== 'object' || error === null) return ['Unknown validation error'];

  const issues = (error as { issues?: unknown }).issues;
  if (!Array.isArray(issues)) return ['Unknown validation error'];

  return issues.slice(0, 10).map((issue: unknown) => {
    if (typeof issue !== 'object' || issue === null) return 'Invalid value';
    const { path, message } = issue as { path?: unknown; message?: unknown };
    const location = Array.isArray(path) && path.length > 0 ? path.join('.') : '(root)';
    return `${location}: ${typeof message === 'string' ? message : 'invalid'}`;
  });
}
