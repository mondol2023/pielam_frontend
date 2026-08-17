import { useNavigate, useParams } from 'react-router-dom';
import type { FormEvent } from 'react';

import { routes } from '../../../app/routes';
import { DISPLAY_STYLES, SUB_CATEGORY_TYPES } from '../choices';
import { FormSection } from '../components/form/FormSection';
import { FormShell } from '../components/form/FormShell';
import { SelectField, TextAreaField, TextField } from '../components/form/fields';
import { useSubcategoryForm } from './useSubcategoryForm';

/** `GET/POST /sub_categories/create/` and `/sub_categories/<slug>/edit/`. */
export function SubcategoryFormPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const isEdit = slug !== undefined;

  const form = useSubcategoryForm({
    slug,
    onSaved: (savedSlug) => navigate(routes.subcategoryProducts.build(savedSlug)),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    form.submit();
  }

  const err = (name: string): string | undefined => form.fieldErrors[name]?.[0];

  return (
    <FormShell
      icon="layer-group"
      title={isEdit ? 'Edit sub-category' : 'Add sub-category'}
      subtitle={isEdit ? form.fields.sub_category_name : 'Create a new sub-category under a category.'}
      crumbs={[
        { label: 'Sub-categories', to: routes.subcategoryList },
        { label: isEdit ? 'Edit' : 'Add' },
      ]}
      onSubmit={handleSubmit}
      isSubmitting={form.isSubmitting || form.isLoadingDetail}
      submitLabel={isEdit ? 'Save changes' : 'Create sub-category'}
      cancelHref={routes.subcategoryList}
      generalError={err('__all__')}
    >
      <FormSection title="Identity">
        <TextField
          name="sub_category_name"
          label="Sub-category name"
          required
          value={form.fields.sub_category_name}
          onChange={form.setField}
          error={err('sub_category_name')}
          full
        />
        <SelectField
          name="sub_category_type"
          label="Sub-category type"
          value={form.fields.sub_category_type}
          onChange={form.setField}
          options={SUB_CATEGORY_TYPES}
          error={err('sub_category_type')}
        />
        <SelectField
          name="category"
          label="Category"
          placeholder="— Select a category —"
          value={form.fields.category}
          onChange={form.setField}
          options={form.categoryOptions}
          required
          error={err('category')}
        />
        <SelectField
          name="brand"
          label="Brand"
          placeholder="— No brand —"
          value={form.fields.brand}
          onChange={form.setField}
          options={form.brandOptions}
          error={err('brand')}
        />
        {isEdit && (
          <>
            <TextField name="icon_class" label="Icon class" optional hint="e.g. fas fa-headphones" value={form.fields.icon_class} onChange={form.setField} />
            <TextField name="color_code" label="Color code" optional hint="e.g. #1e88e5" value={form.fields.color_code} onChange={form.setField} />
            <SelectField
              name="display_style"
              label="Display style"
              value={form.fields.display_style}
              onChange={form.setField}
              options={DISPLAY_STYLES}
            />
            <TextField name="display_order" label="Display order" type="number" optional value={form.fields.display_order} onChange={form.setField} />
          </>
        )}
      </FormSection>

      <FormSection title="Description">
        <TextAreaField name="sub_category_description" label="Description" optional value={form.fields.sub_category_description} onChange={form.setField} full />
        {isEdit && (
          <TextAreaField
            name="sub_category_short_description"
            label="Short description"
            optional
            value={form.fields.sub_category_short_description}
            onChange={form.setField}
            full
            rows={2}
          />
        )}
      </FormSection>

      {isEdit && (
        <FormSection title="Storefront">
          <TextField name="products_per_page" label="Products per page" type="number" optional value={form.fields.products_per_page} onChange={form.setField} />
          <TextField name="canonical_url" label="Canonical URL" type="url" optional value={form.fields.canonical_url} onChange={form.setField} full />
        </FormSection>
      )}

      {isEdit && (
        <FormSection title="SEO">
          <TextField name="meta_title" label="Meta title" optional value={form.fields.meta_title} onChange={form.setField} full />
          <TextAreaField name="meta_description" label="Meta description" optional value={form.fields.meta_description} onChange={form.setField} full rows={2} />
          <TextField name="meta_keywords" label="Meta keywords" optional hint="Comma-separated." value={form.fields.meta_keywords} onChange={form.setField} full />
        </FormSection>
      )}
    </FormShell>
  );
}
