import { isHttpError } from '../../lib/http';

/**
 * Extracts a user-facing message from a catalog request's failure.
 *
 * Mirrors `features/security/errorMessage.ts`: an `HttpError`'s
 * `userMessage` wins when present (it's already been through the schema and
 * status-code classification in `httpClient`), otherwise fall back to a
 * generic `Error#message`, otherwise the caller's own fallback copy.
 */
export function catalogErrorMessage(error: unknown, fallback: string): string {
  if (isHttpError(error)) {
    const message = error.userMessage;
    return message === '' ? fallback : message;
  }
  return error instanceof Error ? error.message : fallback;
}
