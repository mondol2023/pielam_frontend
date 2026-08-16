import { z } from 'zod';

/**
 * Environment is parsed once, at module load, against a schema.
 *
 * A typo in a `.env` file should fail loudly on boot with the offending key
 * named, not silently produce `undefined` that surfaces three layers deep as a
 * request to `http://undefined/api/...`.
 */
const envSchema = z.object({
  /**
   * Prefix for every backend call. Empty means "same origin", which is what the
   * Vite proxy and any sane production reverse proxy give us — and the only
   * setup where the session cookie and CSRF token work without loosening the
   * backend's origin policy.
   */
  VITE_API_BASE_PATH: z
    .string()
    .default('')
    .refine((value) => value === '' || value.startsWith('/'), {
      message: 'must be empty or an absolute path beginning with "/"',
    })
    .refine((value) => !value.endsWith('/'), {
      message: 'must not end with a trailing slash',
    }),

  /** How often to re-poll the unread notification count. 0 disables polling. */
  VITE_NOTIFICATION_POLL_MS: z.coerce.number().int().min(0).default(60_000),
});

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  throw new Error(`Invalid frontend environment configuration:\n${details}`);
}

export const env = Object.freeze({
  apiBasePath: parsed.data.VITE_API_BASE_PATH,
  notificationPollMs: parsed.data.VITE_NOTIFICATION_POLL_MS,
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
});

export type Env = typeof env;
