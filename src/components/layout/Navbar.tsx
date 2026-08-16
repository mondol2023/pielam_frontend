import clsx from 'clsx';
import { motion } from 'motion/react';
import type { RefObject } from 'react';
import { Link, NavLink } from 'react-router-dom';

import { routes } from '../../app/routes';
import { useHideOnScroll } from '../../hooks';
import { springs, usePrefersReducedMotion } from '../../lib/motion';
import { Logo } from '../brand/Logo';
import { Icon, type IconName } from '../icons';

import styles from './Navbar.module.css';

/** Slides fully off the top edge and fades, rather than just fading in place,
 * so it does not leave a hoverable/tabbable strip of invisible links behind. */
const headerVariants = {
  visible: { y: 0, opacity: 1 },
  hidden: { y: '-100%', opacity: 0 },
};

interface NavEntry {
  readonly to: string;
  readonly icon: IconName;
  readonly label: string;
  /** Set for the entry that shows a count; only notifications has one today. */
  readonly badge?: number;
}

export interface NavbarProps {
  readonly drawerOpen: boolean;
  readonly onToggleDrawer: () => void;
  /**
   * The drawer's focus trap returns focus here on close. Owned by `AppShell` so
   * the two components do not have to know about each other.
   */
  readonly toggleRef: RefObject<HTMLButtonElement>;
  /** Unread notifications. `0` renders no badge. */
  readonly unreadCount?: number | undefined;
}

/**
 * The fixed top bar, ported from `base.html`.
 *
 * Structural differences from the template, all deliberate:
 *
 *   - the logo toggle was a `<div role="button" tabindex="0">` with a hand-rolled
 *     Enter/Space keydown handler. A real `<button>` gets activation, the correct
 *     role, and disabled semantics for free, and deletes that handler.
 *   - the active state was `{% if 'brand' in url_name %}` — substring matching on
 *     a URL name, which would light up "brand" for anything containing it.
 *     `NavLink` compares the resolved path instead.
 *   - `aria-current` was written manually on each link and set to the string
 *     `"false"` when inactive, which is not a valid value. `NavLink` emits the
 *     attribute only when it applies.
 *
 * New behaviour, not in the template: the bar hides on the way down and
 * reappears the moment scrolling reverses (`useHideOnScroll`), so it stays
 * out of the way while reading but is never more than one upward flick away.
 */
export function Navbar({ drawerOpen, onToggleDrawer, toggleRef, unreadCount = 0 }: NavbarProps) {
  const entries: readonly NavEntry[] = [
    { to: routes.home, icon: 'house', label: 'Home' },
    { to: routes.notifications, icon: 'bell', label: 'Notifications', badge: unreadCount },
    { to: routes.profile, icon: 'circle-user', label: 'Profile' },
  ];

  const scrolledDown = useHideOnScroll();
  const reducedMotion = usePrefersReducedMotion();
  /*
   * Auto-hiding a fixed header is exactly the kind of movement
   * `prefers-reduced-motion` users asked away from, so it is switched off
   * for them rather than just having its transform stripped — a header that
   * fades in place but never moves would still take its links in and out of
   * the tab order under the reader's finger.
   */
  const hidden = scrolledDown && !reducedMotion;

  return (
    <motion.header
      className={styles.header}
      variants={headerVariants}
      initial={false}
      animate={hidden ? 'hidden' : 'visible'}
      transition={springs.heavy}
      {...(hidden ? { style: { pointerEvents: 'none' } } : {})}
    >
      <nav className={styles.container} aria-label="Main navigation">
        <div className={styles.glow} aria-hidden="true" />

        <div className={styles.inner}>
          <div className={styles.left}>
            <button
              type="button"
              ref={toggleRef}
              className={styles.logoButton}
              onClick={onToggleDrawer}
              aria-label="Open dashboard menu"
              aria-haspopup="dialog"
              aria-expanded={drawerOpen}
              aria-controls="side-drawer"
            >
              <Logo />
            </button>

            <Link to={routes.discovery} className={styles.brand}>
              pielam
            </Link>
          </div>

          <ul className={styles.links}>
            {entries.map(({ to, icon, label, badge }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) => clsx(styles.navItem, isActive && styles.active)}
                  /*
                   * The label is hidden below 768px, so the control needs a name
                   * that survives that. Setting it unconditionally keeps the two
                   * from drifting apart.
                   */
                  aria-label={label}
                >
                  <Icon name={icon} className={styles.navIcon} />
                  <span className={styles.label}>{label}</span>
                  {badge !== undefined && badge > 0 && (
                    <span className={styles.badge}>
                      {badge > 99 ? '99+' : badge}
                      <span className="sr-only"> unread</span>
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </motion.header>
  );
}
