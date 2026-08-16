import type { FeedItem } from '../../api';
import { topK } from '../../lib/ds';

/**
 * The rail's "top contributors", derived on the client.
 *
 * `home.html` got this from the view as `top_contributors` — a server-side
 * aggregate over the whole table. There is no JSON endpoint exposing it, and
 * inventing one would mean editing the backend, which is out of scope here. So
 * the panel ranks what the client actually holds and *says so* in its heading:
 * a ranking of the loaded feed, not a global leaderboard. A wrong label on a
 * real number is worse than a narrower true one.
 *
 * The tally is a `Map` (O(n)); the selection is {@link topK}, which keeps a
 * bounded min-heap of size `k` — O(n log k) rather than the O(n log n) of
 * sorting several hundred authors to show five.
 */

export interface Contributor {
  readonly username: string;
  readonly name: string;
  /** Already scheme-checked by the schema; `null` means "no usable avatar". */
  readonly photo: string | null;
  readonly count: number;
}

/** Ties break on username so the order does not shuffle between renders. */
function byCount(a: Contributor, b: Contributor): number {
  if (a.count !== b.count) return a.count - b.count;
  return b.username.localeCompare(a.username);
}

export function rankContributors(items: readonly FeedItem[], limit: number): readonly Contributor[] {
  const tally = new Map<string, Contributor>();

  for (const item of items) {
    if (item.username === '') continue;
    const existing = tally.get(item.username);
    if (existing === undefined) {
      tally.set(item.username, {
        username: item.username,
        name: item.profile_name === '' ? item.username : item.profile_name,
        photo: item.profile_photo,
        count: 1,
      });
    } else {
      tally.set(item.username, { ...existing, count: existing.count + 1 });
    }
  }

  return topK(tally.values(), limit, byCount);
}

/** Distinct source hosts across the loaded feed. */
export function distinctSources(items: readonly FeedItem[]): number {
  const hosts = new Set<string>();
  for (const item of items) {
    if (item.service_domain !== '') hosts.add(item.service_domain);
  }
  return hosts.size;
}
