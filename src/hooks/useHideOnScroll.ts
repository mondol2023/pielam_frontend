import { useMotionValueEvent, useScroll } from 'motion/react';
import { useRef, useState } from 'react';

export interface HideOnScrollOptions {
  /**
   * Scroll distance from the top, in px, within which the element always
   * stays visible. Without this a single pixel of downward scroll right at
   * the top of the page would hide the bar, which reads as a flicker rather
   * than a deliberate response to the user's scrolling.
   */
  readonly topOffset?: number;
}

/**
 * Tracks scroll direction and reports whether a fixed element — a sticky
 * header, typically — should be hidden: `true` once the page has scrolled
 * past `topOffset` and the most recent movement was downward, `false` the
 * instant the direction reverses or the page is back near the top.
 *
 * Built on `motion`'s `useScroll`/`useMotionValueEvent` rather than a raw
 * `scroll` listener: both already batch reads through the same rAF loop every
 * other animation in the app runs on, so this does not add a second,
 * competing source of per-frame work, and nothing here touches `window`
 * during render (`useScroll` itself is SSR-safe).
 */
export function useHideOnScroll({ topOffset = 80 }: HideOnScrollOptions = {}): boolean {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useMotionValueEvent(scrollY, 'change', (current) => {
    const previous = lastY.current;
    lastY.current = current;

    if (current <= topOffset) {
      setHidden(false);
      return;
    }

    const delta = current - previous;
    if (delta > 0) setHidden(true);
    else if (delta < 0) setHidden(false);
    // delta === 0: no movement (e.g. a resize-triggered recompute) — hold state.
  });

  return hidden;
}
