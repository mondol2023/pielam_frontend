/**
 * Route registry.
 *
 * Every path the app can navigate to, in one place. The templates called
 * `{% url 'ponno:brand_list' %}` — a name resolved by Django at render time, so
 * a moved URL updated everywhere at once. React has no equivalent, so this file
 * *is* the equivalent: components import a builder, never a string literal.
 *
 * The paths deliberately mirror each app's `web_urls.py` one-for-one. That is what
 * makes the SPA droppable behind the same reverse proxy as Django — a link
 * shared from either side resolves on the other, and a page we have not ported
 * yet can fall through to the server without the URL changing.
 *
 * Parameterised routes appear twice: `pattern` for `<Route path>`, and a builder
 * for call sites. The builder encodes its arguments, so a slug containing `/` or
 * `?` cannot break out of its segment.
 */

const enc = encodeURIComponent;

export const routes = {
  /* ── ponno / web_urls.py (mounted at '') ─────────────────────────────── */
  discovery: '/',
  home: '/home',
  about: '/about/',
  privacyPolicy: '/privacy-policy/',
  termsOfService: '/terms-of-service/',

  productDetail: {
    pattern: '/product/:slug/',
    build: (slug: string) => `/product/${enc(slug)}/`,
  },
  productUpload: '/product/upload/',
  productEdit: {
    pattern: '/product/:slug/edit/',
    build: (slug: string) => `/product/${enc(slug)}/edit/`,
  },

  brandList: '/brand/',
  brandCreate: '/brand/create/',
  brandProducts: {
    pattern: '/brand/:brandSlug/',
    build: (slug: string) => `/brand/${enc(slug)}/`,
  },
  brandEdit: {
    pattern: '/brand/:slug/edit/',
    build: (slug: string) => `/brand/${enc(slug)}/edit/`,
  },

  categoryList: '/category/',
  categoryCreate: '/category/create/',
  categoryProducts: {
    pattern: '/category/:categorySlug/',
    build: (slug: string) => `/category/${enc(slug)}/`,
  },
  categoryEdit: {
    pattern: '/category/:slug/edit/',
    build: (slug: string) => `/category/${enc(slug)}/edit/`,
  },

  subcategoryList: '/subcategory/',
  subcategoryCreate: '/sub_categories/create/',
  subcategoryProducts: {
    pattern: '/subcategory/:categorySlug/',
    build: (slug: string) => `/subcategory/${enc(slug)}/`,
  },
  subcategoryEdit: {
    pattern: '/sub_categories/:slug/edit/',
    build: (slug: string) => `/sub_categories/${enc(slug)}/edit/`,
  },

  /* ── customer / web_urls.py (mounted at 'customer/') ─────────────────── */
  signIn: '/customer/signin/',
  signUp: '/customer/signup/',
  forgotPassword: '/customer/forgot-password/',
  logout: '/customer/logout/',
  profile: '/customer/profile/',
  profileEdit: '/customer/edit_profile/',
  profileManager: '/customer/profile_manager/',
  dashboard: '/customer/dashboard/',
  publicProfile: {
    pattern: '/customer/profile_view/:username/',
    build: (username: string) => `/customer/profile_view/${enc(username)}/`,
  },

  /* ── notify / web_urls.py (mounted at 'notifications/') ──────────────── */
  notifications: '/notifications/',

  /* ── dispos / web_urls.py (mounted at 'engine/') ─────────────────────── */
  engine: '/engine/',
  personalEngine: '/engine/personal/engine/',
  personalProfile: '/engine/personal/profile/',
  businessProfile: '/engine/business/profile/',
  businessProfileCreate: '/engine/create_business_profile/',
  businessProfileEdit: '/engine/edit_business_profile/',
  serviceProfile: '/engine/service/profile/',
  identitySettings: '/engine/identity/settings/',
  changePassword: '/engine/security/password/change/',
  sessions: '/engine/security/sessions/',
  setup2fa: '/engine/security/2fa/setup/',
} as const;

/**
 * Paths that stay with Django rather than being handled by the router.
 *
 * `allauth` owns the entire OAuth handshake — it sets state cookies, talks to
 * Google, and redirects back. A client-side route would break that chain, so
 * these must be real navigations (`<a href>` / `location.assign`), never
 * `<Link>`. Naming them here keeps that decision reviewable instead of being an
 * unexplained raw `href` at one call site.
 */
export const serverRoutes = {
  googleLogin: '/accounts/google/login/',
  djangoAdmin: '/admin/',
} as const;

/** The query parameter the discovery page reads its search term from. */
export const SEARCH_PARAM = 'q';

/** Builds a discovery-page URL carrying a search term. */
export function discoveryWithQuery(query: string): string {
  const trimmed = query.trim();
  return trimmed === '' ? routes.discovery : `${routes.discovery}?${SEARCH_PARAM}=${enc(trimmed)}`;
}
