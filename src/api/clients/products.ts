import { endpoints } from '../endpoints';
import { httpClient } from '../httpClient';
import {
  myRatingSchema,
  rateProductSchema,
  shareProductSchema,
  wishlistToggleSchema,
  type MyRating,
  type RateProductResult,
  type ShareProductResult,
  type WishlistToggleResult,
} from '../schemas/products';
import type { HttpClient } from '../../lib/http';

/**
 * Product interactions.
 *
 * Every mutation here passes `retry: false` explicitly, even though the
 * transport already refuses to auto-retry unsafe methods. The redundancy is the
 * point: `wishlistToggle` *inverts* state rather than setting it, so a replayed
 * request undoes the user's action silently, and the day someone relaxes the
 * middleware's rule this file should still say no. There is no idempotency key
 * to make the replay safe.
 */

export interface RequestOptions {
  readonly signal?: AbortSignal | undefined;
}

export interface ProductsClient {
  toggleWishlist(productId: string, options?: RequestOptions): Promise<WishlistToggleResult>;
  rate(productId: string, rating: number, options?: RequestOptions): Promise<RateProductResult>;
  fetchMyRating(productId: string, options?: RequestOptions): Promise<MyRating>;
  share(productId: string, options?: RequestOptions): Promise<ShareProductResult>;
}

export const MIN_RATING = 1;
export const MAX_RATING = 5;

export function createProductsClient(http: HttpClient): ProductsClient {
  return {
    async toggleWishlist(productId, options = {}) {
      return http.post(endpoints.wishlistToggle(productId), {
        schema: wishlistToggleSchema,
        signal: options.signal,
        retry: false,
      });
    },

    async rate(productId, rating, options = {}) {
      /*
       * Clamped rather than trusted. The star widget can only produce 1–5, but
       * this is a public method and the backend answers a bad value with a 400
       * — a round trip to learn something the caller could have known. Clamping
       * is not a substitute for the server's check, which still runs.
       */
      const value = Math.min(Math.max(Math.round(rating), MIN_RATING), MAX_RATING);

      return http.post(endpoints.rateProduct(productId), {
        /*
         * Form-encoded, not JSON. `ProductRatingView` reads `request.POST`,
         * which Django populates only for `multipart/form-data` and
         * `application/x-www-form-urlencoded`. A JSON body arrives as an empty
         * `request.POST` and the view returns 400 with no hint why.
         */
        form: { rating: value },
        schema: rateProductSchema,
        signal: options.signal,
        retry: false,
      });
    },

    async fetchMyRating(productId, options = {}) {
      return http.get(endpoints.myRating(productId), {
        schema: myRatingSchema,
        signal: options.signal,
      });
    },

    async share(productId, options = {}) {
      return http.post(endpoints.shareProduct(productId), {
        schema: shareProductSchema,
        signal: options.signal,
        retry: false,
      });
    },
  };
}

export const productsClient = createProductsClient(httpClient);
