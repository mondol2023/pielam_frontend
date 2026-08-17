import type { FeedType } from './schemas/feed';
import type { ProfileProductSort } from './clients/profile';

/**
 * Query keys, as one hierarchy.
 *
 * TanStack Query identifies and invalidates by key prefix, which makes a stray
 * inline `['feed']` at a call site an actual bug rather than a style problem:
 * `invalidateQueries({ queryKey: keys.feed.all })` silently misses it, and the
 * feed keeps showing stale data after a follow. Every key in the app is
 * constructed here so prefixes are structural instead of coincidental.
 *
 * Two rules the shapes follow:
 *
 *   - Broad prefixes come first, narrow parameters last, so `keys.feed.all` is a
 *     prefix of every feed key and invalidating it catches all of them.
 *   - Parameter objects are the *last* element and are built with keys in a
 *     fixed order. TanStack hashes them order-independently, but a stable order
 *     keeps the devtools readable and diffs meaningful.
 *
 * `as const` throughout: without it these widen to `string[]`, and two different
 * keys become mutually assignable, which defeats the point of having types on
 * them at all.
 */
export const queryKeys = {
  search: {
    all: ['search'] as const,
    byQuery: (query: string) => ['search', query] as const,
  },

  feed: {
    all: ['feed'] as const,
    /** The public, CDN-cached list. Deliberately keyed apart from the personalised one. */
    public: (pageSize: number) => ['feed', 'public', { pageSize }] as const,
    /**
     * The signed-in list. Separate root from `public` on purpose — sharing a key
     * would let a signed-out cache entry hydrate a signed-in view, showing a
     * feed with every follow button in the wrong state.
     */
    personalized: (type: FeedType, pageSize: number) =>
      ['feed', 'personalized', { type, pageSize }] as const,
  },

  discovery: {
    all: ['discovery'] as const,
    /**
     * The grid. `filters` is the *whole* parameter set, so changing sort or
     * filter is a new key and a new fetch rather than a mutation of the running
     * one — which is what keeps a slow page-3 response from landing in a grid
     * the user has since re-filtered.
     */
    products: (filters: DiscoveryFilterKey) => ['discovery', 'products', filters] as const,
    /** Keyed without parameters: the facet lists do not depend on the current filter. */
    facets: ['discovery', 'facets'] as const,
  },

  notifications: {
    all: ['notifications'] as const,
    unreadCount: ['notifications', 'unread-count'] as const,
    latest: ['notifications', 'latest'] as const,
  },

  products: {
    all: ['products'] as const,
    detail: (productId: string) => ['products', productId] as const,
    myRating: (productId: string) => ['products', productId, 'my-rating'] as const,
  },

  profile: {
    all: ['profile'] as const,
    /** Root for one user, so following them can invalidate everything about them at once. */
    byUser: (username: string) => ['profile', username] as const,
    products: (username: string, filters: ProfileProductFilters) =>
      ['profile', username, 'products', filters] as const,
    services: (username: string, serviceType: string | undefined) =>
      ['profile', username, 'services', { serviceType: serviceType ?? null }] as const,
  },

  dashboard: {
    all: ['dashboard'] as const,
  },

  security: {
    all: ['security'] as const,
    sessions: ['security', 'sessions'] as const,
  },

  catalog: {
    all: ['catalog'] as const,
    brands: (filters: CatalogListFilters) => ['catalog', 'brands', filters] as const,
    brandDetail: (slug: string) => ['catalog', 'brands', slug, 'detail'] as const,
    brandProducts: (slug: string, filters: CatalogListFilters) =>
      ['catalog', 'brands', slug, 'products', filters] as const,
    categories: (filters: CatalogListFilters) => ['catalog', 'categories', filters] as const,
    categoryFormOptions: ['catalog', 'categories', 'form-options'] as const,
    categoryDetail: (slug: string) => ['catalog', 'categories', slug, 'detail'] as const,
    categoryProducts: (slug: string, filters: CatalogListFilters) =>
      ['catalog', 'categories', slug, 'products', filters] as const,
    subcategories: (filters: CatalogListFilters) => ['catalog', 'subcategories', filters] as const,
    subcategoryFormOptions: ['catalog', 'subcategories', 'form-options'] as const,
    subcategoryDetail: (slug: string) => ['catalog', 'subcategories', slug, 'detail'] as const,
    subcategoryProducts: (slug: string, filters: CatalogListFilters) =>
      ['catalog', 'subcategories', slug, 'products', filters] as const,
    productDetail: (slug: string) => ['catalog', 'products', slug, 'detail'] as const,
    productEdit: (slug: string) => ['catalog', 'products', slug, 'edit'] as const,
  },
} as const;

/**
 * The parameter set that identifies one discovery result list.
 *
 * `null` rather than `undefined` for every absent value, for the reason spelled
 * out under {@link profileProductFilters}: TanStack's key hash drops `undefined`
 * properties, so "no filter" and "filter omitted" would collide.
 */
export interface DiscoveryFilterKey {
  readonly filter: string | null;
  readonly sort: string;
  readonly q: string | null;
}

export function discoveryFilterKey(
  input: {
    readonly filter?: string | undefined;
    readonly sort?: string | undefined;
    readonly q?: string | undefined;
  } = {},
): DiscoveryFilterKey {
  const query = input.q?.trim() ?? '';
  return {
    filter: input.filter === undefined || input.filter === '' ? null : input.filter,
    sort: input.sort ?? 'newest',
    q: query === '' ? null : query,
  };
}

/**
 * The filter set that identifies a profile products page.
 *
 * A named type rather than an inline object literal because it is the cache
 * key's identity: adding a filter to the request without adding it here would
 * make two different result sets share one cache entry, and the second one
 * would never be fetched.
 */
export interface ProfileProductFilters {
  readonly q: string | null;
  readonly category: number | null;
  readonly brand: number | null;
  readonly stock: string | null;
  readonly sort: ProfileProductSort;
}

/**
 * Normalises optional filters into the exact shape above.
 *
 * `undefined` is not a valid key member — TanStack's hash function drops
 * `undefined` properties, so `{q: undefined, sort: 'newest'}` and
 * `{sort: 'newest'}` hash identically while `{q: null, …}` does not. Coercing to
 * `null` here means "no filter" has one representation everywhere.
 */
export function profileProductFilters(
  input: {
    readonly q?: string | undefined;
    readonly category?: number | undefined;
    readonly brand?: number | undefined;
    readonly stock?: string | undefined;
    readonly sort?: ProfileProductSort | undefined;
  } = {},
): ProfileProductFilters {
  return {
    q: input.q?.trim() ?? null,
    category: input.category ?? null,
    brand: input.brand ?? null,
    stock: input.stock ?? null,
    sort: input.sort ?? 'newest',
  };
}

/**
 * The parameter set that identifies one catalog list page (brands,
 * categories, subcategories, or one entity's product grid) — mirrors the
 * `{ q, type, sort, page }` shape every `*ListView` reads off `request.GET`
 * (see `clients/catalog.ts`'s `listQuery`).
 *
 * `null` rather than `undefined` for absent filters, same reasoning as
 * {@link discoveryFilterKey}: TanStack's key hash drops `undefined`
 * properties, so two different "no filter" requests would collide with a
 * request that explicitly filters by an empty value.
 */
export interface CatalogListFilters {
  readonly q: string | null;
  readonly type: string | null;
  readonly sort: string | null;
  readonly page: number;
}

export function catalogListFilters(
  input: {
    readonly q?: string | undefined;
    readonly type?: string | undefined;
    readonly sort?: string | undefined;
    readonly page?: number | undefined;
  } = {},
): CatalogListFilters {
  const query = input.q?.trim() ?? '';
  return {
    q: query === '' ? null : query,
    type: input.type === undefined || input.type === '' ? null : input.type,
    sort: input.sort === undefined || input.sort === '' ? null : input.sort,
    page: input.page ?? 1,
  };
}

export type QueryKeys = typeof queryKeys;
