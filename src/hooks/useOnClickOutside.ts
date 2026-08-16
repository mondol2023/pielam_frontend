import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

/**
 * Calls `handler` when a pointer goes down outside every element in `refs`.
 *
 * Takes a list rather than a single ref because the surfaces that need this are
 * rarely one element. A typeahead is a control *and* a panel that hangs off it,
 * and `search.html` got exactly this wrong:
 *
 *     document.addEventListener('click', e => {
 *       if (!drop.contains(e.target) && e.target !== inp) hide();
 *     });
 *
 * `e.target !== inp` is an identity check, so a click on anything inside the
 * input's wrapper — the icon, the clear button, the padding — counted as
 * outside and closed the panel. Containment against a list fixes that without
 * naming each child.
 *
 * `pointerdown`, not `click`: a `click` only fires after the button is released
 * over the same element, so dragging a text selection out of the panel and
 * releasing on the page never closes it. Listening at press time also means the
 * panel is gone before the browser starts a scroll or a drag, which is what the
 * gesture actually meant.
 *
 * The listener is passive and on `document` in the bubble phase, so anything
 * inside can still `stopPropagation` to opt out of dismissal.
 */
export function useOnClickOutside(
  active: boolean,
  refs: readonly RefObject<HTMLElement>[],
  handler: (event: PointerEvent) => void,
): void {
  /*
   * Both the handler and the ref list go through a ref, so the effect's
   * dependency array is just `[active]`. The array is a fresh literal on every
   * render at every call site — depending on it directly would tear down and
   * rebind the listener on each keystroke.
   */
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  const refsRef = useRef(refs);
  refsRef.current = refs;

  useEffect(() => {
    if (!active) return;

    function onPointerDown(event: PointerEvent): void {
      const target = event.target;
      if (!(target instanceof Node)) return;

      for (const ref of refsRef.current) {
        const element = ref.current;
        if (element !== null && element.contains(target)) return;
      }

      handlerRef.current(event);
    }

    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [active]);
}
