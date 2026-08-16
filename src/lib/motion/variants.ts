import type { Variants } from 'motion/react';

import { motionTokens, springs, transitions } from './tokens';

/**
 * Shared variants. A variant is the DRY unit of animation: define "fade up" once
 * and every list, card and panel that wants it references the same object, so
 * changing the feel of the app is one edit rather than a search across features.
 *
 * These are all built from `motionTokens` — never a literal number (rule 8).
 */

/**
 * Parent of a staggered list. Holds no visual properties of its own; it exists
 * only to drive the timing of its children, which is why `hidden` is empty.
 */
export const staggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: motionTokens.stagger.normal,
      delayChildren: motionTokens.duration.fast,
    },
  },
  exit: {
    transition: {
      staggerChildren: motionTokens.stagger.tight,
      staggerDirection: -1,
    },
  },
};

/** Child of `staggerContainer`. The default entrance for anything in a list. */
export const fadeUpItem: Variants = {
  hidden: { opacity: 0, y: motionTokens.distance.md },
  visible: { opacity: 1, y: 0, transition: springs.gentle },
  exit: { opacity: 0, y: motionTokens.distance.xs, transition: transitions.exit },
};

/** No movement — for dense grids where 40 items sliding at once reads as noise. */
export const fadeItem: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: transitions.enter },
  exit: { opacity: 0, transition: transitions.exit },
};

/**
 * Route transitions. Exits upward and enters from below, so navigation reads as
 * forward movement rather than a crossfade in place.
 *
 * Must be used with `AnimatePresence mode="wait"` (rule 3) — two full-page
 * elements animating simultaneously will both be in the layout at once.
 */
export const pageVariants: Variants = {
  initial: { opacity: 0, y: motionTokens.distance.sm },
  enter: { opacity: 1, y: 0, transition: transitions.enter },
  exit: { opacity: 0, y: -motionTokens.distance.sm, transition: transitions.exit },
};

/** Modal/drawer scrim. */
export const overlayVariants: Variants = {
  hidden: { opacity: 0, transition: transitions.exit },
  visible: { opacity: 1, transition: transitions.enter },
};

/** A centred dialog panel. */
export const dialogVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: motionTokens.scale.subtle,
    y: motionTokens.distance.sm,
    transition: transitions.exit,
  },
  visible: { opacity: 1, scale: 1, y: 0, transition: springs.gentle },
};

/**
 * The side drawer from `base.html`, which slides in from the left edge.
 * Percentage rather than px so it works at every one of the template's
 * breakpoints without the width being restated here.
 */
export const drawerVariants: Variants = {
  hidden: { x: '-100%', transition: transitions.exit },
  visible: { x: 0, transition: springs.heavy },
};

/** Dropdowns and typeahead panels: grow from the control they hang off. */
export const popoverVariants: Variants = {
  hidden: {
    opacity: 0,
    y: -motionTokens.distance.xs,
    scale: motionTokens.scale.subtle,
    transition: transitions.exit,
  },
  visible: { opacity: 1, y: 0, scale: 1, transition: springs.snappy },
};

/** Toasts, entering from the right edge. Pairs with `AnimatePresence mode="sync"`. */
export const toastVariants: Variants = {
  hidden: { opacity: 0, x: motionTokens.distance.xl, scale: motionTokens.scale.subtle },
  visible: { opacity: 1, x: 0, scale: 1, transition: springs.snappy },
  exit: {
    opacity: 0,
    x: motionTokens.distance.xl,
    scale: motionTokens.scale.subtle,
    transition: transitions.exit,
  },
};

/** Scroll-reveal. Paired with `revealViewport`, below. */
export const revealVariants: Variants = {
  hidden: { opacity: 0, y: motionTokens.distance.lg },
  visible: { opacity: 1, y: 0, transition: transitions.slow },
};

/**
 * Standard viewport config for `whileInView`. `once: false` so the reveal
 * replays every time the element crosses the viewport edge — fading in on
 * the way down, and again on the way back up after it has scrolled out —
 * rather than only ever playing the first time.
 */
export const revealViewport = { once: false, margin: '-80px' } as const;

/** Interactive feedback for buttons and cards. Spread onto the element. */
export const pressable = {
  whileHover: { scale: motionTokens.scale.pop },
  whileTap: { scale: motionTokens.scale.press },
  transition: springs.snappy,
} as const;

/** For elements that grow on hover but must not move under a tap (nav items). */
export const liftable = {
  whileHover: { y: -motionTokens.distance.xs / 2 },
  whileTap: { y: 0, scale: motionTokens.scale.press },
  transition: springs.snappy,
} as const;
