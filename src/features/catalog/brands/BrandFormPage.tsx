import { useNavigate, useParams } from 'react-router-dom';
import type { FormEvent } from 'react';

import { routes } from '../../../app/routes';
import { BRAND_TYPES } from '../choices';
import { FormSection } from '../components/form/FormSection';
import { FormShell } from '../components/form/FormShell';
import { ImageUploadField, SelectField, TextAreaField, TextField, ToggleField } from '../components/form/fields';
import { useBrandForm } from './useBrandForm';

/** `GET/POST /brand/create/` and `/brand/<slug>/edit/` — `brand_create.html` / `brand_edit.html`. */
export function BrandFormPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const isEdit = slug !== undefined;

  const form = useBrandForm({
    slug,
    onSaved: (savedSlug) => navigate(routes.brandProducts.build(savedSlug)),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    form.submit();
  }

  const err = (name: string): string | undefined => form.fieldErrors[name]?.[0];

  return (
    <FormShell
      icon="building"
      title={isEdit ? 'Edit brand' : 'Add brand'}
      subtitle={isEdit ? form.fields.brand_name : 'List a new brand on the marketplace.'}
      crumbs={[
        { label: 'Brands', to: routes.brandList },
        { label: isEdit ? 'Edit' : 'Add' },
      ]}
      onSubmit={handleSubmit}
      isSubmitting={form.isSubmitting || form.isLoadingDetail}
      submitLabel={isEdit ? 'Save changes' : 'Create brand'}
      cancelHref={routes.brandList}
      generalError={err('__all__')}
    >
      <FormSection title="Identity" description="How this brand is presented across the marketplace.">
        <TextField
          name="brand_name"
          label="Brand name"
          required
          value={form.fields.brand_name}
          onChange={form.setField}
          error={err('brand_name')}
          full
        />
        <SelectField
          name="brand_type"
          label="Brand type"
          value={form.fields.brand_type}
          onChange={form.setField}
          options={BRAND_TYPES}
          error={err('brand_type')}
        />
        <TextField
          name="brand_tagline"
          label="Tagline"
          optional
          value={form.fields.brand_tagline}
          onChange={form.setField}
          error={err('brand_tagline')}
        />
        <TextField
          name="company_name"
          label="Company name"
          optional
          value={form.fields.company_name}
          onChange={form.setField}
          error={err('company_name')}
        />
        <TextField
          name="country_of_origin"
          label="Country of origin"
          optional
          value={form.fields.country_of_origin}
          onChange={form.setField}
          error={err('country_of_origin')}
        />
        {isEdit && (
          <>
            <TextField
              name="founded_year"
              label="Founded year"
              type="number"
              optional
              value={form.fields.founded_year}
              onChange={form.setField}
              error={err('founded_year')}
            />
            <TextField
              name="headquarters"
              label="Headquarters"
              optional
              value={form.fields.headquarters}
              onChange={form.setField}
              error={err('headquarters')}
            />
            <ToggleField
              name="is_active"
              label="Active"
              hint="Visible to buyers across the marketplace."
              checked={form.fields.is_active}
              onChange={form.setField}
            />
          </>
        )}
      </FormSection>

      <FormSection title="Description">
        <TextAreaField
          name="brand_description"
          label="Description"
          optional
          value={form.fields.brand_description}
          onChange={form.setField}
          full
        />
      </FormSection>

      <FormSection title="Media" description="Logo shows in cards and listings; banner on the brand's storefront.">
        <ImageUploadField
          name="brand_logo"
          label="Logo"
          currentUrl={form.currentDetail?.brand_logo_url}
          file={form.logo}
          onChange={(_name, file) => form.setLogo(file)}
        />
        <ImageUploadField
          name="brand_banner"
          label="Banner"
          currentUrl={form.currentDetail?.brand_banner_url}
          file={form.banner}
          onChange={(_name, file) => form.setBanner(file)}
        />
        {isEdit && (
          <ImageUploadField
            name="brand_icon"
            label="Icon"
            currentUrl={form.currentDetail?.brand_icon_url}
            file={form.icon}
            onChange={(_name, file) => form.setIcon(file)}
          />
        )}
      </FormSection>

      <FormSection title="Contact">
        <TextField
          name="brand_website"
          label="Website"
          type="url"
          optional
          value={form.fields.brand_website}
          onChange={form.setField}
          error={err('brand_website')}
        />
        <TextField
          name="brand_email"
          label="Brand email"
          type="email"
          optional
          value={form.fields.brand_email}
          onChange={form.setField}
          error={err('brand_email')}
        />
        <TextField
          name="brand_phone"
          label="Brand phone"
          optional
          value={form.fields.brand_phone}
          onChange={form.setField}
          error={err('brand_phone')}
        />
        {isEdit && (
          <>
            <TextField
              name="support_email"
              label="Support email"
              type="email"
              optional
              value={form.fields.support_email}
              onChange={form.setField}
              error={err('support_email')}
            />
            <TextField
              name="support_phone"
              label="Support phone"
              optional
              value={form.fields.support_phone}
              onChange={form.setField}
              error={err('support_phone')}
            />
          </>
        )}
      </FormSection>

      {isEdit && (
        <FormSection title="Social links">
          <TextField name="social_facebook" label="Facebook" type="url" optional value={form.fields.social_facebook} onChange={form.setField} />
          <TextField name="social_instagram" label="Instagram" type="url" optional value={form.fields.social_instagram} onChange={form.setField} />
          <TextField name="social_twitter" label="Twitter / X" type="url" optional value={form.fields.social_twitter} onChange={form.setField} />
          <TextField name="social_linkedin" label="LinkedIn" type="url" optional value={form.fields.social_linkedin} onChange={form.setField} />
          <TextField name="social_youtube" label="YouTube" type="url" optional value={form.fields.social_youtube} onChange={form.setField} />
        </FormSection>
      )}

      {isEdit && (
        <FormSection title="SEO" description="Search-engine metadata for this brand's storefront.">
          <TextField name="meta_title" label="Meta title" optional value={form.fields.meta_title} onChange={form.setField} full />
          <TextAreaField name="meta_description" label="Meta description" optional value={form.fields.meta_description} onChange={form.setField} full rows={2} />
          <TextField name="meta_keywords" label="Meta keywords" optional hint="Comma-separated." value={form.fields.meta_keywords} onChange={form.setField} full />
        </FormSection>
      )}
    </FormShell>
  );
}
