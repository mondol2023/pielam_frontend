import { useQuery } from '@tanstack/react-query';

import {
  categoriesClient as defaultClient,
  catalogListFilters,
  queryKeys,
  type CategoriesClient,
  type CategoryListPageData,
} from '../../../api';

/** `GET /category/` — `category_list.html`. */
export interface UseCategoryListOptions {
  readonly q?: string | undefined;
  readonly type?: string | undefined;
  readonly sort?: string | undefined;
  readonly page?: number | undefined;
  readonly parent?: string | undefined;
  readonly client?: CategoriesClient | undefined;
}

export interface CategoryListState {
  readonly data: CategoryListPageData | undefined;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly error: unknown;
  readonly refetch: () => void;
}

export function useCategoryList(options: UseCategoryListOptions = {}): CategoryListState {
  const { q, type, sort, page, parent, client = defaultClient } = options;
  const filters = catalogListFilters({ q, type, sort, page });

  const query = useQuery({
    queryKey: queryKeys.catalog.categories(filters),
    queryFn: ({ signal }) => client.list({ q, type, sort, page, parent, signal }),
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
