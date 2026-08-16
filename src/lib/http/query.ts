import type { QueryParams, QueryValue } from './types';

/**
 * Serializes query parameters with `URLSearchParams`, which percent-encodes
 * every value. Hand-rolled `?a=${value}` interpolation is how a `&` or `#` in
 * user input silently becomes an extra parameter.
 *
 * `null`/`undefined` entries are dropped rather than sent as the strings
 * `"null"`/`"undefined"`, which Django would happily accept as a filter value.
 */
export function buildQueryString(params: QueryParams | undefined): string {
  if (params === undefined) return '';

  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      for (const item of value) appendValue(search, key, item);
    } else {
      appendValue(search, key, value as QueryValue);
    }
  }

  const serialized = search.toString();
  return serialized === '' ? '' : `?${serialized}`;
}

function appendValue(search: URLSearchParams, key: string, value: QueryValue): void {
  if (value === null || value === undefined) return;
  search.append(key, String(value));
}

/**
 * Joins the configured base path with a request path.
 *
 * Rejects absolute URLs outright. Every endpoint in this app is same-origin, so
 * an absolute URL reaching here means a path was built from server data — the
 * exact route by which a scraped `service_url` could turn into a credentialed
 * request to an attacker's host.
 */
export function buildUrl(basePath: string, path: string, params?: QueryParams): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith('//')) {
    throw new TypeError(`Refusing to request an absolute URL: ${path}`);
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${basePath}${normalizedPath}${buildQueryString(params)}`;
}

/** Encodes a single path segment. Use for slugs and UUIDs coming from data. */
export function segment(value: string | number): string {
  return encodeURIComponent(String(value));
}
