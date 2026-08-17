import { useQuery } from '@tanstack/react-query';

import {
  subcategoriesClient as defaultClient,
  catalogListFilters,
  queryKeys,
  type SubcategoriesClient,
  type SubcategoryListPageData,
} from '../../../api';

/** `GET /subcategory/` — `subcategory_list.html`. */
export interface UseSubcategoryListOptions {
  readonly q?: string | undefined;
  readonly type?: string | undefined;
  readonly sort?: string | undefined;
  readonly page?: number | undefined;
  readonly category?: string | undefined;
  readonly client?: SubcategoriesClient | undefined;
}

export interface SubcategoryListState {
  readonly data: SubcategoryListPageData | undefined;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly error: unknown;
  readonly refetch: () => void;
}

export function useSubcategoryList(options: UseSubcategoryListOptions = {}): SubcategoryListState {
  const { q, type, sort, page, category, client = defaultClient } = options;
  const filters = catalogListFilters({ q, type, sort, page });

  const query = useQuery({
    queryKey: queryKeys.catalog.subcategories(filters),
    queryFn: ({ signal }) => client.list({ q, type, sort, page, category, signal }),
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
