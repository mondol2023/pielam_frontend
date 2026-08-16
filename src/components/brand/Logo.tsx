import { memo, useId } from 'react';

export interface LogoProps {
  /** Any CSS length. Defaults to `100%` so the wrapper controls the size. */
  readonly size?: string | number | undefined;
  readonly className?: string | undefined;
  /**
   * Accessible name. Omit when the logo sits next to the wordmark or inside an
   * already-labelled control — which is the case in the navbar, where the
   * surrounding button carries "Open dashboard menu".
   */
  readonly title?: string | undefined;
}

/**
 * The PIELAM mark: a gold hexagon with six antennae, a magnifier lens, and three
 * bars inside it.
 *
 * Ported verbatim from the inline SVG in `base.html`, with one necessary change.
 * The template hard-coded gradient ids (`hexGrad`, `magGrad`, …), which are
 * document-global in SVG. That was safe when exactly one logo existed per
 * server-rendered page; it is not safe here, where the navbar and a footer or a
 * loading screen can be mounted at once — the second instance's `<defs>` would
 * silently win and both marks would resolve to whichever came last. `useId()`
 * namespaces them per instance.
 *
 * Memoised: it renders on every navbar re-render and its props are primitives.
 */
export const Logo = memo(function Logo({ size = '100%', className, title }: LogoProps) {
  const uid = useId();
  const id = (name: string): string => `pielam-${name}-${uid}`;
  const ref = (name: string): string => `url(#${id(name)})`;

  const decorative = title === undefined;

  return (
    <svg
      viewBox="-20 -20 240 230"
      width={size}
      height={size}
      className={className}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? true : undefined}
      aria-label={title}
      focusable="false"
    >
      <defs>
        <radialGradient id={id('hex')} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#8b6a00" />
        </radialGradient>
        <radialGradient id={id('inner')} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#b8960c" />
          <stop offset="100%" stopColor="#5a3e00" />
        </radialGradient>
        <linearGradient id={id('mag')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1a1000" />
          <stop offset="100%" stopColor="#2d1e00" />
        </linearGradient>
        <linearGradient id={id('ring')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffe680" />
          <stop offset="100%" stopColor="#fff8d0" />
        </linearGradient>
        <linearGradient id={id('bar1')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffe680" />
          <stop offset="100%" stopColor="#d4af37" />
        </linearGradient>
        <linearGradient id={id('bar2')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff8d0" />
          <stop offset="100%" stopColor="#f0c040" />
        </linearGradient>
        <linearGradient id={id('bar3')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffe680" />
          <stop offset="100%" stopColor="#d4af37" />
        </linearGradient>
      </defs>

      {/* Hexagon body, then the inset face that gives it depth. */}
      <polygon fill={ref('hex')} points="100,14 168,52 168,128 100,166 32,128 32,52" />
      <polygon fill={ref('inner')} points="100,28 154,60 154,120 100,152 46,120 46,60" />

      {/* Six antennae, one from each vertex. */}
      <g stroke="#d4af37" strokeWidth="2" strokeLinecap="round">
        <line x1="100" y1="14" x2="100" y2="-8" />
        <line x1="168" y1="52" x2="187" y2="41" />
        <line x1="168" y1="128" x2="187" y2="139" />
        <line x1="100" y1="166" x2="100" y2="188" />
        <line x1="32" y1="128" x2="13" y2="139" />
        <line x1="32" y1="52" x2="13" y2="41" />
      </g>
      <g fill="#ffe680">
        <circle cx="100" cy="-8" r="4" />
        <circle cx="187" cy="41" r="4" />
        <circle cx="187" cy="139" r="4" />
        <circle cx="100" cy="188" r="4" />
        <circle cx="13" cy="139" r="4" />
        <circle cx="13" cy="41" r="4" />
      </g>

      {/* Lens: dark disc, bright rim. */}
      <circle fill={ref('mag')} cx="100" cy="95" r="40" />
      <circle fill="none" stroke={ref('ring')} strokeWidth="2.5" cx="100" cy="95" r="40" />

      {/* Three bars — the "signal" reading of the mark. */}
      <rect fill={ref('bar1')} x="80" y="100" width="9" height="20" rx="1" />
      <rect fill={ref('bar2')} x="93" y="88" width="9" height="32" rx="1" />
      <rect fill={ref('bar3')} x="106" y="94" width="9" height="26" rx="1" />
    </svg>
  );
});
