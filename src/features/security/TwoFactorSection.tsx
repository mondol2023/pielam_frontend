import { useState } from 'react';
import type { FormEvent } from 'react';

import { Icon } from '../../components/icons';

import { useTwoFactor } from './useTwoFactor';

const fieldClass =
  'w-full rounded-lg border border-border bg-surface px-[var(--spacing-sm)] py-[var(--spacing-xs)] text-sm text-ink outline-none focus:border-brand';

/**
 * `GET .../2fa/setup/` → `POST .../2fa/verify/` → `POST .../2fa/disable/` —
 * see `useTwoFactor.ts`'s header comment for why `phase` is local UI state,
 * not fetched truth.
 */
export function TwoFactorSection() {
  const { phase, setup, isStarting, isVerifying, isDisabling, startSetup, cancelSetup, verify, disable } =
    useTwoFactor();
  const [code, setCode] = useState('');
  const [disablePassword, setDisablePassword] = useState('');

  function handleVerify(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmed = code.trim();
    if (trimmed === '' || isVerifying) return;
    verify(trimmed);
  }

  function handleDisable(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (disablePassword === '' || isDisabling) return;
    disable(disablePassword);
  }

  return (
    <div className="flex max-w-[420px] flex-col gap-[var(--spacing-md)]">
      <div>
        <h2 className="m-0 text-lg font-bold text-ink">Two-factor authentication</h2>
        <p className="m-0 mt-1 text-sm text-ink-sub">
          Add a six-digit code from an authenticator app to your sign-in.
        </p>
      </div>

      {phase === 'idle' && (
        <button
          type="button"
          onClick={startSetup}
          disabled={isStarting}
          className="inline-flex w-fit items-center gap-[var(--spacing-xs)] rounded-full bg-brand px-[var(--spacing-lg)] py-[var(--spacing-sm)] text-sm font-semibold text-white disabled:opacity-45"
        >
          {isStarting && <Icon name="spinner" spin size="0.9rem" />}
          {isStarting ? 'Starting…' : 'Enable two-factor authentication'}
        </button>
      )}

      {phase === 'setup' && setup !== undefined && (
        <div className="flex flex-col gap-[var(--spacing-md)] rounded-xl border border-border bg-surface p-[var(--spacing-lg)]">
          <p className="m-0 text-sm text-ink-sub">
            Scan this code with your authenticator app, or enter the key manually.
          </p>

          {setup.qr_code !== null ? (
            <img
              src={setup.qr_code}
              alt="Two-factor setup QR code"
              className="mx-auto h-[180px] w-[180px] rounded-lg border border-border bg-white"
            />
          ) : (
            <p className="m-0 text-center text-xs text-ink-muted">
              QR code unavailable — use the manual key below instead.
            </p>
          )}

          <div className="break-all rounded-lg bg-surface-sunken px-[var(--spacing-sm)] py-[var(--spacing-xs)] text-center font-mono text-sm text-ink">
            {setup.manual_entry}
          </div>

          <form onSubmit={handleVerify} className="flex flex-col gap-[var(--spacing-sm)]">
            <label className="flex flex-col gap-[var(--spacing-xs)] text-sm font-semibold text-ink">
              Verification code
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                maxLength={6}
                required
                className={`${fieldClass} text-center font-mono text-lg tracking-[0.3em]`}
              />
            </label>
            <div className="flex gap-[var(--spacing-sm)]">
              <button
                type="submit"
                disabled={isVerifying || code.trim() === ''}
                className="flex-1 rounded-full bg-brand px-[var(--spacing-md)] py-[var(--spacing-xs)] text-sm font-semibold text-white disabled:opacity-45"
              >
                {isVerifying ? 'Verifying…' : 'Verify & enable'}
              </button>
              <button
                type="button"
                onClick={cancelSetup}
                className="rounded-full border border-border px-[var(--spacing-md)] py-[var(--spacing-xs)] text-sm font-semibold text-ink-muted hover:border-brand hover:text-brand"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {phase === 'enabled' && (
        <div className="flex flex-col gap-[var(--spacing-md)]">
          <p className="m-0 flex items-center gap-[var(--spacing-xs)] text-sm font-semibold text-success">
            <Icon name="circle-check" size="1rem" />
            Two-factor authentication is enabled.
          </p>

          <form onSubmit={handleDisable} className="flex flex-col gap-[var(--spacing-sm)]">
            <label className="flex flex-col gap-[var(--spacing-xs)] text-sm font-semibold text-ink">
              Confirm your password to disable it
              <input
                type="password"
                autoComplete="current-password"
                value={disablePassword}
                onChange={(event) => setDisablePassword(event.target.value)}
                required
                className={fieldClass}
              />
            </label>
            <button
              type="submit"
              disabled={isDisabling || disablePassword === ''}
              className="inline-flex w-fit items-center gap-[var(--spacing-xs)] rounded-full border border-danger px-[var(--spacing-md)] py-[var(--spacing-xs)] text-sm font-semibold text-danger disabled:opacity-45"
            >
              {isDisabling ? 'Disabling…' : 'Disable two-factor authentication'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
