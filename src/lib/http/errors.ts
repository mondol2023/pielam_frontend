import type { HttpMethod } from './types';

/**
 * Every failure mode the transport can produce, as one discriminated union.
 *
 * Callers branch on `kind` rather than sniffing `error.message`, and the UI
 * reads `userMessage` — never `message`, which may contain a URL, a stack, or
 * a raw backend payload that should not reach a screen.
 */
export type HttpErrorKind =
  | 'network'
  | 'timeout'
  | 'aborted'
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'conflict'
  | 'invalid'
  | 'rate-limited'
  | 'server'
  | 'status'
  | 'schema';

export interface HttpErrorContext {
  readonly method: HttpMethod;
  readonly url: string;
  readonly cause?: unknown;
}

/**
 * Base of the transport error hierarchy.
 *
 * `retryable` and `userMessage` are ordinary members with safe defaults so a
 * new subclass only states what differs — adding a failure mode never means
 * editing a `switch` somewhere else.
 */
export class HttpError extends Error {
  readonly kind: HttpErrorKind;
  readonly method: HttpMethod;
  readonly url: string;

  constructor(kind: HttpErrorKind, message: string, context: HttpErrorContext) {
    super(message, context.cause === undefined ? undefined : { cause: context.cause });
    this.name = new.target.name;
    this.kind = kind;
    this.method = context.method;
    this.url = context.url;
  }

  /** Whether retrying the identical request could plausibly succeed. */
  get retryable(): boolean {
    return false;
  }

  /** Suggested wait before a retry, in ms; `null` means "use the backoff policy". */
  get retryAfterMs(): number | null {
    return null;
  }

  /** Safe to render. Never interpolates server text or the request URL. */
  get userMessage(): string {
    return 'Something went wrong. Please try again.';
  }
}

/** The request never produced a response: offline, DNS failure, TLS refusal. */
export class NetworkError extends HttpError {
  constructor(context: HttpErrorContext) {
    super('network', `Network request failed: ${context.method} ${context.url}`, context);
  }

  override get retryable(): boolean {
    return true;
  }

  override get userMessage(): string {
    return "Can't reach the server. Check your connection and try again.";
  }
}

/** Our own deadline elapsed — distinct from the user cancelling. */
export class TimeoutError extends HttpError {
  readonly timeoutMs: number;

  constructor(timeoutMs: number, context: HttpErrorContext) {
    super('timeout', `Request timed out after ${timeoutMs}ms: ${context.method} ${context.url}`, context);
    this.timeoutMs = timeoutMs;
  }

  override get retryable(): boolean {
    return true;
  }

  override get userMessage(): string {
    return 'That took too long. Please try again.';
  }
}

/**
 * The caller aborted. Never retried, never surfaced as an error toast — an
 * unmounted component or a superseded keystroke is not a failure.
 */
export class AbortedError extends HttpError {
  constructor(context: HttpErrorContext) {
    super('aborted', `Request aborted: ${context.method} ${context.url}`, context);
  }

  override get userMessage(): string {
    return '';
  }
}

/** A response arrived, but its shape did not match the contract we decode against. */
export class SchemaError extends HttpError {
  readonly issues: readonly string[];

  constructor(issues: readonly string[], context: HttpErrorContext) {
    super('schema', `Response did not match the expected shape: ${context.method} ${context.url}`, context);
    this.issues = issues;
  }

  override get userMessage(): string {
    return 'The server sent something unexpected. Please try again.';
  }
}

export interface HttpStatusContext extends HttpErrorContext {
  readonly status: number;
  readonly payload: unknown;
  readonly headers?: Headers;
}

/** Any non-2xx response. Subclassed below for the statuses worth branching on. */
export class HttpStatusError extends HttpError {
  readonly status: number;
  /** Parsed response body, if any. Untrusted — never rendered unescaped. */
  readonly payload: unknown;

  constructor(context: HttpStatusContext, kind: HttpErrorKind = 'status') {
    super(kind, `HTTP ${context.status} on ${context.method} ${context.url}`, context);
    this.status = context.status;
    this.payload = context.payload;
  }

  /** Per-field messages from a DRF/Django validation response, if present. */
  get fieldErrors(): Readonly<Record<string, string[]>> {
    return extractFieldErrors(this.payload);
  }
}

export class UnauthorizedError extends HttpStatusError {
  constructor(context: HttpStatusContext) {
    super(context, 'unauthorized');
  }

  override get userMessage(): string {
    return 'Please sign in to continue.';
  }
}

export class ForbiddenError extends HttpStatusError {
  constructor(context: HttpStatusContext) {
    super(context, 'forbidden');
  }

  override get userMessage(): string {
    return "You don't have access to that.";
  }
}

export class NotFoundError extends HttpStatusError {
  constructor(context: HttpStatusContext) {
    super(context, 'not-found');
  }

  override get userMessage(): string {
    return "That doesn't exist, or it was removed.";
  }
}

export class ConflictError extends HttpStatusError {
  constructor(context: HttpStatusContext) {
    super(context, 'conflict');
  }

  override get userMessage(): string {
    return 'That changed while you were working. Reload and try again.';
  }
}

/** 400/422 — the request was understood and rejected. Not retryable. */
export class InvalidRequestError extends HttpStatusError {
  constructor(context: HttpStatusContext) {
    super(context, 'invalid');
  }

  override get userMessage(): string {
    return extractDetailMessage(this.payload) ?? 'Please check the highlighted fields.';
  }
}

export class RateLimitError extends HttpStatusError {
  readonly #retryAfterMs: number | null;

  constructor(context: HttpStatusContext) {
    super(context, 'rate-limited');
    this.#retryAfterMs = parseRetryAfter(context.headers?.get('Retry-After'));
  }

  override get retryable(): boolean {
    return true;
  }

  override get retryAfterMs(): number | null {
    return this.#retryAfterMs;
  }

  override get userMessage(): string {
    return 'Too many requests. Give it a moment and try again.';
  }
}

export class ServerError extends HttpStatusError {
  constructor(context: HttpStatusContext) {
    super(context, 'server');
  }

  override get retryable(): boolean {
    // 501 means "we will never implement this"; retrying is pointless.
    return this.status !== 501;
  }

  override get userMessage(): string {
    return 'The server had a problem. Please try again in a moment.';
  }
}

/** Maps a status onto the narrowest error class that fits. */
export function statusErrorFor(context: HttpStatusContext): HttpStatusError {
  const { status } = context;
  if (status === 401) return new UnauthorizedError(context);
  if (status === 403) return new ForbiddenError(context);
  if (status === 404 || status === 410) return new NotFoundError(context);
  if (status === 409) return new ConflictError(context);
  if (status === 400 || status === 422) return new InvalidRequestError(context);
  if (status === 429) return new RateLimitError(context);
  if (status >= 500) return new ServerError(context);
  return new HttpStatusError(context);
}

export function isHttpError(error: unknown): error is HttpError {
  return error instanceof HttpError;
}

/** True for the one failure mode that should never reach an error UI. */
export function isAbort(error: unknown): boolean {
  if (error instanceof AbortedError) return true;
  return error instanceof DOMException && error.name === 'AbortError';
}

export function isUnauthorized(error: unknown): error is UnauthorizedError {
  return error instanceof UnauthorizedError;
}

/**
 * `Retry-After` is either delta-seconds or an HTTP date. Negative or unparsable
 * values fall back to the caller's own backoff rather than trusting the header.
 */
function parseRetryAfter(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined || raw.trim() === '') return null;

  const seconds = Number(raw);
  if (Number.isFinite(seconds)) return seconds > 0 ? seconds * 1000 : null;

  const date = Date.parse(raw);
  if (Number.isNaN(date)) return null;

  const delta = date - Date.now();
  return delta > 0 ? delta : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Django and DRF disagree about error envelopes, and this codebase's ad-hoc
 * JSON views add a third. Normalise all of them here, once.
 */
export function extractDetailMessage(payload: unknown): string | null {
  if (typeof payload === 'string') return payload.trim() === '' ? null : payload;
  if (!isRecord(payload)) return null;

  for (const key of ['detail', 'error', 'message'] as const) {
    const value = payload[key];
    if (typeof value === 'string' && value.trim() !== '') return value;
  }

  const nonField = payload['non_field_errors'];
  if (Array.isArray(nonField)) {
    const first = nonField.find((item): item is string => typeof item === 'string');
    if (first !== undefined) return first;
  }

  return null;
}

export function extractFieldErrors(payload: unknown): Readonly<Record<string, string[]>> {
  if (!isRecord(payload)) return {};

  const out: Record<string, string[]> = {};
  for (const [field, value] of Object.entries(payload)) {
    if (field === 'detail' || field === 'error' || field === 'message') continue;

    if (typeof value === 'string') {
      out[field] = [value];
    } else if (Array.isArray(value)) {
      const messages = value.filter((item): item is string => typeof item === 'string');
      if (messages.length > 0) out[field] = messages;
    }
  }
  return out;
}
