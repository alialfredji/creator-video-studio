import { ms } from '../../../theme';

/**
 * The film's whole palette (TREATMENT.md, "Style bible"). Paper and ink for the creator's world, pencil
 * grey for the machine, and one colour, the Mysocial blue, which only ever means an idea.
 */

/** The notebook page. */
export const PAPER = {
  /** the page itself */
  ground: '#f7f4ee',
  /** the printed dot grid */
  grid: '#d8d2c6',
  /** beyond the page's edge (the desk under the notebook) */
  desk: '#e6dfd2',
  /** the soft shadow a lifted page or an object casts on the page */
  shadow: 'rgba(84, 66, 38, 0.16)',
  /** a graphite contact shadow under feet and objects */
  graphite: 'rgba(29, 29, 31, 0.10)',
} as const;

/** The creator's pen. `w` is THE line weight (world px): characters and props share it. */
export const INK = {
  color: '#1d1d1f',
  w: 9,
  /** face lines (eyes, brows, mouth) are drawn a little finer */
  face: 0.78,
  /** a scribble inside a thought cloud or on a post card */
  scribble: 0.62,
} as const;

/** The machine's ruler-and-pencil drawing: perfect lines, no boil, cold grey, a light hatch. */
export const RULER = {
  color: '#8e8e93',
  /** a ruler line is this fraction of the ink weight it replaces */
  ratio: 0.5,
  hatch: '#c7c7cc',
} as const;

/** The idea: the mark's own gradient (theme.ts `ms.logo`). Never any other colour. */
export const IDEA = { a: ms.logo.a, b: ms.logo.b, c: ms.logo.c } as const;

/** Dot-grid pitch (world px) and the radius of a printed grid dot. */
export const GRID = 48;
export const GRID_DOT = 2.4;

/** The 16:9 canvas the film is composed on. */
export const SCREEN = { w: 1920, h: 1080, cx: 960, cy: 540 } as const;

/**
 * Where readable type goes on 16:9 (the tribute's YouTube box): the skippable-ad chrome covers the
 * bottom-left, bottom-right and the progress bar. Drawings may bleed; supers stay inside.
 */
export const SAFE = { left: 160, right: 1760, top: 130, bottom: 840 } as const;

/** Mix two #rrggbb colours (u 0 → a, 1 → b). */
export const mixHex = (a: string, b: string, u: number): string => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const k = Math.max(0, Math.min(1, u));
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) * (1 - k) + ((pb >> shift) & 255) * k);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
};
