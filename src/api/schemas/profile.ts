import { z } from 'zod';

import { count, flag, imageUrl, lenientArray, looseString, numeric } from './common';
import { feedItemSchema, videoInfoSchema } from './feed';

/**
 * Public profile — `apps/customer/views/public_profile.py`.
 *
 * Two things worth knowing before reading the schemas.
 *
 * **This page paginates by page number, not by cursor.** The feed uses keyset
 * pagination; profile tabs use Django's `Paginator`. They are genuinely
 * different contracts — offset pagination can skip or repeat a row when the
 * underlying list changes mid-scroll — so they get different envelopes here
 * rather than one lowest-common-denominator shape that hides which guarantees
 * apply.
 *
 * **Services here are feed items.** `_serialize_public_service` is literally
 * `_serialize_service` with `is_following` and `is_own_post` set, so this file
 * reuses `feedItemSchema` instead of restating forty keys. If the two ever
 * diverge, the reuse breaks loudly at the import, which is the correct place to
 * find out.
 */

/**
 * A product card on a dealer's profile.
 *
 * Prices come across as JSON numbers (`float(...)`) here, unlike the search
 * endpoint's `str(Decimal)` — `numeric` absorbs both so the difference never
 * reaches a component. `null` means genuinely absent, which is distinct from
 * `price_hidden`, where a price exists but the dealer chose not to show it.
 */
export const profileProductSchema = z.object({
  uuid: looseString,
  slug: looseString,
  product_name: looseString,
  short_description: looseString,
  image_url: imageUrl,

  brand_name: looseString,
  is_verified: flag,

  stock: count,
  is_low_stock: flag,
  discount_percentage: numeric,
  free_shipping: flag,
  is_featured: flag,

  wishlist_count: count,
  view_count: count,
  rating_average: numeric,

  price_hidden: flag,
  currency: looseString,
  selling_price: numeric,
  /** Post-discount price. `selling_price` is what gets struck through beside it. */
  final_price: numeric,

  /** `null` unless the product has a video URL that resolved to an embeddable platform. */
  video_info: videoInfoSchema.nullable().catch(null),

  dealer_name: looseString,
  dealer_avatar_url: imageUrl,
  /** Empty unless the dealer enabled `show_phone`. Absence is a privacy setting, not missing data. */
  dealer_phone: looseString,
});

export type ProfileProduct = z.infer<typeof profileProductSchema>;

/**
 * The page-number envelope shared by both load-more endpoints.
 *
 * Generic over the row type so products and services get one implementation and
 * two exact types, rather than an `items: unknown[]` both have to re-narrow.
 * `has_next` is the authoritative end signal — `next_page` is `null` on the last
 * page and must not be inferred from `page < num_pages`, which disagrees when
 * the collection shrinks between requests.
 */
export function paginatedSchema<T extends z.ZodTypeAny>(
  itemSchema: T,
): z.ZodType<
  {
    items: z.output<T>[];
    has_next: boolean;
    next_page: number | null;
    page: number;
    num_pages: number;
    total: number;
  },
  z.ZodTypeDef,
  unknown
> {
  return z.object({
    items: lenientArray(itemSchema),
    has_next: flag,
    next_page: numeric,
    page: count,
    num_pages: count,
    total: count,
  });
}

export const profileProductsPageSchema = paginatedSchema(profileProductSchema);
export type ProfileProductsPage = z.infer<typeof profileProductsPageSchema>;

export const profileServicesPageSchema = paginatedSchema(feedItemSchema);
export type ProfileServicesPage = z.infer<typeof profileServicesPageSchema>;

/**
 * `POST /customer/follow/<username>/` and its unfollow twin.
 *
 * Both return the same shape with `following` flipped, so one schema covers
 * both and the client's return type says what happened without the caller
 * having to remember which endpoint it called. Following yourself is a 400 with
 * `{"error": …}`, which the transport already turns into an
 * `InvalidRequestError` whose `userMessage` is the backend's own sentence.
 */
export const followResultSchema = z.object({
  following: flag,
  follower_count: count,
});

export type FollowResult = z.infer<typeof followResultSchema>;
