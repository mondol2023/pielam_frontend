import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';

import {
  brandsClient as defaultClient,
  buildCatalogFormData,
  queryKeys,
  type BrandDetail,
  type BrandsClient,
} from '../../../api';
import { useToast } from '../../../components/ui';
import { catalogErrorMessage } from '../errorMessage';

/**
 * Field-for-field `brand_create.html` / `brand_edit.html` — one `useState`
 * object rather than one per field, per `fields.tsx`'s header comment.
 * `brand_type` defaults to the first `BRAND_TYPES` choice, matching what an
 * unselected Django `<select>` posts.
 */
export interface BrandFormFields {
  readonly brand_name: string;
  readonly brand_type: string;
  readonly brand_tagline: string;
  readonly brand_description: string;
  readonly company_name: string;
  readonly founded_year: string;
  readonly country_of_origin: string;
  readonly headquarters: string;
  readonly brand_website: string;
  readonly brand_email: string;
  readonly brand_phone: string;
  readonly support_email: string;
  readonly support_phone: string;
  readonly social_facebook: string;
  readonly social_instagram: string;
  readonly social_twitter: string;
  readonly social_linkedin: string;
  readonly social_youtube: string;
  readonly meta_title: string;
  readonly meta_description: string;
  readonly meta_keywords: string;
  readonly is_active: boolean;
}

const EMPTY_FIELDS: BrandFormFields = {
  brand_name: '',
  brand_type: 'manufacturer',
  brand_tagline: '',
  brand_description: '',
  company_name: '',
  founded_year: '',
  country_of_origin: '',
  headquarters: '',
  brand_website: '',
  brand_email: '',
  brand_phone: '',
  support_email: '',
  support_phone: '',
  social_facebook: '',
  social_instagram: '',
  social_twitter: '',
  social_linkedin: '',
  social_youtube: '',
  meta_title: '',
  meta_description: '',
  meta_keywords: '',
  is_active: true,
};

function fieldsFromDetail(detail: BrandDetail): BrandFormFields {
  return {
    brand_name: detail.brand_name,
    brand_type: detail.brand_type,
    brand_tagline: detail.brand_tagline,
    brand_description: detail.brand_description,
    company_name: detail.company_name,
    founded_year: detail.founded_year !== null ? String(detail.founded_year) : '',
    country_of_origin: detail.country_of_origin,
    headquarters: detail.headquarters,
    brand_website: detail.brand_website ?? '',
    brand_email: detail.brand_email,
    brand_phone: detail.brand_phone,
    support_email: detail.support_email,
    support_phone: detail.support_phone,
    social_facebook: detail.social_facebook ?? '',
    social_instagram: detail.social_instagram ?? '',
    social_twitter: detail.social_twitter ?? '',
    social_linkedin: detail.social_linkedin ?? '',
    social_youtube: detail.social_youtube ?? '',
    meta_title: detail.meta_title,
    meta_description: detail.meta_description,
    meta_keywords: detail.meta_keywords,
    is_active: detail.is_active,
  };
}

export interface UseBrandFormOptions {
  /** Present → edit mode (prefills off `GET /brand/<slug>/edit/`). Absent → create. */
  readonly slug?: string | undefined;
  readonly client?: BrandsClient | undefined;
  readonly onSaved?: ((slug: string) => void) | undefined;
}

export interface BrandFormState {
  readonly fields: BrandFormFields;
  readonly setField: (name: string, value: string | boolean) => void;
  readonly logo: File | null;
  readonly banner: File | null;
  readonly icon: File | null;
  readonly setLogo: (file: File | null) => void;
  readonly setBanner: (file: File | null) => void;
  readonly setIcon: (file: File | null) => void;
  readonly currentDetail: BrandDetail | undefined;
  readonly isLoadingDetail: boolean;
  readonly isSubmitting: boolean;
  readonly fieldErrors: Record<string, string[]>;
  readonly submit: () => void;
}

export function useBrandForm(options: UseBrandFormOptions = {}): BrandFormState {
  const { slug, client = defaultClient, onSaved } = options;
  const isEdit = slug !== undefined && slug !== '';
  const toast = useToast();

  const [fields, setFields] = useState<BrandFormFields>(EMPTY_FIELDS);
  const [logo, setLogo] = useState<File | null>(null);
  const [banner, setBanner] = useState<File | null>(null);
  const [icon, setIcon] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const detailQuery = useQuery({
    queryKey: isEdit ? queryKeys.catalog.brandDetail(slug) : queryKeys.catalog.all,
    queryFn: ({ signal }) => client.fetch(slug ?? '', { signal }),
    enabled: isEdit,
    staleTime: 30_000,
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
        brand_logo: logo,
        brand_banner: banner,
        ...(isEdit ? { brand_icon: icon } : {}),
      });
      return isEdit ? client.update(slug ?? '', formData) : client.create(formData);
    },
    onSuccess: (result) => {
      if (result.success && result.slug !== null) {
        setFieldErrors({});
        toast.success(isEdit ? 'Brand updated.' : 'Brand created.');
        onSaved?.(result.slug);
      } else {
        setFieldErrors(result.errors);
        const general = result.errors['__all__'];
        toast.error(general !== undefined && general.length > 0 ? general[0]! : 'Could not save this brand.');
      }
    },
    onError: (error) => {
      toast.error(catalogErrorMessage(error, 'Could not save this brand.'));
    },
  });

  return {
    fields,
    setField,
    logo,
    banner,
    icon,
    setLogo,
    setBanner,
    setIcon,
    currentDetail: detailQuery.data,
    isLoadingDetail: isEdit && detailQuery.isPending,
    isSubmitting: mutation.isPending,
    fieldErrors,
    submit: () => {
      if (!mutation.isPending) mutation.mutate();
    },
  };
}
