import { z } from 'zod';

import { count, flag, numeric } from './common';

/**
 * Product interactions — `apps/ponno/views/product_actions.py`.
 *
 * Every one of these is a POST whose response is the *authoritative new state*,
 * not an acknowledgement. That shapes how the UI uses them: toggle optimistically
 * for the tap-feedback, then overwrite local state with what came back. The
 * server's count is the only one that accounts for the other people who clicked
 * in the same second.
 *
 * None of these are auto-retried. `retryMiddleware` only retries safe methods,
 * and that restriction exists precisely for `wishlistToggle` — the endpoint
 * flips state rather than setting it, and there are no idempotency keys, so a
 * replayed request silently un-does the user's action.
 */

/** `POST /wishlist/toggle/<uuid>/`. `wishlisted` is the state *after* the toggle. */
export const wishlistToggleSchema = z.object({
  wishlisted: flag,
  wishlist_count: count,
});

export type WishlistToggleResult = z.infer<typeof wishlistToggleSchema>;

/**
 * `POST /rate/<uuid>/`.
 *
 * Sent as `application/x-www-form-urlencoded`, not JSON — the view reads
 * `request.POST['rating']`, which Django only populates for form encodings.
 * `created` distinguishes a first rating from an edit, which is the difference
 * between "Thanks for rating" and "Rating updated".
 */
export const rateProductSchema = z.object({
  rated: flag,
  user_rating: count,
  /** A `Decimal` average, so it may arrive as `"4.25"` rather than `4.25`. */
  rating_average: numeric,
  review_count: count,
  created: flag,
});

export type RateProductResult = z.infer<typeof rateProductSchema>;

/** `GET /rate/<uuid>/me/` — `null` when the viewer has not rated this product. */
export const myRatingSchema = z.object({
  user_rating: numeric,
});

export type MyRating = z.infer<typeof myRatingSchema>;

/**
 * `POST /share/<uuid>/`.
 *
 * Deliberately not login-gated on the backend, so an anonymous share still
 * increments the counter. It is still a POST and still carries the CSRF token —
 * Django issues a `csrftoken` cookie to anonymous sessions too.
 */
export const shareProductSchema = z.object({
  shared: flag,
  share_count: count,
});

export type ShareProductResult = z.infer<typeof shareProductSchema>;
