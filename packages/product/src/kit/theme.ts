import { useVideoConfig } from 'remotion';
import { SAFE_CX, SAFE_CY, SAFE_W } from '../lib/canvas';
import { logoGradient, ms } from '../theme';

/**
 * The scene kit's looks. Every kit scene takes `theme` and draws only from
 * these tokens, so one choreography ships in three looks:
 *
 * - light: the house look (launch film): light ground, ink type, the mark's
 *   gradient on the full stop.
 * - night: the power-up's dark exception as a whole look: near-black ground,
 *   white type, the gradient full stop glowing.
 * - electric: the mark's gradient as the ground, white type, a white full stop.
 *
 * The accent still sits on ONE thing per frame (craft.md): the full stop, a
 * stroke, a ring.
 */
export type KitThemeName = 'light' | 'night' | 'electric';

export type KitTheme = {
  name: KitThemeName;
  /** CSS background for the ground. */
  ground: string;
  /** The ground's flat colour, for things that must match it. */
  base: string;
  /** Crosshair grid stroke. */
  grid: string;
  ink: string;
  ink2: string;
  /** Hairlines, outlines, tunnel frames. */
  line: string;
  /** A raised surface: tile faces, cards. */
  card: string;
  /** Greys by age for stacked copies: [newest … oldest]. */
  age: readonly string[];
  /** CSS background of the full stop and the mark's dots. */
  accent: string;
  /** A solid colour in the accent's family, for strokes and rings. */
  accentInk: string;
  /** Glow behind accent dots (night): a box-shadow for a dot of size `s`. */
  glow?: (s: number) => string;
  /** Soft halo behind the mark: a CSS background, a circle of radius `r` px centred at (x%, y%). */
  halo: (x: number, y: number, r: number) => string;
};

export const KIT_THEMES: Record<KitThemeName, KitTheme> = {
  light: {
    name: 'light',
    ground: `radial-gradient(ellipse 130% 110% at 50% 45%, ${ms.ground} 0%, ${ms.ground} 45%, ${ms.groundEdge} 100%)`,
    base: ms.ground,
    grid: 'rgba(29, 29, 31, 0.07)',
    ink: ms.ink,
    ink2: ms.ink2,
    line: 'rgba(29, 29, 31, 0.16)',
    card: ms.white,
    age: ms.age,
    accent: logoGradient,
    accentInk: ms.logo.b,
    halo: (x, y, r) => `radial-gradient(circle ${r}px at ${x}% ${y}%, ${ms.logo.a}26 0%, ${ms.logo.c}0d 38%, transparent 72%)`,
  },
  night: {
    name: 'night',
    ground: 'radial-gradient(ellipse 120% 90% at 50% 45%, #14161f 0%, #0c0d12 55%, #060709 100%)',
    base: '#0c0d12',
    grid: 'rgba(255, 255, 255, 0.05)',
    ink: '#f5f5f7',
    ink2: '#8e8e93',
    line: 'rgba(255, 255, 255, 0.16)',
    card: '#171922',
    age: ['#f5f5f7', '#636366', '#48484a', '#3a3a3c', '#2c2c2e'],
    accent: logoGradient,
    accentInk: ms.logo.a,
    glow: (s) => `0 0 ${Math.round(s * 0.5)}px ${Math.round(s * 0.08)}px rgba(61, 155, 249, 0.55), 0 0 ${Math.round(s * 1.4)}px rgba(37, 110, 255, 0.35)`,
    halo: (x, y, r) => `radial-gradient(circle ${r}px at ${x}% ${y}%, rgba(61, 155, 249, 0.28) 0%, rgba(37, 110, 255, 0.1) 40%, transparent 72%)`,
  },
  electric: {
    name: 'electric',
    ground: `radial-gradient(ellipse 130% 95% at 28% 18%, ${ms.logo.a} 0%, ${ms.logo.b} 48%, ${ms.logo.c} 100%)`,
    base: ms.logo.b,
    grid: 'rgba(255, 255, 255, 0.13)',
    ink: '#ffffff',
    ink2: 'rgba(255, 255, 255, 0.72)',
    line: 'rgba(255, 255, 255, 0.34)',
    card: 'rgba(255, 255, 255, 0.14)',
    age: ['#ffffff', 'rgba(255,255,255,0.55)', 'rgba(255,255,255,0.38)', 'rgba(255,255,255,0.26)', 'rgba(255,255,255,0.16)'],
    accent: '#ffffff',
    accentInk: '#ffffff',
    glow: (s) => `0 0 ${Math.round(s * 0.6)}px rgba(255, 255, 255, 0.45)`,
    halo: (x, y, r) => `radial-gradient(circle ${r}px at ${x}% ${y}%, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0.08) 40%, transparent 72%)`,
  },
};

export const kitTheme = (name: KitThemeName = 'light') => KIT_THEMES[name];

/**
 * Where a kit scene puts its subject, on any canvas. Vertical: the centre of
 * the platform-safe area (lib/canvas.ts). Horizontal: the frame's centre.
 * `hero` is the one-word type size, scaled from the reel's 200 px at 1080 wide.
 */
export const useStage = () => {
  const { width, height } = useVideoConfig();
  const tall = height > width;
  const k = tall ? width / 1080 : height / 1080;
  return {
    tall,
    width,
    height,
    k,
    cx: tall ? SAFE_CX * k : width / 2,
    cy: tall ? SAFE_CY * k : height / 2,
    safeW: tall ? SAFE_W * k : width * 0.78,
    hero: (tall ? 200 : 230) * k,
  };
};

/**
 * Hero size for a word, shrunk to fit the safe width. BR Sonoma Bold runs
 * about 0.56 em a character at -0.045em tracking; the full stop adds ~0.3 em.
 */
export const fitHero = (text: string, hero: number, safeW: number) =>
  Math.min(hero, safeW / (text.replace(/\.$/, '').length * 0.56 + 0.35));
