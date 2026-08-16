import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { routes } from '../../app/routes';
import { Icon } from '../../components/icons';
import { formatCount, formatDiscount, formatPrice } from '../../lib/format';
import { fadeUpItem, liftable, revealViewport, staggerContainer } from '../../lib/motion';
import type { TrendingProduct } from '../../api';

/**
 * `dashboard.html`'s "Trending Now" rail. `products` is already whatever the
 * backend ranked — no client-side sort — so this component only lays cards
 * out and formats the fields, the same division of labour as `PostCard`.
 */
export interface TrendingProductsProps {
  readonly products: readonly TrendingProduct[];
}

export function TrendingProducts({ products }: TrendingProductsProps) {
  if (products.length === 0) return null;

  return (
    <section className="mb-[var(--spacing-2xl)]">
      <h2 className="mb-[var(--spacing-md)] text-xl font-bold text-ink">Trending now</h2>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={revealViewport}
        className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-[var(--spacing-lg)]"
      >
        {products.map((product) => (
          <motion.div key={product.slug || product.id} variants={fadeUpItem}>
            <TrendingProductCard product={product} />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}

function TrendingProductCard({ product }: { readonly product: TrendingProduct }) {
  const price = formatPrice(product.price);
  const discount = formatDiscount(product.discount_pct);

  return (
    <motion.div {...liftable} className="h-full">
      <Link
        to={routes.productDetail.build(product.slug)}
        className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm"
      >
        <div className="relative aspect-square w-full overflow-hidden bg-surface-sunken">
          {product.image === null ? (
            <div className="flex h-full w-full items-center justify-center" aria-hidden="true">
              <Icon name="image" size="2rem" className="text-ink-muted" />
            </div>
          ) : (
            <img
              src={product.image}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          )}
          {discount !== null && (
            <span className="absolute left-2 top-2 rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-white">
              {discount}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-1 p-[var(--spacing-sm)]">
          <span className="line-clamp-2 text-sm font-semibold text-ink">{product.name}</span>
          <span className="text-base font-bold text-brand">{price ?? 'Price on request'}</span>
          <div className="mt-auto flex items-center justify-between text-xs text-ink-sub">
            {product.rating !== null && (
              <span className="flex items-center gap-1">
                <Icon name="star-filled" size="0.8rem" className="text-gold" />
                {product.rating.toFixed(1)}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Icon name="eye" size="0.8rem" />
              {formatCount(product.views)}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
