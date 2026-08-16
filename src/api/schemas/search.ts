import { z } from 'zod';

import { imageUrl, lenientArray, looseString, nullableString } from './common';

/**
 * Typeahead results — `apps/ponno/views/search.py`.
 *
 * The endpoint returns a bare JSON array (`JsonResponse(results, safe=False)`),
 * not an envelope, and returns `[]` for queries under two characters.
 *
 * `search.html` consumed this by interpolating the same fields into an
 * `innerHTML` template literal. `p.name` and `p.brand` are product data any
 * seller can set, so a product named `<img src=x onerror=...>` executed in
 * every searcher's browser. Nothing in this file fixes that; React's escaping
 * does, by never turning a string into markup. What the schema adds is the
 * `image` scheme check — that one *is* an active sink even in React, because it
 * lands in an `src`.
 */
export const searchResultSchema = z.object({
  name: looseString,
  slug: looseString,
  category: looseString,
  brand: looseString,
  /** Backend sends `str(Decimal)` or `null` when the price is hidden. */
  brand_price: nullableString,
  selling_price: nullableString,
  image: imageUrl,
});

export type SearchResult = z.infer<typeof searchResultSchema>;

export const searchResponseSchema = lenientArray(searchResultSchema);
