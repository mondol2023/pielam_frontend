import { useState } from 'react';
import type { FormEvent } from 'react';

import { Icon } from '../../components/icons';

import { useAccountActions } from './useAccountActions';

const fieldClass =
  'w-full max-w-[360px] rounded-lg border border-border bg-surface px-[var(--spacing-sm)] py-[var(--spacing-xs)] text-sm text-ink outline-none focus:border-brand';

const DELETE_CONFIRMATION = 'DELETE';

/**
 * Data export, API-key regeneration, and the deactivate/delete danger zone —
 * the rest of the "Quick Actions" and "Security & Privacy Controls" cards in
 * `identity_settings.html`. Lives under the Overview tab: none of these have a
 * dedicated route in `routes.ts`.
 */
export function AccountActionsSection() {
  const {
    exportUrl,
    regenerateJwtKeys,
    isRegeneratingJwt,
    deactivateAccount,
    isDeactivating,
    deleteAccount,
    isDeleting,
  } = useAccountActions();

  const [jwtPassword, setJwtPassword] = useState('');
  const [deactivatePassword, setDeactivatePassword] = useState('');
  const [deactivateReason, setDeactivateReason] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState('');

  function handleRegenerate(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (jwtPassword === '' || isRegeneratingJwt) return;
    regenerateJwtKeys(jwtPassword);
    setJwtPassword('');
  }

  function handleDeactivate(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (deactivatePassword === '' || isDeactivating) return;
    deactivateAccount({
      password: deactivatePassword,
      reason: deactivateReason.trim() === '' ? undefined : deactivateReason.trim(),
    });
  }

  function handleDelete(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (deletePassword === '' || deleteConfirmation !== DELETE_CONFIRMATION || isDeleting) return;
    deleteAccount({ password: deletePassword });
  }

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <section className="flex flex-col gap-[var(--spacing-sm)]">
        <h2 className="m-0 text-lg font-bold text-ink">Your data</h2>
        <p className="m-0 text-sm text-ink-sub">Download a copy of your account data.</p>
        <div className="flex flex-wrap gap-[var(--spacing-sm)]">
          <a
            href={exportUrl('json')}
            className="inline-flex items-center gap-[var(--spacing-xs)] rounded-full border border-border px-[var(--spacing-md)] py-[var(--spacing-xs)] text-sm font-semibold text-ink-muted hover:border-brand hover:text-brand"
          >
            <Icon name="external-link" size="0.9rem" />
            Export as JSON
          </a>
          <a
            href={exportUrl('csv')}
            className="inline-flex items-center gap-[var(--spacing-xs)] rounded-full border border-border px-[var(--spacing-md)] py-[var(--spacing-xs)] text-sm font-semibold text-ink-muted hover:border-brand hover:text-brand"
          >
            <Icon name="external-link" size="0.9rem" />
            Export as CSV
          </a>
        </div>
      </section>

      <section className="flex flex-col gap-[var(--spacing-sm)]">
        <h2 className="m-0 text-lg font-bold text-ink">API keys</h2>
        <p className="m-0 text-sm text-ink-sub">Regenerating invalidates any keys already issued to this account.</p>
        <form onSubmit={handleRegenerate} className="flex flex-col gap-[var(--spacing-sm)]">
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Confirm your password"
            value={jwtPassword}
            onChange={(event) => setJwtPassword(event.target.value)}
            required
            className={fieldClass}
          />
          <button
            type="submit"
            disabled={isRegeneratingJwt || jwtPassword === ''}
            className="inline-flex w-fit items-center gap-[var(--spacing-xs)] rounded-full border border-border px-[var(--spacing-md)] py-[var(--spacing-xs)] text-sm font-semibold text-ink-muted disabled:opacity-45 enabled:hover:border-brand enabled:hover:text-brand"
          >
            <Icon name="rotate" size="0.9rem" />
            {isRegeneratingJwt ? 'Regenerating…' : 'Regenerate API keys'}
          </button>
        </form>
      </section>

      <section className="flex flex-col gap-[var(--spacing-md)] rounded-xl border border-danger/30 bg-danger-bg p-[var(--spacing-lg)]">
        <h2 className="m-0 text-lg font-bold text-danger">Danger zone</h2>

        <form onSubmit={handleDeactivate} className="flex flex-col gap-[var(--spacing-sm)]">
          <p className="m-0 text-sm text-ink-sub">
            Deactivate your account. Contact support to reactivate it later.
          </p>
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Confirm your password"
            value={deactivatePassword}
            onChange={(event) => setDeactivatePassword(event.target.value)}
            required
            className={fieldClass}
          />
          <input
            type="text"
            placeholder="Reason (optional)"
            value={deactivateReason}
            onChange={(event) => setDeactivateReason(event.target.value)}
            className={fieldClass}
          />
          <button
            type="submit"
            disabled={isDeactivating || deactivatePassword === ''}
            className="inline-flex w-fit items-center gap-[var(--spacing-xs)] rounded-full border border-danger px-[var(--spacing-md)] py-[var(--spacing-xs)] text-sm font-semibold text-danger disabled:opacity-45"
          >
            <Icon name="sign-out" size="0.9rem" />
            {isDeactivating ? 'Deactivating…' : 'Deactivate account'}
          </button>
        </form>

        <form
          onSubmit={handleDelete}
          className="flex flex-col gap-[var(--spacing-sm)] border-t border-danger/30 pt-[var(--spacing-md)]"
        >
          <p className="m-0 text-sm text-ink-sub">
            Permanently delete your account. Type <strong>{DELETE_CONFIRMATION}</strong> to confirm.
          </p>
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Confirm your password"
            value={deletePassword}
            onChange={(event) => setDeletePassword(event.target.value)}
            required
            className={fieldClass}
          />
          <input
            type="text"
            placeholder={`Type ${DELETE_CONFIRMATION} to confirm`}
            value={deleteConfirmation}
            onChange={(event) => setDeleteConfirmation(event.target.value)}
            required
            className={fieldClass}
          />
          <button
            type="submit"
            disabled={isDeleting || deletePassword === '' || deleteConfirmation !== DELETE_CONFIRMATION}
            className="inline-flex w-fit items-center gap-[var(--spacing-xs)] rounded-full bg-danger px-[var(--spacing-md)] py-[var(--spacing-xs)] text-sm font-semibold text-white disabled:opacity-45"
          >
            <Icon name="trash" size="0.9rem" />
            {isDeleting ? 'Deleting…' : 'Delete account permanently'}
          </button>
        </form>
      </section>
    </div>
  );
}
