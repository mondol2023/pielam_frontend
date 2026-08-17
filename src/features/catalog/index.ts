/**
 * Product catalog management — brands, categories, subcategories, products.
 *
 * See `api/schemas/catalog.ts`'s header: every route here still renders a
 * Django template today. The UI is wired against the documented contract so
 * it starts working the day a `JsonResponse` branch ships, with no changes
 * on this side.
 */

export * from './brands';
export * from './categories';
export * from './subcategories';
export * from './products';
export { useListFilters, type ListFiltersState } from './useListFilters';
export { catalogErrorMessage } from './errorMessage';
export * from './choices';
