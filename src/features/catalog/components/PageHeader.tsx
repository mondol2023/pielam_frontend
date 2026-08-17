import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

import { Icon, type IconName } from '../../../components/icons';

export interface Crumb {
  readonly label: string;
  readonly to?: string | undefined;
}

/** Breadcrumb + title + optional right-aligned action, shared by every catalog page. */
export function PageHeader({
  icon,
  title,
  subtitle,
  crumbs,
  action,
}: {
  readonly icon: IconName;
  readonly title: string;
  readonly subtitle?: string | undefined;
  readonly crumbs?: readonly Crumb[] | undefined;
  readonly action?: ReactNode;
}) {
  return (
    <div className="mb-[var(--spacing-xl)]">
      {crumbs && crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-[var(--spacing-sm)] flex flex-wrap items-center gap-[var(--spacing-xs)] text-sm text-ink-muted">
          {crumbs.map((crumb, index) => (
            <span key={`${crumb.label}-${index}`} className="flex items-center gap-[var(--spacing-xs)]">
              {index > 0 && <Icon name="chevron-right" size="0.7rem" />}
              {crumb.to ? (
                <Link to={crumb.to} className="font-medium text-brand hover:underline">
                  {crumb.label}
                </Link>
              ) : (
                <span>{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}

      <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-md)]">
        <div>
          <h1 className="m-0 flex items-center gap-[var(--spacing-sm)] text-2xl font-black text-ink">
            <Icon name={icon} size="1.5rem" className="text-gold" />
            {title}
          </h1>
          {subtitle !== undefined && <p className="m-0 mt-1 text-sm text-ink-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}
