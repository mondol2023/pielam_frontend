import { z } from 'zod';

import { count, flag, imageUrl, lenientArray, looseString, nullableString, numeric } from './common';

/**
 * Product catalog management — brands, categories, subcategories.
 *
 * `backend/templates/ponno/{brand,category,sub_category}_{list,create,edit,products}.html`.
 *
 * **None of these endpoints exist yet.** `BrandListView`, `CategoryListView`,
 * `SubCategoryListView`, `BrandCreateView`/`BrandEditView` and their category
 * and subcategory equivalents all `render()` a template today; there is no
 * `JsonResponse` branch. This mirrors the approach already taken for the
 * discovery grid (see `schemas/discovery.ts`'s header): the shapes below are
 * written against what each view *already builds* — `BrandListView`'s
 * `_build_context` already produces a list of plain brand dicts, for
 * instance — so wiring the route later is `JsonResponse(context)` over
 * existing data, not new logic. Listed in `endpoints.ts` so the dependency is
 * visible instead of buried in a component.
 *
 * Mutations (create/edit) are the one place this file *proposes* a contract
 * rather than describing an existing one — the views only ever `redirect()`
 * today. `catalogMutationResultSchema` is that proposal: a success flag, the
 * created/edited row's slug (for building the follow-up URL client-side,
 * without trusting `reverse()` — see the subcategory-edit note below), and
 * `errors` in the same shape `_apply_post_data`'s `ValidationError.message_dict`
 * already takes, so the backend has a natural value to put there.
 *
 * Every field type choice (`BrandType`, `CategoryType`, `DisplayStyle`,
 * `SubCategoryType`) is a Django `TextChoices` mirrored as a TS constant in
 * `features/catalog/choices.ts` rather than fetched — same rationale as
 * `DISCOVERY_SORTS`: a handful of fixed, backend-validated strings that a
 * round trip would not make more correct.
 */

/* ── Shared: pagination & facets ────────────────────────────────────────── */

/**
 * Django's `Paginator`, JSON-shaped. Distinct from `schemas/profile.ts`'s
 * `paginatedSchema` — that one describes the keyset/page hybrid the profile
 * tabs use; this is a plain page-number paginator, which is what every
 * catalog list view already builds via `Paginator(qs, PER_PAGE).get_page(n)`.
 */
export function catalogPageSchema<T extends z.ZodTypeAny>(
  itemSchema: T,
): z.ZodType<
  {
    items: z.output<T>[];
    page: number;
    num_pages: number;
    has_next: boolean;
    has_previous: boolean;
    total_count: number;
  },
  z.ZodTypeDef,
  unknown
> {
  return z.object({
    items: lenientArray(itemSchema),
    page: count,
    num_pages: count,
    has_next: flag,
    has_previous: flag,
    total_count: count,
  });
}

export const filterTabSchema = z.object({
  value: looseString,
  label: looseString,
  count: count,
  active: flag,
});
export type FilterTab = z.infer<typeof filterTabSchema>;

export const sortOptionSchema = z.object({
  value: looseString,
  label: looseString,
  active: flag,
});
export type SortOption = z.infer<typeof sortOptionSchema>;

/* ── Brands ──────────────────────────────────────────────────────────── */

/** One card in `brand_list.html`'s grid — `BrandListView`'s formatted dict. */
export const brandCardSchema = z.object({
  id: numeric,
  slug: looseString,
  name: looseString,
  logo: imageUrl,
  tagline: looseString,
  type: looseString,
  country: looseString,
  is_verified: flag,
  is_featured: flag,
  is_trending: flag,
  is_official: flag,
  is_trusted: flag,
  product_count: count,
  view_count: count,
  popularity_score: numeric,
  highlighted: flag,
});
export type BrandCard = z.infer<typeof brandCardSchema>;

export const brandListPageSchema = z.object({
  brands: lenientArray(brandCardSchema),
  pagination: catalogPageSchema(brandCardSchema).transform((p) => ({
    page: p.page,
    num_pages: p.num_pages,
    has_next: p.has_next,
    has_previous: p.has_previous,
    total_count: p.total_count,
  })),
  query: looseString,
  current_sort: looseString,
  current_filter: looseString,
  sort_options: lenientArray(sortOptionSchema),
  filter_tabs: lenientArray(filterTabSchema),
  total_count: count,
  highlighted_brand: brandCardSchema.nullable().catch(null),
});
export type BrandListPageData = z.infer<typeof brandListPageSchema>;

/**
 * `brand_edit.html`'s pre-fill data — every field the form reads off `brand.*`.
 * Media fields are current-file URLs (`brand.brand_logo.url`), not re-uploaded
 * unless the dealer picks a new file.
 */
export const brandDetailSchema = z.object({
  id: numeric,
  slug: looseString,
  brand_name: looseString,
  brand_type: looseString,
  brand_tagline: looseString,
  brand_description: looseString,
  company_name: looseString,
  founded_year: numeric,
  country_of_origin: looseString,
  headquarters: looseString,
  brand_website: nullableString,
  brand_email: looseString,
  brand_phone: looseString,
  support_email: looseString,
  support_phone: looseString,
  social_facebook: nullableString,
  social_instagram: nullableString,
  social_twitter: nullableString,
  social_linkedin: nullableString,
  social_youtube: nullableString,
  brand_logo_url: imageUrl,
  brand_banner_url: imageUrl,
  brand_icon_url: imageUrl,
  meta_title: looseString,
  meta_description: looseString,
  meta_keywords: looseString,
  is_active: flag,
});
export type BrandDetail = z.infer<typeof brandDetailSchema>;

/* ── Categories ──────────────────────────────────────────────────────── */

/** One card in `category_list.html`'s grid — `CategoryListView`'s formatted dict. */
export const categoryCardSchema = z.object({
  id: numeric,
  uuid: looseString,
  name: looseString,
  slug: looseString,
  short_description: looseString,
  image: imageUrl,
  icon: imageUrl,
  icon_class: looseString,
  color_code: looseString,
  type: looseString,
  level: count,
  is_root: flag,
  parent_name: looseString,
  parent_slug: looseString,
  is_featured: flag,
  is_trending: flag,
  is_visible_in_menu: flag,
  product_count: count,
  view_count: count,
  has_children: flag,
  child_count: count,
  category_url: looseString,
  highlighted: flag,
});
export type CategoryCard = z.infer<typeof categoryCardSchema>;

export const breadcrumbEntrySchema = z.object({
  name: looseString,
  slug: looseString,
  url: looseString,
});

export const categoryRefSchema = z.object({
  id: numeric,
  name: looseString,
  slug: looseString,
});

export const categoryListPageSchema = z.object({
  categories: lenientArray(categoryCardSchema),
  pagination: catalogPageSchema(categoryCardSchema).transform((p) => ({
    page: p.page,
    num_pages: p.num_pages,
    has_next: p.has_next,
    has_previous: p.has_previous,
    total_count: p.total_count,
  })),
  query: looseString,
  highlighted_category: categoryRefSchema.nullable().catch(null),
  parent_category: categoryRefSchema.nullable().catch(null),
  breadcrumb: lenientArray(breadcrumbEntrySchema),
  current_sort: looseString,
  current_filter: looseString,
  sort_options: lenientArray(sortOptionSchema),
  filter_tabs: lenientArray(filterTabSchema),
  total_count: count,
});
export type CategoryListPageData = z.infer<typeof categoryListPageSchema>;

/** A `{pk, full_path}` option for a parent-category `<select>` (`category_create.html`). */
export const parentCategoryOptionSchema = z.object({
  pk: numeric,
  full_path: looseString,
});
export type ParentCategoryOption = z.infer<typeof parentCategoryOptionSchema>;

/**
 * `category_create.html`'s form-support data — just the parent-category
 * options today. Read off `GET /category/create/`, the same URL the form
 * posts back to, mirroring how `brandEdit`'s GET doubles as the prefill
 * fetch for that form.
 */
export const categoryFormOptionsSchema = z.object({
  parent_categories: lenientArray(parentCategoryOptionSchema),
});
export type CategoryFormOptions = z.infer<typeof categoryFormOptionsSchema>;

export const categoryDetailSchema = z.object({
  id: numeric,
  slug: looseString,
  category_name: looseString,
  category_type: looseString,
  category_description: looseString,
  category_short_description: looseString,
  parent_id: numeric,
  icon_class: looseString,
  color_code: looseString,
  display_style: looseString,
  display_order: count,
  products_per_page: count,
  show_subcategories: flag,
  is_visible_in_menu: flag,
  is_visible_on_homepage: flag,
  commission_rate: numeric,
  min_price: numeric,
  max_price: numeric,
  category_image_url: imageUrl,
  category_icon_url: imageUrl,
  category_thumbnail_url: imageUrl,
  meta_title: looseString,
  meta_description: looseString,
  meta_keywords: looseString,
});
export type CategoryDetail = z.infer<typeof categoryDetailSchema>;

/* ── Subcategories ───────────────────────────────────────────────────── */

/**
 * One row in `subcategory_list.html`.
 *
 * Unlike the other two list views, `SubCategoryListView` hands the template
 * *real model instances*, not pre-formatted dicts (its own docstring says so)
 * — so this shape is written for what a `JsonResponse` branch would need to
 * build, field-for-field off `SubCategory`, rather than an existing dict.
 */
export const subcategoryCardSchema = z.object({
  id: numeric,
  slug: looseString,
  name: looseString,
  short_description: looseString,
  image: imageUrl,
  icon_class: looseString,
  color_code: looseString,
  category_name: looseString,
  category_slug: looseString,
  brand_name: nullableString,
  is_active: flag,
  is_featured: flag,
  is_trending: flag,
  is_visible_in_menu: flag,
  product_count: count,
  view_count: count,
  popularity_score: numeric,
});
export type SubcategoryCard = z.infer<typeof subcategoryCardSchema>;

export const subcategoryListPageSchema = z.object({
  subcategories: lenientArray(subcategoryCardSchema),
  pagination: catalogPageSchema(subcategoryCardSchema).transform((p) => ({
    page: p.page,
    num_pages: p.num_pages,
    has_next: p.has_next,
    has_previous: p.has_previous,
    total_count: p.total_count,
  })),
  query: looseString,
  categories: lenientArray(categoryRefSchema),
  selected_category: categoryRefSchema.nullable().catch(null),
  current_sort: looseString,
  current_filter: looseString,
  sort_options: lenientArray(sortOptionSchema),
  filter_tabs: lenientArray(filterTabSchema),
  total_count: count,
});
export type SubcategoryListPageData = z.infer<typeof subcategoryListPageSchema>;

export const subcategoryDetailSchema = z.object({
  id: numeric,
  slug: looseString,
  sub_category_name: looseString,
  sub_category_type: looseString,
  sub_category_description: looseString,
  sub_category_short_description: looseString,
  category_id: numeric,
  brand_id: numeric,
  icon_class: looseString,
  color_code: looseString,
  display_style: looseString,
  display_order: count,
  products_per_page: count,
  is_active: flag,
  meta_title: looseString,
  meta_description: looseString,
  meta_keywords: looseString,
  canonical_url: nullableString,
});
export type SubcategoryDetail = z.infer<typeof subcategoryDetailSchema>;

/** A `{pk, name}` option for the category/brand `<select>`s on both subcategory forms. */
export const optionRefSchema = z.object({
  pk: numeric,
  name: looseString,
});
export type OptionRef = z.infer<typeof optionRefSchema>;

/**
 * `sub_category_create.html`'s form-support data — the category and brand
 * `<select>` options. Read off `GET /sub_categories/create/`, same rationale
 * as {@link categoryFormOptionsSchema}.
 */
export const subcategoryFormOptionsSchema = z.object({
  categories: lenientArray(optionRefSchema),
  brands: lenientArray(optionRefSchema),
});
export type SubcategoryFormOptions = z.infer<typeof subcategoryFormOptionsSchema>;

/* ── Products-by-X (brand / category / subcategory product grids) ──────── */

/**
 * A product card as `_format_products()` already builds it — shared by
 * `brand_products.html`, `category_products.html` and `subcategory_products.html`.
 * Prices arrive pre-formatted (`fmt_*` / `*_badge`), same rationale as
 * `discoveryItemSchema`.
 */
export const catalogProductCardSchema = z.object({
  uuid: looseString,
  slug: looseString,
  title: looseString,
  image: imageUrl,
  discount_badge: nullableString,
  selling_price: nullableString,
  final_price: nullableString,
  stock_badge: nullableString,
  stock_count: count,
  views: looseString,
  rating: numeric,
  review_count: count,
  total_sales: count,
  dealer_name: looseString,
  dealer_photo: imageUrl,
  dealer_product_count: count,
  dealer_follower_count: count,
  dealer_profile_views: count,
  category: nullableString,
  sub_category: nullableString,
});
export type CatalogProductCard = z.infer<typeof catalogProductCardSchema>;

export const brandDataSchema = z.object({
  brand_name: looseString,
  brand_tagline: looseString,
  brand_description: looseString,
  brand_story: looseString,
  logo_url: imageUrl,
  banner_url: imageUrl,
  total_products: count,
  view_count: count,
  country_of_origin: looseString,
  headquarters: looseString,
  age_in_years: numeric,
  social_facebook: nullableString,
  social_instagram: nullableString,
  social_twitter: nullableString,
  social_linkedin: nullableString,
  social_youtube: nullableString,
  brand_website: nullableString,
  brand_email: looseString,
  brand_phone: looseString,
  support_email: looseString,
  support_phone: looseString,
});
export type BrandData = z.infer<typeof brandDataSchema>;

export const brandProductsPageSchema = z.object({
  brand_data: brandDataSchema,
  products: lenientArray(catalogProductCardSchema),
  pagination: catalogPageSchema(catalogProductCardSchema).transform((p) => ({
    page: p.page,
    num_pages: p.num_pages,
    has_next: p.has_next,
    has_previous: p.has_previous,
    total_count: p.total_count,
  })),
  sort_options: lenientArray(sortOptionSchema),
});
export type BrandProductsPageData = z.infer<typeof brandProductsPageSchema>;

export const categoryProductsPageSchema = z.object({
  category: categoryRefSchema,
  breadcrumb: lenientArray(breadcrumbEntrySchema),
  subcategories: lenientArray(categoryRefSchema),
  brands: lenientArray(categoryRefSchema),
  products: lenientArray(catalogProductCardSchema),
  pagination: catalogPageSchema(catalogProductCardSchema).transform((p) => ({
    page: p.page,
    num_pages: p.num_pages,
    has_next: p.has_next,
    has_previous: p.has_previous,
    total_count: p.total_count,
  })),
  sort_options: lenientArray(sortOptionSchema),
});
export type CategoryProductsPageData = z.infer<typeof categoryProductsPageSchema>;

export const subcategoryProductsPageSchema = z.object({
  subcategory: categoryRefSchema,
  category: categoryRefSchema,
  breadcrumb: lenientArray(breadcrumbEntrySchema),
  brands: lenientArray(categoryRefSchema),
  products: lenientArray(catalogProductCardSchema),
  pagination: catalogPageSchema(catalogProductCardSchema).transform((p) => ({
    page: p.page,
    num_pages: p.num_pages,
    has_next: p.has_next,
    has_previous: p.has_previous,
    total_count: p.total_count,
  })),
  sort_options: lenientArray(sortOptionSchema),
});
export type SubcategoryProductsPageData = z.infer<typeof subcategoryProductsPageSchema>;

/* ── Product detail / create / edit (product_detail.html, product_upload.html, product_edit.html) ──
 *
 * `product_upload.html` is deliberately a 4-field quick-create (`image`,
 * `product_title`, `selling_price`, `service_type` — verified by grepping the
 * template's `name="..."` attributes, not assumed): a dealer fleshes the rest
 * out afterwards on `product_edit.html`, which is why that form alone carries
 * the ~50 fields below. Both post through `catalogMutationResultSchema`,
 * same as every other catalog form.
 */

/** A related/suggested/dealer-product card on `product_detail.html` — raw model attrs the template walks directly, not `_format_products()`'s dict (contrast {@link catalogProductCardSchema}). */
export const relatedProductCardSchema = z.object({
  slug: looseString,
  product_name: looseString,
  image: imageUrl,
  brand_name: nullableString,
  fmt_selling_price: nullableString,
  fmt_brand_price: nullableString,
  fmt_final_price: nullableString,
  discount_percentage: numeric,
  rating_average: numeric,
  review_count: count,
  is_trending: flag,
  is_verified: flag,
  stock_status: looseString,
  price_hidden: flag,
});
export type RelatedProductCard = z.infer<typeof relatedProductCardSchema>;

/** `product.dealer.profileinfo.*` — the seller card on `product_detail.html`. */
export const dealerProfileSchema = z.object({
  business_name: looseString,
  business_description: looseString,
  business_website: nullableString,
  profile_name: looseString,
  profile_tagline: looseString,
  profile_photo: imageUrl,
  profile_email: nullableString,
  profile_phone: nullableString,
  profile_views: count,
  follower_count: count,
  location_display: looseString,
  is_verified: flag,
  social_facebook: nullableString,
  social_instagram: nullableString,
  social_twitter: nullableString,
  social_linkedin: nullableString,
  social_youtube: nullableString,
  social_tiktok: nullableString,
  social_whatsapp: nullableString,
});
export type DealerProfile = z.infer<typeof dealerProfileSchema>;

const catalogRefSchema = z.object({ name: looseString, logo: imageUrl });

/** `product_detail.html`'s full read view. */
export const productDetailSchema = z.object({
  product_id: looseString,
  slug: looseString,
  sku: looseString,
  product_name: looseString,
  product_title: looseString,
  description: looseString,
  short_description: looseString,
  image: imageUrl,
  video_embed_url: nullableString,
  video_mime_type: nullableString,
  currency: looseString,
  fmt_selling_price: nullableString,
  fmt_brand_price: nullableString,
  fmt_buying_price: nullableString,
  fmt_final_price: nullableString,
  discount_percentage: numeric,
  tax_rate: numeric,
  condition_display: looseString,
  stock: count,
  stock_status: looseString,
  rating_average: numeric,
  review_count: count,
  total_sales: count,
  view_count: count,
  wishlist_count: count,
  share_count: count,
  is_verified: flag,
  warrenty_info: looseString,
  specifications: z.record(z.string(), z.string()).catch({}),
  features: lenientArray(looseString),
  show_brand_price: flag,
  show_buying_price: flag,
  show_selling_price: flag,
  price_hidden: flag,
  brand: catalogRefSchema.nullable().catch(null),
  category: catalogRefSchema.nullable().catch(null),
  sub_category: catalogRefSchema.nullable().catch(null),
  dealer: dealerProfileSchema.nullable().catch(null),
  show_dealer_email: flag,
  show_dealer_phone: flag,
  is_wishlisted: flag,
  user_rating: numeric,
  related_products: lenientArray(relatedProductCardSchema),
  suggested_products: lenientArray(relatedProductCardSchema),
  dealer_products: lenientArray(relatedProductCardSchema),
});
export type ProductDetail = z.infer<typeof productDetailSchema>;

/**
 * Prefill + `<select>` options for `product_edit.html` — every field the form
 * reads off `product.*` (verified the same way as `product_upload.html`:
 * grepping `name="..."` across the template), plus the three option lists and
 * the `is_privileged` flag gating the dealer-reassignment and verified-badge
 * fields to admin/staff. Read off `GET /product/<slug>/edit/`, same
 * GET-doubles-as-prefill rationale as {@link brandDetailSchema}.
 */
export const productEditDetailSchema = z.object({
  id: numeric,
  slug: looseString,
  product_title: looseString,
  product_name: looseString,
  sku: looseString,
  barcode: looseString,
  brand_id: numeric,
  category_id: numeric,
  sub_category_id: numeric,
  product_condition: looseString,
  currency: looseString,
  dealer_id: numeric,
  image_url: imageUrl,
  image_name: looseString,
  video_url: nullableString,
  short_description: looseString,
  description: looseString,
  features: looseString,
  warrenty_info: looseString,
  delivery_days: numeric,
  express_days: numeric,
  delivery_areas: looseString,
  delivery_note: looseString,
  express_note: looseString,
  express_available: flag,
  brand_price: numeric,
  buying_price: numeric,
  selling_price: numeric,
  discount_percentage: numeric,
  tax_rate: numeric,
  is_brand_price_visible: flag,
  is_buying_price_visible: flag,
  is_selling_price_visible: flag,
  stock: count,
  low_stock_threshold: count,
  stock_status: looseString,
  min_order_quantity: count,
  max_order_quantity: numeric,
  track_inventory: flag,
  allow_backorder: flag,
  free_shipping: flag,
  weight: numeric,
  length: numeric,
  width: numeric,
  height: numeric,
  shipping_cost: numeric,
  is_active: flag,
  is_featured: flag,
  is_trending: flag,
  is_verified: flag,
  specifications: z.record(z.string(), z.string()).catch({}),
  meta_title: looseString,
  meta_description: looseString,
  meta_keywords: looseString,
  is_privileged: flag,
  brands: lenientArray(optionRefSchema),
  categories: lenientArray(optionRefSchema),
  sub_categories: lenientArray(optionRefSchema),
});
export type ProductEditDetail = z.infer<typeof productEditDetailSchema>;

/* ── Mutations: the proposed contract ───────────────────────────────────
 *
 * See this file's header. Every create/edit form (brand, category,
 * subcategory, product) posts `multipart/form-data` unchanged — the field
 * names below match `name="..."` in the templates 1:1, so the day these views
 * grow a JSON branch, no field mapping changes on either side.
 */

export const catalogMutationResultSchema = z.object({
  success: flag,
  /** Present on success — the row's slug, for building the follow-up URL client-side. */
  slug: nullableString,
  /**
   * Field-keyed validation errors, `{ field: [message, ...] }` — the natural
   * JSON shape of Django's `ValidationError.message_dict`. `__all__` carries
   * form-wide errors (e.g. "name already exists").
   */
  errors: z.record(z.string(), z.array(z.string())).catch({}),
});
export type CatalogMutationResult = z.infer<typeof catalogMutationResultSchema>;
