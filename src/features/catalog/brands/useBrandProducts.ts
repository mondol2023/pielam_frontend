import { useQuery } from '@tanstack/react-query';

import {
  brandsClient as defaultClient,
  catalogListFilters,
  queryKeys,
  type BrandProductsPageData,
  type BrandsClient,
} from '../../../api';

/** `GET /brand/<slug>/` — `brand_products.html`, one brand's storefront grid. */
export interface UseBrandProductsOptions {
  readonly sort?: string | undefined;
  readonly page?: number | undefined;
  readonly client?: BrandsClient | undefined;
  readonly enabled?: boolean | undefined;
}

export interface BrandProductsState {
  readonly data: BrandProductsPageData | undefined;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly error: unknown;
  readonly refetch: () => void;
}

export function useBrandProducts(slug: string, options: UseBrandProductsOptions = {}): BrandProductsState {
  const { sort, page, client = defaultClient, enabled = true } = options;
  const filters = catalogListFilters({ sort, page });

  const query = useQuery({
    queryKey: queryKeys.catalog.brandProducts(slug, filters),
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
