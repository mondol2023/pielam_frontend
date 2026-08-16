import { endpoints } from '../endpoints';
import { httpClient } from '../httpClient';
import {
  accountActionResultSchema,
  changePasswordResultSchema,
  disableTwoFactorResultSchema,
  regenerateJwtResultSchema,
  sessionsListSchema,
  terminateSessionResultSchema,
  twoFactorSetupSchema,
  verifyTwoFactorResultSchema,
  type AccountActionResult,
  type ChangePasswordResult,
  type DisableTwoFactorResult,
  type RegenerateJwtResult,
  type SessionsList,
  type TerminateSessionResult,
  type TwoFactorSetup,
  type VerifyTwoFactorResult,
} from '../schemas/security';
import type { HttpClient } from '../../lib/http';

/**
 * Security Center actions. See `schemas/security.ts`'s header comment for the
 * shape these share and why failures are read off the thrown error rather
 * than a `success: false` body.
 *
 * Every mutation here disables retry: a retried `changePassword` after a
 * timeout could double-submit against an already-changed password, and a
 * retried `verifyTwoFactor`/`terminateSession` is either a no-op replay or, at
 * worst, burns the single attempt a code/session gets.
 */

export interface RequestOptions {
  readonly signal?: AbortSignal | undefined;
}

export interface ChangePasswordInput {
  readonly currentPassword: string;
  readonly newPassword: string;
  readonly confirmPassword: string;
}

export interface AccountActionInput {
  readonly password: string;
  readonly reason?: string | undefined;
}

export interface SecurityClient {
  changePassword(input: ChangePasswordInput, options?: RequestOptions): Promise<ChangePasswordResult>;
  /** `GET /engine/security/2fa/setup/` — see `twoFactorSetupSchema`'s header comment before calling this eagerly. */
  startTwoFactorSetup(options?: RequestOptions): Promise<TwoFactorSetup>;
  verifyTwoFactor(code: string, options?: RequestOptions): Promise<VerifyTwoFactorResult>;
  disableTwoFactor(password: string, options?: RequestOptions): Promise<DisableTwoFactorResult>;
  fetchSessions(options?: RequestOptions): Promise<SessionsList>;
  terminateSession(sessionKey: string, options?: RequestOptions): Promise<TerminateSessionResult>;
  regenerateJwtKeys(password: string, options?: RequestOptions): Promise<RegenerateJwtResult>;
  deactivateAccount(input: AccountActionInput, options?: RequestOptions): Promise<AccountActionResult>;
  deleteAccount(input: AccountActionInput, options?: RequestOptions): Promise<AccountActionResult>;
}

export function createSecurityClient(http: HttpClient): SecurityClient {
  return {
    async changePassword({ currentPassword, newPassword, confirmPassword }, options = {}) {
      return http.post(endpoints.changePassword, {
        form: {
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        },
        schema: changePasswordResultSchema,
        signal: options.signal,
        retry: false,
      });
    },

    async startTwoFactorSetup(options = {}) {
      return http.get(endpoints.setup2fa, {
        schema: twoFactorSetupSchema,
        signal: options.signal,
        retry: false,
        // Each call mints a new server-side secret; coalescing with an
        // in-flight duplicate would be fine, but caching one across separate
        // "Enable 2FA" clicks would show a QR code the session has moved on from.
        dedupe: false,
      });
    },

    async verifyTwoFactor(code, options = {}) {
      return http.post(endpoints.verify2fa, {
        form: { code },
        schema: verifyTwoFactorResultSchema,
        signal: options.signal,
        retry: false,
      });
    },

    async disableTwoFactor(password, options = {}) {
      return http.post(endpoints.disable2fa, {
        form: { password },
        schema: disableTwoFactorResultSchema,
        signal: options.signal,
        retry: false,
      });
    },

    async fetchSessions(options = {}) {
      return http.get(endpoints.sessions, {
        schema: sessionsListSchema,
        signal: options.signal,
      });
    },

    async terminateSession(sessionKey, options = {}) {
      return http.post(endpoints.terminateSession, {
        form: { session_key: sessionKey },
        schema: terminateSessionResultSchema,
        signal: options.signal,
        retry: false,
      });
    },

    async regenerateJwtKeys(password, options = {}) {
      return http.post(endpoints.regenerateJwt, {
        form: { password },
        schema: regenerateJwtResultSchema,
        signal: options.signal,
        retry: false,
      });
    },

    async deactivateAccount({ password, reason }, options = {}) {
      return http.post(endpoints.deactivateAccount, {
        form: reason === undefined ? { password } : { password, reason },
        schema: accountActionResultSchema,
        signal: options.signal,
        retry: false,
      });
    },

    async deleteAccount({ password, reason }, options = {}) {
      return http.post(endpoints.deleteAccount, {
        form:
          reason === undefined
            ? { password, confirmation: 'DELETE' }
            : { password, confirmation: 'DELETE', reason },
        schema: accountActionResultSchema,
        signal: options.signal,
        retry: false,
      });
    },
  };
}

export const securityClient = createSecurityClient(httpClient);
