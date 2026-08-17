import type { ChangeEvent, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

/**
 * Field primitives shared by every catalog create/edit form (brand, category,
 * subcategory, product).
 *
 * These forms mirror Django templates with 10–40 inputs each
 * (`product_edit.html` alone has ~40). One `useState<Record<string, ...>>`
 * object per form page plus these thin, name-addressed wrappers is the
 * difference between that being a form and being forty individual
 * `useState` calls — see `useCatalogForm.ts`.
 */

const baseInputClass =
  'w-full rounded-lg border border-border-strong bg-surface px-[var(--spacing-sm)] py-[var(--spacing-xs)] text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15';

export function FieldWrap({
  label,
  htmlFor,
  required = false,
  optional = false,
  hint,
  error,
  children,
  full = false,
}: {
  readonly label: string;
  readonly htmlFor: string;
  readonly required?: boolean | undefined;
  readonly optional?: boolean | undefined;
  readonly hint?: string | undefined;
  readonly error?: string | undefined;
  readonly children: ReactNode;
  readonly full?: boolean | undefined;
}) {
  return (
    <div className={`flex flex-col gap-[var(--spacing-xs)] ${full ? 'col-span-full' : ''}`}>
      <label htmlFor={htmlFor} className="flex items-center gap-1 text-[13px] font-semibold text-ink-sub">
        {label}
        {required && <span className="text-danger">*</span>}
        {optional && <span className="text-xs font-normal text-ink-muted">optional</span>}
      </label>
      {children}
      {error !== undefined ? (
        <span className="text-xs font-medium text-danger">{error}</span>
      ) : (
        hint !== undefined && <span className="text-xs text-ink-muted">{hint}</span>
      )}
    </div>
  );
}

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'id'> {
  readonly name: string;
  readonly label: string;
  readonly value: string | number;
  readonly onChange: (name: string, value: string) => void;
  readonly hint?: string | undefined;
  readonly error?: string | undefined;
  readonly optional?: boolean;
  readonly full?: boolean;
}

export function TextField({ name, label, value, onChange, hint, error, optional, full, required, ...rest }: TextFieldProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    onChange(name, event.target.value);
  }

  return (
    <FieldWrap label={label} htmlFor={name} required={required} optional={optional} hint={hint} error={error} full={full}>
      <input id={name} name={name} value={value} onChange={handleChange} required={required} className={baseInputClass} {...rest} />
    </FieldWrap>
  );
}

export interface TextAreaFieldProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'id'> {
  readonly name: string;
  readonly label: string;
  readonly value: string;
  readonly onChange: (name: string, value: string) => void;
  readonly hint?: string | undefined;
  readonly optional?: boolean;
  readonly full?: boolean;
}

export function TextAreaField({ name, label, value, onChange, hint, optional, full, rows = 4, ...rest }: TextAreaFieldProps) {
  function handleChange(event: ChangeEvent<HTMLTextAreaElement>): void {
    onChange(name, event.target.value);
  }

  return (
    <FieldWrap label={label} htmlFor={name} optional={optional} hint={hint} full={full}>
      <textarea id={name} name={name} value={value} onChange={handleChange} rows={rows} className={`${baseInputClass} resize-y`} {...rest} />
    </FieldWrap>
  );
}

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'id'> {
  readonly name: string;
  readonly label: string;
  readonly value: string;
  readonly onChange: (name: string, value: string) => void;
  readonly options: readonly (readonly [string, string])[];
  readonly placeholder?: string | undefined;
  readonly hint?: string | undefined;
  readonly error?: string | undefined;
  readonly optional?: boolean;
  readonly full?: boolean;
}

export function SelectField({
  name,
  label,
  value,
  onChange,
  options,
  placeholder,
  hint,
  error,
  optional,
  full,
  required,
  ...rest
}: SelectFieldProps) {
  function handleChange(event: ChangeEvent<HTMLSelectElement>): void {
    onChange(name, event.target.value);
  }

  return (
    <FieldWrap label={label} htmlFor={name} required={required} optional={optional} hint={hint} error={error} full={full}>
      <select id={name} name={name} value={value} onChange={handleChange} required={required} className={baseInputClass} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </FieldWrap>
  );
}

export function ToggleField({
  name,
  label,
  hint,
  checked,
  onChange,
  disabled = false,
  full = false,
}: {
  readonly name: string;
  readonly label: string;
  readonly hint?: string | undefined;
  readonly checked: boolean;
  readonly onChange: (name: string, checked: boolean) => void;
  readonly disabled?: boolean;
  readonly full?: boolean;
}) {
  return (
    <label
      htmlFor={name}
      className={`flex items-center justify-between gap-[var(--spacing-md)] rounded-lg border border-border bg-surface-sunken px-[var(--spacing-md)] py-[var(--spacing-sm)] ${disabled ? 'opacity-50' : 'cursor-pointer'} ${full ? 'col-span-full' : ''}`}
    >
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {hint !== undefined && <span className="block text-xs text-ink-muted">{hint}</span>}
      </span>
      <span className="relative inline-block h-[22px] w-[40px] shrink-0">
        <input
          id={name}
          name={name}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(name, event.target.checked)}
          className="peer sr-only"
        />
        <span className="absolute inset-0 rounded-full bg-border-strong transition-colors peer-checked:bg-brand" />
        <span className="absolute left-[3px] top-[3px] h-[16px] w-[16px] rounded-full bg-white transition-transform peer-checked:translate-x-[18px]" />
      </span>
    </label>
  );
}

export function ImageUploadField({
  name,
  label,
  optional = true,
  currentUrl,
  file,
  onChange,
  hint = 'PNG, JPG, WEBP · max 5 MB',
}: {
  readonly name: string;
  readonly label: string;
  readonly optional?: boolean;
  readonly currentUrl?: string | null | undefined;
  readonly file: File | null;
  readonly onChange: (name: string, file: File | null) => void;
  readonly hint?: string;
}) {
  const previewUrl = file ? URL.createObjectURL(file) : (currentUrl ?? null);

  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    onChange(name, event.target.files?.[0] ?? null);
  }

  return (
    <FieldWrap label={label} htmlFor={name} optional={optional} hint={hint}>
      <div className="flex items-center gap-[var(--spacing-md)]">
        {previewUrl ? (
          <img src={previewUrl} alt="" className="h-16 w-16 shrink-0 rounded-lg border border-border object-cover" />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-border-strong text-[10px] text-ink-muted">
            No file
          </div>
        )}
        <input
          id={name}
          name={name}
          type="file"
          accept="image/*"
          onChange={handleChange}
          className="block w-full text-xs text-ink-sub file:mr-3 file:rounded-full file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
        />
      </div>
    </FieldWrap>
  );
}
