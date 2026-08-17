import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';

import {
  categoriesClient as defaultClient,
  buildCatalogFormData,
  queryKeys,
  type CategoriesClient,
  type CategoryDetail,
} from '../../../api';
import { useToast } from '../../../components/ui';
import { catalogErrorMessage } from '../errorMessage';

/** Field-for-field `category_create.html` / `category_edit.html`. */
export interface CategoryFormFields {
  readonly category_name: string;
  readonly category_type: string;
  readonly parent: string;
  readonly category_description: string;
  readonly category_short_description: string;
  readonly icon_class: string;
  readonly color_code: string;
  readonly display_style: string;
  readonly display_order: string;
  readonly products_per_page: string;
  readonly show_subcategories: boolean;
  readonly is_visible_in_menu: boolean;
  readonly is_visible_on_homepage: boolean;
  readonly commission_rate: string;
  readonly min_price: string;
  readonly max_price: string;
  readonly meta_title: string;
  readonly meta_description: string;
  readonly meta_keywords: string;
}

const EMPTY_FIELDS: CategoryFormFields = {
  category_name: '',
  category_type: 'product',
  parent: '',
  category_description: '',
  category_short_description: '',
  icon_class: '',
  color_code: '',
  display_style: 'grid',
  display_order: '',
  products_per_page: '',
  show_subcategories: true,
  is_visible_in_menu: true,
  is_visible_on_homepage: false,
  commission_rate: '',
  min_price: '',
  max_price: '',
  meta_title: '',
  meta_description: '',
  meta_keywords: '',
};

function numToStr(value: number | null): string {
  return value !== null ? String(value) : '';
}

function fieldsFromDetail(detail: CategoryDetail): CategoryFormFields {
  return {
    category_name: detail.category_name,
    category_type: detail.category_type,
    parent: detail.parent_id !== null ? String(detail.parent_id) : '',
    category_description: detail.category_description,
    category_short_description: detail.category_short_description,
    icon_class: detail.icon_class,
    color_code: detail.color_code,
    display_style: detail.display_style,
    display_order: numToStr(detail.display_order),
    products_per_page: numToStr(detail.products_per_page),
    show_subcategories: detail.show_subcategories,
    is_visible_in_menu: detail.is_visible_in_menu,
    is_visible_on_homepage: detail.is_visible_on_homepage,
    commission_rate: numToStr(detail.commission_rate),
    min_price: numToStr(detail.min_price),
    max_price: numToStr(detail.max_price),
    meta_title: detail.meta_title,
    meta_description: detail.meta_description,
    meta_keywords: detail.meta_keywords,
  };
}

export interface UseCategoryFormOptions {
  /** Present → edit mode. Absent → create. */
  readonly slug?: string | undefined;
  readonly client?: CategoriesClient | undefined;
  readonly onSaved?: ((slug: string) => void) | undefined;
}

export interface CategoryFormState {
  readonly fields: CategoryFormFields;
  readonly setField: (name: string, value: string | boolean) => void;
  readonly image: File | null;
  readonly icon: File | null;
  readonly thumbnail: File | null;
  readonly setImage: (file: File | null) => void;
  readonly setIcon: (file: File | null) => void;
  readonly setThumbnail: (file: File | null) => void;
  readonly currentDetail: CategoryDetail | undefined;
  readonly parentOptions: readonly (readonly [string, string])[];
  readonly isLoadingDetail: boolean;
  readonly isSubmitting: boolean;
  readonly fieldErrors: Record<string, string[]>;
  readonly submit: () => void;
}

export function useCategoryForm(options: UseCategoryFormOptions = {}): CategoryFormState {
  const { slug, client = defaultClient, onSaved } = options;
  const isEdit = slug !== undefined && slug !== '';
  const toast = useToast();

  const [fields, setFields] = useState<CategoryFormFields>(EMPTY_FIELDS);
  const [image, setImage] = useState<File | null>(null);
  const [icon, setIcon] = useState<File | null>(null);
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const detailQuery = useQuery({
    queryKey: isEdit ? queryKeys.catalog.categoryDetail(slug) : queryKeys.catalog.all,
    queryFn: ({ signal }) => client.fetch(slug ?? '', { signal }),
    enabled: isEdit,
    staleTime: 30_000,
  });

  const optionsQuery = useQuery({
    queryKey: queryKeys.catalog.categoryFormOptions,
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
      const formData = buildCatalogFormData({
        ...fields,
        category_image: image,
        ...(isEdit ? { category_icon: icon, category_thumbnail: thumbnail } : {}),
      });
      return isEdit ? client.update(slug ?? '', formData) : client.create(formData);
    },
    onSuccess: (result) => {
      if (result.success && result.slug !== null) {
        setFieldErrors({});
        toast.success(isEdit ? 'Category updated.' : 'Category created.');
        onSaved?.(result.slug);
      } else {
        setFieldErrors(result.errors);
        const general = result.errors['__all__'];
        toast.error(general !== undefined && general.length > 0 ? general[0]! : 'Could not save this category.');
      }
    },
    onError: (error) => {
      toast.error(catalogErrorMessage(error, 'Could not save this category.'));
    },
  });

  return {
    fields,
    setField,
    image,
    icon,
    thumbnail,
    setImage,
    setIcon,
    setThumbnail,
    currentDetail: detailQuery.data,
    parentOptions: (optionsQuery.data?.parent_categories ?? []).map(
      (option) => [String(option.pk), option.full_path] as const,
    ),
    isLoadingDetail: isEdit && detailQuery.isPending,
    isSubmitting: mutation.isPending,
    fieldErrors,
    submit: () => {
      if (!mutation.isPending) mutation.mutate();
    },
  };
}
