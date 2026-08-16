import clsx from 'clsx';
import { memo } from 'react';

import styles from './Icon.module.css';
import { iconRegistry, type IconName } from './paths';

export interface IconProps {
  readonly name: IconName;
  /**
   * Accessible name. Provide it when the icon is the *only* content of a
   * control — an icon-only button is otherwise unlabelled to a screen reader,
   * which is exactly the state most of the templates' `<i class="fa-...">`
   * buttons shipped in. Omit it when adjacent text already names the thing;
   * the icon is then marked `aria-hidden` so it is not announced twice.
   */
  readonly title?: string | undefined;
  /**
   * Any CSS length. Defaults to `1em`, which inherits the surrounding font size.
   */
  readonly size?: string | number | undefined;
  /*
   * `| undefined` on every optional prop is deliberate, and appears on every
   * component in this codebase. `exactOptionalPropertyTypes` otherwise reads
   * `className?: string` as "may be absent, but never the value `undefined`",
   * and `noUncheckedIndexedAccess` types a CSS-module lookup as
   * `string | undefined` — so `className={styles.icon}` would not compile. The
   * pair of flags is worth keeping for the data structures and the API layer;
   * this is the small cost of that.
   */
  readonly className?: string | undefined;
  /** Continuous rotation, for `name="spinner"`. */
  readonly spin?: boolean | undefined;
  /** Stroke weight in the 24×24 user space. */
  readonly strokeWidth?: number | undefined;
}

/**
 * Renders one glyph from the registry.
 *
 * Memoised because icons are the single most repeated element in a feed — a
 * 40-card grid renders several hundred of them — and their props are primitives,
 * so the shallow comparison is both cheap and always correct.
 */
export const Icon = memo(function Icon({
  name,
  title,
  size,
  className,
  spin = false,
  strokeWidth = 2,
}: IconProps) {
  const def = iconRegistry[name];
  const decorative = title === undefined;

  return (
    <svg
      viewBox="0 0 24 24"
      className={clsx(styles.icon, spin && styles.spin, className)}
      style={size === undefined ? undefined : { width: size, height: size }}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      /*
       * Two different accessibility contracts. Decorative icons are removed from
       * the tree entirely; meaningful ones become a labelled image. `focusable`
       * is a legacy IE/Edge attribute that still matters: without it, some
       * engines put every inline SVG in the tab order.
       */
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? true : undefined}
      aria-label={title}
      focusable="false"
    >
      {def.stroke?.map((d) => (
        <path key={d} d={d} />
      ))}
      {def.fill?.map((d) => (
        <path key={d} d={d} fill="currentColor" stroke="none" />
      ))}
    </svg>
  );
});

export type { IconName };
