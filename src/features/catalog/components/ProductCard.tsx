import { Link } from 'react-router-dom';

import { routes } from '../../../app/routes';
import { Icon } from '../../../components/icons';
import type { CatalogProductCard } from '../../../api';

/**
 * A product card for the brand/category/subcategory product grids.
 *
 * Prices are pre-formatted strings from `_format_products()` (see
 * `schemas/catalog.ts`) — this renders them as given rather than
 * reformatting, same rule the discovery grid follows.
 */
export function ProductCard({ product }: { readonly product: CatalogProductCard }) {
  return (
    <Link
      to={routes.productDetail.build(product.slug)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition-transform hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative aspect-square overflow-hidden bg-surface-sunken">
        {product.image ? (
          <img
            src={product.image}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Icon name="image" size="1.75rem" className="text-ink-muted" />
          </div>
        )}
        {product.discount_badge !== null && (
          <span className="absolute left-2 top-2 rounded-full bg-danger px-2 py-0.5 text-[10px] font-extrabold text-white">
            {product.discount_badge}
          </span>
        )}
        {product.stock_badge !== null && (
          <span className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white">
            {product.stock_badge}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-[var(--spacing-xs)] p-[var(--spacing-md)]">
        <div className="line-clamp-2 text-sm font-semibold text-ink">{product.title}</div>

        <div className="flex items-baseline gap-[var(--spacing-xs)]">
          {product.final_price !== null && (
            <span className="text-base font-bold text-ink">{product.final_price}</span>
          )}
          {product.selling_price !== null && product.selling_price !== product.final_price && (
            <span className="text-xs text-ink-muted line-through">{product.selling_price}</span>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-[var(--spacing-sm)] border-t border-border pt-[var(--spacing-xs)] text-[11px] text-ink-muted">
          {product.rating !== null && product.rating > 0 && (
            <span className="flex items-center gap-1">
              <Icon name="star-filled" size="0.7rem" className="text-gold" />
              {product.rating} ({product.review_count})
            </span>
          )}
          <span className="flex items-center gap-1">
            <Icon name="eye" size="0.7rem" />
            {product.views}
          </span>
        </div>

        {product.dealer_name !== '' && (
          <div className="flex items-center gap-[var(--spacing-xs)] text-[11px] text-ink-muted">
            {product.dealer_photo ? (
              <img src={product.dealer_photo} alt="" className="h-4 w-4 rounded-full object-cover" />
            ) : (
              <Icon name="circle-user" size="0.8rem" />
            )}
            <span className="line-clamp-1">{product.dealer_name}</span>
          </div>
        )}
      </div>
    </Link>
  );
}

export function ProductGrid({ products }: { readonly products: readonly CatalogProductCard[] }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-[var(--spacing-lg)]">
      {products.map((product) => (
        <ProductCard key={product.uuid} product={product} />
      ))}
    </div>
  );
}
