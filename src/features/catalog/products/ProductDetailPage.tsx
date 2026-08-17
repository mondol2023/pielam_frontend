import { Link, useParams } from 'react-router-dom';

import { routes } from '../../../app/routes';
import { Icon } from '../../../components/icons';
import { ErrorState, LoadingGrid } from '../components/StatusState';
import { useProductDetail } from './useProductDetail';
import type { RelatedProductCard } from '../../../api';

function MiniProductCard({ product }: { readonly product: RelatedProductCard }) {
  return (
    <Link
      to={routes.productDetail.build(product.slug)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition-transform hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative aspect-square overflow-hidden bg-surface-sunken">
        {product.image ? (
          <img src={product.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Icon name="image" size="1.75rem" className="text-ink-muted" />
          </div>
        )}
        {product.discount_percentage !== null && product.discount_percentage > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-danger px-2 py-0.5 text-[10px] font-extrabold text-white">
            -{product.discount_percentage}%
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-[var(--spacing-xs)] p-[var(--spacing-md)]">
        <div className="line-clamp-2 text-sm font-semibold text-ink">{product.product_name}</div>
        <div className="flex items-baseline gap-[var(--spacing-xs)]">
          {!product.price_hidden && product.fmt_final_price !== null && (
            <span className="text-base font-bold text-ink">{product.fmt_final_price}</span>
          )}
          {!product.price_hidden && product.fmt_brand_price !== null && product.fmt_brand_price !== product.fmt_final_price && (
            <span className="text-xs text-ink-muted line-through">{product.fmt_brand_price}</span>
          )}
        </div>
        {product.rating_average !== null && product.rating_average > 0 && (
          <span className="mt-auto flex items-center gap-1 border-t border-border pt-[var(--spacing-xs)] text-[11px] text-ink-muted">
            <Icon name="star-filled" size="0.7rem" className="text-gold" /> {product.rating_average} ({product.review_count})
          </span>
        )}
      </div>
    </Link>
  );
}

function ProductRow({ title, products }: { readonly title: string; readonly products: readonly RelatedProductCard[] }) {
  if (products.length === 0) return null;
  return (
    <section className="mt-[var(--spacing-2xl)]">
      <h2 className="mb-[var(--spacing-md)] text-lg font-bold text-ink">{title}</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-[var(--spacing-md)]">
        {products.map((product) => (
          <MiniProductCard key={product.slug} product={product} />
        ))}
      </div>
    </section>
  );
}

/** `GET /product/<slug>/` — `product_detail.html`. */
export function ProductDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const result = useProductDetail(slug);

  if (result.isLoading) {
    return (
      <div className="mx-auto max-w-[1100px] px-[var(--spacing-lg)] py-[var(--spacing-xl)]">
        <LoadingGrid count={4} />
      </div>
    );
  }

  if (result.isError || !result.product) {
    return (
      <div className="mx-auto max-w-[1100px] px-[var(--spacing-lg)] py-[var(--spacing-xl)]">
        <ErrorState onRetry={result.refetch} />
      </div>
    );
  }

  const product = result.product;

  return (
    <div className="mx-auto max-w-[1100px] px-[var(--spacing-lg)] py-[var(--spacing-xl)]">
      <nav aria-label="Breadcrumb" className="mb-[var(--spacing-lg)] flex flex-wrap items-center gap-[var(--spacing-xs)] text-sm text-ink-muted">
        {product.category && (
          <Link to={routes.categoryList} className="font-medium text-brand hover:underline">
            {product.category.name}
          </Link>
        )}
        {product.sub_category && (
          <>
            <Icon name="chevron-right" size="0.7rem" />
            <span>{product.sub_category.name}</span>
          </>
        )}
      </nav>

      <div className="grid grid-cols-1 gap-[var(--spacing-xl)] lg:grid-cols-[minmax(0,420px)_1fr]">
        <div className="aspect-square overflow-hidden rounded-2xl border border-border bg-surface-sunken">
          {product.image ? (
            <img src={product.image} alt={product.product_name} className="h-full w-full object-contain" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Icon name="image" size="3rem" className="text-ink-muted" />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-[var(--spacing-md)]">
          <div className="flex flex-wrap items-center gap-[var(--spacing-xs)]">
            {product.brand && <span className="text-sm font-semibold text-brand">{product.brand.name}</span>}
            {product.is_verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-info-bg px-2 py-0.5 text-[10px] font-extrabold uppercase text-info">
                <Icon name="shield-halved" size="0.6rem" /> Verified
              </span>
            )}
          </div>

          <h1 className="m-0 text-2xl font-black text-ink">{product.product_title !== '' ? product.product_title : product.product_name}</h1>

          {product.short_description !== '' && <p className="m-0 text-sm text-ink-sub">{product.short_description}</p>}

          <div className="flex flex-wrap items-center gap-[var(--spacing-sm)] text-xs text-ink-muted">
            {product.rating_average !== null && product.rating_average > 0 && (
              <span className="flex items-center gap-1">
                <Icon name="star-filled" size="0.8rem" className="text-gold" /> {product.rating_average} ({product.review_count} reviews)
              </span>
            )}
            <span className="flex items-center gap-1">
              <Icon name="eye" size="0.8rem" /> {product.view_count} views
            </span>
            <span className="flex items-center gap-1">
              <Icon name="cart" size="0.8rem" /> {product.total_sales} sold
            </span>
          </div>

          {!product.price_hidden && product.show_selling_price ? (
            <div className="flex items-baseline gap-[var(--spacing-sm)]">
              <span className="text-3xl font-black text-ink">
                {product.currency} {product.fmt_final_price ?? product.fmt_selling_price}
              </span>
              {product.show_brand_price && product.fmt_brand_price !== null && product.fmt_brand_price !== product.fmt_final_price && (
                <span className="text-base text-ink-muted line-through">
                  {product.currency} {product.fmt_brand_price}
                </span>
              )}
              {product.discount_percentage !== null && product.discount_percentage > 0 && (
                <span className="rounded-full bg-danger-bg px-2 py-0.5 text-xs font-extrabold text-danger">
                  -{product.discount_percentage}%
                </span>
              )}
            </div>
          ) : (
            <div className="text-lg font-bold text-ink-sub">Contact seller for price</div>
          )}

          <div className="flex items-center gap-[var(--spacing-xs)] text-sm">
            <span
              className={
                product.stock_status === 'out_of_stock'
                  ? 'inline-flex items-center gap-1 rounded-full bg-danger-bg px-3 py-1 text-xs font-bold text-danger'
                  : product.stock_status === 'low_stock'
                    ? 'inline-flex items-center gap-1 rounded-full bg-warning-bg px-3 py-1 text-xs font-bold text-warning'
                    : 'inline-flex items-center gap-1 rounded-full bg-success-bg px-3 py-1 text-xs font-bold text-success'
              }
            >
              <Icon name="box" size="0.7rem" /> {product.stock} in stock
            </span>
            <span className="text-ink-muted">{product.condition_display}</span>
          </div>

          <Link
            to={routes.productEdit.build(slug)}
            className="inline-flex w-fit items-center gap-[var(--spacing-xs)] rounded-full border border-border-strong px-[var(--spacing-lg)] py-[var(--spacing-xs)] text-sm font-semibold text-ink-sub hover:bg-surface-hover"
          >
            <Icon name="pen" size="0.8rem" /> Edit product
          </Link>
        </div>
      </div>

      {product.description !== '' && (
        <section className="mt-[var(--spacing-2xl)]">
          <h2 className="mb-[var(--spacing-sm)] text-lg font-bold text-ink">Description</h2>
          <p className="whitespace-pre-line text-sm text-ink-sub">{product.description}</p>
        </section>
      )}

      {product.features.length > 0 && (
        <section className="mt-[var(--spacing-xl)]">
          <h2 className="mb-[var(--spacing-sm)] text-lg font-bold text-ink">Key features</h2>
          <ul className="m-0 list-disc space-y-1 pl-[var(--spacing-lg)] text-sm text-ink-sub">
            {product.features.map((feature, index) => (
              <li key={index}>{feature}</li>
            ))}
          </ul>
        </section>
      )}

      {Object.keys(product.specifications).length > 0 && (
        <section className="mt-[var(--spacing-xl)]">
          <h2 className="mb-[var(--spacing-sm)] text-lg font-bold text-ink">Specifications</h2>
          <dl className="grid grid-cols-1 gap-x-[var(--spacing-lg)] gap-y-[var(--spacing-xs)] sm:grid-cols-2">
            {Object.entries(product.specifications).map(([key, value]) => (
              <div key={key} className="flex justify-between gap-[var(--spacing-md)] border-b border-border py-[var(--spacing-xs)] text-sm">
                <dt className="text-ink-muted">{key}</dt>
                <dd className="m-0 font-medium text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {product.warrenty_info !== '' && (
        <section className="mt-[var(--spacing-xl)]">
          <h2 className="mb-[var(--spacing-sm)] text-lg font-bold text-ink">Warranty</h2>
          <p className="whitespace-pre-line text-sm text-ink-sub">{product.warrenty_info}</p>
        </section>
      )}

      {product.dealer && (
        <section className="mt-[var(--spacing-2xl)] flex flex-wrap items-center gap-[var(--spacing-md)] rounded-2xl border border-border bg-surface p-[var(--spacing-lg)]">
          {product.dealer.profile_photo ? (
            <img src={product.dealer.profile_photo} alt="" className="h-14 w-14 rounded-full object-cover" />
          ) : (
            <Icon name="circle-user" size="2.5rem" className="text-ink-muted" />
          )}
          <div>
            <div className="flex items-center gap-[var(--spacing-xs)] text-sm font-bold text-ink">
              {product.dealer.business_name !== '' ? product.dealer.business_name : product.dealer.profile_name}
              {product.dealer.is_verified && <Icon name="shield-halved" size="0.8rem" className="text-info" />}
            </div>
            {product.dealer.profile_tagline !== '' && <div className="text-xs text-ink-muted">{product.dealer.profile_tagline}</div>}
            <div className="mt-1 flex flex-wrap gap-[var(--spacing-md)] text-xs text-ink-muted">
              <span>{product.dealer.follower_count} followers</span>
              {product.dealer.location_display !== '' && <span>{product.dealer.location_display}</span>}
            </div>
          </div>
        </section>
      )}

      <ProductRow title="Related products" products={product.related_products} />
      <ProductRow title="You may also like" products={product.suggested_products} />
      <ProductRow title="More from this seller" products={product.dealer_products} />
    </div>
  );
}
