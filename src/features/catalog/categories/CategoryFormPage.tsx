import { useNavigate, useParams } from 'react-router-dom';
import type { FormEvent } from 'react';

import { routes } from '../../../app/routes';
import { CATEGORY_TYPES, DISPLAY_STYLES } from '../choices';
import { FormSection } from '../components/form/FormSection';
import { FormShell } from '../components/form/FormShell';
import { ImageUploadField, SelectField, TextAreaField, TextField, ToggleField } from '../components/form/fields';
import { useCategoryForm } from './useCategoryForm';

/** `GET/POST /category/create/` and `/category/<slug>/edit/`. */
export function CategoryFormPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const isEdit = slug !== undefined;

  const form = useCategoryForm({
    slug,
    onSaved: (savedSlug) => navigate(routes.categoryProducts.build(savedSlug)),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    form.submit();
  }

  const err = (name: string): string | undefined => form.fieldErrors[name]?.[0];

  return (
    <FormShell
      icon="shapes"
      title={isEdit ? 'Edit category' : 'Add category'}
      subtitle={isEdit ? form.fields.category_name : 'Create a new top-level or nested category.'}
      crumbs={[
        { label: 'Categories', to: routes.categoryList },
        { label: isEdit ? 'Edit' : 'Add' },
      ]}
      onSubmit={handleSubmit}
      isSubmitting={form.isSubmitting || form.isLoadingDetail}
      submitLabel={isEdit ? 'Save changes' : 'Create category'}
      cancelHref={routes.categoryList}
      generalError={err('__all__')}
    >
      <FormSection title="Identity">
        <TextField
          name="category_name"
          label="Category name"
          required
          value={form.fields.category_name}
          onChange={form.setField}
          error={err('category_name')}
          full
        />
        <SelectField
          name="category_type"
          label="Category type"
          value={form.fields.category_type}
          onChange={form.setField}
          options={CATEGORY_TYPES}
          error={err('category_type')}
        />
        <SelectField
          name="parent"
          label="Parent category"
          placeholder="— No parent (top-level) —"
          value={form.fields.parent}
          onChange={form.setField}
          options={form.parentOptions}
          error={err('parent')}
        />
        {isEdit && (
          <>
            <TextField name="icon_class" label="Icon class" optional hint="e.g. fas fa-mobile-alt" value={form.fields.icon_class} onChange={form.setField} />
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
        <TextAreaField name="category_description" label="Description" optional value={form.fields.category_description} onChange={form.setField} full />
        {isEdit && (
          <TextAreaField
            name="category_short_description"
            label="Short description"
            optional
            value={form.fields.category_short_description}
            onChange={form.setField}
            full
            rows={2}
          />
        )}
      </FormSection>

      <FormSection title="Media">
        <ImageUploadField
          name="category_image"
          label="Image"
          currentUrl={form.currentDetail?.category_image_url}
          file={form.image}
          onChange={(_name, file) => form.setImage(file)}
        />
        {isEdit && (
          <>
            <ImageUploadField
              name="category_icon"
              label="Icon image"
              currentUrl={form.currentDetail?.category_icon_url}
              file={form.icon}
              onChange={(_name, file) => form.setIcon(file)}
            />
            <ImageUploadField
              name="category_thumbnail"
              label="Thumbnail"
              currentUrl={form.currentDetail?.category_thumbnail_url}
              file={form.thumbnail}
              onChange={(_name, file) => form.setThumbnail(file)}
            />
          </>
        )}
      </FormSection>

      {isEdit && (
        <FormSection title="Storefront" description="Visibility and browsing behaviour.">
          <TextField name="products_per_page" label="Products per page" type="number" optional value={form.fields.products_per_page} onChange={form.setField} />
          <TextField name="commission_rate" label="Commission rate %" type="number" optional value={form.fields.commission_rate} onChange={form.setField} />
          <TextField name="min_price" label="Min price" type="number" optional value={form.fields.min_price} onChange={form.setField} />
          <TextField name="max_price" label="Max price" type="number" optional value={form.fields.max_price} onChange={form.setField} />
          <ToggleField name="show_subcategories" label="Show subcategories" checked={form.fields.show_subcategories} onChange={form.setField} />
          <ToggleField name="is_visible_in_menu" label="Visible in menu" checked={form.fields.is_visible_in_menu} onChange={form.setField} />
          <ToggleField name="is_visible_on_homepage" label="Visible on homepage" checked={form.fields.is_visible_on_homepage} onChange={form.setField} />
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
