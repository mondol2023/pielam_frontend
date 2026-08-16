import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, type RefObject, type TouchEvent } from 'react';
import { createPortal } from 'react-dom';
import { NavLink } from 'react-router-dom';
import clsx from 'clsx';

import { routes } from '../../app/routes';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { breakpoints, useMediaQuery } from '../../hooks/useMediaQuery';
import { useOnEscape } from '../../hooks/useOnEscape';
import { useScrollLock } from '../../hooks/useScrollLock';
import { drawerVariants, overlayVariants, usePrefersReducedMotion } from '../../lib/motion';
import { Icon, type IconName } from '../icons';

import styles from './SideDrawer.module.css';

interface DrawerLink {
  readonly to: string;
  readonly icon: IconName;
  readonly label: string;
}

interface DrawerSection {
  readonly title: string;
  readonly links: readonly DrawerLink[];
  /** Company links render at a lighter weight, as in the template. */
  readonly secondary?: boolean;
}

/**
 * The drawer's contents, straight from `base.html`. Declaring them as data
 * rather than markup means the two sections cannot drift apart in styling or
 * accessibility, and adding a third is one object.
 */
const SECTIONS: readonly DrawerSection[] = [
  {
    title: 'Catalogue',
    links: [
      { to: routes.brandList, icon: 'tag', label: 'Brand' },
      { to: routes.categoryList, icon: 'layer-group', label: 'Category' },
      { to: routes.subcategoryList, icon: 'list-ul', label: 'SubCategory' },
    ],
  },
  {
    title: 'Company',
    secondary: true,
    links: [
      { to: routes.about, icon: 'circle-info', label: 'About Us' },
      { to: routes.privacyPolicy, icon: 'shield-halved', label: 'Privacy Policy' },
      { to: routes.termsOfService, icon: 'file-contract', label: 'Terms of Service' },
    ],
  },
];

/** Horizontal travel, in px, that counts as a swipe-to-close. From `base.html`. */
const SWIPE_CLOSE_THRESHOLD = 60;

export interface SideDrawerProps {
  readonly open: boolean;
  readonly onClose: () => void;
  /** Focus goes back here on close — the navbar's logo toggle. */
  readonly returnFocusRef: RefObject<HTMLElement>;
}

/**
 * The left navigation panel, ported from `base.html`'s `#sideDrawer`.
 *
 * The template's inline script did all of this by hand: class toggling, the
 * `aria-hidden` dance, `body.style.overflow`, a Tab wrap, an Escape listener, a
 * touch swipe, and a `matchMedia` auto-close. Each of those is now a hook that
 * other overlays can reuse, and each is bound only while the drawer is open —
 * the template's listeners stayed attached for the life of the page.
 *
 * Behaviour kept identical: dialog semantics, focus starting on the close button
 * and returning to the toggle, close on Escape / backdrop / left-swipe, and
 * auto-close once the viewport reaches the desktop breakpoint.
 */
export function SideDrawer({ open, onClose, returnFocusRef }: SideDrawerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useFocusTrap<HTMLElement>(open, {
    initialFocus: closeRef,
    returnFocus: returnFocusRef,
  });
  const touchStartX = useRef<number | null>(null);
  const reduced = usePrefersReducedMotion();

  useScrollLock(open);
  useOnEscape(open, onClose);

  /*
   * Open the drawer on a phone, rotate to landscape, and the desktop layout has
   * a modal overlay covering a page that no longer needs one. `base.html`
   * watched the same 1280px breakpoint for exactly this.
   */
  const isDesktop = useMediaQuery(breakpoints.desktop);
  useEffect(() => {
    if (open && isDesktop) onClose();
  }, [open, isDesktop, onClose]);

  function handleTouchStart(event: TouchEvent<HTMLElement>): void {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event: TouchEvent<HTMLElement>): void {
    const start = touchStartX.current;
    const end = event.changedTouches[0]?.clientX;
    touchStartX.current = null;
    if (start === null || end === undefined) return;
    if (start - end > SWIPE_CLOSE_THRESHOLD) onClose();
  }

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            key="drawer-overlay"
            className={styles.overlay}
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            onClick={onClose}
            /*
             * The panel is already `role="dialog" aria-modal="true"`, which hides
             * the rest of the page from assistive tech. The scrim only needs to
             * be a click target, so it stays out of the tree entirely.
             */
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.aside
            key="side-drawer"
            id="side-drawer"
            ref={drawerRef}
            className={styles.drawer}
            /*
             * Under reduced motion a 260px slide becomes a fade: the panel still
             * announces itself as new, without the movement that causes trouble.
             */
            variants={reduced ? overlayVariants : drawerVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard menu"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div className={styles.header}>
              <span className={styles.brand}>
                <Icon name="bars" />
                Menu
              </span>
              <button
                type="button"
                ref={closeRef}
                className={styles.close}
                onClick={onClose}
                aria-label="Close menu"
              >
                <Icon name="xmark" />
              </button>
            </div>

            <nav className={styles.nav} aria-label="Drawer navigation">
              {SECTIONS.map((section, index) => (
                <div key={section.title}>
                  {index > 0 && <hr className={styles.divider} />}
                  <p className={styles.sectionLabel}>{section.title}</p>
                  {section.links.map(({ to, icon, label }) => (
                    <NavLink
                      key={to}
                      to={to}
                      className={({ isActive }) =>
                        clsx(styles.link, section.secondary && styles.secondary, isActive && styles.active)
                      }
                      /*
                       * A drawer is modal; leaving it open over the page the user
                       * just navigated to would keep the scroll lock on.
                       */
                      onClick={onClose}
                    >
                      <Icon name={icon} className={styles.linkIcon} />
                      {label}
                    </NavLink>
                  ))}
                </div>
              ))}
            </nav>

            <footer className={styles.footer}>© {new Date().getFullYear()} PIELAM</footer>
          </motion.aside>
        )}
      </AnimatePresence>
    </>,
    document.body,
  );
}
