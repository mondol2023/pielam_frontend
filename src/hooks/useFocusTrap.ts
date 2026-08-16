import { useEffect, useRef, type RefObject } from 'react';

/**
 * Confines keyboard focus to a container while it is open, and hands focus back
 * where it came from on close.
 *
 * `base.html` shipped a partial version of this: it wrapped Tab between the first
 * and last match of
 * `'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'`. Two gaps
 * mattered enough to close here.
 *
 * 1. That selector misses every form control. The drawer had none, but a dialog
 *    reusing this hook would leak focus out of its own inputs.
 * 2. A query at bind time is a snapshot. The candidate list is recomputed on each
 *    Tab instead, so a control that mounts, unmounts or becomes disabled while
 *    the overlay is open is still handled correctly.
 *
 * Focus can also escape without a Tab at all — a click on the backdrop, or a
 * script calling `focus()`. A `focusin` listener on the document pulls it back,
 * which is what makes this a trap rather than a keyboard-only convenience.
 */

/**
 * Elements that can receive focus. `:not([inert])` and the `disabled` filters
 * drop the ones that are technically matched but not actually reachable.
 */
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function isVisible(element: HTMLElement): boolean {
  // `offsetParent` is null for `display: none` subtrees; the rect check catches
  // `visibility: hidden` and zero-sized elements that `offsetParent` still reports.
  if (element.hasAttribute('inert')) return false;
  if (element.getAttribute('aria-hidden') === 'true') return false;
  const rect = element.getBoundingClientRect();
  return rect.width > 0 || rect.height > 0;
}

function getFocusable(container: HTMLElement): readonly HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(isVisible);
}

export interface FocusTrapOptions {
  /**
   * Element to focus when the trap activates. Defaults to the first focusable
   * descendant. The drawer passes its close button, matching `base.html` — the
   * first thing a keyboard user reaches should be the way out.
   */
  readonly initialFocus?: RefObject<HTMLElement> | undefined;
  /**
   * Where focus goes on deactivation. Defaults to whatever was focused when the
   * trap activated, which is almost always the control that opened it.
   */
  readonly returnFocus?: RefObject<HTMLElement> | undefined;
}

/**
 * @param active whether the trap is currently engaged
 * @returns a ref to attach to the container element being trapped
 */
export function useFocusTrap<T extends HTMLElement = HTMLElement>(
  active: boolean,
  options: FocusTrapOptions = {},
): RefObject<T> {
  const containerRef = useRef<T | null>(null);

  // Read through a ref so changing the options object between renders does not
  // tear down and rebuild the trap — which would steal focus back to the start.
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    const container = containerRef.current;
    if (!active || container === null) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const { initialFocus, returnFocus } = optionsRef.current;
    const target = initialFocus?.current ?? getFocusable(container)[0] ?? container;
    // The container itself is the last resort, and is only focusable if it has a
    // tabindex. Setting one here would mutate the caller's markup, so instead the
    // caller is expected to put `tabIndex={-1}` on an empty dialog.
    target.focus();

    function onKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Tab' || container === null) return;

      const focusable = getFocusable(container);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (first === undefined || last === undefined) {
        // Nothing to move between: swallow the Tab so it cannot escape.
        event.preventDefault();
        return;
      }

      const activeElement = document.activeElement;
      if (event.shiftKey && (activeElement === first || !container.contains(activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function onFocusIn(event: FocusEvent): void {
      if (container === null) return;
      const next = event.target;
      if (next instanceof Node && container.contains(next)) return;
      // Focus left the container by some route other than Tab. Pull it back to
      // the first candidate rather than to wherever it landed.
      const focusable = getFocusable(container);
      (focusable[0] ?? container).focus();
    }

    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('focusin', onFocusIn, true);

    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('focusin', onFocusIn, true);

      const restoreTo = returnFocus?.current ?? previouslyFocused;
      // Guard against restoring to an element that unmounted while we were open;
      // focusing a detached node silently sends focus to `<body>` instead.
      if (restoreTo !== null && restoreTo !== undefined && restoreTo.isConnected) {
        restoreTo.focus();
      }
    };
  }, [active]);

  return containerRef;
}
