import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { routes } from '../../app/routes';
import { Icon } from '../../components/icons';
import { fadeUpItem, liftable, revealViewport, staggerContainer } from '../../lib/motion';
import type { FeaturedCategory } from '../../api';

export interface FeaturedCategoriesProps {
  readonly categories: readonly FeaturedCategory[];
}

export function FeaturedCategories({ categories }: FeaturedCategoriesProps) {
  if (categories.length === 0) return null;

  return (
    <section className="mb-[var(--spacing-2xl)]">
      <h2 className="mb-[var(--spacing-md)] text-xl font-bold text-ink">Featured categories</h2>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={revealViewport}
        className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-[var(--spacing-lg)]"
      >
        {categories.map((category) => (
          <motion.div key={category.slug || category.id} variants={fadeUpItem}>
            <motion.div {...liftable}>
              <Link
                to={routes.categoryProducts.build(category.slug)}
                className="relative flex h-28 items-end overflow-hidden rounded-xl border border-border bg-surface-sunken shadow-sm"
              >
                {category.image === null ? (
                  <div className="flex h-full w-full items-center justify-center" aria-hidden="true">
                    <Icon name="layer-group" size="1.75rem" className="text-ink-muted" />
                  </div>
                ) : (
                  <img
                    src={category.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
                <span className="relative z-10 w-full bg-[linear-gradient(0deg,rgba(0,0,0,0.6),transparent)] px-[var(--spacing-sm)] py-[var(--spacing-xs)] text-sm font-semibold text-white">
                  {category.name}
                </span>
              </Link>
            </motion.div>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
