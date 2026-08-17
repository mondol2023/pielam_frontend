import { Link, useParams } from 'react-router-dom';
import { useState } from 'react';

import { routes } from '../../../app/routes';
import { Icon } from '../../../components/icons';
import { PageHeader, type Crumb } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { ProductGrid } from '../components/ProductCard';
import { EmptyState, ErrorState, LoadingGrid } from '../components/StatusState';
import { useCategoryProducts } from './useCategoryProducts';

/** `GET /category/<slug>/` — `category_products.html`. */
export function CategoryProductsPage() {
  const { categorySlug = '' } = useParams<{ categorySlug: string }>();
  const [sort, setSort] = useState('');
  const [page, setPage] = useState(1);

  const result = useCategoryProducts(categorySlug, { sort, page });
  const data = result.data;

  const crumbs: readonly Crumb[] = data
    ? [
        { label: 'Categories', to: routes.categoryList },
        ...data.breadcrumb.map((entry) => ({ label: entry.name, to: routes.categoryProducts.build(entry.slug) })),
      ]
    : [{ label: 'Categories', to: routes.categoryList }];

  return (
    <div className="mx-auto max-w-[1200px] px-[var(--spacing-lg)] py-[var(--spacing-xl)]">
      {result.isLoading && (
        <>
          <PageHeader icon="shapes" title="Loading category…" crumbs={crumbs} />
          <LoadingGrid />
        </>
      )}

      {result.isError && !result.isLoading && (
        <>
          <PageHeader icon="shapes" title="Category" crumbs={crumbs} />
          <ErrorState onRetry={result.refetch} />
        </>
      )}

      {!result.isLoading && !result.isError && data && (
        <>
          <PageHeader
            icon="shapes"
            title={data.category.name}
            crumbs={crumbs}
            action={
              <Link
                to={routes.categoryEdit.build(categorySlug)}
                className="inline-flex items-center gap-[var(--spacing-xs)] rounded-full border border-border-strong px-[var(--spacing-lg)] py-[var(--spacing-xs)] text-sm font-semibold text-ink-sub hover:bg-surface-hover"
              >
                <Icon name="pen" size="0.8rem" /> Edit category
              </Link>
            }
          />

          {data.subcategories.length > 0 && (
            <div className="mb-[var(--spacing-lg)] flex flex-wrap gap-[var(--spacing-xs)]">
              {data.subcategories.map((sub) => (
                <Link
                  key={sub.id}
                  to={routes.subcategoryProducts.build(sub.slug)}
                  className="rounded-full border border-border-strong bg-surface px-[var(--spacing-md)] py-[6px] text-xs font-semibold text-ink-sub hover:border-brand hover:text-brand"
                >
                  {sub.name}
                </Link>
              ))}
            </div>
          )}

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
            <EmptyState icon="box-open" title="No products yet" detail="This category has no products listed." />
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
