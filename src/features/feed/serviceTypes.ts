import type { IconName } from '../../components/icons';

/**
 * What a connected-service type looks like in the feed.
 *
 * `home.html` kept this as three parallel objects — `SERVICE_ICONS`,
 * `SERVICE_LABELS`, `ACTION_LABELS` — each keyed by `svc_type`. Three lookups
 * for one concept means three chances to add a type to two of them, and the
 * template had exactly that drift: `entertainment` had an icon and a label but
 * the action phrase fell through to the generic "connected a new source".
 *
 * One record with three fields per type makes a partial addition impossible: the
 * type system requires all three or none.
 *
 * The keys are *not* a closed union. `ConnectedService.service_type` is a
 * `CharField` with choices, and choices change on the backend without a
 * migration to the frontend — so lookups go through {@link serviceType}, which
 * always answers, rather than through an index that can be `undefined`.
 */
export type StampTone = 'green' | 'amber' | 'blue' | 'violet' | 'red';

export interface ServiceTypeDescriptor {
  readonly icon: IconName;
  /** Filter-chip label. */
  readonly label: string;
  /** The verb phrase under the byline — "listed a new product". */
  readonly action: string;
  /**
   * Which of the five stamp colours the type wears. A fourth field rather than a
   * fourth lookup table, for the same reason the first three were merged.
   */
  readonly tone: StampTone;
}

const SERVICE_TYPES: Readonly<Record<string, ServiceTypeDescriptor>> = {
  product: { icon: 'box', label: 'Product', action: 'listed a new product', tone: 'green' },
  brand: { icon: 'tag', label: 'Brand', action: 'added a new brand', tone: 'amber' },
  category: {
    icon: 'shapes',
    label: 'Category',
    action: 'created a new category',
    tone: 'blue',
  },
  subcategory: {
    icon: 'sitemap',
    label: 'Subcategory',
    action: 'created a new subcategory',
    tone: 'blue',
  },
  education: {
    icon: 'graduation-cap',
    label: 'Education',
    action: 'shared an education resource',
    tone: 'violet',
  },
  news: { icon: 'newspaper', label: 'News', action: 'posted a news update', tone: 'red' },
  location: {
    icon: 'location',
    label: 'Location',
    action: 'added a new location',
    tone: 'green',
  },
  api: { icon: 'plug', label: 'API', action: 'connected an API endpoint', tone: 'blue' },
  person: { icon: 'user', label: 'Person', action: 'connected a new profile', tone: 'violet' },
  business: {
    icon: 'building',
    label: 'Business',
    action: 'connected a new business source',
    tone: 'amber',
  },
  entertainment: {
    icon: 'film',
    label: 'Entertainment',
    action: 'shared an entertainment listing',
    tone: 'violet',
  },
};

/**
 * The fallback for a type the backend has added since this file was written.
 *
 * `label` is filled in by {@link serviceType} from the raw value, so a new
 * `svc_type` of `podcast` still reads as "Podcast" in the filter bar rather than
 * as "Unknown" — the icon is generic, but nothing is hidden from the user.
 */
const UNKNOWN: ServiceTypeDescriptor = {
  icon: 'circle-nodes',
  label: 'Other',
  action: 'connected a new source',
  tone: 'blue',
};

/** Turns `sub_category` / `SUBCATEGORY` into `Sub category` for an unmapped type. */
function humanize(raw: string): string {
  const spaced = raw.replace(/[_-]+/g, ' ').trim().toLowerCase();
  if (spaced === '') return UNKNOWN.label;
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Total lookup: every `svc_type`, known or not, resolves to something renderable. */
export function serviceType(raw: string): ServiceTypeDescriptor {
  const known = SERVICE_TYPES[raw];
  if (known !== undefined) return known;
  return { ...UNKNOWN, label: humanize(raw) };
}

/** The types this build knows about, for anything that needs to enumerate them. */
export const knownServiceTypes: readonly string[] = Object.keys(SERVICE_TYPES);
