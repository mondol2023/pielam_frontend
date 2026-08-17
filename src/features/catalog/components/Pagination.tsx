import { Icon } from '../../../components/icons';

export interface PaginationProps {
  readonly page: number;
  readonly numPages: number;
  readonly hasNext: boolean;
  readonly hasPrevious: boolean;
  readonly onChange: (page: number) => void;
}

/** Page-number pagination, matching the Django `Paginator` every catalog list view already uses. */
export function Pagination({ page, numPages, hasNext, hasPrevious, onChange }: PaginationProps) {
  if (numPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="mt-[var(--spacing-2xl)] flex items-center justify-center gap-[var(--spacing-sm)]">
      <button
        type="button"
        disabled={!hasPrevious}
        onClick={() => onChange(page - 1)}
        className="inline-flex items-center gap-[var(--spacing-xs)] rounded-lg border border-border-strong bg-surface px-[var(--spacing-md)] py-[var(--spacing-xs)] text-sm font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Icon name="chevron-left" size="0.8rem" /> Previous
      </button>
      <span className="text-sm text-ink-sub">
        Page <strong className="text-ink">{page}</strong> of {numPages}
      </span>
      <button
        type="button"
        disabled={!hasNext}
        onClick={() => onChange(page + 1)}
        className="inline-flex items-center gap-[var(--spacing-xs)] rounded-lg border border-border-strong bg-surface px-[var(--spacing-md)] py-[var(--spacing-xs)] text-sm font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next <Icon name="chevron-right" size="0.8rem" />
      </button>
    </nav>
  );
}
