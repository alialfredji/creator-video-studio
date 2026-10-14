/**
 * MySocial launch film — visual system.
 *
 * Neutrals are what mysocial-website actually ships (the most-used hex values
 * in its src/): an Apple-derived palette of near-black ink and light greys.
 * The accent is the MySocial mark's own gradient, cyan to blue — it appears on
 * exactly one glyph per word card, the full stop, and those full stops become
 * the logo at the end.
 */
export const ms = {
  ink: '#1d1d1f',
  ink2: '#6e6e73',
  grey: '#86868b',
  line: '#e5e5ea',
  fill: '#f2f2f7',

  ground: '#f5f5f7',
  groundLift: '#fafafa',
  groundEdge: '#ececee',
  wordGround: '#f8f8f8',
  /** The chat composer's canvas: white leaning ice-blue, from the approved reference. */
  ice: '#f7f9fd',
  white: '#ffffff',

  /**
   * Apple system greys, indexed by how many lines have landed after this one.
   * `age` is for the words a line ADDED; `ageBase` for the part it repeated
   * from the line above. They only differ on the newest line.
   */
  age: ['#1d1d1f', '#aeaeb2', '#c7c7cc', '#d6d6da', '#e2e2e6'],
  ageBase: ['#86868b', '#aeaeb2', '#c7c7cc', '#d6d6da', '#e2e2e6'],

  green: '#34c759',

  /** The MySocial mark's gradient stops, from its source SVG. */
  logo: { a: '#56CCF2', b: '#3D9BF9', c: '#256EFF' },
} as const;

export const logoGradient = `radial-gradient(circle at 28% 22%, ${ms.logo.a} 0%, ${ms.logo.b} 52%, ${ms.logo.c} 100%)`;

export const font = {
  sans: "'BR Sonoma', -apple-system, 'Helvetica Neue', Arial, sans-serif",
} as const;

/** 16:9, matching the reference. A vertical cut is a re-layout, not a resize. */
export const canvas = {
  width: 1920,
  height: 1080,
  fps: 30,
} as const;
