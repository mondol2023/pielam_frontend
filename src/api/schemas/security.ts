import { z } from 'zod';

import { count, flag, imageUrl, isoTimestamp, lenientArray, looseString, safeUrl } from './common';

/**
 * Security Center — `engine/profile_views/security_views.py` and
 * `engine/profile_views/data_views.py`.
 *
 * None of these back the identity-overview data `identity_settings.html`
 * renders (badges, trust score, security alerts, connected services) —
 * `IdentitySettingsView` is a plain `render()`, not a JSON view. See
 * `features/security/IdentitySettingsPage.tsx`'s header comment for how the
 * page handles that gap. Every schema below instead backs one of the *action*
 * endpoints the template's "Quick Actions" card and "Security Controls" panel
 * link out to.
 *
 * All of these views read `request.POST.get(...)` and answer with
 * `{success: false, message: '...'}` on a 400/500 — but the transport
 * (`FetchHttpClient`) throws before a schema ever sees a non-2xx body, so the
 * `success`/`message` shape below only describes the *2xx* response. Failures
 * surface as a thrown `HttpStatusError`; `clients/security.ts`'s callers read
 * `.userMessage`, which extracts that same `message` field from the error
 * payload — see `extractDetailMessage` in `lib/http/errors.ts`.
 */

const actionResultSchema = z.object({
  success: flag,
  message: looseString,
});

export type ActionResult = z.infer<typeof actionResultSchema>;

/** `POST /engine/security/password/change/`. */
export const changePasswordResultSchema = actionResultSchema;
export type ChangePasswordResult = ActionResult;

/**
 * `GET /engine/security/2fa/setup/`.
 *
 * Issues a fresh TOTP secret on every call and stashes it in
 * `request.session['temp_2fa_secret']` — the very next `verify2fa` call is
 * checked against it. So this must only run when the user explicitly opens
 * the 2FA panel (a manual query, never a background prefetch); see
 * `useTwoFactor.ts`.
 */
export const twoFactorSetupSchema = z.object({
  success: flag,
  secret: looseString,
  /** A `data:image/png;base64,...` QR code. */
  qr_code: imageUrl,
  manual_entry: looseString,
});
export type TwoFactorSetup = z.infer<typeof twoFactorSetupSchema>;

/** `POST /engine/security/2fa/verify/`. */
export const verifyTwoFactorResultSchema = actionResultSchema;
export type VerifyTwoFactorResult = ActionResult;

/** `POST /engine/security/2fa/disable/`. */
export const disableTwoFactorResultSchema = actionResultSchema;
export type DisableTwoFactorResult = ActionResult;

/** One row of `GET /engine/security/sessions/`. */
export const sessionSchema = z.object({
  session_key: looseString,
  is_current: flag,
  expire_date: isoTimestamp,
  ip_address: looseString,
  user_agent: looseString,
});
export type Session = z.infer<typeof sessionSchema>;

export const sessionsListSchema = z.object({
  success: flag,
  sessions: lenientArray(sessionSchema),
  total: count,
});
export type SessionsList = z.infer<typeof sessionsListSchema>;

/**
 * `POST /engine/security/sessions/terminate/`.
 *
 * The route this backs has no `<session_key>` segment — see `endpoints.ts`'s
 * comment on `terminateSession`. Every call fails at Django's own dispatch
 * step (a missing positional argument) before `TerminateSessionView`'s body
 * ever runs, regardless of what the request sends. Wired up anyway so the UI
 * is ready the day the route is fixed server-side; until then this action
 * reliably 500s and surfaces the transport's generic server-error toast.
 */
export const terminateSessionResultSchema = actionResultSchema;
export type TerminateSessionResult = ActionResult;

/** `POST /engine/security/jwt/regenerate/`. */
export const regenerateJwtResultSchema = actionResultSchema;
export type RegenerateJwtResult = ActionResult;

/** `POST /engine/account/deactivate/` and `POST /engine/account/delete/`. */
export const accountActionResultSchema = z.object({
  success: flag,
  message: looseString,
  redirect_url: safeUrl,
});
export type AccountActionResult = z.infer<typeof accountActionResultSchema>;
