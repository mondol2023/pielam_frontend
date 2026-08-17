import type { ChangeEvent, FormEvent } from 'react';

import { Icon } from '../../../components/icons';
import type { FilterTab, SortOption } from '../../../api';

/**
 * Search box + filter-tab pills + sort `<select>`.
 *
 * The Django templates did this with full-page navigations
 * (`?type=featured&sort=newest`) — every tab and option was an `<a>`/`<select
 * onchange="location.href=...">`. This keeps the same *shape* (tabs and sort
 * are still query parameters, so a URL is still shareable and bookmarkable)
 * but drives it through the list pages' own state and a re-fetch, not a full
 * navigation.
 */
export function FilterBar({
  query,
  onQueryChange,
  tabs,
  onTabChange,
  sortOptions,
  onSortChange,
  searchPlaceholder = 'Search…',
}: {
  readonly query: string;
  readonly onQueryChange: (value: string) => void;
  readonly tabs: readonly FilterTab[];
  readonly onTabChange: (value: string) => void;
  readonly sortOptions: readonly SortOption[];
  readonly onSortChange: (value: string) => void;
  readonly searchPlaceholder?: string;
}) {
  function handleSearchSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
  }

  function handleSortChange(event: ChangeEvent<HTMLSelectElement>): void {
    onSortChange(event.target.value);
  }

  return (
    <div className="mb-[var(--spacing-lg)] flex flex-wrap items-center gap-[var(--spacing-sm)]">
      <form onSubmit={handleSearchSubmit} className="flex min-w-[200px] max-w-[360px] flex-1 items-center gap-[var(--spacing-xs)] rounded-full border border-border-strong bg-surface px-[var(--spacing-md)] py-[var(--spacing-xs)]">
        <Icon name="search" size="0.9rem" className="text-ink-muted" />
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={searchPlaceholder}
          className="w-full border-none bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
        />
      </form>

      {tabs.length > 0 && (
        <div className="flex flex-wrap gap-[var(--spacing-xs)]">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => onTabChange(tab.value)}
              className={
                tab.active
                  ? 'inline-flex items-center gap-[var(--spacing-xs)] rounded-full bg-[var(--primary-dark,var(--accent))] px-[var(--spacing-md)] py-[6px] text-xs font-bold text-white'
                  : 'inline-flex items-center gap-[var(--spacing-xs)] rounded-full border border-border-strong bg-surface px-[var(--spacing-md)] py-[6px] text-xs font-semibold text-ink-sub hover:border-brand hover:text-brand'
              }
            >
              {tab.label}
              <span className={tab.active ? 'rounded-full bg-white/20 px-[6px] text-[10px]' : 'rounded-full bg-surface-sunken px-[6px] text-[10px]'}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      )}

      {sortOptions.length > 0 && (
        <select
          value={sortOptions.find((option) => option.active)?.value ?? ''}
          onChange={handleSortChange}
          aria-label="Sort"
          className="ml-auto rounded-full border border-border-strong bg-surface px-[var(--spacing-md)] py-[var(--spacing-xs)] text-xs font-semibold text-ink outline-none"
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
