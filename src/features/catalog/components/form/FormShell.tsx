import { Link } from 'react-router-dom';
import type { FormEvent, ReactNode } from 'react';

import { PageHeader, type Crumb } from '../PageHeader';
import { Icon, type IconName } from '../../../../components/icons';

/**
 * Page wrapper shared by all six catalog create/edit forms.
 *
 * Handles the parts every one of those forms needs identically: breadcrumb +
 * title, a top-level `__all__` error banner (`catalogMutationResultSchema`'s
 * `errors.__all__` — see `schemas/catalog.ts`), the `<form>` element itself
 * (always multipart, since every one of these forms can carry a file), and a
 * sticky submit bar. Each page supplies its own `FormSection`s as `children`.
 */
export function FormShell({
  icon,
  title,
  subtitle,
  crumbs,
  onSubmit,
  isSubmitting,
  submitLabel = 'Save',
  cancelHref,
  generalError,
  children,
}: {
  readonly icon: IconName;
  readonly title: string;
  readonly subtitle?: string | undefined;
  readonly crumbs?: readonly Crumb[] | undefined;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  readonly isSubmitting: boolean;
  readonly submitLabel?: string;
  readonly cancelHref: string;
  readonly generalError?: string | undefined;
  readonly children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[860px] px-[var(--spacing-lg)] py-[var(--spacing-xl)]">
      <PageHeader icon={icon} title={title} subtitle={subtitle} crumbs={crumbs} />

      {generalError !== undefined && (
        <div
          role="alert"
          className="mb-[var(--spacing-lg)] flex items-start gap-[var(--spacing-sm)] rounded-xl border border-danger bg-danger-bg px-[var(--spacing-md)] py-[var(--spacing-sm)] text-sm text-danger"
        >
          <Icon name="triangle-exclamation" size="1rem" className="mt-0.5 shrink-0" />
          <span>{generalError}</span>
        </div>
      )}

      <form onSubmit={onSubmit} encType="multipart/form-data" noValidate className="flex flex-col gap-[var(--spacing-lg)]">
        {children}

        <div className="sticky bottom-0 -mx-[var(--spacing-lg)] flex items-center justify-end gap-[var(--spacing-sm)] border-t border-border bg-surface px-[var(--spacing-lg)] py-[var(--spacing-md)]">
          <Link
            to={cancelHref}
            className="rounded-full border border-border-strong px-[var(--spacing-lg)] py-[var(--spacing-xs)] text-sm font-semibold text-ink-sub hover:bg-surface-hover"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-[var(--spacing-xs)] rounded-full bg-brand px-[var(--spacing-xl)] py-[var(--spacing-xs)] text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting && <Icon name="spinner" size="0.85rem" className="animate-spin" />}
            {isSubmitting ? 'Saving…' : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
