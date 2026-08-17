import type { ReactNode } from 'react';

/**
 * A titled card grouping related fields — mirrors the `.card`/`.be-section`/
 * `.sc-section` blocks every Django create/edit template wraps its fields in
 * (e.g. "Basic Information", "Pricing", "Inventory").
 */
export function FormSection({
  title,
  description,
  children,
}: {
  readonly title: string;
  readonly description?: string | undefined;
  readonly children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-[var(--spacing-lg)] shadow-sm">
      <div className="mb-[var(--spacing-md)]">
        <h2 className="text-sm font-bold text-ink">{title}</h2>
        {description !== undefined && <p className="mt-1 text-xs text-ink-muted">{description}</p>}
      </div>
      <div className="grid grid-cols-1 gap-[var(--spacing-md)] sm:grid-cols-2">{children}</div>
    </section>
  );
}
