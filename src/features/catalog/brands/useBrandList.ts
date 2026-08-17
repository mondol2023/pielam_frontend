import { useQuery } from '@tanstack/react-query';

import {
  brandsClient as defaultClient,
  catalogListFilters,
  queryKeys,
  type BrandListPageData,
  type BrandsClient,
} from '../../../api';

/** `GET /brand/` — `brand_list.html`. See `schemas/catalog.ts`'s header: unwired until the view grows a JSON branch. */
export interface UseBrandListOptions {
  readonly q?: string | undefined;
  readonly type?: string | undefined;
  readonly sort?: string | undefined;
  readonly page?: number | undefined;
  readonly client?: BrandsClient | undefined;
}

export interface BrandListState {
  readonly data: BrandListPageData | undefined;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly error: unknown;
  readonly refetch: () => void;
}

export function useBrandList(options: UseBrandListOptions = {}): BrandListState {
  const { q, type, sort, page, client = defaultClient } = options;
  const filters = catalogListFilters({ q, type, sort, page });

  const query = useQuery({
    queryKey: queryKeys.catalog.brands(filters),
    queryFn: ({ signal }) => client.list({ q, type, sort, page, signal }),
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
