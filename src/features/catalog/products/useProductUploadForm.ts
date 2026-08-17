import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';

import {
  productsCatalogClient as defaultClient,
  buildCatalogFormData,
  type ProductsCatalogClient,
} from '../../../api';
import { useToast } from '../../../components/ui';
import { catalogErrorMessage } from '../errorMessage';

/**
 * `product_upload.html`'s 4-field quick-create — a dealer fleshes out the
 * rest afterwards on `product_edit.html`. Verified by grepping the
 * template's `name="..."` attributes: `image`, `product_title`,
 * `selling_price`, `service_type` is the whole form.
 */
export interface ProductUploadFields {
  readonly product_title: string;
  readonly selling_price: string;
  readonly service_type: string;
}

const EMPTY_FIELDS: ProductUploadFields = {
  product_title: '',
  selling_price: '',
  service_type: 'product',
};

export interface UseProductUploadFormOptions {
  readonly client?: ProductsCatalogClient | undefined;
  readonly onSaved?: ((slug: string) => void) | undefined;
}

export interface ProductUploadFormState {
  readonly fields: ProductUploadFields;
  readonly setField: (name: string, value: string) => void;
  readonly image: File | null;
  readonly setImage: (file: File | null) => void;
  readonly isSubmitting: boolean;
  readonly fieldErrors: Record<string, string[]>;
  readonly submit: () => void;
}

export function useProductUploadForm(options: UseProductUploadFormOptions = {}): ProductUploadFormState {
  const { client = defaultClient, onSaved } = options;
  const toast = useToast();

  const [fields, setFields] = useState<ProductUploadFields>(EMPTY_FIELDS);
  const [image, setImage] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  function setField(name: string, value: string): void {
    setFields((prev) => ({ ...prev, [name]: value }));
  }

  const mutation = useMutation({
    mutationFn: () => client.create(buildCatalogFormData({ ...fields, image })),
    onSuccess: (result) => {
      if (result.success && result.slug !== null) {
        setFieldErrors({});
        toast.success('Product created — add the rest of its details next.');
        onSaved?.(result.slug);
      } else {
        setFieldErrors(result.errors);
        const general = result.errors['__all__'];
        toast.error(general !== undefined && general.length > 0 ? general[0]! : 'Could not create this product.');
      }
    },
    onError: (error) => {
      toast.error(catalogErrorMessage(error, 'Could not create this product.'));
    },
  });

  return {
    fields,
    setField,
    image,
    setImage,
    isSubmitting: mutation.isPending,
    fieldErrors,
    submit: () => {
      if (!mutation.isPending) mutation.mutate();
    },
  };
}
