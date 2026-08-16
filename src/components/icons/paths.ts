/**
 * Icon geometry.
 *
 * `base.html` loads Font Awesome 6.5.1 from cdnjs and the templates use ~200
 * distinct glyphs. That CDN is a problem three ways: it needs `font-src` and
 * `style-src` holes punched in our CSP, it hands a third party a request log of
 * every page view, and a compromise there is script execution in our origin.
 * Font Awesome's kit also ships ~1,500 glyphs to render the few dozen we use.
 *
 * So the glyphs are drawn here instead: first-party path data, no network, no
 * font file, no licence attribution obligation. Every icon is authored on a
 * 24×24 grid with a 2px stroke, round caps and joins, so they share a weight and
 * sit on the same optical baseline — which the mixed `fa-solid` / `fa-regular`
 * usage in the templates never quite managed.
 *
 * Adding a glyph is one entry. `IconName` is derived from this object, so a
 * typo at a call site is a compile error rather than an invisible blank square.
 */

/**
 * A circle as path data. Two arcs rather than `<circle>` because keeping every
 * shape in the same primitive means the renderer stays a single `<path>` map
 * instead of branching on element type.
 */
const ring = (cx: number, cy: number, r: number): string =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;

export interface IconDef {
  /** Outlined shapes, rendered with the current stroke. */
  readonly stroke?: readonly string[];
  /**
   * Solid shapes. Dots and small marks that a 2px stroke cannot express — the
   * bullet of a `!`, the hole in a price tag — must be filled or they vanish.
   */
  readonly fill?: readonly string[];
}

/*
 * Authored shape, kept `as const` so `IconName` stays a union of the literal
 * keys rather than widening to `string`. `satisfies` checks every entry against
 * `IconDef` at the point of authorship, so a mistyped `strokes:` is caught here
 * and not at the one call site that happens to render that glyph.
 */
const iconGeometry = {
  /* ── Shell: header, drawer, navigation ─────────────────────────────── */
  house: {
    stroke: ['M3 10.75 12 3.5l9 7.25', 'M5.5 9.6V20.5h13V9.6', 'M9.75 20.5v-5.75h4.5v5.75'],
  },
  bell: {
    stroke: [
      'M18 8.5a6 6 0 1 0-12 0c0 4.2-1.2 5.6-2 6.4a.6.6 0 0 0 .4 1.1h15.2a.6.6 0 0 0 .4-1.1c-.8-.8-2-2.2-2-6.4Z',
      'M10 19.4a2.2 2.2 0 0 0 4 0',
    ],
  },
  'circle-user': {
    stroke: [ring(12, 12, 9), ring(12, 10, 3), 'M5.9 19.2a7.2 7.2 0 0 1 12.2 0'],
  },
  bars: { stroke: ['M4 7h16', 'M4 12h16', 'M4 17h16'] },
  xmark: { stroke: ['M6.5 6.5 17.5 17.5', 'M17.5 6.5 6.5 17.5'] },
  'chevron-right': { stroke: ['M9.5 5.5 16 12l-6.5 6.5'] },
  'chevron-left': { stroke: ['M14.5 5.5 8 12l6.5 6.5'] },
  'chevron-down': { stroke: ['M5.5 9.5 12 16l6.5-6.5'] },
  'chevron-up': { stroke: ['M5.5 14.5 12 8l6.5 6.5'] },
  'arrow-right': { stroke: ['M4 12h15', 'M13 6l6 6-6 6'] },
  'arrow-left': { stroke: ['M20 12H5', 'M11 6l-6 6 6 6'] },
  'external-link': {
    stroke: [
      'M14 4h6v6',
      'M20 4 11 13',
      'M18 14.5V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V8a1.5 1.5 0 0 1 1.5-1.5H10',
    ],
  },

  /* ── Catalogue ─────────────────────────────────────────────────────── */
  tag: {
    stroke: [
      'M12.6 3.4H4.5a1 1 0 0 0-1 1v8.1a1 1 0 0 0 .3.7l7.9 7.9a1 1 0 0 0 1.4 0l7.4-7.4a1 1 0 0 0 0-1.4l-7.9-7.9a1 1 0 0 0-.7-.3Z',
    ],
    fill: [ring(7.9, 7.9, 1.3)],
  },
  'layer-group': {
    stroke: ['M12 3 3 7.5l9 4.5 9-4.5L12 3Z', 'M3 12.2 12 16.7l9-4.5', 'M3 16.9l9 4.5 9-4.5'],
  },
  'list-ul': {
    stroke: ['M9 7h11', 'M9 12h11', 'M9 17h11'],
    fill: [ring(4.8, 7, 1.1), ring(4.8, 12, 1.1), ring(4.8, 17, 1.1)],
  },
  box: {
    stroke: [
      'M20.4 8.2v7.6a1.4 1.4 0 0 1-.7 1.2l-7 3.9a1.4 1.4 0 0 1-1.4 0l-7-3.9a1.4 1.4 0 0 1-.7-1.2V8.2a1.4 1.4 0 0 1 .7-1.2l7-3.9a1.4 1.4 0 0 1 1.4 0l7 3.9a1.4 1.4 0 0 1 .7 1.2Z',
      'm3.8 7.5 8.2 4.6 8.2-4.6',
      'M12 20.8v-8.7',
    ],
  },
  'box-open': {
    stroke: ['M3.5 8.5 12 5l8.5 3.5-8.5 3.5L3.5 8.5Z', 'M4.6 9.9v8.2L12 21l7.4-2.9V9.9', 'M12 12v9'],
  },
  building: {
    stroke: [
      'M5.5 20.8V4.6a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v16.2',
      'M3.5 20.8h17',
      'M9 7.6h2',
      'M13 7.6h2',
      'M9 11.6h2',
      'M13 11.6h2',
      'M10.4 20.7v-4.2h3.2v4.2',
    ],
  },

  /* ── Company / legal ───────────────────────────────────────────────── */
  'circle-info': { stroke: [ring(12, 12, 9), 'M12 11.2v5.3'], fill: [ring(12, 7.8, 1.15)] },
  'shield-halved': {
    stroke: [
      'M12 3.2 4.8 6v6.1c0 4.6 3 7.7 7.2 9.2 4.2-1.5 7.2-4.6 7.2-9.2V6L12 3.2Z',
      'M12 3.2v18.1',
    ],
  },
  'file-contract': {
    stroke: [
      'M13.5 3.2H6.6A1.6 1.6 0 0 0 5 4.8v14.4a1.6 1.6 0 0 0 1.6 1.6h10.8a1.6 1.6 0 0 0 1.6-1.6V8.6l-5.5-5.4Z',
      'M13.4 3.3v5.2h5.4',
      'M8.5 12.6h7',
      'M8.5 16.2h4.5',
    ],
  },

  /* ── Search, filter, sort ──────────────────────────────────────────── */
  search: { stroke: [ring(11, 11, 6.8), 'M16 16 20.5 20.5'] },
  filter: { stroke: ['M3.5 5h17l-6.6 7.8v5.4l-3.8 2.3v-7.7L3.5 5Z'] },
  grid: {
    stroke: [
      'M4 4.8h6.2V11H4Z',
      'M13.8 4.8H20V11h-6.2Z',
      'M4 13h6.2v6.2H4Z',
      'M13.8 13H20v6.2h-6.2Z',
    ],
  },
  'sort-asc': {
    stroke: ['M6 19.5v-15', 'M2.8 8.2 6 4.5l3.2 3.7', 'M12.5 6.5h3.5', 'M12.5 11.5h6', 'M12.5 16.5h8.5'],
  },
  'sort-desc': {
    stroke: ['M6 4.5v15', 'M2.8 15.8 6 19.5l3.2-3.7', 'M12.5 6.5h8.5', 'M12.5 11.5h6', 'M12.5 16.5h3.5'],
  },
  fire: {
    stroke: [
      'M12 21.5c3.4 0 6.1-2.6 6.1-5.9 0-5-4.4-6.7-3.3-11.6-3.5 1.4-6.1 4.6-6.1 7.7 0 1.3-.8 2.1-1.7 2.1-.9 0-1.5-.7-1.6-1.9-.9 1.2-1.5 2.7-1.5 4 0 3.1 2.7 5.6 6.1 5.6Z',
    ],
  },
  percent: { stroke: ['M6.5 17.5 17.5 6.5', ring(8, 8, 2.4), ring(16, 16, 2.4)] },
  clock: { stroke: [ring(12, 12, 8.6), 'M12 7.2V12l3.2 2'] },
  'clock-rotate-left': {
    stroke: ['M3.6 12a8.4 8.4 0 1 0 2.6-6.1', 'M3.4 4.6v4.2h4.2', 'M12 7.4V12l3.2 1.9'],
  },

  /* ── Product signals ───────────────────────────────────────────────── */
  star: {
    stroke: ['M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9L12 3.6Z'],
  },
  'star-filled': {
    fill: ['M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9L12 3.6Z'],
  },
  heart: {
    stroke: ['M12 20.6 4.7 13.3a4.7 4.7 0 0 1 6.6-6.6l.7.7.7-.7a4.7 4.7 0 1 1 6.6 6.6L12 20.6Z'],
  },
  'heart-filled': {
    fill: ['M12 20.6 4.7 13.3a4.7 4.7 0 0 1 6.6-6.6l.7.7.7-.7a4.7 4.7 0 1 1 6.6 6.6L12 20.6Z'],
  },
  image: {
    stroke: [
      'M4.5 4.8h15A1.2 1.2 0 0 1 20.7 6v12a1.2 1.2 0 0 1-1.2 1.2h-15A1.2 1.2 0 0 1 3.3 18V6a1.2 1.2 0 0 1 1.2-1.2Z',
      'M3.6 16.4 9 11.4l4.2 3.9 3.1-2.6 4.1 3.4',
    ],
    fill: [ring(8.7, 8.9, 1.4)],
  },
  crown: { stroke: ['M3.6 7.4 7 12l5-6.6 5 6.6 3.4-4.6-1.5 11.4H5.1L3.6 7.4Z', 'M5.6 20.4h12.8'] },
  cart: {
    stroke: [
      'M5.6 7.5h12.8l1 12.2a1.3 1.3 0 0 1-1.3 1.4H5.9a1.3 1.3 0 0 1-1.3-1.4l1-12.2Z',
      'M8.8 9.6V6.6a3.2 3.2 0 0 1 6.4 0v3',
    ],
  },

  /* ── Feedback and status ───────────────────────────────────────────── */
  check: { stroke: ['M4.8 12.6 9.6 17.4 19.2 6.8'] },
  'circle-check': { stroke: [ring(12, 12, 9), 'M8 12.2 10.8 15 16.2 9.4'] },
  'circle-xmark': { stroke: [ring(12, 12, 9), 'M9 9l6 6', 'M15 9l-6 6'] },
  'circle-exclamation': { stroke: [ring(12, 12, 9), 'M12 7.2v5.6'], fill: [ring(12, 16.4, 1.15)] },
  'triangle-exclamation': {
    stroke: [
      'M13.3 4.3 21.5 18.5a1.5 1.5 0 0 1-1.3 2.2H3.8a1.5 1.5 0 0 1-1.3-2.2L10.7 4.3a1.5 1.5 0 0 1 2.6 0Z',
      'M12 9.5v4',
    ],
    fill: [ring(12, 17, 1.1)],
  },
  /** Deliberately an open arc — a full ring gives no cue that it is turning. */
  spinner: { stroke: ['M12 3.4a8.6 8.6 0 1 0 8.6 8.6'] },

  /* ── Identity and auth ─────────────────────────────────────────────── */
  user: { stroke: [ring(12, 8, 4), 'M4.6 20.4a7.6 7.6 0 0 1 14.8 0'] },
  users: {
    stroke: [
      ring(9.5, 8, 3.6),
      'M2.8 20.2a6.9 6.9 0 0 1 13.4 0',
      'M16.4 5a3.6 3.6 0 0 1 0 7',
      'M17.6 14.2a6.6 6.6 0 0 1 3.7 6',
    ],
  },
  'user-plus': {
    stroke: [ring(10, 8, 3.8), 'M3 20.3a7.2 7.2 0 0 1 14 0', 'M18.5 8.6v5', 'M16 11.1h5'],
  },
  envelope: {
    stroke: [
      'M4.4 5.6h15.2A1.4 1.4 0 0 1 21 7v10a1.4 1.4 0 0 1-1.4 1.4H4.4A1.4 1.4 0 0 1 3 17V7a1.4 1.4 0 0 1 1.4-1.4Z',
      'm3.3 6.9 8.7 6 8.7-6',
    ],
  },
  lock: {
    stroke: [
      'M6.4 10.4h11.2a1.3 1.3 0 0 1 1.3 1.3v7.3a1.3 1.3 0 0 1-1.3 1.3H6.4a1.3 1.3 0 0 1-1.3-1.3v-7.3a1.3 1.3 0 0 1 1.3-1.3Z',
      'M8.2 10.3V7.6a3.8 3.8 0 0 1 7.6 0v2.7',
    ],
    fill: [ring(12, 14.8, 1.3)],
  },
  key: { stroke: [ring(8, 15.5, 4.2), 'M11 12.6 20 3.6', 'M17.2 6.4l2.4 2.4', 'M14.6 9l2.4 2.4'] },
  eye: { stroke: ['M2.6 12S6.2 5.8 12 5.8 21.4 12 21.4 12 17.8 18.2 12 18.2 2.6 12 2.6 12Z', ring(12, 12, 3.1)] },
  'eye-slash': {
    stroke: [
      'M2.6 12S6.2 5.8 12 5.8 21.4 12 21.4 12 17.8 18.2 12 18.2 2.6 12 2.6 12Z',
      ring(12, 12, 3.1),
      'M4 4l16 16',
    ],
  },
  'sign-in': {
    stroke: [
      'M13.5 4.5h5A1.5 1.5 0 0 1 20 6v12a1.5 1.5 0 0 1-1.5 1.5h-5',
      'M10 8.2 13.8 12 10 15.8',
      'M13.5 12H4',
    ],
  },
  'sign-out': {
    stroke: [
      'M10.5 4.5h-5A1.5 1.5 0 0 0 4 6v12a1.5 1.5 0 0 0 1.5 1.5h5',
      'M16.5 8.2 20.3 12l-3.8 3.8',
      'M20 12H10',
    ],
  },

  /* ── Actions ───────────────────────────────────────────────────────── */
  plus: { stroke: ['M12 5v14', 'M5 12h14'] },
  minus: { stroke: ['M5 12h14'] },
  pen: {
    stroke: [
      'M4 20h4.2L19 9.2a2 2 0 0 0 0-2.8l-1.4-1.4a2 2 0 0 0-2.8 0L4 15.8V20Z',
      'M14.4 6.6l3 3',
    ],
  },
  trash: {
    stroke: [
      'M4.5 6.6h15',
      'M9.4 6.5V4.9a1.2 1.2 0 0 1 1.2-1.2h2.8a1.2 1.2 0 0 1 1.2 1.2v1.6',
      'M6.4 6.7l.9 12.6a1.4 1.4 0 0 0 1.4 1.3h6.6a1.4 1.4 0 0 0 1.4-1.3l.9-12.6',
      'M10.2 10.5v6.4',
      'M13.8 10.5v6.4',
    ],
  },
  copy: {
    stroke: [
      'M9.5 8.5h9A1.5 1.5 0 0 1 20 10v9.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 8 19.5V10a1.5 1.5 0 0 1 1.5-1.5Z',
      'M5.5 15.5A1.5 1.5 0 0 1 4 14V4.5A1.5 1.5 0 0 1 5.5 3H15a1.5 1.5 0 0 1 1.5 1.5v1',
    ],
  },
  share: {
    stroke: [
      'M8.6 13.2 15.4 17',
      'M15.4 7 8.6 10.8',
      ring(6, 12, 2.6),
      ring(17.6, 5.8, 2.6),
      ring(17.6, 18.2, 2.6),
    ],
  },
  link: {
    stroke: [
      'M10.2 13.8a3.8 3.8 0 0 0 5.6 0l2.6-2.6a3.9 3.9 0 0 0-5.5-5.5l-1.3 1.3',
      'M13.8 10.2a3.8 3.8 0 0 0-5.6 0l-2.6 2.6a3.9 3.9 0 0 0 5.5 5.5l1.3-1.3',
    ],
  },
  upload: {
    stroke: [
      'M7 18.5A4 4 0 0 1 6.6 10.6a5.6 5.6 0 0 1 10.7-1.5A3.9 3.9 0 0 1 17.6 18.5',
      'M12 20.5v-8',
      'M9 15.2 12 12.2l3 3',
    ],
  },
  gear: {
    stroke: [
      ring(12, 12, 3.4),
      'M19.3 14.6a1.5 1.5 0 0 0 .3 1.6l.1.1a1.8 1.8 0 1 1-2.6 2.6l-.1-.1a1.5 1.5 0 0 0-1.6-.3 1.5 1.5 0 0 0-.9 1.4v.2a1.8 1.8 0 1 1-3.6 0v-.1a1.5 1.5 0 0 0-1-1.4 1.5 1.5 0 0 0-1.6.3l-.1.1a1.8 1.8 0 1 1-2.6-2.6l.1-.1a1.5 1.5 0 0 0 .3-1.6 1.5 1.5 0 0 0-1.4-.9h-.2a1.8 1.8 0 0 1 0-3.6h.1a1.5 1.5 0 0 0 1.4-1 1.5 1.5 0 0 0-.3-1.6l-.1-.1a1.8 1.8 0 1 1 2.6-2.6l.1.1a1.5 1.5 0 0 0 1.6.3h.1a1.5 1.5 0 0 0 .9-1.4v-.2a1.8 1.8 0 1 1 3.6 0v.1a1.5 1.5 0 0 0 .9 1.4 1.5 1.5 0 0 0 1.6-.3l.1-.1a1.8 1.8 0 1 1 2.6 2.6l-.1.1a1.5 1.5 0 0 0-.3 1.6v.1a1.5 1.5 0 0 0 1.4.9h.2a1.8 1.8 0 0 1 0 3.6h-.1a1.5 1.5 0 0 0-1.4.9Z',
    ],
  },
  calendar: {
    stroke: [
      'M5.6 5.8h12.8a1.4 1.4 0 0 1 1.4 1.4v11.4a1.4 1.4 0 0 1-1.4 1.4H5.6a1.4 1.4 0 0 1-1.4-1.4V7.2a1.4 1.4 0 0 1 1.4-1.4Z',
      'M8.6 3.6v4',
      'M15.4 3.6v4',
      'M4.3 10.4h15.4',
    ],
  },
  globe: {
    stroke: [ring(12, 12, 8.8), 'M3.4 12h17.2', 'M12 3.2a13 13 0 0 1 0 17.6 13 13 0 0 1 0-17.6Z'],
  },
  phone: {
    stroke: [
      'M20.5 16.9v2.6a1.7 1.7 0 0 1-1.9 1.7 17.2 17.2 0 0 1-7.5-2.7 17 17 0 0 1-5.2-5.2A17.2 17.2 0 0 1 3.2 5.7 1.7 1.7 0 0 1 4.9 3.8h2.6a1.7 1.7 0 0 1 1.7 1.5c.1.9.3 1.7.6 2.5a1.7 1.7 0 0 1-.4 1.8L8.3 10.8a13.6 13.6 0 0 0 5 5l1.2-1.1a1.7 1.7 0 0 1 1.8-.4c.8.3 1.6.5 2.5.6a1.7 1.7 0 0 1 1.7 1.8Z',
    ],
  },
  location: {
    stroke: ['M19.4 10.6c0 5.4-7.4 11-7.4 11s-7.4-5.6-7.4-11a7.4 7.4 0 0 1 14.8 0Z', ring(12, 10.5, 2.7)],
  },

  /* ── Feed: media, and one glyph per connected-service type ─────────────
   *
   * `home.html` mapped `svc_type` onto a Font Awesome class through a
   * `SERVICE_ICONS` lookup, and any type the backend added that was not in that
   * object rendered as `fa-circle-nodes`. The same mapping exists in the React
   * port (`serviceTypes.ts`), but it resolves to keys of this object — so the
   * fallback is still there for unknown types, while a *typo* in a known one is
   * now a compile error instead of a silently generic icon.
   */
  video: {
    stroke: [
      'M3.6 6.4h9.6A1.4 1.4 0 0 1 14.6 7.8v8.4a1.4 1.4 0 0 1-1.4 1.4H3.6a1.4 1.4 0 0 1-1.4-1.4V7.8a1.4 1.4 0 0 1 1.4-1.4Z',
      'M14.6 10.9 21.8 7v10l-7.2-3.9Z',
    ],
  },
  play: { stroke: ['M8.6 5.4 18.8 12 8.6 18.6V5.4Z'] },
  'play-filled': { fill: ['M8.6 5.4 18.8 12 8.6 18.6V5.4Z'] },
  film: {
    stroke: [
      'M4 4.6h16A1.4 1.4 0 0 1 21.4 6v12A1.4 1.4 0 0 1 20 19.4H4A1.4 1.4 0 0 1 2.6 18V6A1.4 1.4 0 0 1 4 4.6Z',
      'M7.4 4.8v14.4',
      'M16.6 4.8v14.4',
      'M2.8 12h18.4',
    ],
  },
  'graduation-cap': {
    stroke: [
      'M12 3.8 21.8 8 12 12.2 2.2 8 12 3.8Z',
      'M6.6 10.3v5.1c0 1.6 2.4 2.9 5.4 2.9s5.4-1.3 5.4-2.9v-5.1',
      'M20.4 8.9v5.6',
    ],
  },
  newspaper: {
    stroke: [
      'M6.4 4.6h13.2A1.4 1.4 0 0 1 21 6v12a1.4 1.4 0 0 1-1.4 1.4H4.6A1.6 1.6 0 0 1 3 17.8V8.4h3.4V4.6Z',
      'M9.4 8h8.4',
      'M9.4 11.6h8.4',
      'M9.4 15.2h5.4',
    ],
  },
  plug: {
    stroke: [
      'M9 3.4v4.2',
      'M15 3.4v4.2',
      'M6.4 7.6h11.2v3.2a5.6 5.6 0 0 1-11.2 0V7.6Z',
      'M12 16.4v4.2',
    ],
  },
  shapes: {
    stroke: [ring(7.4, 16.2, 4.2), 'M13.6 12.4h6.8v6.8h-6.8v-6.8Z', 'M11.6 9.6 8 3.4 4.4 9.6h7.2Z'],
  },
  sitemap: {
    stroke: [
      'M9.8 3.4h4.4v3.8H9.8V3.4Z',
      'M3.2 16.8h4.4v3.8H3.2v-3.8Z',
      'M16.4 16.8h4.4v3.8h-4.4v-3.8Z',
      'M12 7.4v4.4',
      'M5.4 16.6v-2.4a1.4 1.4 0 0 1 1.4-1.4h10.4a1.4 1.4 0 0 1 1.4 1.4v2.4',
    ],
  },
  'satellite-dish': {
    stroke: [
      'M4.2 13.6a9 9 0 0 0 8.4 6.6l3-3-8-8-3.4 4.4Z',
      'M13.4 10.6 20.4 3.6',
      'M13.6 3.6a6.8 6.8 0 0 1 6.8 6.8',
      'M14 7.4a3 3 0 0 1 2.8 2.8',
    ],
  },
  'circle-nodes': {
    stroke: [
      ring(5.4, 16.6, 2.4),
      ring(18.6, 16.6, 2.4),
      ring(12, 5.4, 2.4),
      'M10.6 7.6 6.8 14.4',
      'M13.4 7.6l3.8 6.8',
      'M7.8 16.6h8.4',
    ],
  },
  rotate: {
    stroke: ['M20.4 5.6v5.2h-5.2', 'M20 10.6a8.4 8.4 0 1 0-.9 6'],
  },
} as const satisfies Record<string, IconDef>;

export type IconName = keyof typeof iconGeometry;

/**
 * The registry as consumers see it: keys still exact, values widened to
 * `IconDef`.
 *
 * Without the widening, `iconGeometry[name]` for a runtime-chosen `name` is a
 * union of ~65 distinct literal shapes, and `def.stroke` fails to compile
 * because the members that are fill-only have no such property. Declaring the
 * value type once here means the renderer reads two optional arrays, which is
 * what it was always written against.
 */
export const iconRegistry: Readonly<Record<IconName, IconDef>> = iconGeometry;

/** Every registered name, for the icon gallery in dev and for exhaustive tests. */
export const iconNames = Object.keys(iconRegistry) as readonly IconName[];
