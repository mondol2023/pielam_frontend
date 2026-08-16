import { z } from 'zod';

import { count, flag, imageUrl, lenientArray, looseString, nullableString, numeric, safeUrl } from './common';
import { videoInfoSchema } from './feed';
import { paginatedSchema } from './profile';

/**
 * The discovery grid — `backend/templates/ponno/discovery_engine.html`.
 *
 * **This is the one place in the port where the backend has no endpoint to call.**
 *
 * `DiscoveryEngineView` renders the grid, the four facet lists, the sort options
 * and the pagination state entirely into template context. There is no JSON
 * route for any of it: `apps/ponno/web_urls.py` exposes the page itself,
 * `ajax/search/` (10 rows, `q` only, no filters, no sort, no paging) and nothing
 * else. The page's own infinite scroll works around that by re-requesting the
 * *whole HTML page* with `?format=fragment` and scraping `.feed-product-card`
 * nodes out of it with `innerHTML` — a mode the view never implemented, as the
 * template's own comment admits.
 *
 * So the schemas below are written against the shape the view *already builds*
 * in `_format_products()` and `_format_connected_service_items()`, key for key.
 * Standing up the endpoint is then `JsonResponse` over a dict the view has in
 * hand — not new logic. The exact contract is spelled out on each schema so
 * whoever adds the route has a specification rather than a guess.
 *
 * Backend field names are kept verbatim rather than renamed to camelCase. A
 * schema whose keys match the server's is greppable across both codebases, and
 * a rename here would be one more thing to keep in sync for no gain.
 */

/** `product` cards link internally by slug; `service` cards link out by URL. */
export const discoveryItemKind = z
  .unknown()
  .transform((value): 'product' | 'service' => (value === 'service' ? 'service' : 'product'));

/**
 * One card in the grid.
 *
 * Products and services share a key set on purpose — `_format_connected_service_items`
 * deliberately emits the product shape with the price and stock fields
 * neutralised so both render in the same grid without the template branching.
 * That is worth preserving: one schema, one card component, one discriminator.
 *
 * Prices arrive **pre-formatted** (`format_price` runs server-side and applies
 * the dealer's visibility flags), which is why they are strings here and not
 * `numeric`. `null` means "the dealer chose not to publish this", and
 * `price_hidden` means the whole price block is withheld — two different things,
 * and the card says something different for each.
 *
 * `dealer_gradient` is **deliberately absent**. The template interpolated it
 * straight into a `style="background:{{ }}"` attribute, which is a CSS
 * injection sink fed by server data; the card derives its own gradient from the
 * seller's name instead, so no server string ever reaches a style attribute.
 */
export const discoveryItemSchema = z.object({
  uuid: looseString,
  /** `null` on service cards — they have no internal detail page. */
  slug: nullableString,
  title: looseString,
  short_description: looseString,

  image: imageUrl,
  video_info: videoInfoSchema.nullable().catch(null),

  price_hidden: flag,
  show_brand_price: flag,
  show_selling_price: flag,
  /** Struck through beside `final_price` when both are shown. */
  brand_price: nullableString,
  final_price: nullableString,

  discount_badge: nullableString,
  stock_badge: nullableString,
  is_trending: flag,
  free_shipping: flag,

  /** Whole stars, 0–5. `rating_raw` is the exact average shown beside them. */
  rating: count,
  rating_raw: numeric,
  wishlist_count: count,
  /** Pre-compacted server-side (`format_views`), so `"1.2K"` rather than `1200`. */
  views: looseString,

  brand: looseString,
  brand_slug: nullableString,
  brand_is_verified: flag,
  category: looseString,
  category_slug: nullableString,

  seller_username: looseString,
  seller_name: looseString,
  seller_photo: imageUrl,
  seller_verified: flag,

  /** The external destination for service cards; unused for products. */
  product_url: safeUrl,
  /** Service cards only: the host the listing was scraped from. */
  source_domain: looseString,

  item_type: discoveryItemKind,

  /**
   * Whether the signed-in viewer has this in their wishlist.
   *
   * Absent for anonymous visitors, where it normalises to `false`. Unlike the
   * feed's follow button — which hides itself rather than guess — a heart that
   * starts empty and is corrected by the toggle response is the conventional
   * behaviour and costs nothing when wrong, because the POST returns the
   * authoritative state.
   */
  wishlisted: flag,
});

export type DiscoveryItem = z.infer<typeof discoveryItemSchema>;

/**
 * `GET /api/discovery/` → the paginated grid.
 *
 * Query parameters are exactly `FilterParams.from_dict` in
 * `apps/ponno/filter_products.py`: `filter`, `sort`, `q`, `page`, and the
 * unused-here `min_price` / `max_price` / `in_stock` / `tab`. Reusing the
 * existing parser is the point — the endpoint has no parameter handling of its
 * own to get wrong.
 *
 * Page-number paging, not keyset, because `DiscoveryEngineView` already
 * paginates with Django's `Paginator` over a scored list. {@link paginatedSchema}
 * is the same envelope the profile tabs use.
 */
export const discoveryPageSchema = paginatedSchema(discoveryItemSchema);
export type DiscoveryPageData = z.infer<typeof discoveryPageSchema>;

/* ── Facets ──────────────────────────────────────────────────────────── */

/**
 * The facet lists, from `_get_active_brands` / `_get_active_categories` /
 * `_get_active_sub_categories`.
 *
 * Split from the grid into its own request on purpose: brands and categories
 * change on the timescale of a seller adding a product, the grid changes with
 * every keystroke and filter click. One long `staleTime` and one short one beats
 * re-sending a few hundred facet rows with every page of results.
 */
export const brandFacetSchema = z.object({
  brand_slug: looseString,
  brand_name: looseString,
  brand_logo_url: imageUrl,
  product_count: count,
});

export const categoryFacetSchema = z.object({
  category_slug: looseString,
  category_name: looseString,
  product_count: count,
});

/**
 * Sub-categories carry their parent so the panel can narrow itself when a
 * category is already chosen — the template did this client-side against a
 * `brandSubcatMapData` JSON blob, and the parent slug makes that map redundant.
 */
export const subCategoryFacetSchema = z.object({
  sub_category_slug: looseString,
  sub_category_name: looseString,
  category__category_slug: looseString,
  category__category_name: looseString,
  product_count: count,
});

export const discoveryFacetsSchema = z.object({
  brands: lenientArray(brandFacetSchema),
  categories: lenientArray(categoryFacetSchema),
  sub_categories: lenientArray(subCategoryFacetSchema),
});

export type BrandFacet = z.infer<typeof brandFacetSchema>;
export type CategoryFacet = z.infer<typeof categoryFacetSchema>;
export type SubCategoryFacet = z.infer<typeof subCategoryFacetSchema>;
export type DiscoveryFacets = z.infer<typeof discoveryFacetsSchema>;

/* ── Sort ────────────────────────────────────────────────────────────── */

/**
 * `SORT_LABELS` in `apps/ponno/filter_products.py`, mirrored.
 *
 * Mirrored rather than fetched: the list is seven fixed strings that the
 * backend validates against anyway (`if sort_by not in VALID_SORTS: sort_by =
 * 'newest'`), so a round trip would buy nothing and cost a render with no sort
 * panel. The labels are ours — the server's are English-only strings baked into
 * a Python dict, and this is the layer that owns display text.
 */
export const DISCOVERY_SORTS = [
  'newest',
  'popular',
  'price_low',
  'price_high',
  'rating',
  'discount',
  'name_az',
] as const;

export type DiscoverySort = (typeof DISCOVERY_SORTS)[number];

/** The backend's own default, and the value that means "no explicit sort". */
export const DEFAULT_SORT: DiscoverySort = 'newest';

export function isDiscoverySort(value: string): value is DiscoverySort {
  return (DISCOVERY_SORTS as readonly string[]).includes(value);
}
