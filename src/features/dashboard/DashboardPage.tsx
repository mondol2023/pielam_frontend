import { motion } from 'motion/react';

import { Icon } from '../../components/icons';
import { formatCount } from '../../lib/format';
import { fadeUpItem, staggerContainer } from '../../lib/motion';
import type { DashboardUser } from '../../api';

import { FeaturedBrands } from './FeaturedBrands';
import { FeaturedCategories } from './FeaturedCategories';
import { TrendingProducts } from './TrendingProducts';
import { useDashboard } from './useDashboard';

/**
 * `backend/templates/customer/dashboard.html`, backed by `GET
 * /customer/api/dashboard/`.
 *
 * The JSON endpoint is a strict subset of what the template renders — no
 * `profile`/`engine`/`account`/`viewers` data exists over JSON (see
 * `useDashboard.ts`) — so this page shows the trending/featured shell plus the
 * small per-user activity fragment, not the fuller snapshot the Django page
 * renders. That is an accepted scope limit, not a bug.
 */
export function DashboardPage() {
  const { dashboard, isLoading, isError, refetch } = useDashboard();
  const user = dashboard?.user ?? null;

  return (
    <div className="mx-auto w-full max-w-[1400px] px-[var(--content-pad)] py-[var(--spacing-2xl)]">
      {user && <UserSummary user={user} />}

      {isLoading && <DashboardSkeleton />}

      {isError && (
        <div className="flex flex-col items-center gap-[var(--spacing-sm)] rounded-xl border border-border bg-surface p-[var(--spacing-2xl)] text-center" role="alert">
          <Icon name="circle-exclamation" size="2rem" className="text-danger" />
          <p className="m-0 text-ink-sub">We could not load the dashboard. It is usually the connection, not you.</p>
          <button
            type="button"
            onClick={refetch}
            className="rounded-full bg-brand px-[var(--spacing-md)] py-[var(--spacing-xs)] text-sm font-semibold text-white"
          >
            Try again
          </button>
        </div>
      )}

      {!isLoading && !isError && dashboard && (
        <>
          {dashboard.trending_products.length === 0 &&
          dashboard.featured_brands.length === 0 &&
          dashboard.featured_categories.length === 0 ? (
            <div className="flex flex-col items-center gap-[var(--spacing-sm)] rounded-xl border border-border bg-surface p-[var(--spacing-2xl)] text-center">
              <Icon name="satellite-dish" size="2rem" className="text-ink-muted" />
              <p className="m-0 text-ink-sub">Nothing to show yet. Check back soon.</p>
            </div>
          ) : (
            <>
              <TrendingProducts products={dashboard.trending_products} />
              <FeaturedBrands brands={dashboard.featured_brands} />
              <FeaturedCategories categories={dashboard.featured_categories} />
            </>
          )}
        </>
      )}
    </div>
  );
}

/* ── User summary strip ─────────────────────────────────────────────── */

function UserSummary({ user }: { readonly user: DashboardUser }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-[var(--spacing-2xl)] rounded-2xl bg-[linear-gradient(135deg,var(--nav-bg-from),var(--nav-bg-to))] px-[var(--spacing-xl)] py-[var(--spacing-lg)] text-white shadow-lg"
    >
      <h1 className="m-0 mb-[var(--spacing-md)] text-2xl font-black">
        Welcome back{user.display_name ? `, ${user.display_name}` : ''}
      </h1>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="flex flex-wrap gap-[var(--spacing-xl)]"
      >
        <motion.div variants={fadeUpItem} className="flex items-center gap-[var(--spacing-xs)]">
          <Icon name="heart" size="1.1rem" />
          <span className="text-lg font-bold">{formatCount(user.wishlist_count)}</span>
          <span className="text-sm text-white/80">Wishlisted</span>
        </motion.div>
        <motion.div variants={fadeUpItem} className="flex items-center gap-[var(--spacing-xs)]">
          <Icon name="box" size="1.1rem" />
          <span className="text-lg font-bold">{formatCount(user.order_count)}</span>
          <span className="text-sm text-white/80">Orders</span>
        </motion.div>
        {user.role && (
          <motion.div variants={fadeUpItem} className="flex items-center gap-[var(--spacing-xs)]">
            <Icon name="user" size="1.1rem" />
            <span className="text-sm text-white/80">{user.role}</span>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}

/* ── Loading skeleton ───────────────────────────────────────────────── */

/** Mirrors the trending-products grid shape so nothing reflows on load. */
function DashboardSkeleton() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-[var(--spacing-lg)]" aria-busy="true" aria-live="polite">
      {Array.from({ length: 8 }, (_, index) => (
        <div
          key={index}
          className="aspect-[3/4] animate-pulse rounded-xl bg-surface-sunken"
          aria-hidden="true"
        />
      ))}
      <span className="sr-only">Loading the dashboard…</span>
    </div>
  );
}
