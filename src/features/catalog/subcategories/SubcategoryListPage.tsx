import { Link } from 'react-router-dom';

import { routes } from '../../../app/routes';
import { Icon } from '../../../components/icons';
import { EntityCard, type EntityBadge, type EntityStat } from '../components/EntityCard';
import { FilterBar } from '../components/FilterBar';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { EmptyState, ErrorState, LoadingGrid } from '../components/StatusState';
import { useListFilters } from '../useListFilters';
import { useSubcategoryList } from './useSubcategoryList';
import type { SubcategoryCard } from '../../../api';

function badgesFor(sub: SubcategoryCard): readonly EntityBadge[] {
  const badges: EntityBadge[] = [];
  if (sub.is_featured) badges.push({ label: 'Featured', icon: 'star-filled', tone: 'gold' });
  if (sub.is_trending) badges.push({ label: 'Trending', icon: 'fire', tone: 'danger' });
  if (!sub.is_active) badges.push({ label: 'Inactive', icon: 'eye-slash', tone: 'danger' });
  return badges;
}

function statsFor(sub: SubcategoryCard): readonly EntityStat[] {
  return [
    { icon: 'box', label: `${sub.product_count} products` },
    { icon: 'eye', label: `${sub.view_count} views` },
  ];
}

/** `GET /subcategory/` — `subcategory_list.html`. */
export function SubcategoryListPage() {
  const filters = useListFilters();
  const list = useSubcategoryList({ q: filters.q, type: filters.type, sort: filters.sort, page: filters.page });
  const data = list.data;

  return (
    <div className="mx-auto max-w-[1200px] px-[var(--spacing-lg)] py-[var(--spacing-xl)]">
      <PageHeader
        icon="layer-group"
        title="Sub-categories"
        subtitle="Finer-grained groupings nested under a category."
        action={
          <Link
            to={routes.subcategoryCreate}
            className="inline-flex items-center gap-[var(--spacing-xs)] rounded-full bg-brand px-[var(--spacing-lg)] py-[var(--spacing-xs)] text-sm font-bold text-white"
          >
            <Icon name="plus" size="0.8rem" /> Add sub-category
          </Link>
        }
      />

      {data && (
        <FilterBar
          query={filters.q}
          onQueryChange={filters.setQuery}
          tabs={data.filter_tabs}
          onTabChange={filters.setType}
          sortOptions={data.sort_options}
          onSortChange={filters.setSort}
          searchPlaceholder="Search sub-categories…"
        />
      )}

      {list.isLoading && <LoadingGrid />}

      {list.isError && !list.isLoading && <ErrorState onRetry={list.refetch} />}

      {!list.isLoading && !list.isError && data && (
        <>
          {data.subcategories.length === 0 ? (
            <EmptyState icon="layer-group" title="No sub-categories found" detail="Try a different search or filter." />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[var(--spacing-lg)]">
              {data.subcategories.map((sub) => (
                <EntityCard
                  key={sub.id}
                  href={routes.subcategoryProducts.build(sub.slug)}
                  image={sub.image}
                  fallbackIcon="layer-group"
                  title={sub.name}
                  subtitle={sub.category_name}
                  badges={badgesFor(sub)}
                  stats={statsFor(sub)}
                  cta="View sub-category"
                />
              ))}
            </div>
          )}

          <Pagination
            page={data.pagination.page}
            numPages={data.pagination.num_pages}
            hasNext={data.pagination.has_next}
            hasPrevious={data.pagination.has_previous}
            onChange={filters.setPage}
          />
        </>
      )}
    </div>
  );
}
