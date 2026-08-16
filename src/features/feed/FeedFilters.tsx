import { FEED_TYPES, type FeedType } from '../../api';
import { Icon, type IconName } from '../../components/icons';

import styles from './Feed.module.css';

/**
 * The `?type=` filter bar.
 *
 * The set is closed and comes from the backend (`FEED_TYPES` mirrors the view's
 * accepted values exactly), so there is no free-text chip and nothing here can
 * put an unvalidated value in a query string.
 *
 * Clicking the active chip clears it back to `all` — the template rendered a
 * separate "clear" control that was only reachable after scrolling the toolbar
 * sideways on mobile.
 */

interface ChipDef {
  readonly icon: IconName;
  readonly label: string;
}

const CHIPS: Readonly<Record<FeedType, ChipDef>> = {
  all: { icon: 'layer-group', label: 'Everything' },
  image: { icon: 'image', label: 'Images' },
  video: { icon: 'video', label: 'Video' },
  link: { icon: 'link', label: 'Links' },
};

export interface FeedFiltersProps {
  readonly value: FeedType;
  readonly onChange: (next: FeedType) => void;
  /** Disabled while the first page of a new filter is in flight. */
  readonly busy?: boolean | undefined;
}

export function FeedFilters({ value, onChange, busy = false }: FeedFiltersProps) {
  return (
    /*
     * `role="tablist"` would promise arrow-key navigation between panels that do
     * not exist. This is a group of independent toggles over one region, which is
     * what a labelled toolbar describes.
     */
    <div className={styles.toolbar} role="group" aria-label="Filter the feed">
      {FEED_TYPES.map((type) => {
        const chip = CHIPS[type];
        const active = value === type;
        return (
          <button
            key={type}
            type="button"
            className={active ? `${styles.chip} ${styles.chipActive}` : styles.chip}
            aria-pressed={active}
            disabled={busy}
            onClick={() => {
              onChange(active && type !== 'all' ? 'all' : type);
            }}
          >
            <Icon name={chip.icon} size="0.9em" />
            {chip.label}
            {type === 'all' ? null : <Icon className={styles.chipClear} name="xmark" size="0.75em" />}
          </button>
        );
      })}
    </div>
  );
}
