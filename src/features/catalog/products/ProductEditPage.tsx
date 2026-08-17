import { useParams } from 'react-router-dom';
import type { FormEvent } from 'react';

import { routes } from '../../../app/routes';
import { Icon } from '../../../components/icons';
import { PRODUCT_CONDITIONS, PRODUCT_CURRENCIES, STOCK_STATUSES } from '../choices';
import { FormSection } from '../components/form/FormSection';
import { FormShell } from '../components/form/FormShell';
import { ImageUploadField, SelectField, TextAreaField, TextField, ToggleField } from '../components/form/fields';
import { useProductEditForm, type SpecRow } from './useProductEditForm';

function SpecEditor({ specs, onChange }: { readonly specs: readonly SpecRow[]; readonly onChange: (rows: readonly SpecRow[]) => void }) {
  function updateRow(index: number, patch: Partial<SpecRow>): void {
    onChange(specs.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function removeRow(index: number): void {
    onChange(specs.filter((_row, i) => i !== index));
  }

  return (
    <div className="col-span-full flex flex-col gap-[var(--spacing-sm)]">
      {specs.map((row, index) => (
        <div key={index} className="flex items-center gap-[var(--spacing-sm)]">
          <input
            value={row.key}
            onChange={(event) => updateRow(index, { key: event.target.value })}
            placeholder="Key (e.g. Color)"
            className="w-full rounded-lg border border-border-strong bg-surface px-[var(--spacing-sm)] py-[var(--spacing-xs)] text-sm text-ink outline-none focus:border-brand"
          />
          <input
            value={row.value}
            onChange={(event) => updateRow(index, { value: event.target.value })}
            placeholder="Value (e.g. Matte Black)"
            className="w-full rounded-lg border border-border-strong bg-surface px-[var(--spacing-sm)] py-[var(--spacing-xs)] text-sm text-ink outline-none focus:border-brand"
          />
          <button
            type="button"
            onClick={() => removeRow(index)}
            aria-label="Remove specification"
            className="shrink-0 rounded-lg border border-border-strong p-[var(--spacing-xs)] text-ink-muted hover:border-danger hover:text-danger"
          >
            <Icon name="xmark" size="0.8rem" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...specs, { key: '', value: '' }])}
        className="inline-flex w-fit items-center gap-[var(--spacing-xs)] rounded-full border border-border-strong px-[var(--spacing-md)] py-[6px] text-xs font-semibold text-ink-sub hover:border-brand hover:text-brand"
      >
        <Icon name="plus" size="0.7rem" /> Add specification
      </button>
    </div>
  );
}

/** `GET/POST /product/<slug>/edit/` — `product_edit.html`'s ~50-field form. */
export function ProductEditPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const form = useProductEditForm({ slug });

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    form.submit();
  }

  const err = (name: string): string | undefined => form.fieldErrors[name]?.[0];
  const detail = form.currentDetail;
  const isPrivileged = detail?.is_privileged ?? false;
  const brandOptions = (detail?.brands ?? []).map((option) => [String(option.pk), option.name] as const);
  const categoryOptions = (detail?.categories ?? []).map((option) => [String(option.pk), option.name] as const);
  const subCategoryOptions = (detail?.sub_categories ?? []).map((option) => [String(option.pk), option.name] as const);

  return (
    <FormShell
      icon="box"
      title="Edit product"
      subtitle={form.fields.product_name || form.fields.product_title}
      crumbs={[{ label: 'Products' }, { label: 'Edit' }]}
      onSubmit={handleSubmit}
      isSubmitting={form.isSubmitting || form.isLoadingDetail}
      submitLabel="Save changes"
      cancelHref={slug !== '' ? routes.productDetail.build(slug) : routes.home}
      generalError={err('__all__')}
    >
      <FormSection title="Identity">
        <TextField name="product_title" label="Product title" optional hint="Falls back to Product Model if empty." value={form.fields.product_title} onChange={form.setField} error={err('product_title')} full />
        <TextField name="product_name" label="Product model" required value={form.fields.product_name} onChange={form.setField} error={err('product_name')} full />
        <TextField name="sku" label="SKU" optional hint="Auto-generated if blank." value={form.fields.sku} onChange={form.setField} error={err('sku')} />
        <TextField name="barcode" label="Barcode" optional value={form.fields.barcode} onChange={form.setField} error={err('barcode')} />
        <SelectField name="brand" label="Brand" placeholder="— No brand —" value={form.fields.brand} onChange={form.setField} options={brandOptions} error={err('brand')} />
        <SelectField name="category" label="Category" placeholder="— No category —" value={form.fields.category} onChange={form.setField} options={categoryOptions} error={err('category')} />
        <SelectField name="sub_category" label="Sub-category" placeholder="— No sub-category —" value={form.fields.sub_category} onChange={form.setField} options={subCategoryOptions} error={err('sub_category')} />
        <SelectField name="product_condition" label="Condition" value={form.fields.product_condition} onChange={form.setField} options={PRODUCT_CONDITIONS} />
        <SelectField name="currency" label="Currency" value={form.fields.currency} onChange={form.setField} options={PRODUCT_CURRENCIES} />
        {isPrivileged && (
          <TextField name="dealer" label="Reassign dealer" optional hint="Dealer user PK — admin only." value={form.fields.dealer} onChange={form.setField} error={err('dealer')} />
        )}
      </FormSection>

      <FormSection title="Media" description="Main image & video.">
        <ImageUploadField name="image" label="Main image" currentUrl={detail?.image_url} file={form.image} onChange={(_name, file) => form.setImage(file)} />
        <TextField name="video_url" label="Video URL" type="url" optional hint="YouTube, Vimeo, or direct MP4 link." value={form.fields.video_url} onChange={form.setField} error={err('video_url')} />
      </FormSection>

      <FormSection title="Description" description="Buyer-facing copy.">
        <TextAreaField name="short_description" label="Short description" optional maxLength={500} hint="Max 500 characters." value={form.fields.short_description} onChange={form.setField} full />
        <TextAreaField name="description" label="Full description" optional maxLength={5000} rows={6} value={form.fields.description} onChange={form.setField} full />
        <TextAreaField name="features" label="Key features" optional maxLength={2000} hint="One feature per line." value={form.fields.features} onChange={form.setField} full />
        <TextAreaField name="warrenty_info" label="Warranty information" optional maxLength={2000} value={form.fields.warrenty_info} onChange={form.setField} full />
      </FormSection>

      <FormSection title="Delivery" description="Shipping timeframes & notes.">
        <TextField name="delivery_days" label="Standard delivery (days)" type="number" optional value={form.fields.delivery_days} onChange={form.setField} />
        <TextField name="express_days" label="Express delivery (days)" type="number" optional hint="Leave blank if express is not available." value={form.fields.express_days} onChange={form.setField} />
        <TextField name="delivery_areas" label="Delivery areas" optional value={form.fields.delivery_areas} onChange={form.setField} />
        <TextAreaField name="delivery_note" label="Standard delivery note" optional maxLength={300} rows={2} value={form.fields.delivery_note} onChange={form.setField} />
        <TextAreaField name="express_note" label="Express delivery note" optional maxLength={300} rows={2} value={form.fields.express_note} onChange={form.setField} />
        <ToggleField name="express_available" label="Express delivery available" checked={form.fields.express_available} onChange={form.setField} full />
      </FormSection>

      <FormSection title="Pricing">
        <TextField name="brand_price" label="Brand price (MRP)" type="number" optional hint="Manufacturer's recommended price." value={form.fields.brand_price} onChange={form.setField} />
        <TextField name="buying_price" label="Buying price" type="number" required hint="Your cost price (not shown to buyers)." value={form.fields.buying_price} onChange={form.setField} error={err('buying_price')} />
        <TextField name="selling_price" label="Selling price" type="number" required value={form.fields.selling_price} onChange={form.setField} error={err('selling_price')} />
        <TextField name="discount_percentage" label="Discount %" type="number" optional value={form.fields.discount_percentage} onChange={form.setField} />
        <TextField name="tax_rate" label="Tax rate %" type="number" optional value={form.fields.tax_rate} onChange={form.setField} />
        <ToggleField name="is_brand_price_visible" label="Show brand price (MRP)" checked={form.fields.is_brand_price_visible} onChange={form.setField} />
        <ToggleField name="is_buying_price_visible" label="Show buying price" checked={form.fields.is_buying_price_visible} onChange={form.setField} />
        <ToggleField name="is_selling_price_visible" label="Show selling price" checked={form.fields.is_selling_price_visible} onChange={form.setField} />
      </FormSection>

      <FormSection title="Inventory" description="Stock & order limits.">
        <TextField name="stock" label="Stock quantity" type="number" optional value={form.fields.stock} onChange={form.setField} />
        <TextField name="low_stock_threshold" label="Low stock threshold" type="number" optional hint="Alert fires below this quantity." value={form.fields.low_stock_threshold} onChange={form.setField} />
        <SelectField name="stock_status" label="Stock status" value={form.fields.stock_status} onChange={form.setField} options={STOCK_STATUSES} />
        <TextField name="min_order_quantity" label="Min order qty" type="number" optional value={form.fields.min_order_quantity} onChange={form.setField} />
        <TextField name="max_order_quantity" label="Max order qty" type="number" optional hint="Leave blank for no limit." value={form.fields.max_order_quantity} onChange={form.setField} />
        <ToggleField name="track_inventory" label="Track inventory" checked={form.fields.track_inventory} onChange={form.setField} />
        <ToggleField name="allow_backorder" label="Allow backorder" checked={form.fields.allow_backorder} onChange={form.setField} />
      </FormSection>

      <FormSection title="Shipping" description="Dimensions & costs.">
        <ToggleField name="free_shipping" label="Free shipping" checked={form.fields.free_shipping} onChange={form.setField} full />
        <TextField name="weight" label="Weight (kg)" type="number" optional value={form.fields.weight} onChange={form.setField} />
        <TextField name="length" label="Length (cm)" type="number" optional value={form.fields.length} onChange={form.setField} />
        <TextField name="width" label="Width (cm)" type="number" optional value={form.fields.width} onChange={form.setField} />
        <TextField name="height" label="Height (cm)" type="number" optional value={form.fields.height} onChange={form.setField} />
        <TextField name="shipping_cost" label="Flat shipping cost" type="number" optional hint="Leave blank to calculate at checkout." value={form.fields.shipping_cost} onChange={form.setField} />
      </FormSection>

      <FormSection title="Status & flags" description="Visibility & merchandising.">
        <ToggleField name="is_active" label="Active" hint="Publicly visible to all buyers." checked={form.fields.is_active} onChange={form.setField} />
        <ToggleField name="is_featured" label="Featured" hint="Highlighted on homepage and featured sections." checked={form.fields.is_featured} onChange={form.setField} />
        <ToggleField name="is_trending" label="Trending" hint='Appears in "Trending Now" collections.' checked={form.fields.is_trending} onChange={form.setField} />
        <ToggleField
          name="is_verified"
          label="Verified"
          hint={isPrivileged ? 'Grant the verified badge.' : 'Set by administrators only.'}
          checked={form.fields.is_verified}
          onChange={form.setField}
          disabled={!isPrivileged}
        />
      </FormSection>

      <FormSection title="Specifications" description="Key–value technical data.">
        <SpecEditor specs={form.specs} onChange={form.setSpecs} />
      </FormSection>

      <FormSection title="SEO" description="Search engine metadata.">
        <TextField name="meta_title" label="Meta title" optional maxLength={60} value={form.fields.meta_title} onChange={form.setField} full />
        <TextAreaField name="meta_description" label="Meta description" optional maxLength={160} rows={2} value={form.fields.meta_description} onChange={form.setField} full />
        <TextField name="meta_keywords" label="Meta keywords" optional hint="Comma-separated." value={form.fields.meta_keywords} onChange={form.setField} full />
      </FormSection>
    </FormShell>
  );
}
