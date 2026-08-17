import { useQuery } from '@tanstack/react-query';

import {
  categoriesClient as defaultClient,
  catalogListFilters,
  queryKeys,
  type CategoriesClient,
  type CategoryProductsPageData,
} from '../../../api';

/** `GET /category/<slug>/` — `category_products.html`. */
export interface UseCategoryProductsOptions {
  readonly sort?: string | undefined;
  readonly page?: number | undefined;
  readonly client?: CategoriesClient | undefined;
  readonly enabled?: boolean | undefined;
}

export interface CategoryProductsState {
  readonly data: CategoryProductsPageData | undefined;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly error: unknown;
  readonly refetch: () => void;
}

export function useCategoryProducts(slug: string, options: UseCategoryProductsOptions = {}): CategoryProductsState {
  const { sort, page, client = defaultClient, enabled = true } = options;
  const filters = catalogListFilters({ sort, page });

  const query = useQuery({
    queryKey: queryKeys.catalog.categoryProducts(slug, filters),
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
