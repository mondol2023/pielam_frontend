import { isHttpError } from '../../lib/http';

/**
 * Every Security Center mutation fails with a *reason* worth showing — "Current
 * password is incorrect", "Invalid verification code" — not a generic retry
 * prompt. `HttpError.userMessage` already extracts that reason from the thrown
 * error's payload (see `api/schemas/security.ts`'s header comment on why the
 * 2xx-only `{success, message}` schemas never see it). Plain `error.message`
 * would show the transport's diagnostic string instead (`HTTP 400 on POST
 * ...`), which is meaningless on a form.
 */
export function securityErrorMessage(error: unknown, fallback: string): string {
  if (isHttpError(error)) {
    const message = error.userMessage;
    return message === '' ? fallback : message;
  }
  return error instanceof Error ? error.message : fallback;
}
