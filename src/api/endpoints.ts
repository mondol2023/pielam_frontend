/**
 * Endpoint registry — every backend path the app calls, in one place.
 *
 * The templates never had this. `search.html` hard-coded `/ajax/search/?q=`,
 * `home.html` read its URL out of a `data-` attribute Django rendered, and the
 * discovery page built `/product/${slug}/` inline. Three files, three
 * conventions, and no way to tell what the frontend actually depends on.
 *
 * The rules here:
 *
 *   - Every path is a function or a constant. Nothing is spelled out at a call
 *     site, so renaming a Django route is one edit.
 *   - Every interpolated segment goes through `segment()`, which percent-encodes
 *     it. A slug is server data, and server data containing `../` or `?` must
 *     not be able to retarget a request.
 *   - Paths carry Django's trailing slash. `APPEND_SLASH` would otherwise turn
 *     each call into a 301 that drops the request body on POST.
 *
 * Verified against `apps/ponno/web_urls.py`, `apps/customer/web_urls.py` and
 * `apps/notify/web_urls.py`. Endpoints that return HTML rather than JSON are
 * deliberately absent — they belong to `routes.ts`, not here.
 */

import { segment } from '../lib/http';

export const endpoints = {
  /* ── ponno ─────────────────────────────────────────────────────────── */

  /** Typeahead. Returns a bare array; fewer than 2 characters yields `[]`. */
  search: '/ajax/search/',

  /**
   * Global feed, keyset-paginated. Public and CDN-cached — the backend marks it
   * `public, max-age=20`, so it must never be asked for per-user data.
   */
  feedPage: '/engine/feed/',
  /** The same feed, login-gated and personalised (`is_following`, `is_own_post`). */
  feedLoadMore: '/engine/load-more/',

  /**
   * The discovery grid, and the facet lists that filter it.
   *
   * **Neither route exists yet.** `DiscoveryEngineView` puts all of this in
   * template context and has no JSON path — see the header of
   * `schemas/discovery.ts` for the contract and why it is specified here rather
   * than worked around. Listed in the registry so the dependency is visible
   * instead of buried in a component.
   */
  discoveryProducts: '/api/discovery/',
  discoveryFacets: '/api/discovery/facets/',

  wishlistToggle: (productId: string) => `/wishlist/toggle/${segment(productId)}/`,
  rateProduct: (productId: string) => `/rate/${segment(productId)}/`,
  myRating: (productId: string) => `/rate/${segment(productId)}/me/`,
  shareProduct: (productId: string) => `/share/${segment(productId)}/`,
  /** Sub-categories belonging to one category, for dependent selects. */
  subCategoriesForCategory: '/sub-categories/',

  /**
   * Product catalog management — brands, categories, subcategories, products.
   *
   * **None of these exist on the backend yet.** Every path below currently
   * renders an HTML page (`ponno/{brand,category,sub_category}_*.html`,
   * `product_{upload,edit}.html`); see `schemas/catalog.ts`'s header for why
   * they are listed here anyway. The path shapes match `apps/ponno/web_urls.py`
   * exactly, so the day a view grows a JSON branch, only its response format
   * changes — not this registry.
   */
  brandList: '/brand/',
  brandCreate: '/brand/create/',
  brandDetail: (slug: string) => `/brand/${segment(slug)}/`,
  brandEdit: (slug: string) => `/brand/${segment(slug)}/edit/`,

  categoryList: '/category/',
  categoryCreate: '/category/create/',
  categoryDetail: (slug: string) => `/category/${segment(slug)}/`,
  categoryEdit: (slug: string) => `/category/${segment(slug)}/edit/`,

  subcategoryList: '/subcategory/',
  subcategoryCreate: '/sub_categories/create/',
  subcategoryDetail: (slug: string) => `/subcategory/${segment(slug)}/`,
  subcategoryEdit: (slug: string) => `/sub_categories/${segment(slug)}/edit/`,

  productDetail: (slug: string) => `/product/${segment(slug)}/`,
  productUpload: '/product/upload/',
  productEdit: (slug: string) => `/product/${segment(slug)}/edit/`,

  /* ── notify ────────────────────────────────────────────────────────── */

  unreadCount: '/notifications/unread-count/',
  latestNotifications: '/notifications/latest/',
  markNotificationRead: (uuid: string) => `/notifications/${segment(uuid)}/read/`,
  markAllNotificationsRead: '/notifications/read-all/',

  /* ── customer ──────────────────────────────────────────────────────── */

  dashboard: '/customer/api/dashboard/',
  follow: (username: string) => `/customer/follow/${segment(username)}/`,
  unfollow: (username: string) => `/customer/unfollow/${segment(username)}/`,
  profileProducts: (username: string) =>
    `/customer/profile/${segment(username)}/products/load-more/`,
  profileServices: (username: string) =>
    `/customer/profile/${segment(username)}/services/load-more/`,

  /* ── dispos / web_urls.py (mounted at 'engine/') ──────────────────────
   *
   * `identity/settings/` is deliberately absent: `IdentitySettingsView`
   * renders `security/identity_settings.html` via `render()`, not JSON — see
   * `features/security/IdentitySettingsPage.tsx`'s header comment.
   */
  changePassword: '/engine/security/password/change/',
  setup2fa: '/engine/security/2fa/setup/',
  verify2fa: '/engine/security/2fa/verify/',
  disable2fa: '/engine/security/2fa/disable/',
  sessions: '/engine/security/sessions/',
  /**
   * No `<session_key>` segment — `TerminateSessionView(request, session_key)`
   * needs one, but `dispos/web_urls.py` wires this path straight to it with no
   * captured group. See `schemas/security.ts`'s header comment.
   */
  terminateSession: '/engine/security/sessions/terminate/',
  regenerateJwt: '/engine/security/jwt/regenerate/',
  /** A file download (`Content-Disposition: attachment`), not a JSON call — see `clients/security.ts`. */
  dataExport: '/engine/data/export/',
  deactivateAccount: '/engine/account/deactivate/',
  deleteAccount: '/engine/account/delete/',
} as const;

export type Endpoints = typeof endpoints;
