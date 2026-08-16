import { useEffect, useRef } from 'react';

export interface IntersectionOptions {
  /**
   * How far outside the viewport the element still counts as visible. The
   * template used `200px`, which is what makes the next page arrive before the
   * reader hits the bottom rather than after.
   */
  readonly rootMargin?: string | undefined;
  readonly threshold?: number | undefined;
  /** When `false`, the observer is not created at all. */
  readonly enabled?: boolean | undefined;
}

/**
 * Calls `onIntersect` while the returned ref's element is in view.
 *
 * `IntersectionObserver` rather than a scroll listener: a scroll handler runs on
 * the main thread for every frame of every scroll and has to call
 * `getBoundingClientRect`, which forces layout. The observer does the same work
 * off-thread and only reports transitions.
 *
 * `onIntersect` is held in a ref so an inline arrow at the call site does not
 * tear down and rebuild the observer on every render — a rebuilt observer fires
 * immediately for an already-visible element, which at the bottom of a feed
 * means a fetch per render.
 *
 * The observer *keeps* firing while the sentinel stays visible; that is correct
 * and deliberate, because a page shorter than the viewport must be able to pull
 * the next one without any scrolling at all. Not fetching twice is the caller's
 * job, and `useFeed.loadMore` owns that guard.
 */
export function useIntersection<T extends Element = HTMLDivElement>(
  onIntersect: () => void,
  options: IntersectionOptions = {},
) {
  const { rootMargin = '200px', threshold = 0, enabled = true } = options;
  const targetRef = useRef<T | null>(null);

  const handlerRef = useRef(onIntersect);
  handlerRef.current = onIntersect;

  useEffect(() => {
    if (!enabled) return;

    const target = targetRef.current;
    if (target === null) return;

    /*
     * jsdom has no IntersectionObserver, and neither do a few embedded
     * browsers. Absent it, the sentinel simply never fires and the explicit
     * "Load more" button — which is rendered regardless, for keyboard users —
     * remains the way forward. Feature detection here rather than a polyfill
     * keeps the fallback a real, tested path instead of a shim nobody exercises.
     */
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) handlerRef.current();
        }
      },
      { rootMargin, threshold },
    );

    observer.observe(target);
    return () => {
      observer.disconnect();
    };
  }, [enabled, rootMargin, threshold]);

  return targetRef;
}
