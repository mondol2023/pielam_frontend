import { endpoints } from '../endpoints';
import { httpClient } from '../httpClient';
import {
  discoveryFacetsSchema,
  discoveryPageSchema,
  type DiscoveryFacets,
  type DiscoveryPageData,
  type DiscoverySort,
} from '../schemas/discovery';
import type { HttpClient } from '../../lib/http';

/**
 * The discovery grid and its facets.
 *
 * Read the header of `../schemas/discovery.ts` first: these two paths do not
 * exist in `apps/ponno/web_urls.py` yet. They are the minimum JSON surface a
 * React discovery page needs, specified against data the Django view already
 * assembles.
 *
 * Everything else here follows the same rules as the other clients — a factory
 * over `HttpClient` so the page can be driven by a stub in tests, and every
 * parameter named exactly as `FilterParams` reads it.
 */

/**
 * One slug, not three.
 *
 * The template shows Brand, Category and SubCategory as separate chips, but all
 * three write to the same `?filter=` parameter and the backend resolves it
 * against whichever map contains it — so picking a brand and then a category
 * *replaces* the brand rather than narrowing within it. That is the server's
 * actual model, and the client reproduces it rather than pretending to a
 * compound filter it cannot honour. It is listed in the findings as a genuine
 * design bug; it is not this layer's to fix.
 */
export interface DiscoveryQuery {
  readonly filter?: string | undefined;
  readonly sort?: DiscoverySort | undefined;
  readonly q?: string | undefined;
  readonly page?: number | undefined;
  readonly signal?: AbortSignal | undefined;
}

export interface DiscoveryClient {
  fetchPage(query?: DiscoveryQuery): Promise<DiscoveryPageData>;
  fetchFacets(options?: { readonly signal?: AbortSignal | undefined }): Promise<DiscoveryFacets>;
}

export function createDiscoveryClient(http: HttpClient): DiscoveryClient {
  return {
    async fetchPage(query = {}) {
      return http.get(endpoints.discoveryProducts, {
        query: {
          filter: query.filter,
          sort: query.sort,
          q: query.q,
          page: query.page,
        },
        schema: discoveryPageSchema,
        signal: query.signal,
      });
    },

    async fetchFacets(options = {}) {
      return http.get(endpoints.discoveryFacets, {
        schema: discoveryFacetsSchema,
        signal: options.signal,
        /*
         * Facets are a few hundred rows of slugs and counts and they gate the
         * whole filter bar, so a slow response here blocks the page's controls
         * rather than its content. Failing fast and retrying is better than
         * holding the chips disabled for fifteen seconds.
         */
        timeoutMs: 8_000,
      });
    },
  };
}

export const discoveryClient = createDiscoveryClient(httpClient);
