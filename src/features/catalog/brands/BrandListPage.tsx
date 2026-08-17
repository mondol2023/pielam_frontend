import { Link } from 'react-router-dom';

import { routes } from '../../../app/routes';
import { Icon } from '../../../components/icons';
import { EntityCard, type EntityBadge, type EntityStat } from '../components/EntityCard';
import { FilterBar } from '../components/FilterBar';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { EmptyState, ErrorState, LoadingGrid } from '../components/StatusState';
import { useListFilters } from '../useListFilters';
import { useBrandList } from './useBrandList';
import type { BrandCard } from '../../../api';

function badgesFor(brand: BrandCard): readonly EntityBadge[] {
  const badges: EntityBadge[] = [];
  if (brand.is_verified) badges.push({ label: 'Verified', icon: 'shield-halved', tone: 'info' });
  if (brand.is_featured) badges.push({ label: 'Featured', icon: 'star-filled', tone: 'gold' });
  if (brand.is_trending) badges.push({ label: 'Trending', icon: 'fire', tone: 'danger' });
  return badges;
}

function statsFor(brand: BrandCard): readonly EntityStat[] {
  return [
    { icon: 'box', label: `${brand.product_count} products` },
    { icon: 'eye', label: `${brand.view_count} views` },
  ];
}

/** `GET /brand/` — `brand_list.html`. */
export function BrandListPage() {
  const filters = useListFilters();
  const list = useBrandList({ q: filters.q, type: filters.type, sort: filters.sort, page: filters.page });
  const data = list.data;

  return (
    <div className="mx-auto max-w-[1200px] px-[var(--spacing-lg)] py-[var(--spacing-xl)]">
      <PageHeader
        icon="building"
        title="Brands"
        subtitle="Manufacturers, distributors and labels sold on the marketplace."
        action={
          <Link
            to={routes.brandCreate}
            className="inline-flex items-center gap-[var(--spacing-xs)] rounded-full bg-brand px-[var(--spacing-lg)] py-[var(--spacing-xs)] text-sm font-bold text-white"
          >
            <Icon name="plus" size="0.8rem" /> Add brand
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
          searchPlaceholder="Search brands…"
        />
      )}

      {list.isLoading && <LoadingGrid />}

      {list.isError && !list.isLoading && <ErrorState onRetry={list.refetch} />}

      {!list.isLoading && !list.isError && data && (
        <>
          {data.brands.length === 0 ? (
            <EmptyState icon="building" title="No brands found" detail="Try a different search or filter." />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[var(--spacing-lg)]">
              {data.brands.map((brand) => (
                <EntityCard
                  key={brand.id}
                  href={routes.brandProducts.build(brand.slug)}
                  image={brand.logo}
                  fallbackIcon="building"
                  title={brand.name}
                  subtitle={brand.tagline}
                  badges={badgesFor(brand)}
                  stats={statsFor(brand)}
                  highlighted={brand.highlighted}
                  cta="View brand"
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
