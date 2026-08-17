import { Link, useParams } from 'react-router-dom';
import { useState } from 'react';

import { routes } from '../../../app/routes';
import { Icon } from '../../../components/icons';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { ProductGrid } from '../components/ProductCard';
import { EmptyState, ErrorState, LoadingGrid } from '../components/StatusState';
import { useBrandProducts } from './useBrandProducts';

/** `GET /brand/<slug>/` — `brand_products.html`, one brand's storefront. */
export function BrandProductsPage() {
  const { brandSlug = '' } = useParams<{ brandSlug: string }>();
  const [sort, setSort] = useState('');
  const [page, setPage] = useState(1);

  const result = useBrandProducts(brandSlug, { sort, page });
  const data = result.data;

  return (
    <div className="mx-auto max-w-[1200px] px-[var(--spacing-lg)] py-[var(--spacing-xl)]">
      {result.isLoading && (
        <>
          <PageHeader icon="building" title="Loading brand…" crumbs={[{ label: 'Brands', to: routes.brandList }]} />
          <LoadingGrid />
        </>
      )}

      {result.isError && !result.isLoading && (
        <>
          <PageHeader icon="building" title="Brand" crumbs={[{ label: 'Brands', to: routes.brandList }]} />
          <ErrorState onRetry={result.refetch} />
        </>
      )}

      {!result.isLoading && !result.isError && data && (
        <>
          <PageHeader
            icon="building"
            title={data.brand_data.brand_name}
            subtitle={data.brand_data.brand_tagline}
            crumbs={[{ label: 'Brands', to: routes.brandList }, { label: data.brand_data.brand_name }]}
            action={
              <Link
                to={routes.brandEdit.build(brandSlug)}
                className="inline-flex items-center gap-[var(--spacing-xs)] rounded-full border border-border-strong px-[var(--spacing-lg)] py-[var(--spacing-xs)] text-sm font-semibold text-ink-sub hover:bg-surface-hover"
              >
                <Icon name="pen" size="0.8rem" /> Edit brand
              </Link>
            }
          />

          <div className="mb-[var(--spacing-lg)] flex flex-wrap gap-[var(--spacing-lg)] rounded-2xl border border-border bg-surface p-[var(--spacing-lg)] text-sm text-ink-sub">
            <span className="flex items-center gap-1">
              <Icon name="box" size="0.8rem" /> {data.brand_data.total_products} products
            </span>
            <span className="flex items-center gap-1">
              <Icon name="eye" size="0.8rem" /> {data.brand_data.view_count} views
            </span>
            {data.brand_data.headquarters !== '' && (
              <span className="flex items-center gap-1">
                <Icon name="location" size="0.8rem" /> {data.brand_data.headquarters}
              </span>
            )}
          </div>

          {data.sort_options.length > 0 && (
            <div className="mb-[var(--spacing-md)] flex justify-end">
              <select
                value={data.sort_options.find((option) => option.active)?.value ?? ''}
                onChange={(event) => {
                  setSort(event.target.value);
                  setPage(1);
                }}
                aria-label="Sort"
                className="rounded-full border border-border-strong bg-surface px-[var(--spacing-md)] py-[var(--spacing-xs)] text-xs font-semibold text-ink outline-none"
              >
                {data.sort_options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {data.products.length === 0 ? (
            <EmptyState icon="box-open" title="No products yet" detail="This brand has no products listed." />
          ) : (
            <ProductGrid products={data.products} />
          )}

          <Pagination
            page={data.pagination.page}
            numPages={data.pagination.num_pages}
            hasNext={data.pagination.has_next}
            hasPrevious={data.pagination.has_previous}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}
