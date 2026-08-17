import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';

import {
  subcategoriesClient as defaultClient,
  buildCatalogFormData,
  queryKeys,
  type SubcategoriesClient,
  type SubcategoryDetail,
} from '../../../api';
import { useToast } from '../../../components/ui';
import { catalogErrorMessage } from '../errorMessage';

/**
 * Field-for-field `sub_category_create.html` / `sub_category_edit.html`.
 * Neither template has an image field or an editable `is_active` toggle —
 * `sub_category_edit.html` only shows active/inactive as a read-only status
 * pill (verified by grepping the template, not assumed).
 */
export interface SubcategoryFormFields {
  readonly sub_category_name: string;
  readonly sub_category_type: string;
  readonly category: string;
  readonly brand: string;
  readonly sub_category_description: string;
  readonly sub_category_short_description: string;
  readonly icon_class: string;
  readonly color_code: string;
  readonly display_style: string;
  readonly display_order: string;
  readonly products_per_page: string;
  readonly canonical_url: string;
  readonly meta_title: string;
  readonly meta_description: string;
  readonly meta_keywords: string;
}

const EMPTY_FIELDS: SubcategoryFormFields = {
  sub_category_name: '',
  sub_category_type: 'product',
  category: '',
  brand: '',
  sub_category_description: '',
  sub_category_short_description: '',
  icon_class: '',
  color_code: '',
  display_style: 'grid',
  display_order: '',
  products_per_page: '',
  canonical_url: '',
  meta_title: '',
  meta_description: '',
  meta_keywords: '',
};

function numToStr(value: number | null): string {
  return value !== null ? String(value) : '';
}

function fieldsFromDetail(detail: SubcategoryDetail): SubcategoryFormFields {
  return {
    sub_category_name: detail.sub_category_name,
    sub_category_type: detail.sub_category_type,
    category: numToStr(detail.category_id),
    brand: numToStr(detail.brand_id),
    sub_category_description: detail.sub_category_description,
    sub_category_short_description: detail.sub_category_short_description,
    icon_class: detail.icon_class,
    color_code: detail.color_code,
    display_style: detail.display_style,
    display_order: numToStr(detail.display_order),
    products_per_page: numToStr(detail.products_per_page),
    canonical_url: detail.canonical_url ?? '',
    meta_title: detail.meta_title,
    meta_description: detail.meta_description,
    meta_keywords: detail.meta_keywords,
  };
}

export interface UseSubcategoryFormOptions {
  /** Present → edit mode. Absent → create. */
  readonly slug?: string | undefined;
  readonly client?: SubcategoriesClient | undefined;
  readonly onSaved?: ((slug: string) => void) | undefined;
}

export interface SubcategoryFormState {
  readonly fields: SubcategoryFormFields;
  readonly setField: (name: string, value: string | boolean) => void;
  readonly currentDetail: SubcategoryDetail | undefined;
  readonly categoryOptions: readonly (readonly [string, string])[];
  readonly brandOptions: readonly (readonly [string, string])[];
  readonly isLoadingDetail: boolean;
  readonly isSubmitting: boolean;
  readonly fieldErrors: Record<string, string[]>;
  readonly submit: () => void;
}

export function useSubcategoryForm(options: UseSubcategoryFormOptions = {}): SubcategoryFormState {
  const { slug, client = defaultClient, onSaved } = options;
  const isEdit = slug !== undefined && slug !== '';
  const toast = useToast();

  const [fields, setFields] = useState<SubcategoryFormFields>(EMPTY_FIELDS);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const detailQuery = useQuery({
    queryKey: isEdit ? queryKeys.catalog.subcategoryDetail(slug) : queryKeys.catalog.all,
    queryFn: ({ signal }) => client.fetch(slug ?? '', { signal }),
    enabled: isEdit,
    staleTime: 30_000,
  });

  const optionsQuery = useQuery({
    queryKey: queryKeys.catalog.subcategoryFormOptions,
    queryFn: ({ signal }) => client.fetchFormOptions({ signal }),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (detailQuery.data) setFields(fieldsFromDetail(detailQuery.data));
  }, [detailQuery.data]);

  function setField(name: string, value: string | boolean): void {
    setFields((prev) => ({ ...prev, [name]: value }));
  }

  const mutation = useMutation({
    mutationFn: () => {
      const formData = buildCatalogFormData({ ...fields });
      return isEdit ? client.update(slug ?? '', formData) : client.create(formData);
    },
    onSuccess: (result) => {
      if (result.success && result.slug !== null) {
        setFieldErrors({});
        toast.success(isEdit ? 'Sub-category updated.' : 'Sub-category created.');
        onSaved?.(result.slug);
      } else {
        setFieldErrors(result.errors);
        const general = result.errors['__all__'];
        toast.error(general !== undefined && general.length > 0 ? general[0]! : 'Could not save this sub-category.');
      }
    },
    onError: (error) => {
      toast.error(catalogErrorMessage(error, 'Could not save this sub-category.'));
    },
  });

  return {
    fields,
    setField,
    currentDetail: detailQuery.data,
    categoryOptions: (optionsQuery.data?.categories ?? []).map((option) => [String(option.pk), option.name] as const),
    brandOptions: (optionsQuery.data?.brands ?? []).map((option) => [String(option.pk), option.name] as const),
    isLoadingDetail: isEdit && detailQuery.isPending,
    isSubmitting: mutation.isPending,
    fieldErrors,
    submit: () => {
      if (!mutation.isPending) mutation.mutate();
    },
  };
}
