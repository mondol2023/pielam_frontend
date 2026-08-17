import { Icon, type IconName } from '../../../components/icons';

/**
 * Shared loading / error / empty states for every catalog list, detail and
 * products-by-X page.
 *
 * `isError` is not an edge case here the way it is for an already-live
 * endpoint — see `schemas/catalog.ts`'s header. Every one of these pages calls
 * a route that still renders Django's HTML template today, so until a
 * `JsonResponse` branch ships, `ErrorState` *is* the page for a real visitor.
 * It says so plainly rather than presenting a generic "something went wrong",
 * so a dealer testing the new UI is not left guessing whether it's their
 * connection.
 */

export function LoadingGrid({ count = 8 }: { readonly count?: number }) {
  return (
    <div
      className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[var(--spacing-lg)]"
      aria-busy="true"
      aria-live="polite"
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="aspect-[4/5] animate-pulse rounded-xl bg-surface-sunken" aria-hidden="true" />
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function ErrorState({
  onRetry,
  title = "This page isn't connected yet",
  detail = 'The catalog management API is still being built on the backend. Once it ships, this screen starts working without any further changes here.',
}: {
  readonly onRetry: () => void;
  readonly title?: string;
  readonly detail?: string;
}) {
  return (
    <div
      className="flex flex-col items-center gap-[var(--spacing-sm)] rounded-xl border border-border bg-surface p-[var(--spacing-2xl)] text-center"
      role="alert"
    >
      <Icon name="plug" size="2rem" className="text-ink-muted" />
      <p className="m-0 text-base font-semibold text-ink">{title}</p>
      <p className="m-0 max-w-[46ch] text-sm text-ink-sub">{detail}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-[var(--spacing-xs)] rounded-full border border-border-strong px-[var(--spacing-md)] py-[var(--spacing-xs)] text-sm font-semibold text-ink-sub hover:bg-surface-hover"
      >
        Try again
      </button>
    </div>
  );
}

export function EmptyState({
  icon = 'box-open',
  title,
  detail,
}: {
  readonly icon?: IconName;
  readonly title: string;
  readonly detail?: string | undefined;
}) {
  return (
    <div className="col-span-full flex flex-col items-center gap-[var(--spacing-sm)] rounded-xl border border-dashed border-border-strong bg-surface p-[var(--spacing-2xl)] text-center">
      <Icon name={icon} size="2rem" className="text-ink-muted" />
      <p className="m-0 text-base font-semibold text-ink">{title}</p>
      {detail !== undefined && <p className="m-0 max-w-[42ch] text-sm text-ink-sub">{detail}</p>}
    </div>
  );
}
