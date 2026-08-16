import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { routes } from '../../app/routes';
import { Icon } from '../../components/icons';
import { fadeUpItem, liftable, revealViewport, staggerContainer } from '../../lib/motion';
import type { FeaturedBrand } from '../../api';

export interface FeaturedBrandsProps {
  readonly brands: readonly FeaturedBrand[];
}

export function FeaturedBrands({ brands }: FeaturedBrandsProps) {
  if (brands.length === 0) return null;

  return (
    <section className="mb-[var(--spacing-2xl)]">
      <h2 className="mb-[var(--spacing-md)] text-xl font-bold text-ink">Featured brands</h2>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={revealViewport}
        className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-[var(--spacing-lg)]"
      >
        {brands.map((brand) => (
          <motion.div key={brand.slug || brand.id} variants={fadeUpItem}>
            <motion.div {...liftable}>
              <Link
                to={routes.brandProducts.build(brand.slug)}
                className="flex flex-col items-center gap-[var(--spacing-sm)] rounded-xl border border-border bg-surface p-[var(--spacing-md)] text-center shadow-sm"
              >
                <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-surface-sunken">
                  {brand.logo === null ? (
                    <Icon name="building" size="1.5rem" className="text-ink-muted" />
                  ) : (
                    <img
                      src={brand.logo}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  )}
                </span>
                <span className="line-clamp-1 text-sm font-semibold text-ink">{brand.name}</span>
              </Link>
            </motion.div>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
