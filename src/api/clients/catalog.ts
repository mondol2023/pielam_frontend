import { endpoints } from '../endpoints';
import { httpClient } from '../httpClient';
import {
  brandDetailSchema,
  brandListPageSchema,
  brandProductsPageSchema,
  catalogMutationResultSchema,
  categoryDetailSchema,
  categoryFormOptionsSchema,
  categoryListPageSchema,
  categoryProductsPageSchema,
  productDetailSchema,
  productEditDetailSchema,
  subcategoryDetailSchema,
  subcategoryFormOptionsSchema,
  subcategoryListPageSchema,
  subcategoryProductsPageSchema,
  type BrandDetail,
  type BrandListPageData,
  type BrandProductsPageData,
  type CatalogMutationResult,
  type CategoryDetail,
  type CategoryFormOptions,
  type CategoryListPageData,
  type CategoryProductsPageData,
  type ProductDetail,
  type ProductEditDetail,
  type SubcategoryDetail,
  type SubcategoryFormOptions,
  type SubcategoryListPageData,
  type SubcategoryProductsPageData,
} from '../schemas/catalog';
import type { HttpClient } from '../../lib/http';

/**
 * Product catalog management clients — brands, categories, subcategories,
 * and the product grids each of them owns.
 *
 * See `schemas/catalog.ts`'s header: none of these routes exist on the
 * backend yet, so every call here fails today (a `SchemaError`, since the
 * response is the Django template's HTML, not JSON) until the corresponding
 * view grows a `JsonResponse` branch. The client shape is written for that
 * day, not for a mock — same posture as `discoveryClient`.
 *
 * All list methods share one `{ q, type, sort, page }` query shape, matching
 * the four params every `*ListView` already reads off `request.GET`.
 */

export interface CatalogListOptions {
  readonly q?: string | undefined;
  readonly type?: string | undefined;
  readonly sort?: string | undefined;
  readonly page?: number | undefined;
  readonly signal?: AbortSignal | undefined;
}

export interface RequestOptions {
  readonly signal?: AbortSignal | undefined;
}

function listQuery(options: CatalogListOptions) {
  return {
    q: options.q,
    type: options.type,
    sort: options.sort,
    page: options.page,
  };
}

/* ── Brands ──────────────────────────────────────────────────────────── */

export interface BrandsClient {
  list(options?: CatalogListOptions): Promise<BrandListPageData>;
  fetch(slug: string, options?: RequestOptions): Promise<BrandDetail>;
  fetchProducts(
    slug: string,
    options?: CatalogListOptions,
  ): Promise<BrandProductsPageData>;
  /** `enctype="multipart/form-data"` — build with `buildCatalogFormData`. */
  create(formData: FormData, options?: RequestOptions): Promise<CatalogMutationResult>;
  update(slug: string, formData: FormData, options?: RequestOptions): Promise<CatalogMutationResult>;
}

export function createBrandsClient(http: HttpClient): BrandsClient {
  return {
    list(options = {}) {
      return http.get(endpoints.brandList, {
        query: listQuery(options),
        schema: brandListPageSchema,
        signal: options.signal,
      });
    },
    fetch(slug, options = {}) {
      return http.get(endpoints.brandEdit(slug), {
        schema: brandDetailSchema,
        signal: options.signal,
      });
    },
    fetchProducts(slug, options = {}) {
      return http.get(endpoints.brandDetail(slug), {
        query: listQuery(options),
        schema: brandProductsPageSchema,
        signal: options.signal,
      });
    },
    create(formData, options = {}) {
      return http.post(endpoints.brandCreate, {
        formData,
        schema: catalogMutationResultSchema,
        signal: options.signal,
        retry: false,
      });
    },
    update(slug, formData, options = {}) {
      return http.post(endpoints.brandEdit(slug), {
        formData,
        schema: catalogMutationResultSchema,
        signal: options.signal,
        retry: false,
      });
    },
  };
}

export const brandsClient = createBrandsClient(httpClient);

/* ── Categories ──────────────────────────────────────────────────────── */

export interface CategoriesClient {
  list(options?: CatalogListOptions & { readonly parent?: string | undefined }): Promise<CategoryListPageData>;
  fetch(slug: string, options?: RequestOptions): Promise<CategoryDetail>;
  fetchProducts(
    slug: string,
    options?: CatalogListOptions,
  ): Promise<CategoryProductsPageData>;
  /** Parent-category options for `category_create.html`'s `<select>`. */
  fetchFormOptions(options?: RequestOptions): Promise<CategoryFormOptions>;
  create(formData: FormData, options?: RequestOptions): Promise<CatalogMutationResult>;
  update(slug: string, formData: FormData, options?: RequestOptions): Promise<CatalogMutationResult>;
}

export function createCategoriesClient(http: HttpClient): CategoriesClient {
  return {
    list(options = {}) {
      return http.get(endpoints.categoryList, {
        query: { ...listQuery(options), parent: options.parent },
        schema: categoryListPageSchema,
        signal: options.signal,
      });
    },
    fetch(slug, options = {}) {
      return http.get(endpoints.categoryEdit(slug), {
        schema: categoryDetailSchema,
        signal: options.signal,
      });
    },
    fetchProducts(slug, options = {}) {
      return http.get(endpoints.categoryDetail(slug), {
        query: listQuery(options),
        schema: categoryProductsPageSchema,
        signal: options.signal,
      });
    },
    fetchFormOptions(options = {}) {
      return http.get(endpoints.categoryCreate, {
        schema: categoryFormOptionsSchema,
        signal: options.signal,
      });
    },
    create(formData, options = {}) {
      return http.post(endpoints.categoryCreate, {
        formData,
        schema: catalogMutationResultSchema,
        signal: options.signal,
        retry: false,
      });
    },
    update(slug, formData, options = {}) {
      return http.post(endpoints.categoryEdit(slug), {
        formData,
        schema: catalogMutationResultSchema,
        signal: options.signal,
        retry: false,
      });
    },
  };
}

export const categoriesClient = createCategoriesClient(httpClient);

/* ── Subcategories ───────────────────────────────────────────────────── */

export interface SubcategoriesClient {
  list(options?: CatalogListOptions & { readonly category?: string | undefined }): Promise<SubcategoryListPageData>;
  fetch(slug: string, options?: RequestOptions): Promise<SubcategoryDetail>;
  fetchProducts(
    slug: string,
    options?: CatalogListOptions,
  ): Promise<SubcategoryProductsPageData>;
  /** Category + brand options for `sub_category_create.html`'s `<select>`s. */
  fetchFormOptions(options?: RequestOptions): Promise<SubcategoryFormOptions>;
  create(formData: FormData, options?: RequestOptions): Promise<CatalogMutationResult>;
  update(slug: string, formData: FormData, options?: RequestOptions): Promise<CatalogMutationResult>;
}

export function createSubcategoriesClient(http: HttpClient): SubcategoriesClient {
  return {
    list(options = {}) {
      return http.get(endpoints.subcategoryList, {
        query: { ...listQuery(options), category: options.category },
        schema: subcategoryListPageSchema,
        signal: options.signal,
      });
    },
    fetch(slug, options = {}) {
      return http.get(endpoints.subcategoryEdit(slug), {
        schema: subcategoryDetailSchema,
        signal: options.signal,
      });
    },
    fetchProducts(slug, options = {}) {
      return http.get(endpoints.subcategoryDetail(slug), {
        query: listQuery(options),
        schema: subcategoryProductsPageSchema,
        signal: options.signal,
      });
    },
    fetchFormOptions(options = {}) {
      return http.get(endpoints.subcategoryCreate, {
        schema: subcategoryFormOptionsSchema,
        signal: options.signal,
      });
    },
    create(formData, options = {}) {
      return http.post(endpoints.subcategoryCreate, {
        formData,
        schema: catalogMutationResultSchema,
        signal: options.signal,
        retry: false,
      });
    },
    update(slug, formData, options = {}) {
      return http.post(endpoints.subcategoryEdit(slug), {
        formData,
        schema: catalogMutationResultSchema,
        signal: options.signal,
        retry: false,
      });
    },
  };
}

export const subcategoriesClient = createSubcategoriesClient(httpClient);

/* ── Products (catalog CRUD — create/edit/detail, distinct from
 * `clients/products.ts`'s wishlist/rate/share interaction endpoints) ──── */

export interface ProductsCatalogClient {
  /** `product_detail.html`'s full read view. */
  fetch(slug: string, options?: RequestOptions): Promise<ProductDetail>;
  /** Prefill + `<select>` options for `product_edit.html`. */
  fetchForEdit(slug: string, options?: RequestOptions): Promise<ProductEditDetail>;
  /** `product_upload.html`'s 4-field quick-create. */
  create(formData: FormData, options?: RequestOptions): Promise<CatalogMutationResult>;
  update(slug: string, formData: FormData, options?: RequestOptions): Promise<CatalogMutationResult>;
}

export function createProductsCatalogClient(http: HttpClient): ProductsCatalogClient {
  return {
    fetch(slug, options = {}) {
      return http.get(endpoints.productDetail(slug), {
        schema: productDetailSchema,
        signal: options.signal,
      });
    },
    fetchForEdit(slug, options = {}) {
      return http.get(endpoints.productEdit(slug), {
        schema: productEditDetailSchema,
        signal: options.signal,
      });
    },
    create(formData, options = {}) {
      return http.post(endpoints.productUpload, {
        formData,
        schema: catalogMutationResultSchema,
        signal: options.signal,
        retry: false,
      });
    },
    update(slug, formData, options = {}) {
      return http.post(endpoints.productEdit(slug), {
        formData,
        schema: catalogMutationResultSchema,
        signal: options.signal,
        retry: false,
      });
    },
  };
}

export const productsCatalogClient = createProductsCatalogClient(httpClient);

/**
 * Builds a `multipart/form-data` body from a flat field map.
 *
 * `undefined`/`null` values are skipped rather than sent as the string
 * `"undefined"` — an absent key is what `_apply_post_data`'s
 * `data.get('field')` treats as "leave unchanged" on edit and "use the
 * model's default" on create. Booleans become checkbox-shaped: present (as
 * `"on"`) when true, *absent* when false — Django's `request.POST.get(name)`
 * truthiness check for a checkbox only ever looks for presence, never reads
 * `"false"`.
 */
export function buildCatalogFormData(
  fields: Readonly<Record<string, string | number | boolean | File | null | undefined>>,
): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === null || value === undefined || value === '') continue;
    if (typeof value === 'boolean') {
      if (value) formData.append(key, 'on');
      continue;
    }
    formData.append(key, value instanceof File ? value : String(value));
  }
  return formData;
}
