import { Link } from 'react-router-dom';

import { Icon, type IconName } from '../../../components/icons';

export interface EntityBadge {
  readonly label: string;
  readonly icon: IconName;
  readonly tone: 'gold' | 'danger' | 'info' | 'success' | 'violet';
}

export interface EntityStat {
  readonly icon: IconName;
  readonly label: string;
}

const TONE_CLASS: Record<EntityBadge['tone'], string> = {
  gold: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
  info: 'bg-info-bg text-info',
  success: 'bg-success-bg text-success',
  violet: 'bg-[#ede9fe] text-[#5b21b6]',
};

/**
 * One grid card, shared by the brand, category and subcategory list pages.
 *
 * The three Django templates (`brand_list.html`, `category_list.html`,
 * `subcategory_list.html`) each hand-rolled their own near-identical card —
 * image/icon, a badge strip, a name, a couple of stat chips, a CTA. This is
 * that card generalised over what differs: which badges apply, which stats to
 * show, and whether the visual is a photo or a fallback icon.
 */
export function EntityCard({
  href,
  image,
  fallbackIcon,
  title,
  subtitle,
  badges = [],
  stats = [],
  highlighted = false,
  cta = 'View',
}: {
  readonly href: string;
  readonly image: string | null;
  readonly fallbackIcon: IconName;
  readonly title: string;
  readonly subtitle?: string | undefined;
  readonly badges?: readonly EntityBadge[];
  readonly stats?: readonly EntityStat[];
  readonly highlighted?: boolean;
  readonly cta?: string;
}) {
  return (
    <Link
      to={href}
      className={
        highlighted
          ? 'group flex flex-col overflow-hidden rounded-2xl border-2 border-gold bg-surface shadow-lg transition-transform hover:-translate-y-1'
          : 'group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition-transform hover:-translate-y-1 hover:shadow-lg'
      }
    >
      <div className="relative flex h-[120px] items-center justify-center border-b border-border bg-surface-sunken p-[var(--spacing-md)]">
        {badges.length > 0 && (
          <div className="absolute left-2 top-2 flex flex-wrap gap-1">
            {badges.map((badge) => (
              <span
                key={badge.label}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${TONE_CLASS[badge.tone]}`}
              >
                <Icon name={badge.icon} size="0.6rem" />
                {badge.label}
              </span>
            ))}
          </div>
        )}
        {image ? (
          <img
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            className="max-h-[70px] max-w-full object-contain transition-transform group-hover:scale-105"
          />
        ) : (
          <Icon name={fallbackIcon} size="2rem" className="text-ink-muted opacity-70" />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-[var(--spacing-xs)] p-[var(--spacing-md)]">
        <div className="line-clamp-1 text-sm font-bold text-ink">{title}</div>
        {subtitle !== undefined && subtitle !== '' && (
          <div className="line-clamp-1 text-xs text-ink-muted">{subtitle}</div>
        )}

        {stats.length > 0 && (
          <div className="mt-auto flex flex-wrap items-center gap-[var(--spacing-sm)] border-t border-border pt-[var(--spacing-xs)] text-[11px] text-ink-muted">
            {stats.map((stat) => (
              <span key={stat.icon + stat.label} className="flex items-center gap-1">
                <Icon name={stat.icon} size="0.7rem" />
                {stat.label}
              </span>
            ))}
          </div>
        )}

        <span className="mt-[var(--spacing-xs)] flex items-center justify-center gap-1 rounded-lg bg-[var(--primary-dark,var(--accent))] py-[6px] text-[11px] font-bold text-white transition-colors group-hover:bg-brand">
          {cta} <Icon name="arrow-right" size="0.7rem" />
        </span>
      </div>
    </Link>
  );
}
