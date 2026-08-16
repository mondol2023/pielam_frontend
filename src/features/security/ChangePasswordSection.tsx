import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';

import { Icon } from '../../components/icons';

import { useChangePassword } from './useChangePassword';

const MIN_LENGTH = 8;

const inputClass =
  'w-full rounded-lg border border-border bg-surface px-[var(--spacing-sm)] py-[var(--spacing-xs)] text-sm text-ink outline-none focus:border-brand';

/** `POST /engine/security/password/change/` — the "Change Password" sub-page. */
export function ChangePasswordSection() {
  const { changePassword, isSubmitting } = useChangePassword();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const mismatch = confirmPassword !== '' && newPassword !== confirmPassword;
  const tooShort = newPassword !== '' && newPassword.length < MIN_LENGTH;
  const canSubmit =
    currentPassword !== '' && newPassword !== '' && confirmPassword !== '' && !mismatch && !tooShort;

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!canSubmit || isSubmitting) return;
    changePassword({ currentPassword, newPassword, confirmPassword });
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-[420px] flex-col gap-[var(--spacing-md)]">
      <div>
        <h2 className="m-0 text-lg font-bold text-ink">Change password</h2>
        <p className="m-0 mt-1 text-sm text-ink-sub">Use a password you don&apos;t use anywhere else.</p>
      </div>

      <Field label="Current password">
        <input
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          required
          className={inputClass}
        />
      </Field>

      <Field label="New password" hint={tooShort ? `At least ${MIN_LENGTH} characters.` : undefined}>
        <input
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          required
          minLength={MIN_LENGTH}
          className={inputClass}
        />
      </Field>

      <Field label="Confirm new password" hint={mismatch ? 'Passwords do not match.' : undefined}>
        <input
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
          className={inputClass}
        />
      </Field>

      <button
        type="submit"
        disabled={!canSubmit || isSubmitting}
        className="mt-[var(--spacing-sm)] inline-flex w-fit items-center justify-center gap-[var(--spacing-xs)] rounded-full bg-brand px-[var(--spacing-lg)] py-[var(--spacing-sm)] text-sm font-semibold text-white disabled:opacity-45"
      >
        {isSubmitting && <Icon name="spinner" spin size="0.9rem" />}
        {isSubmitting ? 'Changing…' : 'Change password'}
      </button>
    </form>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  readonly label: string;
  readonly hint?: string | undefined;
  readonly children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-[var(--spacing-xs)] text-sm font-semibold text-ink">
      {label}
      {children}
      {hint !== undefined && <span className="text-xs font-normal text-danger">{hint}</span>}
    </label>
  );
}
