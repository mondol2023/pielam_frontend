import { useCallback, useMemo, useSyncExternalStore } from 'react';

import { motionTokens } from './tokens';

/**
 * `prefers-reduced-motion` as a subscription rather than a one-shot read.
 *
 * The obvious implementation — `useState(() => matchMedia(...).matches)` — is
 * wrong twice over: it never updates when the user changes the OS setting with
 * the tab open, and it touches `window` during render, which throws the moment
 * anything is rendered outside a browser (tests under node, any future SSR).
 * `useSyncExternalStore` fixes both: the server snapshot is a separate function,
 * and React re-renders on change.
 */

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const list = window.matchMedia(QUERY);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
}

function getSnapshot(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(QUERY).matches;
}

/**
 * Off-browser default is `false` — full motion. The opposite default would mean
 * every server-rendered page hydrates by suddenly starting to animate, which is
 * a worse outcome for the very users the setting exists to protect.
 */
function getServerSnapshot(): boolean {
  return false;
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** The three props `motion` needs to run a complete enter/exit animation. */
export interface SafeMotionProps {
  readonly initial: { opacity: number; y?: number; x?: number; scale?: number };
  readonly animate: { opacity: number; y?: number; x?: number; scale?: number };
  readonly exit: { opacity: number; y?: number; x?: number; scale?: number };
}

export interface SafeMotionOptions {
  /** Axis to travel along. Defaults to `y`. */
  readonly axis?: 'x' | 'y';
  /** Travel distance in px. Defaults to `motionTokens.distance.sm`. */
  readonly distance?: number;
  /** Scale to enter from and exit to. Omit for no scaling. */
  readonly scale?: number;
  /** Exit back the way it came, instead of continuing past. */
  readonly exitReversed?: boolean;
}

/**
 * Builds enter/animate/exit props that degrade correctly under reduced motion.
 *
 * "Reduced" is not "none" — the WCAG guidance is to remove *movement*, not
 * feedback. A user who cannot tolerate a card sliding still needs to see that a
 * card appeared, so the transform is dropped and the opacity fade is kept.
 * Returning `undefined` here instead would strip the presence signal entirely
 * and make content pop in and out with no explanation.
 *
 * Accepts either a bare distance (the common case, matching the skill's
 * examples) or an options object.
 */
export function useSafeMotion(options: number | SafeMotionOptions = {}): SafeMotionProps {
  const resolved: SafeMotionOptions = typeof options === 'number' ? { distance: options } : options;
  const {
    axis = 'y',
    distance = motionTokens.distance.sm,
    scale,
    exitReversed = false,
  } = resolved;

  const reduced = usePrefersReducedMotion();

  return useMemo(() => {
    if (reduced) {
      return { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };
    }

    const enterOffset = { [axis]: distance } as { x?: number; y?: number };
    const exitOffset = { [axis]: exitReversed ? distance : -distance } as { x?: number; y?: number };
    const scaleProps = scale === undefined ? {} : { scale };

    return {
      initial: { opacity: 0, ...enterOffset, ...scaleProps },
      animate: { opacity: 1, [axis]: 0, scale: 1 },
      exit: { opacity: 0, ...exitOffset, ...scaleProps },
    };
  }, [reduced, axis, distance, scale, exitReversed]);
}

/**
 * Scales a single value to zero under reduced motion. For the cases that are not
 * an enter/exit pair — a parallax offset, a stagger interval, a rotation.
 */
export function useMotionSafeValue(): (value: number) => number {
  const reduced = usePrefersReducedMotion();
  return useCallback((value: number) => (reduced ? 0 : value), [reduced]);
}
