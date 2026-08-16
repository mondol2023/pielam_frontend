import { z } from 'zod';

import { count, imageUrl, lenientArray, looseString, numeric } from './common';

/**
 * `GET /customer/api/dashboard/` — `ProfessionalDashboardView` in
 * `apps/customer/views/dashboard.py`.
 *
 * The view is deliberately split into a public "shell" (trending products,
 * featured brands/categories — CDN-cached, identical for every visitor) and a
 * tiny per-user "fragment" merged in as `user`. Everything below mirrors that
 * split; `user` is `null` for anonymous visitors rather than the key being
 * absent, so the schema makes it nullable rather than optional.
 *
 * This is *not* the same payload as `ProfessionalDashboardTemplateView` (the
 * HTML page) — that view additionally computes `profile`/`engine`/`account`/
 * `viewers` for the template. The JSON endpoint only ever returns the four
 * fields below, so the dashboard page built on top of this client shows the
 * trending/featured shell plus the small activity fragment, not the fuller
 * profile snapshot the Django template renders.
 */

const trendingProductSchema = z.object({
  id: looseString,
  name: looseString,
  slug: looseString,
  image: imageUrl,
  price: numeric,
  discount_pct: numeric,
  views: count,
  sales: count,
  rating: numeric,
});

export type TrendingProduct = z.infer<typeof trendingProductSchema>;

const featuredBrandSchema = z.object({
  id: looseString,
  name: looseString,
  slug: looseString,
  logo: imageUrl,
});

export type FeaturedBrand = z.infer<typeof featuredBrandSchema>;

const featuredCategorySchema = z.object({
  id: looseString,
  name: looseString,
  slug: looseString,
  image: imageUrl,
});

export type FeaturedCategory = z.infer<typeof featuredCategorySchema>;

/** The per-user fragment. `null` for anonymous visitors. */
const dashboardUserSchema = z.object({
  wishlist_count: count,
  order_count: count,
  role: looseString,
  display_name: looseString,
});

export type DashboardUser = z.infer<typeof dashboardUserSchema>;

export const dashboardSchema = z.object({
  /** Unix epoch seconds (`time.time()`), not an ISO string — kept numeric. */
  generated_at: numeric,
  trending_products: lenientArray(trendingProductSchema),
  featured_brands: lenientArray(featuredBrandSchema),
  featured_categories: lenientArray(featuredCategorySchema),
  user: dashboardUserSchema.nullable().catch(null),
});

export type Dashboard = z.infer<typeof dashboardSchema>;
