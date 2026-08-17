export type HttpMethod = 'GET' | 'HEAD' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * Methods RFC 9110 defines as safe. They carry no CSRF token (there is nothing
 * to forge) and are the only ones eligible for automatic retry or dedupe.
 */
export const SAFE_METHODS: ReadonlySet<HttpMethod> = new Set<HttpMethod>(['GET', 'HEAD']);

export function isSafeMethod(method: HttpMethod): boolean {
  return SAFE_METHODS.has(method);
}

export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Readonly<Record<string, QueryValue | readonly QueryValue[]>>;

/**
 * Minimal structural contract a response decoder must satisfy.
 *
 * Deliberately not `z.ZodType`: the transport should not depend on zod. Zod
 * schemas satisfy this shape as-is, and so would a hand-written guard or a
 * different validator, which is the point.
 */
export interface Decoder<T> {
  safeParse(input: unknown): { success: true; data: T } | { success: false; error: unknown };
}

/**
 * What a caller asks for. Everything optional has a secure default.
 *
 * Every optional field spells out `| undefined` rather than relying on `?`
 * alone. Under `exactOptionalPropertyTypes` those mean different things — `?`
 * alone forbids passing the value `undefined` explicitly — and callers here
 * routinely forward an optional they received (`signal: options.signal`) rather
 * than conditionally building the object around it.
 */
export interface RequestSpec<T> {
  readonly path: string;
  readonly method?: HttpMethod | undefined;
  readonly query?: QueryParams | undefined;
  /** Serialized as JSON with the matching content-type. */
  readonly json?: unknown;
  /** Sent as `application/x-www-form-urlencoded` — what Django's own views expect. */
  readonly form?: Readonly<Record<string, string | number | boolean>> | undefined;
  /**
   * Sent as `multipart/form-data` — the only encoding that carries a file.
   * Every catalog create/edit view (`enctype="multipart/form-data"` in the
   * Django templates) reads images through `request.FILES`, which is never
   * populated by a JSON or urlencoded body. The browser sets the
   * `Content-Type` boundary itself; nothing here must override it.
   */
  readonly formData?: FormData | undefined;
  readonly headers?: Readonly<Record<string, string>> | undefined;
  /** Validates the parsed body. Omitting it yields `unknown`, on purpose. */
  readonly schema?: Decoder<T> | undefined;
  readonly signal?: AbortSignal | undefined;
  /** Per-request deadline. Defaults to the client's. `0` disables. */
  readonly timeoutMs?: number | undefined;
  /** `false` disables retry; a partial policy overrides individual fields. */
  readonly retry?: false | Partial<RetryPolicy> | undefined;
  /** Coalesce with identical in-flight requests. Defaults to true for safe methods. */
  readonly dedupe?: boolean | undefined;
}

export interface RetryPolicy {
  /** Total attempts including the first. `1` means no retry. */
  readonly maxAttempts: number;
  readonly baseDelayMs: number;
  readonly maxDelayMs: number;
  /** Full jitter. Off only in tests, where deterministic delays are easier to assert. */
  readonly jitter: boolean;
}

/** A request as it travels the middleware pipeline: fully resolved, immutable. */
export interface HttpRequest {
  readonly url: string;
  readonly method: HttpMethod;
  readonly headers: Headers;
  readonly body: BodyInit | null;
  readonly signal: AbortSignal | undefined;
  readonly timeoutMs: number;
  readonly retry: RetryPolicy | null;
  readonly dedupe: boolean;
}

export interface HttpResponse {
  readonly status: number;
  readonly headers: Headers;
  /** Parsed body: JSON object/array, string for text, `null` for 204. */
  readonly data: unknown;
}

/**
 * A pipeline stage. Calling `next` with a (possibly modified) request delegates
 * outward-in; not calling it short-circuits.
 *
 * This is the open/closed seam of the transport: CSRF, timeout, retry, dedupe
 * and logging are all stages, and a new cross-cutting concern is a new stage
 * rather than another branch inside the client.
 */
export type Middleware = (
  request: HttpRequest,
  next: (request: HttpRequest) => Promise<HttpResponse>,
) => Promise<HttpResponse>;

/**
 * What features depend on. Features are typed against this interface, never
 * against the fetch-backed implementation, so tests inject a stub and a future
 * transport swap touches one file.
 */
export interface HttpClient {
  request<T>(spec: RequestSpec<T>): Promise<T>;
  get<T>(path: string, spec?: Omit<RequestSpec<T>, 'path' | 'method'>): Promise<T>;
  post<T>(path: string, spec?: Omit<RequestSpec<T>, 'path' | 'method'>): Promise<T>;
  patch<T>(path: string, spec?: Omit<RequestSpec<T>, 'path' | 'method'>): Promise<T>;
  put<T>(path: string, spec?: Omit<RequestSpec<T>, 'path' | 'method'>): Promise<T>;
  delete<T>(path: string, spec?: Omit<RequestSpec<T>, 'path' | 'method'>): Promise<T>;
}
