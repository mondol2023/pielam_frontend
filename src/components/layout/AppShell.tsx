import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import { SearchBar } from '../../features/search';
import { pageVariants } from '../../lib/motion';

import { Navbar } from './Navbar';
import { SideDrawer } from './SideDrawer';
import styles from './AppShell.module.css';

/**
 * The persistent chrome every page sits inside: `base.html`, as a layout route.
 *
 * The drawer's open state lives here rather than inside `SideDrawer` because two
 * components need it — the navbar's toggle reports it through `aria-expanded`,
 * and the drawer reads it. Lifting it to their nearest common parent is what
 * keeps that attribute honest; the template kept the two in sync by hand and
 * had to remember to write `aria-expanded` in three separate places.
 */
export function AppShell() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  // Stable identities: `closeDrawer` is a dependency of the drawer's
  // auto-close effect, and a new function each render would re-run it.
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setDrawerOpen((open) => !open), []);

  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <Navbar drawerOpen={drawerOpen} onToggleDrawer={toggleDrawer} toggleRef={toggleRef} />

      {/*
       * `search.html` lived inside the sticky header on every page that included
       * `base.html`, so it is mounted here rather than per-route. It is one
       * instance for the app's lifetime, which is also what keeps the in-memory
       * suggestion index warm across navigations — a per-page mount would
       * discard the trie every time somebody opened a product.
       */}
      <SearchBar />

      <SideDrawer open={drawerOpen} onClose={closeDrawer} returnFocusRef={toggleRef} />

      <main id="main-content" className={styles.main} tabIndex={-1}>
        {/*
         * `mode="wait"` (rule 3): without it the outgoing and incoming pages are
         * both in the document for the length of the transition, which on a
         * full-height page means a visible doubling of the scroll height.
         *
         * The key is the pathname, not the whole location — a search-param change
         * on the discovery page filters a list, and re-running the page
         * transition for it would read as a navigation that did not happen.
         */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            variants={pageVariants}
            initial="initial"
            animate="enter"
            exit="exit"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
