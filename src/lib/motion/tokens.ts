/**
 * Motion foundations — the single source of truth for every duration, easing,
 * spring, distance and scale in the app.
 *
 * The `motion-patterns` skill's rule 8 is "no inline numbers": a component that
 * writes `transition={{ duration: 0.3 }}` has silently forked the design system,
 * and the next component picks 0.25, and now nothing in the UI moves at the same
 * speed. Everything imports from here instead.
 *
 * These values mirror `src/styles/tokens.css` (`--t-fast`, `--t-base`,
 * `--t-slow`, `--ease`), because a CSS hover transition and a Framer spring on
 * the same element must agree or the element visibly changes character between
 * the two. Keep the two files in step.
 */

/** Cubic-bezier control points, in the tuple shape `motion` expects. */
export type Easing = readonly [number, number, number, number];

export const motionTokens = {
  /** Seconds. `motion` takes seconds; CSS takes `s`. Same numbers. */
  duration: {
    /** Micro-feedback: hover tints, icon swaps. Matches `--t-fast`. */
    instant: 0.1,
    fast: 0.15,
    /** The default. Matches `--t-base`. */
    normal: 0.25,
    /** Panels, drawers, page transitions. Matches `--t-slow`. */
    slow: 0.4,
    /** Only for large surfaces crossing most of the viewport. */
    slower: 0.6,
  },

  easing: {
    /** `--ease`. Material's standard curve — the app's default. */
    smooth: [0.4, 0, 0.2, 1] as Easing,
    /** Entering the screen: decelerate into place. */
    out: [0, 0, 0.2, 1] as Easing,
    /** Leaving the screen: accelerate away, no lingering. */
    in: [0.4, 0, 1, 1] as Easing,
    /** A restrained overshoot for confirmations. Not for anything frequent. */
    emphatic: [0.34, 1.4, 0.64, 1] as Easing,
  },

  /**
   * Travel distances in px. Named rather than numeric so "a card slides in from
   * below" is one decision made once, not re-guessed at every call site.
   */
  distance: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 40,
  },

  /**
   * Scale factors for press/hover feedback. Deliberately subtle — the templates'
   * buttons used `translateY(-2px)` plus a shadow, and anything louder than this
   * reads as a different product.
   */
  scale: {
    press: 0.97,
    pop: 1.03,
    subtle: 0.98,
  },

  /** Stagger intervals. Rule 5 bounds these to 0.05–0.10s; do not exceed it. */
  stagger: {
    tight: 0.05,
    normal: 0.08,
    loose: 0.1,
  },
} as const;

/**
 * Spring presets. Physical springs are used for anything the user directly
 * causes (a tap, a drag, a panel they opened) because the response should feel
 * like it has weight; timed easings are used for anything the app does on its
 * own (a page transition, a toast expiring) because those want a predictable,
 * uniform duration.
 *
 * `visualDuration` + `bounce` rather than raw stiffness/damping: it lets the
 * numbers be read as intent ("settles in ~0.3s with a touch of bounce") instead
 * of as tuning constants nobody dares change.
 */
export const springs = {
  /** Buttons, chips, toggles — anything that answers a tap. */
  snappy: { type: 'spring', visualDuration: 0.22, bounce: 0.22 },
  /** Cards, list items, modals. The general-purpose entrance spring. */
  gentle: { type: 'spring', visualDuration: 0.35, bounce: 0.18 },
  /** Large surfaces: the side drawer, sheets. Heavier, no overshoot. */
  heavy: { type: 'spring', visualDuration: 0.45, bounce: 0 },
  /** Layout shifts, where any bounce would look like a rendering glitch. */
  stiff: { type: 'spring', visualDuration: 0.18, bounce: 0 },
} as const;

/** Timed transitions, for app-driven motion where duration must be exact. */
export const transitions = {
  fast: { duration: motionTokens.duration.fast, ease: motionTokens.easing.smooth },
  normal: { duration: motionTokens.duration.normal, ease: motionTokens.easing.smooth },
  slow: { duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth },
  enter: { duration: motionTokens.duration.normal, ease: motionTokens.easing.out },
  exit: { duration: motionTokens.duration.fast, ease: motionTokens.easing.in },
} as const;
