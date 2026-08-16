import { z } from 'zod';

import { safeHttpUrl, safeImageUrl } from '../../lib/security/url';

/**
 * Shared schema primitives.
 *
 * Two jobs, and they are separate on purpose.
 *
 * **Validation** answers "is this the shape we expect?". If the backend renames
 * `selling_price`, the app should fail at the boundary with the field named,
 * not three components deep with `undefined.replace is not a function`.
 *
 * **Sanitisation** answers "is this safe to render?". Much of what this backend
 * returns was scraped from a page a user chose — `og_thumbnail`,
 * `extracted_links[].href`, `service_url`. React escapes text but does not
 * validate URL schemes, so a `javascript:` string reaching an `href` is live
 * XSS. Schemas run the scheme allowlist during parsing, which means a component
 * cannot render an unchecked URL even by accident: the type it receives is
 * already `string | null`, and `null` means "do not link this".
 *
 * Everything here is deliberately lenient about *missing* data and strict about
 * *malformed* data. Several of these endpoints are old and return `null`, `''`
 * and absent keys interchangeably for the same idea.
 */

/** A string that may be absent, `null`, or empty. Normalises all three to `''`. */
export const looseString = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((value) => value ?? '');

/** Same, but preserves the "no value" case as `null` rather than flattening it. */
export const nullableString = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((value) => (value === undefined || value === '' ? null : value));

/**
 * A navigable URL, scheme-checked. Anything not `http:`/`https:` becomes `null`.
 *
 * Note this accepts root-relative paths (`/product/foo/`) — `safeHttpUrl`
 * resolves them against our own origin, which is what the backend returns for
 * first-party links.
 */
export const safeUrl = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((value) => safeHttpUrl(value));

/** An image `src`, scheme-checked. Additionally allows `data:image/*` and `blob:`. */
export const imageUrl = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((value) => safeImageUrl(value));

/**
 * A number the backend may send as a JSON number or as a string.
 *
 * `JsonResponse` serialises `Decimal` via `str()`, so prices arrive as
 * `"1200.00"` while counts arrive as `1200`. Coercing here means one type in the
 * app instead of `string | number` spreading through every price component.
 */
export const numeric = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((value) => {
    if (value === null || value === undefined || value === '') return null;
    const parsed = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  });

/** Same, with a floor of `0` — for counts, which are never meaningfully negative. */
export const count = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((value) => {
    if (value === null || value === undefined || value === '') return 0;
    const parsed = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  });

/** Truthiness normalised: Django sometimes sends `1`/`0` where the type says bool. */
export const flag = z
  .union([z.boolean(), z.number(), z.string(), z.null(), z.undefined()])
  .transform((value) => value === true || value === 1 || value === 'true' || value === '1');

/**
 * An ISO-8601 timestamp, kept as a string and validated as parseable.
 *
 * Deliberately not transformed to `Date`. These values cross the TanStack Query
 * cache, which is structurally shared and compared; a `Date` object breaks the
 * cheap equality check that keeps a re-fetch from re-rendering the whole feed.
 * Formatting is a display concern and belongs at the leaf that formats.
 */
export const isoTimestamp = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((value) => {
    if (typeof value !== 'string' || value === '') return null;
    return Number.isNaN(Date.parse(value)) ? null : value;
  });

/**
 * An opaque keyset cursor.
 *
 * The backend encodes `created_at|pk` as base64. That is an implementation
 * detail we must not decode or reconstruct — a client that builds its own
 * cursors is a client that breaks the day the backend changes the tiebreaker.
 * It is carried as a string and handed straight back.
 */
export const cursor = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((value) => (typeof value === 'string' && value !== '' ? value : null));

/**
 * Wraps a schema so one malformed row cannot take down a whole list.
 *
 * A feed of 40 scraped services where item 17 has a corrupt `extracted_images`
 * blob should render 39 cards, not an error page. Failures are dropped rather
 * than surfaced, but only for *collections* — a single-object response still
 * fails loudly, because there is no partial result worth showing.
 *
 * The return type names all three of zod's parameters because the third one is
 * not what it defaults to: `ZodType<Out>` is shorthand for `ZodType<Out, Def,
 * Out>`, i.e. "parses values that are already the output type". These schemas
 * parse `unknown` — that is the entire job — so the input parameter has to be
 * stated.
 */
export function lenientArray<T extends z.ZodTypeAny>(
  schema: T,
): z.ZodType<z.output<T>[], z.ZodTypeDef, unknown> {
  return z
    .array(z.unknown())
    .catch([])
    .transform((rows) => {
      const parsed: z.output<T>[] = [];
      for (const row of rows) {
        const result = schema.safeParse(row);
        if (result.success) parsed.push(result.data as z.output<T>);
      }
      return parsed;
    });
}
