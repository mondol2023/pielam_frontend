import { useNavigate } from 'react-router-dom';
import type { FormEvent } from 'react';

import { routes } from '../../../app/routes';
import { SERVICE_TYPE_CHOICES } from '../choices';
import { FormSection } from '../components/form/FormSection';
import { FormShell } from '../components/form/FormShell';
import { ImageUploadField, SelectField, TextField } from '../components/form/fields';
import { useProductUploadForm } from './useProductUploadForm';

/**
 * `GET/POST /product/upload/` — `product_upload.html`'s quick-create.
 * Deliberately minimal (image, title, price, service type); the full ~50-field
 * form lives on {@link routes.productEdit}, which a dealer reaches next.
 */
export function ProductUploadPage() {
  const navigate = useNavigate();

  const form = useProductUploadForm({
    onSaved: (slug) => navigate(routes.productEdit.build(slug)),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    form.submit();
  }

  const err = (name: string): string | undefined => form.fieldErrors[name]?.[0];

  return (
    <FormShell
      icon="box"
      title="Upload a product"
      subtitle="A quick start — you'll fill in pricing, inventory and shipping details next."
      crumbs={[{ label: 'Products' }, { label: 'Upload' }]}
      onSubmit={handleSubmit}
      isSubmitting={form.isSubmitting}
      submitLabel="Continue"
      cancelHref={routes.home}
      generalError={err('__all__')}
    >
      <FormSection title="Get started">
        <ImageUploadField
          name="image"
          label="Product image"
          optional={false}
          file={form.image}
          onChange={(_name, file) => form.setImage(file)}
        />
        <TextField
          name="product_title"
          label="Product title"
          required
          value={form.fields.product_title}
          onChange={form.setField}
          error={err('product_title')}
        />
        <TextField
          name="selling_price"
          label="Selling price"
          type="number"
          required
          value={form.fields.selling_price}
          onChange={form.setField}
          error={err('selling_price')}
        />
        <SelectField
          name="service_type"
          label="Listing type"
          value={form.fields.service_type}
          onChange={form.setField}
          options={SERVICE_TYPE_CHOICES}
          error={err('service_type')}
        />
      </FormSection>
    </FormShell>
  );
}
