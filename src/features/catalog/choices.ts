/**
 * Django `TextChoices` mirrored as TS constants.
 *
 * Same rationale as `DISCOVERY_SORTS` in `api/schemas/discovery.ts`: these are
 * fixed, backend-validated enums (`apps/ponno/models/{brand,category,
 * sub_category,product}.py`) — fetching them would buy nothing a `<select>`
 * needs. Verified against the model source, not guessed from a template,
 * since the create/edit templates only ever loop `{% for value, label in
 * ..._choices %}` without spelling the values out.
 *
 * `[value, label]` tuples (not `Record`) because that is the exact shape
 * Django's `TextChoices.choices` is and what a `<select>`'s option list wants
 * to map over — no reshaping at the call site.
 */

export const BRAND_TYPES = [
  ['manufacturer', 'Manufacturer'],
  ['distributor', 'Distributor'],
  ['retailer', 'Retailer'],
  ['private_label', 'Private Label'],
  ['other', 'Other'],
] as const;

export const CATEGORY_TYPES = [
  ['product', 'Product Category'],
  ['service', 'Service Category'],
  ['digital', 'Digital Goods'],
  ['physical', 'Physical Goods'],
  ['mixed', 'Mixed'],
] as const;

/** Shared by `Category` and `SubCategory` — identical members on both models. */
export const DISPLAY_STYLES = [
  ['grid', 'Grid View'],
  ['list', 'List View'],
  ['carousel', 'Carousel View'],
  ['featured', 'Featured View'],
] as const;

export const SUB_CATEGORY_TYPES = [
  ['product', 'Product SubCategory'],
  ['service', 'Service SubCategory'],
  ['digital', 'Digital Goods'],
  ['physical', 'Physical Goods'],
  ['mixed', 'Mixed'],
] as const;

export const PRODUCT_CONDITIONS = [
  ['new', 'New'],
  ['refurbished', 'Refurbished'],
  ['used', 'Used'],
] as const;

export const STOCK_STATUSES = [
  ['in_stock', 'In Stock'],
  ['low_stock', 'Low Stock'],
  ['out_of_stock', 'Out of Stock'],
  ['pre_order', 'Pre-Order'],
] as const;

/** `product_edit.html`'s hard-coded currency `<select>` — not a model choices class. */
export const PRODUCT_CURRENCIES = [
  ['BDT', 'BDT – Taka'],
  ['USD', 'USD – US Dollar'],
  ['EUR', 'EUR – Euro'],
  ['GBP', 'GBP – Pound'],
  ['INR', 'INR – Rupee'],
  ['AED', 'AED – Dirham'],
  ['SAR', 'SAR – Riyal'],
  ['MYR', 'MYR – Ringgit'],
  ['SGD', 'SGD – S$'],
  ['JPY', 'JPY – Yen'],
  ['CNY', 'CNY – Yuan'],
  ['CAD', 'CAD – C$'],
  ['AUD', 'AUD – A$'],
] as const;

/**
 * `product_upload.html`'s `service_type_choices` — the view passes
 * `ConnectedService.SERVICE_TYPES` through verbatim (`megamind/models/
 * connected_service.py`), not a product-specific subset. `'product'` is the
 * form's own default when left unchanged.
 */
export const SERVICE_TYPE_CHOICES = [
  ['education', 'Education'],
  ['product', 'Product'],
  ['brand', 'Brand'],
  ['category', 'Category'],
  ['subcategory', 'SubCategory'],
  ['news', 'News'],
  ['location', 'Location'],
  ['api', 'API Endpoint'],
  ['person', 'Person'],
  ['business', 'Business'],
  ['entertainment', 'Entertainment'],
] as const;
