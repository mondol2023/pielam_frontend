/**
 * Price formatting.
 *
 * The templates wrote prices as `{{ p.selling_price }} Tk` and the search
 * dropdown as `${p.selling_price} Tk`, so a price stored as `1200.00` rendered
 * as "1200.00 Tk" and one stored as `1200` as "1200 Tk" — the same product,
 * two different strings, depending on which endpoint served it. Formatting in
 * one place is the DRY argument; the correctness argument is that the number
 * arrives as a string from some endpoints (`str(Decimal)`) and a JSON number
 * from others, and neither is safe to concatenate directly.
 *
 * Currency is rendered as the suffix `Tk` rather than through
 * `Intl.NumberFormat`'s `currency` style. The backend has no currency field
 * worth trusting — `ProductModel.currency` defaults to the string `'Tk'` and is
 * free text — and `style: 'currency'` with a bad code throws. Grouping and
 * decimals still come from `Intl`, which is the part actually worth having.
 */

const priceFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** The suffix the templates used throughout. Bangladeshi Taka, informal form. */
export const CURRENCY_SUFFIX = 'Tk';

/**
 * Formats a price, or returns `null` when there is nothing to format.
 *
 * `null` rather than an empty string or a `'—'` placeholder: absence is a
 * decision the caller has to make, and it is not the same decision everywhere.
 * A product card with no price shows "Price on request"; a search row with no
 * price shows nothing at all. Returning a placeholder here would take that
 * choice away and quietly make both of them wrong in one of the two places.
 */
export function formatPrice(value: string | number | null | undefined): string | null {
  const amount = toFiniteNumber(value);
  if (amount === null) return null;
  return `${priceFormatter.format(amount)} ${CURRENCY_SUFFIX}`;
}

/**
 * Formats a discount as `-25%`, or `null` when there is no meaningful discount.
 *
 * Zero is not a discount, and the backend sends `0` far more often than it
 * sends `null`. Rendering "-0%" on a full-price product is the kind of detail
 * that makes a page look broken.
 */
export function formatDiscount(percentage: string | number | null | undefined): string | null {
  const value = toFiniteNumber(percentage);
  if (value === null || value <= 0) return null;
  return `-${Math.round(value)}%`;
}

/**
 * Compact counts: `999`, `1.2K`, `3.4M`.
 *
 * View and wishlist counts are unbounded and land in tight card corners, where
 * a five-digit number reflows the row.
 */
export function formatCount(value: string | number | null | undefined): string {
  const amount = toFiniteNumber(value);
  if (amount === null || amount <= 0) return '0';
  if (amount < 1_000) return String(Math.floor(amount));
  if (amount < 1_000_000) return `${trimZero(amount / 1_000)}K`;
  return `${trimZero(amount / 1_000_000)}M`;
}

function trimZero(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function toFiniteNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
