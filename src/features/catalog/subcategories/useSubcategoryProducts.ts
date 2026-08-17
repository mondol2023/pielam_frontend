import { useQuery } from '@tanstack/react-query';

import {
  subcategoriesClient as defaultClient,
  catalogListFilters,
  queryKeys,
  type SubcategoriesClient,
  type SubcategoryProductsPageData,
} from '../../../api';

/** `GET /subcategory/<slug>/` — `subcategory_products.html`. */
export interface UseSubcategoryProductsOptions {
  readonly sort?: string | undefined;
  readonly page?: number | undefined;
  readonly client?: SubcategoriesClient | undefined;
  readonly enabled?: boolean | undefined;
}

export interface SubcategoryProductsState {
  readonly data: SubcategoryProductsPageData | undefined;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly error: unknown;
  readonly refetch: () => void;
}

export function useSubcategoryProducts(
  slug: string,
  options: UseSubcategoryProductsOptions = {},
): SubcategoryProductsState {
  const { sort, page, client = defaultClient, enabled = true } = options;
  const filters = catalogListFilters({ sort, page });

  const query = useQuery({
    queryKey: queryKeys.catalog.subcategoryProducts(slug, filters),
    queryFn: ({ signal }) => client.fetchProducts(slug, { sort, page, signal }),
    enabled: enabled && slug !== '',
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });

  return {
    data: query.data,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: () => {
      void query.refetch();
    },
  };
}
