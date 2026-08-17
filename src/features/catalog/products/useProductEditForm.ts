import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';

import {
  productsCatalogClient as defaultClient,
  buildCatalogFormData,
  queryKeys,
  type ProductEditDetail,
  type ProductsCatalogClient,
} from '../../../api';
import { useToast } from '../../../components/ui';
import { catalogErrorMessage } from '../errorMessage';

/**
 * Field-for-field `product_edit.html` — the ~50-field form across its ten
 * sections (Identity, Media, Description, Delivery, Pricing, Inventory,
 * Shipping, Status & Flags, Specifications, SEO). Verified against the
 * template's `name="..."` attributes, not the model's full field list —
 * a handful of model fields (e.g. `product_id`) are never editable here.
 */
export interface ProductEditFields {
  readonly product_title: string;
  readonly product_name: string;
  readonly sku: string;
  readonly barcode: string;
  readonly brand: string;
  readonly category: string;
  readonly sub_category: string;
  readonly product_condition: string;
  readonly currency: string;
  readonly dealer: string;
  readonly video_url: string;
  readonly short_description: string;
  readonly description: string;
  readonly features: string;
  readonly warrenty_info: string;
  readonly delivery_days: string;
  readonly express_days: string;
  readonly delivery_areas: string;
  readonly delivery_note: string;
  readonly express_note: string;
  readonly express_available: boolean;
  readonly brand_price: string;
  readonly buying_price: string;
  readonly selling_price: string;
  readonly discount_percentage: string;
  readonly tax_rate: string;
  readonly is_brand_price_visible: boolean;
  readonly is_buying_price_visible: boolean;
  readonly is_selling_price_visible: boolean;
  readonly stock: string;
  readonly low_stock_threshold: string;
  readonly stock_status: string;
  readonly min_order_quantity: string;
  readonly max_order_quantity: string;
  readonly track_inventory: boolean;
  readonly allow_backorder: boolean;
  readonly free_shipping: boolean;
  readonly weight: string;
  readonly length: string;
  readonly width: string;
  readonly height: string;
  readonly shipping_cost: string;
  readonly is_active: boolean;
  readonly is_featured: boolean;
  readonly is_trending: boolean;
  readonly is_verified: boolean;
  readonly meta_title: string;
  readonly meta_description: string;
  readonly meta_keywords: string;
}

const EMPTY_FIELDS: ProductEditFields = {
  product_title: '',
  product_name: '',
  sku: '',
  barcode: '',
  brand: '',
  category: '',
  sub_category: '',
  product_condition: 'new',
  currency: 'BDT',
  dealer: '',
  video_url: '',
  short_description: '',
  description: '',
  features: '',
  warrenty_info: '',
  delivery_days: '',
  express_days: '',
  delivery_areas: '',
  delivery_note: '',
  express_note: '',
  express_available: false,
  brand_price: '',
  buying_price: '',
  selling_price: '',
  discount_percentage: '',
  tax_rate: '',
  is_brand_price_visible: true,
  is_buying_price_visible: false,
  is_selling_price_visible: true,
  stock: '',
  low_stock_threshold: '',
  stock_status: 'in_stock',
  min_order_quantity: '1',
  max_order_quantity: '',
  track_inventory: true,
  allow_backorder: false,
  free_shipping: false,
  weight: '',
  length: '',
  width: '',
  height: '',
  shipping_cost: '',
  is_active: true,
  is_featured: false,
  is_trending: false,
  is_verified: false,
  meta_title: '',
  meta_description: '',
  meta_keywords: '',
};

export interface SpecRow {
  readonly key: string;
  readonly value: string;
}

function numToStr(value: number | null): string {
  return value !== null ? String(value) : '';
}

function fieldsFromDetail(detail: ProductEditDetail): ProductEditFields {
  return {
    product_title: detail.product_title,
    product_name: detail.product_name,
    sku: detail.sku,
    barcode: detail.barcode,
    brand: numToStr(detail.brand_id),
    category: numToStr(detail.category_id),
    sub_category: numToStr(detail.sub_category_id),
    product_condition: detail.product_condition,
    currency: detail.currency,
    dealer: numToStr(detail.dealer_id),
    video_url: detail.video_url ?? '',
    short_description: detail.short_description,
    description: detail.description,
    features: detail.features,
    warrenty_info: detail.warrenty_info,
    delivery_days: numToStr(detail.delivery_days),
    express_days: numToStr(detail.express_days),
    delivery_areas: detail.delivery_areas,
    delivery_note: detail.delivery_note,
    express_note: detail.express_note,
    express_available: detail.express_available,
    brand_price: numToStr(detail.brand_price),
    buying_price: numToStr(detail.buying_price),
    selling_price: numToStr(detail.selling_price),
    discount_percentage: numToStr(detail.discount_percentage),
    tax_rate: numToStr(detail.tax_rate),
    is_brand_price_visible: detail.is_brand_price_visible,
    is_buying_price_visible: detail.is_buying_price_visible,
    is_selling_price_visible: detail.is_selling_price_visible,
    stock: numToStr(detail.stock),
    low_stock_threshold: numToStr(detail.low_stock_threshold),
    stock_status: detail.stock_status,
    min_order_quantity: numToStr(detail.min_order_quantity),
    max_order_quantity: numToStr(detail.max_order_quantity),
    track_inventory: detail.track_inventory,
    allow_backorder: detail.allow_backorder,
    free_shipping: detail.free_shipping,
    weight: numToStr(detail.weight),
    length: numToStr(detail.length),
    width: numToStr(detail.width),
    height: numToStr(detail.height),
    shipping_cost: numToStr(detail.shipping_cost),
    is_active: detail.is_active,
    is_featured: detail.is_featured,
    is_trending: detail.is_trending,
    is_verified: detail.is_verified,
    meta_title: detail.meta_title,
    meta_description: detail.meta_description,
    meta_keywords: detail.meta_keywords,
  };
}

function specRowsFromDetail(detail: ProductEditDetail): SpecRow[] {
  return Object.entries(detail.specifications).map(([key, value]) => ({ key, value }));
}

export interface UseProductEditFormOptions {
  readonly slug: string;
  readonly client?: ProductsCatalogClient | undefined;
  readonly onSaved?: ((slug: string) => void) | undefined;
}

export interface ProductEditFormState {
  readonly fields: ProductEditFields;
  readonly setField: (name: string, value: string | boolean) => void;
  readonly image: File | null;
  readonly setImage: (file: File | null) => void;
  readonly specs: readonly SpecRow[];
  readonly setSpecs: (rows: readonly SpecRow[]) => void;
  readonly currentDetail: ProductEditDetail | undefined;
  readonly isLoadingDetail: boolean;
  readonly isSubmitting: boolean;
  readonly fieldErrors: Record<string, string[]>;
  readonly submit: () => void;
}

export function useProductEditForm(options: UseProductEditFormOptions): ProductEditFormState {
  const { slug, client = defaultClient, onSaved } = options;
  const toast = useToast();

  const [fields, setFields] = useState<ProductEditFields>(EMPTY_FIELDS);
  const [image, setImage] = useState<File | null>(null);
  const [specs, setSpecs] = useState<readonly SpecRow[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const detailQuery = useQuery({
    queryKey: queryKeys.catalog.productEdit(slug),
    queryFn: ({ signal }) => client.fetchForEdit(slug, { signal }),
    enabled: slug !== '',
    staleTime: 30_000,
  });

  useEffect(() => {
    if (detailQuery.data) {
      setFields(fieldsFromDetail(detailQuery.data));
      setSpecs(specRowsFromDetail(detailQuery.data));
    }
  }, [detailQuery.data]);

  function setField(name: string, value: string | boolean): void {
    setFields((prev) => ({ ...prev, [name]: value }));
  }

  const mutation = useMutation({
    mutationFn: () => {
      const specifications: Record<string, string> = {};
      for (const row of specs) {
        if (row.key.trim() !== '') specifications[row.key.trim()] = row.value;
      }
      const formData = buildCatalogFormData({
        ...fields,
        image,
        specifications: JSON.stringify(specifications),
      });
      return client.update(slug, formData);
    },
    onSuccess: (result) => {
      if (result.success && result.slug !== null) {
        setFieldErrors({});
        toast.success('Product updated.');
        onSaved?.(result.slug);
      } else {
        setFieldErrors(result.errors);
        const general = result.errors['__all__'];
        toast.error(general !== undefined && general.length > 0 ? general[0]! : 'Could not save this product.');
      }
    },
    onError: (error) => {
      toast.error(catalogErrorMessage(error, 'Could not save this product.'));
    },
  });

  return {
    fields,
    setField,
    image,
    setImage,
    specs,
    setSpecs,
    currentDetail: detailQuery.data,
    isLoadingDetail: detailQuery.isPending,
    isSubmitting: mutation.isPending,
    fieldErrors,
    submit: () => {
      if (!mutation.isPending) mutation.mutate();
    },
  };
}
