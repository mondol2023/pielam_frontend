import { Link } from 'react-router-dom';

import { routes } from '../../../app/routes';
import { Icon } from '../../../components/icons';
import { EntityCard, type EntityBadge, type EntityStat } from '../components/EntityCard';
import { FilterBar } from '../components/FilterBar';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { EmptyState, ErrorState, LoadingGrid } from '../components/StatusState';
import { useListFilters } from '../useListFilters';
import { useCategoryList } from './useCategoryList';
import type { CategoryCard } from '../../../api';

function badgesFor(category: CategoryCard): readonly EntityBadge[] {
  const badges: EntityBadge[] = [];
  if (category.is_featured) badges.push({ label: 'Featured', icon: 'star-filled', tone: 'gold' });
  if (category.is_trending) badges.push({ label: 'Trending', icon: 'fire', tone: 'danger' });
  if (category.has_children) badges.push({ label: `${category.child_count} sub`, icon: 'sitemap', tone: 'info' });
  return badges;
}

function statsFor(category: CategoryCard): readonly EntityStat[] {
  return [
    { icon: 'box', label: `${category.product_count} products` },
    { icon: 'eye', label: `${category.view_count} views` },
  ];
}

/** `GET /category/` — `category_list.html`. */
export function CategoryListPage() {
  const filters = useListFilters();
  const list = useCategoryList({ q: filters.q, type: filters.type, sort: filters.sort, page: filters.page });
  const data = list.data;

  return (
    <div className="mx-auto max-w-[1200px] px-[var(--spacing-lg)] py-[var(--spacing-xl)]">
      <PageHeader
        icon="shapes"
        title="Categories"
        subtitle="How products are organised across the marketplace."
        crumbs={data?.parent_category ? [{ label: 'Categories', to: routes.categoryList }, { label: data.parent_category.name }] : undefined}
        action={
          <Link
            to={routes.categoryCreate}
            className="inline-flex items-center gap-[var(--spacing-xs)] rounded-full bg-brand px-[var(--spacing-lg)] py-[var(--spacing-xs)] text-sm font-bold text-white"
          >
            <Icon name="plus" size="0.8rem" /> Add category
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
          searchPlaceholder="Search categories…"
        />
      )}

      {list.isLoading && <LoadingGrid />}

      {list.isError && !list.isLoading && <ErrorState onRetry={list.refetch} />}

      {!list.isLoading && !list.isError && data && (
        <>
          {data.categories.length === 0 ? (
            <EmptyState icon="shapes" title="No categories found" detail="Try a different search or filter." />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[var(--spacing-lg)]">
              {data.categories.map((category) => (
                <EntityCard
                  key={category.id}
                  href={routes.categoryProducts.build(category.slug)}
                  image={category.image ?? category.icon}
                  fallbackIcon="shapes"
                  title={category.name}
                  subtitle={category.short_description}
                  badges={badgesFor(category)}
                  stats={statsFor(category)}
                  highlighted={category.highlighted}
                  cta="View category"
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
