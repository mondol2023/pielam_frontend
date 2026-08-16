import { useCallback, useSyncExternalStore } from 'react';

/**
 * Subscribes to a CSS media query.
 *
 * `base.html` used `matchMedia('(min-width: 1280px)')` to auto-close the drawer
 * when the viewport grows past the breakpoint — otherwise a user who opens the
 * drawer on a phone, rotates to landscape and lands on the desktop layout is
 * left with a modal overlay covering a page that no longer needs one.
 *
 * `useSyncExternalStore` rather than `useEffect` + `useState`: the store pattern
 * reads the value during render without tearing, and returns a stable server
 * snapshot so nothing touches `window` outside the browser.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return () => {};
      }
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );

  const getSnapshot = useCallback(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia(query).matches;
  }, [query]);

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

/**
 * Breakpoints, matching the ones `base.html` actually branched on. Named so a
 * component asks for `breakpoints.desktop` instead of restating a pixel value
 * that then drifts from the stylesheet.
 */
export const breakpoints = {
  /** Below this the drawer is the only navigation. */
  tablet: '(min-width: 768px)',
  /** `base.html`'s drawer auto-close threshold. */
  desktop: '(min-width: 1280px)',
} as const;
