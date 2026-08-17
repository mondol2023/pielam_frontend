import { useQuery } from '@tanstack/react-query';

import {
  productsCatalogClient as defaultClient,
  queryKeys,
  type ProductDetail,
  type ProductsCatalogClient,
} from '../../../api';

/** `GET /product/<slug>/` — `product_detail.html`. */
export interface UseProductDetailOptions {
  readonly client?: ProductsCatalogClient | undefined;
  readonly enabled?: boolean | undefined;
}

export interface ProductDetailState {
  readonly product: ProductDetail | undefined;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly error: unknown;
  readonly refetch: () => void;
}

export function useProductDetail(slug: string, options: UseProductDetailOptions = {}): ProductDetailState {
  const { client = defaultClient, enabled = true } = options;

  const query = useQuery({
    queryKey: queryKeys.catalog.productDetail(slug),
    queryFn: ({ signal }) => client.fetch(slug, { signal }),
    enabled: enabled && slug !== '',
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });

  return {
    product: query.data,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: () => {
      void query.refetch();
    },
  };
}
