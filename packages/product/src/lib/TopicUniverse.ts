/**
 * Layout and paint for his topic universe, ported from the web app so the film
 * draws the same object the product does:
 *   connect-web …/TopicsPanel/lib/hex-layout.js  — pointy-top hexes (size 26,
 *     spacing 1.08) filling each cluster in a spiral from its centre; clusters
 *     scattered on a golden-angle spiral so honeycombs never overlap
 *   connect-web …/TopicsPanel/lib/hex-style.js   — "Top performing": one accent
 *     blue at four opacities by quantile (50/80/95%) of each keyword's value
 * Data: src/data/topic-universe.json (map_topics, every keyword, 2026-09-21).
 * Each subtopic is one honeycomb; each keyword one hexagon; the value is its
 * views multiple against his own baseline.
 */
import universe from '../data/topic-universe.json';

export const HEX_SIZE = 26;
const HEX_SPACING = 1.08;
const SQRT3 = Math.sqrt(3);
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const CLUSTER_GAP = HEX_SIZE * 2.2;

/** The web app's theme tokens the map paints with (connect-web app/theme/index.js). */
export const MAP = {
  primary: '#2772FF',
  primaryOnDark: '#6198FF',
  label: '#86868B',
  ring: '#D2D2D7',
  hairline: '#E0E0E0',
  inkFaint: 'rgba(29, 29, 31, 0.08)',
  gapFill: 'rgba(39, 114, 255, 0.04)',
  tooltipBg: '#000000',
  tooltipMeta: '#CCCCCC',
} as const;
export const RAMP_OPACITIES = [0.3, 0.55, 0.78, 1];

export type Hex = { label: string; posts: number | null; value: number | null; x: number; y: number };
export type Cluster = { label: string; cx: number; cy: number; radius: number; hexes: Hex[] };

const axialToPixel = (q: number, r: number) => ({
  x: HEX_SIZE * SQRT3 * (q + r / 2) * HEX_SPACING,
  y: HEX_SIZE * 1.5 * r * HEX_SPACING,
});

const DIRECTIONS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];
const spiralCoords = (count: number) => {
  const coords: Array<[number, number]> = [[0, 0]];
  for (let ring = 1; coords.length < count; ring++) {
    let q = -ring;
    let r = ring;
    for (let side = 0; side < 6 && coords.length < count; side++) {
      for (let step = 0; step < ring && coords.length < count; step++) {
        coords.push([q, r]);
        q += DIRECTIONS[side][0];
        r += DIRECTIONS[side][1];
      }
    }
  }
  return coords.slice(0, count);
};

export const hexPoints = (cx: number, cy: number, size = HEX_SIZE) => {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + size * Math.cos(a)).toFixed(2)},${(cy + size * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
};

/**
 * Lay the universe out. `centre` lists subtopics to place first, so they land
 * in the middle of the spiral where the camera is; the rest follow by size.
 * Within a cluster the strongest keywords take the centre hexes.
 */
export const layoutUniverse = (centre: string[]): Cluster[] => {
  const subs = [...universe.subTopics].sort((a, b) => {
    const ia = centre.indexOf(a.label);
    const ib = centre.indexOf(b.label);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    return b.keywords.length - a.keywords.length;
  });

  const placed: Cluster[] = [];
  let r = 0;
  subs.forEach((sub, n) => {
    const kws = [...sub.keywords].sort((a, b) => (b.v ?? -1) - (a.v ?? -1));
    const coords = spiralCoords(kws.length);
    const local = coords.map(([q, rr]) => axialToPixel(q, rr));
    const radius = Math.max(...local.map((p) => Math.hypot(p.x, p.y))) + HEX_SIZE * 1.7;
    const angle = n * GOLDEN_ANGLE;
    let cx = 0;
    let cy = 0;
    for (; ; r += 6) {
      cx = Math.cos(angle) * r;
      cy = Math.sin(angle) * r;
      const clear = placed.every((c) => Math.hypot(c.cx - cx, c.cy - cy) >= c.radius + radius + CLUSTER_GAP);
      if (clear) break;
    }
    // Pull the spiral back in a little so later small clusters fill the gaps.
    r = Math.max(0, r - radius * 0.9);
    placed.push({
      label: sub.label,
      cx,
      cy,
      radius,
      hexes: kws.map((k, i) => ({ label: k.l, posts: k.p, value: k.v, x: cx + local[i].x, y: cy + local[i].y })),
    });
  });
  return placed;
};

/** Quantile thresholds over every positive value, as hex-style.js buildScale does. */
export const rampThresholds = (clusters: Cluster[]) => {
  const vals = clusters
    .flatMap((c) => c.hexes.map((h) => h.value))
    .filter((v): v is number => v != null && Number.isFinite(v) && v > 0)
    .sort((a, b) => a - b);
  const q = (p: number) => vals[Math.min(vals.length - 1, Math.floor(p * vals.length))];
  return [q(0.5), q(0.8), q(0.95)];
};

/** hex-style.js "Top performing" paint for one keyword. */
export const hexPaint = (value: number | null, thresholds: number[]) => {
  if (value == null || !Number.isFinite(value)) return { fill: MAP.gapFill, opacity: 1, stroke: MAP.inkFaint };
  if (value <= 0) return { fill: MAP.primary, opacity: 0.08, stroke: MAP.inkFaint };
  let tier = 0;
  for (const t of thresholds) if (value >= t) tier += 1;
  return { fill: MAP.primary, opacity: RAMP_OPACITIES[Math.min(tier, 3)], stroke: 'none' };
};
