import { endpoints } from '../endpoints';
import { httpClient } from '../httpClient';
import {
  followResultSchema,
  profileProductsPageSchema,
  profileServicesPageSchema,
  type FollowResult,
  type ProfileProductsPage,
  type ProfileServicesPage,
} from '../schemas/profile';
import type { HttpClient } from '../../lib/http';

/**
 * Public profiles: the two paginated tabs, and follow/unfollow.
 *
 * These endpoints page by number, not by cursor, which means they inherit the
 * usual offset-pagination hazard — a row inserted at the top between requests
 * pushes one row from page 1 onto page 2, and the reader sees it twice. The
 * backend orders by `-created_at` and this is exactly the collection new rows
 * land at the top of, so it is not hypothetical. Dedupe by `uuid` when
 * concatenating pages; do not assume the pages are disjoint.
 */

export interface ProfilePageOptions {
  readonly page?: number | undefined;
  readonly signal?: AbortSignal | undefined;
}

export interface ProfileProductsOptions extends ProfilePageOptions {
  readonly q?: string | undefined;
  readonly category?: number | undefined;
  readonly brand?: number | undefined;
  readonly stock?: 'in_stock' | 'out_of_stock' | undefined;
  readonly sort?: ProfileProductSort | undefined;
}

/** The keys `_SORT_MAP` accepts. Anything else falls back to `newest` server-side. */
export const PROFILE_PRODUCT_SORTS = [
  'newest',
  'oldest',
  'price_asc',
  'price_desc',
  'popular',
  'top_rated',
  'best_sell',
] as const;

export type ProfileProductSort = (typeof PROFILE_PRODUCT_SORTS)[number];

export interface ProfileClient {
  fetchProducts(username: string, options?: ProfileProductsOptions): Promise<ProfileProductsPage>;
  fetchServices(
    username: string,
    options?: ProfilePageOptions & { readonly serviceType?: string | undefined },
  ): Promise<ProfileServicesPage>;
  follow(username: string, options?: { readonly signal?: AbortSignal | undefined }): Promise<FollowResult>;
  unfollow(username: string, options?: { readonly signal?: AbortSignal | undefined }): Promise<FollowResult>;
}

export function createProfileClient(http: HttpClient): ProfileClient {
  return {
    async fetchProducts(username, options = {}) {
      return http.get(endpoints.profileProducts(username), {
        /*
         * `buildQueryString` drops `undefined` entries, so an unset filter
         * contributes no parameter at all rather than `?category=undefined` —
         * which Django's `.isdigit()` guard would ignore, but which would also
         * make every unfiltered request a distinct cache key.
         */
        query: {
          page: options.page,
          q: options.q,
          category: options.category,
          brand: options.brand,
          stock: options.stock,
          sort: options.sort,
        },
        schema: profileProductsPageSchema,
        signal: options.signal,
      });
    },

    async fetchServices(username, options = {}) {
      return http.get(endpoints.profileServices(username), {
        /* Note the parameter name: this view reads `services_page`, not `page`. */
        query: { services_page: options.page, service_type: options.serviceType },
        schema: profileServicesPageSchema,
        signal: options.signal,
      });
    },

    async follow(username, options = {}) {
      return http.post(endpoints.follow(username), {
        schema: followResultSchema,
        signal: options.signal,
        retry: false,
      });
    },

    async unfollow(username, options = {}) {
      return http.post(endpoints.unfollow(username), {
        schema: followResultSchema,
        signal: options.signal,
        retry: false,
      });
    },
  };
}

export const profileClient = createProfileClient(httpClient);
