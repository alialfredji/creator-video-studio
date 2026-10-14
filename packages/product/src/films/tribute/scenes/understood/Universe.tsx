import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { HEX_SIZE, RAMP_OPACITIES, hexPaint, layoutUniverse, rampThresholds } from '../../../../lib/TopicUniverse';
import { basis, camAt, groundAt, project, v3, type CamKey, type V3, H, W, NEAR } from './cam3d';

/**
 * His topic universe (S06TopicMap / lib/TopicUniverse.ts, the product's own layout and paint), laid flat
 * in the dark and flown over. Every keyword a hexagon, every subtopic a honeycomb, shaded by the
 * product's "Top performing" quantile ramp (0.3 / 0.55 / 0.78 / 1). On night each step of the ramp takes
 * a stop of the house gradient, so the words that move people most glow cyan.
 *
 * It starts dim; a cascade of light runs out from each kick and lights every hex it passes: understood.
 */

/** The same honeycombs the launch film centres (S06TopicMap). */
const CLUSTERS = layoutUniverse([
  'emotional and relational safety',
  'inner peace and composure',
  'faith and spirituality',
  'effort and career opportunity',
  'attractiveness and modern allure',
  'attachment styles and codependency',
]);
const THRESHOLDS = rampThresholds(CLUSTERS);

/** -1: no value (the product's faint gap fill); 0–3: the ramp's steps. */
type Cell = { u: number; v: number; tier: number };
const CELLS: Cell[] = CLUSTERS.flatMap((c) =>
  c.hexes.map((h) => {
    const p = hexPaint(h.value, THRESHOLDS);
    const tier = p.stroke === 'none' ? RAMP_OPACITIES.indexOf(p.opacity) : -1;
    return { u: h.x, v: h.y, tier };
  }),
);
const RINGS = CLUSTERS.map((c) => ({ u: c.cx, v: c.cy, r: c.radius }));

/** The product draws y down; the world is y north. */
const world = (u: number, v: number, z = 0): V3 => v3(u, -v, z);

/** The house gradient (theme logo stops) by ramp step: the strongest words are the brightest, cyan. */
const TIER_RGB: Array<[number, number, number]> = [
  [37, 110, 255],
  [46, 126, 251],
  [61, 155, 249],
  [86, 204, 242],
];
const GAP_RGB: [number, number, number] = [39, 114, 255];
/** A cascade's light: the house cyan, then white-hot at its crest. */
const CYAN_RGB: [number, number, number] = [86, 204, 242];
const HOT_RGB: [number, number, number] = [236, 248, 255];
const flashRgb = (rgb: [number, number, number], k: number) =>
  k < 0.55 ? mix(rgb, CYAN_RGB, k / 0.55) : mix(CYAN_RGB, HOT_RGB, (k - 0.55) / 0.45);

/** A cascade: a ring of light running out over the ground from `origin` at `speed` world px a frame. */
export type Wave = { at: number; origin: V3; speed: number; gain: number };
/** Resolve a cascade whose origin is given on screen, for the camera of `keys` at the wave's frame. */
export const waveFromScreen = (keys: CamKey[], at: number, sx: number, sy: number, speed: number, gain: number, lead = 0): Wave => {
  const b = basis(camAt(keys, at));
  return { at: at + lead, origin: groundAt(b, sx, sy) ?? v3(b.cam.x, b.cam.y, 0), speed, gain };
};
/** A cascade from behind the camera: it rolls away from the viewer. */
export const waveFromBehind = (keys: CamKey[], at: number, back: number, speed: number, gain: number): Wave => {
  const c = camAt(keys, at);
  return { at, origin: v3(c.x - Math.sin(c.yaw) * back, c.y - Math.cos(c.yaw) * back, 0), speed, gain };
};

/** A hex's flash as the cascade passes: a one-frame rise, then a quick fall (a crisp ring, not a wash). */
const flashEnv = (x: number) => (x < -1 ? 0 : x < 0 ? x + 1 : Math.exp(-x / 2.6));

const mix = (a: [number, number, number], b: [number, number, number], k: number) =>
  `${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)}`;

const HEX_ANGLES = Array.from({ length: 6 }, (_, i) => ((60 * i - 30) * Math.PI) / 180);
/** Fill alpha of a hex no cascade has reached yet. */
const UNLIT = 0.13;

/** The canvas under the universe: a faint dot grid (Content World's dotted ground), so the dark between honeycombs reads as a surface in depth. */
const DOT_STEP = 72;
const DOTS: Array<[number, number]> = [];
for (let i = -38; i <= 38; i++) for (let j = -38; j <= 38; j++) DOTS.push([i * DOT_STEP, j * DOT_STEP]);

/** `offset`: scene frame of this shot's frame 0 (keys and waves are in scene frames, so two shots share one set of cascades). */
export const Universe: React.FC<{ keys: CamKey[]; waves: Wave[]; offset?: number; easing?: (t: number) => number; fogFrom?: number; fogTo?: number }> = ({
  keys,
  waves,
  offset = 0,
  easing,
  fogFrom = 700,
  fogTo = 3400,
}) => {
  const t = useCurrentFrame() + offset;
  const b = basis(camAt(keys, t, easing));
  const fog = (z: number) => {
    const k = Math.min(1, Math.max(0, (z - fogFrom) / (fogTo - fogFrom)));
    return 1 - k * k * (3 - 2 * k);
  };

  const sharp: React.ReactNode[] = [];
  const glow: React.ReactNode[] = [];
  const size = HEX_SIZE;
  for (let i = 0; i < CELLS.length; i++) {
    const c = CELLS[i];
    const centre = world(c.u, c.v);
    const pc = project(b, centre);
    if (pc.z < NEAR + 20) continue;
    const r = size * pc.s * 1.2;
    if (pc.x < -r || pc.x > W + r || pc.y < -r || pc.y > H + r) continue;
    const f = fog(pc.z);
    if (f <= 0.01) continue;

    // Light: lit once the first cascade has reached it; every cascade flashes it as it passes.
    let lit = 0;
    let flash = 0;
    for (const w of waves) {
      if (t < w.at - 2) continue;
      const hit = w.at + Math.hypot(centre.x - w.origin.x, centre.y - w.origin.y) / w.speed;
      lit = Math.max(lit, Math.min(1, Math.max(0, (t - hit + 1.5) / 2)));
      flash += w.gain * flashEnv(t - hit);
    }
    flash = Math.min(1.2, flash);

    const pts: string[] = [];
    for (const a of HEX_ANGLES) {
      const p = project(b, world(c.u + size * Math.cos(a), c.v + size * Math.sin(a)));
      pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }
    const points = pts.join(' ');
    const rgb = c.tier >= 0 ? TIER_RGB[c.tier] : GAP_RGB;
    const litAlpha = c.tier >= 0 ? RAMP_OPACITIES[c.tier] : 0.07;
    // Unlit, the universe is a dim honeycomb you can already see; lit, the product's ramp.
    const base = UNLIT + (litAlpha * 0.95 - UNLIT) * lit;
    const fk = Math.min(1, flash) * (c.tier >= 0 ? 1 : 0.6);
    const alpha = Math.min(1, base + (1 - base) * fk) * f;
    sharp.push(
      <polygon
        key={i}
        points={points}
        fill={`rgba(${flashRgb(rgb, fk)},${alpha.toFixed(3)})`}
        stroke={`rgba(97,152,255,${((0.2 + 0.25 * fk) * f).toFixed(3)})`}
        strokeWidth={1}
      />,
    );
    const glowA = (c.tier >= 2 ? litAlpha * lit * 0.9 : 0) + fk;
    if (glowA * f > 0.06) glow.push(<polygon key={i} points={points} fill={`rgba(${flashRgb(rgb, fk * 0.8)},${Math.min(1, glowA * f).toFixed(3)})`} />);
  }

  const dots: React.ReactNode[] = [];
  for (let i = 0; i < DOTS.length; i++) {
    const p = project(b, world(DOTS[i][0], DOTS[i][1]));
    if (p.z < NEAR + 20 || p.x < -10 || p.x > W + 10 || p.y < -10 || p.y > H + 10) continue;
    const f = fog(p.z);
    if (f <= 0.02) continue;
    dots.push(<circle key={i} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={Math.max(0.6, 2.4 * p.s).toFixed(2)} fill={`rgba(150,180,255,${(0.2 * f).toFixed(3)})`} />);
  }

  // The product's honeycomb rings, faint.
  const rings: React.ReactNode[] = [];
  RINGS.forEach((ring, k) => {
    const pc = project(b, world(ring.u, ring.v));
    if (pc.z < NEAR + 50 || fog(pc.z) <= 0.02) return;
    const pts: string[] = [];
    let ok = true;
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const p = project(b, world(ring.u + ring.r * Math.cos(a), ring.v + ring.r * Math.sin(a)));
      if (p.z < NEAR) {
        ok = false;
        break;
      }
      pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }
    if (ok) rings.push(<polyline key={k} points={pts.join(' ')} fill="none" stroke={`rgba(160,190,255,${(0.1 * fog(pc.z)).toFixed(3)})`} strokeWidth={1.5} />);
  });

  // Each cascade's wavefront: a ring of light running out over the ground, igniting the hexes it crosses.
  const fronts: React.ReactNode[] = [];
  waves.forEach((w, k) => {
    const age = t - w.at;
    if (age < 0 || age > 26) return;
    const R = w.speed * age;
    const fade = Math.min(1, age / 2) * (1 - age / 26);
    const pts: string[] = [];
    let run: string[] = [];
    const flush = () => {
      if (run.length > 1) pts.push(run.join(' '));
      run = [];
    };
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const p = project(b, v3(w.origin.x + R * Math.cos(a), w.origin.y + R * Math.sin(a), 0));
      if (p.z < NEAR + 20 || fog(p.z) <= 0.02) {
        flush();
        continue;
      }
      run.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }
    flush();
    pts.forEach((line, n) =>
      fronts.push(<polyline key={`${k}-${n}`} points={line} fill="none" stroke={`rgba(150,225,255,${(0.85 * fade).toFixed(3)})`} strokeWidth={5} strokeLinecap="round" />),
    );
  });

  return (
    <AbsoluteFill>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {dots}
        {rings}
      </svg>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, filter: 'blur(10px)' }}>
        {fronts}
      </svg>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {fronts}
      </svg>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, filter: 'blur(14px)', opacity: 0.85 }}>
        {glow}
      </svg>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {sharp}
      </svg>
    </AbsoluteFill>
  );
};
