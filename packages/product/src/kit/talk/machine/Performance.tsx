import React from 'react';
import { Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { full } from '../../../lib/format';
import { logoGradient, ms } from '../../../theme';
import { LightSweep, shake } from '../mk/common';
import { PANEL, Panel, card, clamp } from '../Panel';
import { VideoCard } from './common';
import { VIDEO } from './data';

/**
 * performance: "and here is how it performed compared to that creator's usual posts."
 * (split, 140 frames, 4.7 s). The last part of Claude's answer, the comparison, and the film's proof
 * beat: the part of the machine that measures.
 *
 * Concepts weighed (2026-10-12):
 *   A. To scale (built). The comparison row of Claude's reply lifts into a to-scale tower: the video
 *      rides a column of light up out of the frame, the camera craning after it; the camera pulls back
 *      until the whole tower fits, and at its foot that creator's 23 usual posts rise as a flat little
 *      skyline. A "usual" line lands across them, a measuring rail beside the tower lights notch by
 *      notch, one notch per usual height, 1× … 51×, and "51×" slams in. Drawn to scale, so the picture
 *      is the proof.
 *   B. A precision gauge calibrated in that creator's usual (1× at "usual"), the needle swinging past
 *      the redline to 51×. Machine-like, but one abstract number and no posts.
 *   C. A balance: the video on one pan, the 23 usual posts on the other. Rejected: it implies their
 *      summed views, which we don't have (only their median).
 *   Distinct from "No idea what to post" (kit/talk/idea/Outliers): there, eight creators' cards hang
 *   over one "usual views" floor line, explicitly not to scale. Here it is one creator's own posts
 *   against this one video, to scale, measured.
 *
 * Cut 2 (2026-10-12, his notes on cut 1): the video is a real creator-niche TikTok with its real cover
 * (the shared VideoCard); the beats before this one are one Claude conversation, so this one opens on
 * Claude's reply; every number on screen is 52 px or more, the two view counts and the multiple large.
 *
 * What lands where (frames from this beat's start; word frames from the take):
 *   0          Claude's reply, its comparison row: the Claude mark, "115,949 views", "usual 2,259
 *              views", the video's real cover (the numbers written in as the beat opens)
 *   "how it"   the row lifts: the reply falls away, the cover flies onto a glass block on a glossy
 *              floor, "115,949 views" slides beside it, "usual" leaves (it comes back on "usual")
 *   "performed" (21)   launch: it leaps up on a column of light, the camera craning after it and
 *              tilting to look up; streaks run past; its views ride beside it
 *   "compared" (36)    it locks at its height (click, a light sweep over the card, the dashed top line
 *              runs out from the tower); the camera pulls back to the whole tower, to scale, and its
 *              views dock under the top line
 *   "that creator's" (67, 75)  a pulse runs along the floor from the tower's foot and the 23 usual
 *              posts rise as it passes: a flat strip at the tower's foot
 *   "usual" (98)       the usual line runs across their tops: "usual 2,259 views"
 *   then               the rail climbs from the usual line, a notch per usual height, the tower
 *              filling with light beside it and the number counting 1× … 51× with it, faster and faster
 *   "posts." (117)     the light hits the top: "51×" slams, the card lights (its edge and pill)
 *
 * Truth (data.ts VIDEO, transcribe_video_url, 2026-10-12):
 * - views 115,949; usual = her median views over her 23 most recent posts, 2,259 (Mysocial's stored
 *   baseline); 23 bars for the 23 posts. The tower is drawn to scale: VIDEO.views / VIDEO.usual = 51.33
 *   usual heights, with a notch on the rail for every whole one. Shown truncated: 51× (VIDEO.multiple,
 *   checked against the ratio below), never 52×.
 * - The cover, handle and views on the card are the real post's (the shared VideoCard; his call for
 *   this film). No commenter appears here.
 * - Claude's reply holds only numbers from data.ts and his own word "usual"; its layout is drawn for the
 *   film (ILLUSTRATIVE), not a screenshot of Claude.
 * ILLUSTRATIVE (drawn for the film, not data):
 * - The individual heights of the 23 usual posts. Only their median is known; the bars vary around it
 *   (SHAPE: eleven below, one exactly at, eleven above, so the drawn median is the true one) and their
 *   order is arbitrary. They are not a timeline; the video is not one of the 23 as drawn.
 * - The reply's layout, the ride, the floor and its reflection, the pulse, the light and the rail's
 *   climb. The video card on a block and its column are a staging of "its views"; the floor lines on
 *   the column mark usual heights (to scale), not posts.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670

/* -------------------------------------------------------------- the world, to scale */

/** Lens (px): a world point Z ahead of the camera is drawn at FOCAL / Z. */
const FOCAL = 1600;
/** This video over that creator's usual: 51.33. Drawn exactly; shown truncated. */
const RATIO = VIDEO.views / VIDEO.usual;
if (Math.floor(RATIO) !== VIDEO.multiple) {
  throw new Error(`Performance: ${VIDEO.views} / ${VIDEO.usual} truncates to ${Math.floor(RATIO)}, data.ts says ${VIDEO.multiple}×`);
}
/** The tower's height in world px (the panel sets it): the video's views. */
const TOP = 532;
/** One usual post's height (that creator's median views) at the same scale: TOP / RATIO, about 10 px. */
const U = TOP / RATIO;
/** The card (and the glass block it is mounted on) in world px. */
const CW = 96;
const CH = (CW * 16) / 9;
/** Every front face sits on this plane, so the usual line and the rail measure tower and posts alike. */
const FRONT = -CW / 2;
const BACK = CW / 2;
/** VideoCard is drawn at this width and mapped onto the block's face. */
const CARD_PX = 300;
const CARD_PH = (CARD_PX * 16) / 9;

/** That creator's 23 most recent posts. */
const N = VIDEO.recentPosts;
/**
 * ILLUSTRATIVE heights of the 23 usual posts, in usual units: eleven below 1, one exactly 1, eleven
 * above, so the drawn median is exactly the true one. Their real heights are not known.
 */
const SHAPE = [0.82, 1.18, 0.64, 1.36, 0.9, 1.12, 0.71, 1.52, 0.58, 1.07, 0.74, 1.0, 0.95, 1.24, 0.77, 1.41, 0.86, 1.09, 0.69, 1.29, 0.93, 1.16, 1.33];
if (SHAPE.length !== N) throw new Error(`Performance: SHAPE has ${SHAPE.length} bars, data.ts says ${N} posts`);
if ([...SHAPE].sort((a, b) => a - b)[Math.floor(N / 2)] !== 1) throw new Error('Performance: SHAPE must have a median of exactly 1');

const BW = 22;
const SLOT = 28;
const ROW_R = -122;
const ROW_L = ROW_R - (N - 1) * SLOT - BW;
const barX0 = (i: number) => ROW_L + i * SLOT;
/** The measuring rail, between the posts and the tower. */
const RAIL_X = -82;

/* ----------------------------------------------------- Claude's reply, as the beat opens */

/** Panel px: a white reply surface, Claude's mark, the comparison row (numbers left, the cover right). */
const REPLY = { x: 12, y: 92, w: W - 24, h: 500 } as const;
const MARK = { x: 44, y: 132, size: 76 } as const;
const COVER = { w: 236, x: W - 44 - 236, y: 132 } as const;
const COVER_H = (COVER.w * 16) / 9;
/** The tops of the row's two lines of numbers. */
const ROW = { x: 44, views: 290, usual: 412 } as const;

/* ------------------------------------------------------------------- the camera */

type V3 = { x: number; y: number; z: number };
type Pt = { x: number; y: number; s: number; z: number };
type Cam = { t: V3; d: number; pitch: number; yaw: number; roll: number };

const rad = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * A look-at camera `d` from target `t` (as kit/talk/zero/Grind's rig): pitch > 0 looks down,
 * yaw < 0 stands to the right looking left. Returns the eye and a projector to panel px.
 */
const rig = (c: Cam) => {
  const ca = Math.cos(rad(c.pitch));
  const sa = Math.sin(rad(c.pitch));
  const cb = Math.cos(rad(c.yaw));
  const sb = Math.sin(rad(c.yaw));
  const eye = { x: c.t.x - c.d * sb * ca, y: c.t.y + c.d * sa, z: c.t.z - c.d * cb * ca };
  const f = { x: sb * ca, y: -sa, z: cb * ca };
  const rl = Math.hypot(f.z, f.x);
  const r = { x: f.z / rl, y: 0, z: -f.x / rl };
  const u = { x: f.y * r.z - f.z * r.y, y: f.z * r.x - f.x * r.z, z: f.x * r.y - f.y * r.x };
  const cr = Math.cos(rad(c.roll));
  const sr = Math.sin(rad(c.roll));
  const project = (p: V3): Pt => {
    const dx = p.x - eye.x;
    const dy = p.y - eye.y;
    const dz = p.z - eye.z;
    const X = dx * r.x + dy * r.y + dz * r.z;
    const Y = dx * u.x + dy * u.y + dz * u.z;
    const Z = dx * f.x + dy * f.y + dz * f.z;
    const s = FOCAL / Math.max(Z, 1);
    const xr = X * cr - Y * sr;
    const yr = X * sr + Y * cr;
    return { x: W / 2 + xr * s, y: H / 2 - yr * s, s, z: Z };
  };
  return { eye, project };
};
type Project = ReturnType<typeof rig>['project'];

/* --------------------------------------------------------------------- timing */

const useTimes = (at: GraphicProps['at'], frames: number) => {
  const inBeat = (phrase: string) => {
    const v = at(phrase);
    if (v < 0 || v >= frames) throw new Error(`Performance: "${phrase}" lands on ${v}, outside this beat (0–${frames})`);
    return v;
  };
  const performed = inBeat('performed');
  const compared = inBeat('compared');
  const that = inBeat("that creator's");
  const creators = inBeat("creator's");
  const usual = inBeat('usual posts');
  const posts = inBeat('posts');
  const launch = performed;
  // The reply's row lifts off and lands on the block just before the launch.
  const morph1 = Math.max(10, launch - 2);
  const morph0 = Math.max(4, morph1 - 11);
  const lock = Math.max(launch + 12, compared);
  const pull0 = lock + 3;
  const pull1 = Math.max(pull0 + 20, that - 2);
  const climb0 = usual + 3;
  const slam = Math.max(climb0 + 10, posts);
  return { performed, compared, that, creators, usual, posts, morph0, morph1, launch, lock, pull0, pull1, climb0, slam, end: frames };
};
type Times = ReturnType<typeof useTimes>;

/** The ride: a leap off the floor (fastest two to four frames in), then a long settle into the lock. */
const riseP = (f: number, T: Times) => interpolate(f, [T.launch, T.lock], [0, 1], { ...clamp, easing: Easing.bezier(0.32, 0, 0.16, 1) });
/** The tower's top (the card's top edge) in world px. */
const topAt = (f: number, T: Times) => CH + (TOP - CH) * riseP(f, T);

/** The rail's light: from the usual line to the top, accelerating, arriving on the slam. */
const headAt = (f: number, T: Times) => U + (TOP - U) * interpolate(f, [T.climb0, T.slam], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
/** The whole usual heights the rail's light has passed, 1 … 51 (truncated). */
const countAt = (f: number, T: Times) => Math.max(1, Math.min(VIDEO.multiple, Math.floor(headAt(f, T) / U + 1e-6)));

/** When the floor pulse reaches bar i (it runs from the tower's foot to the far end of the row). */
const barAt = (i: number, T: Times) => {
  const from = -CW / 2;
  const to = ROW_L - 30;
  const x = barX0(i) + BW / 2;
  return T.that + 3 + ((from - x) / (from - to)) * (T.creators + 10 - T.that);
};

/**
 * Close on the card (right of centre, room for its views on the left), then riding up with it; `k`
 * is the ride's speed now (0 … 1): the camera lags a little and tilts to look up the faster it goes.
 */
const closeCam = (f: number, T: Times, vMax: number): Cam => {
  const top = topAt(f, T);
  const k = vMax > 0 ? Math.max(0, (top - topAt(f - 1, T)) / vMax) : 0;
  const settle = interpolate(f, [0, T.launch], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const p = riseP(f, T);
  return {
    t: { x: -96, y: top - CH / 2 - 26 * k - 6 * (1 - settle), z: FRONT },
    d: lerp(650, 590, settle) - 10 * k,
    pitch: -4 - 16 * k - 2 * p,
    yaw: -15 + 2 * p,
    roll: -1.8 * k,
  };
};

/** The whole tower, to scale, with room on the left for the numbers; a slow push to the end. */
const WIDE: Cam = { t: { x: -306, y: 268, z: FRONT }, d: 1690, pitch: 4, yaw: -7, roll: 0 };
const wideCam = (f: number, T: Times): Cam => {
  const late = interpolate(f, [T.pull1, T.end], [0, 1], clamp);
  return { ...WIDE, d: WIDE.d - 60 * late, yaw: WIDE.yaw + 1.6 * late, t: { ...WIDE.t, y: WIDE.t.y + 6 * late } };
};

const camAt = (f: number, T: Times, vMax: number): Cam => {
  const p = interpolate(f, [T.pull0, T.pull1], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const a = closeCam(f, T, vMax);
  if (p <= 0) return a;
  const b = wideCam(f, T);
  if (p >= 1) return b;
  return {
    t: { x: lerp(a.t.x, b.t.x, p), y: lerp(a.t.y, b.t.y, p), z: lerp(a.t.z, b.t.z, p) },
    d: Math.exp(lerp(Math.log(a.d), Math.log(b.d), p)),
    pitch: lerp(a.pitch, b.pitch, p),
    yaw: lerp(a.yaw, b.yaw, p),
    roll: lerp(a.roll, b.roll, p),
  };
};

/* -------------------------------------------------------------------- geometry */

type Box = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };
type Face = { kind: 'front' | 'top' | 'left' | 'right'; c: V3[] };

/** The faces of a box the eye can see (never the back or the bottom: the eye is in front, above the floor). */
const facesOf = (b: Box, eye: V3): Face[] => {
  const out: Face[] = [];
  if (eye.x > b.x1) out.push({ kind: 'right', c: [{ x: b.x1, y: b.y0, z: b.z0 }, { x: b.x1, y: b.y0, z: b.z1 }, { x: b.x1, y: b.y1, z: b.z1 }, { x: b.x1, y: b.y1, z: b.z0 }] });
  if (eye.x < b.x0) out.push({ kind: 'left', c: [{ x: b.x0, y: b.y0, z: b.z1 }, { x: b.x0, y: b.y0, z: b.z0 }, { x: b.x0, y: b.y1, z: b.z0 }, { x: b.x0, y: b.y1, z: b.z1 }] });
  if (eye.y > b.y1) out.push({ kind: 'top', c: [{ x: b.x0, y: b.y1, z: b.z0 }, { x: b.x1, y: b.y1, z: b.z0 }, { x: b.x1, y: b.y1, z: b.z1 }, { x: b.x0, y: b.y1, z: b.z1 }] });
  out.push({ kind: 'front', c: [{ x: b.x0, y: b.y0, z: b.z0 }, { x: b.x1, y: b.y0, z: b.z0 }, { x: b.x1, y: b.y1, z: b.z0 }, { x: b.x0, y: b.y1, z: b.z0 }] });
  return out;
};

/** The same box mirrored in the floor (y → −y), for the glossy floor's reflection. */
const mirror = (b: Box): Box => ({ ...b, y0: -b.y1, y1: -b.y0 });

const poly = (P: Project, c: V3[]) =>
  c
    .map((p) => {
      const q = P(p);
      return `${q.x.toFixed(1)},${q.y.toFixed(1)}`;
    })
    .join(' ');

/* ----------------------------------------------- an HTML plane on a projected quad */

type XY = { x: number; y: number };
const adj = (m: number[]) => [
  m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
  m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
  m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3],
];
const mulMM = (a: number[], b: number[]) => {
  const c = new Array<number>(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) c[3 * i + j] += a[3 * i + k] * b[3 * k + j];
  return c;
};
const mulMV = (m: number[], v: number[]) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const basis = (p: Array<[number, number]>) => {
  const m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1];
  const v = mulMV(adj(m), [p[3][0], p[3][1], 1]);
  return mulMM(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
};
/** CSS matrix3d that maps a w×h box (origin top-left) exactly onto the quad tl, tr, bl, br. */
const quadMatrix = (w: number, h: number, tl: XY, tr: XY, bl: XY, br: XY) => {
  const s = basis([[0, 0], [w, 0], [0, h], [w, h]]);
  const d = basis([[tl.x, tl.y], [tr.x, tr.y], [bl.x, bl.y], [br.x, br.y]]);
  const t = mulMM(d, adj(s));
  const k = t[8];
  const n = t.map((v) => v / k);
  return `matrix3d(${n[0]},${n[3]},0,${n[6]},${n[1]},${n[4]},0,${n[7]},0,0,1,0,${n[2]},${n[5]},0,${n[8]})`;
};

/* ------------------------------------------------------------------- streaks */

/**
 * Specks of light hanging in the air behind the tower. They only show while the camera rides: each
 * is drawn from where it is now to where it was a frame ago (drawn motion blur), so the faster the
 * ride, the longer the streak. Gone once the camera has pulled back.
 */
const STREAKS = Array.from({ length: 44 }, (_, i) => ({
  x: -620 + random(`perf-streak-x-${i}`) * 980,
  y: -40 + random(`perf-streak-y-${i}`) * 720,
  z: 60 + random(`perf-streak-z-${i}`) * 820,
  w: 1.2 + random(`perf-streak-w-${i}`) * 1.4,
  o: 0.35 + random(`perf-streak-o-${i}`) * 0.65,
}));

/* ----------------------------------------------------------------------- type */

/** The house's figures: bold, tight, tabular so a number never jitters. */
const figure = (size: number, color: string = ms.ink): React.CSSProperties => ({
  fontSize: size,
  fontWeight: 700,
  letterSpacing: '-0.045em',
  lineHeight: 1,
  color,
  fontVariantNumeric: 'tabular-nums',
});
const word = (size: number): React.CSSProperties => ({ fontSize: size, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1, color: ms.ink2 });

/* ----------------------------------------------------------------------- scene */

const GRAD = { a: '#6AD8F6', b: ms.logo.b, c: '#1F5CF0' } as const;

export const Performance: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const T = useTimes(at, frames);

  // The ride's top speed, so the camera can lean into it.
  const vMax = React.useMemo(() => {
    let m = 0;
    for (let f = T.launch; f <= T.lock; f++) m = Math.max(m, topAt(f, T) - topAt(f - 1, T));
    return m;
  }, [T]);

  const cam = camAt(frame, T, vMax);
  const { eye, project: P } = rig(cam);
  const prev = rig(camAt(frame - 1, T, vMax)).project;

  const top = topAt(frame, T);
  const speed = vMax > 0 ? Math.max(0, (top - topAt(frame - 1, T)) / vMax) : 0;
  const dock = interpolate(frame, [T.pull0, T.pull1], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });

  /* --- the opening: Claude's reply, then its row lifting onto the block */
  const intro = interpolate(frame, [0, T.morph0], [0, 1], clamp);
  const morph = interpolate(frame, [T.morph0, T.morph1], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const land = interpolate(frame, [T.morph1 - 7, T.morph1], [0, 1], clamp);
  const replyO = interpolate(frame, [T.morph0, T.morph1 - 2], [1, 0], clamp);
  const rowViewsIn = interpolate(frame, [0, 5], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const rowUsualIn = interpolate(frame, [3, 8], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const rowUsualOut = interpolate(frame, [T.morph0, T.morph0 + 6], [1, 0], clamp);
  const charge = interpolate(frame, [T.morph1 - 1, T.launch], [0, 1], clamp) * interpolate(frame, [T.launch, T.launch + 8], [1, 0], clamp);

  // Jolts: the lock (small) and the slam (bigger).
  const j1 = shake(frame, T.lock, 4, 8, 'perf-lock');
  const j2 = shake(frame, T.slam, 7, 10, 'perf-slam');
  const jolt = { x: j1.x + j2.x, y: j1.y + j2.y };

  /* --- the tower */
  const tower: Box = { x0: -CW / 2, x1: CW / 2, y0: 0, y1: top, z0: FRONT, z1: BACK };
  const towerFaces = facesOf(tower, eye);
  const base = P({ x: 0, y: 0, z: FRONT });
  const crown = P({ x: 0, y: top, z: FRONT });
  const lockGlow = interpolate(frame, [T.lock - 2, T.lock + 4], [0, 1], clamp);
  const slamGlow = interpolate(frame, [T.slam, T.slam + 4], [0, 1], clamp);

  /* --- the usual posts */
  const bars = SHAPE.map((k, i) => {
    const f0 = barAt(i, T);
    const p = spring({ frame: frame - f0, fps, config: { damping: 15, mass: 0.5, stiffness: 190 }, durationInFrames: 14 });
    const h = k * U * p;
    const box: Box = { x0: barX0(i), x1: barX0(i) + BW, y0: 0, y1: h, z0: FRONT, z1: FRONT + BW };
    return { i, f0, h, box, z: P({ x: barX0(i) + BW / 2, y: h / 2, z: FRONT + BW / 2 }).z };
  }).filter((b) => b.h > 0.3);
  const pulseX = interpolate(frame, [T.that, T.creators + 10], [-CW / 2 - 6, ROW_L - 40], clamp);
  const pulseOn = interpolate(frame, [T.that, T.that + 3, T.creators + 6, T.creators + 12], [0, 1, 1, 0], clamp);

  /* --- lines: the top line (on the lock), the usual line (on "usual"), the rail (the climb) */
  const topLine = interpolate(frame, [T.lock, T.lock + 14], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const usualLine = interpolate(frame, [T.usual, T.usual + 8], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const head = headAt(frame, T);
  const climbing = frame >= T.climb0;
  const count = countAt(frame, T);
  const headLit = interpolate(frame, [T.climb0 - 1, T.climb0 + 2], [0, 1], clamp) * interpolate(frame, [T.slam + 2, T.slam + 12], [1, 0.0], clamp);

  /* --- labels (panel px, from the projection) */
  const leftX = P({ x: ROW_L, y: TOP, z: FRONT }).x + 12;
  const yTop = P({ x: ROW_L, y: TOP, z: FRONT }).y;
  const yUsual = P({ x: ROW_L, y: U, z: FRONT }).y;
  const cardL = P({ x: -CW / 2, y: top - CH / 2, z: FRONT });

  // The views: in the reply's row, then beside the card on the ride, then docked under the top line.
  const rowAt = { x: ROW.x, y: ROW.views, tx: 0, ty: 0, size: 84 };
  const rideAt = { x: cardL.x - 40, y: cardL.y, tx: -100, ty: -50, size: 88 };
  const dockAt = { x: leftX, y: yTop + 16, tx: 0, ty: 0, size: 76 };
  const mix = (k: keyof typeof rowAt) => lerp(lerp(rowAt[k], rideAt[k], morph), dockAt[k], dock);

  const slam = spring({ frame: frame - T.slam, fps, config: { damping: 18, mass: 0.9, stiffness: 320 }, durationInFrames: 14 });
  const tickPop = climbing && frame < T.slam ? 1 + 0.05 * Math.max(0, 1 - (frame - lastTick(frame, T)) / 3) : 1;
  const multScale = frame >= T.slam ? 1 + (1 - slam) * 0.3 : tickPop;
  const multOn = interpolate(frame, [T.climb0 - 1, T.climb0 + 3], [0, 1], clamp);
  const multY = (yTop + yUsual) / 2 + 24;

  const usualOn = interpolate(frame, [T.usual + 1, T.usual + 7], [0, 1], clamp);

  /* --- the card: from the reply's row onto its block (a homography onto the face), and its reflection */
  const zc = FRONT - 0.5;
  const tl = P({ x: -CW / 2, y: top, z: zc });
  const tr = P({ x: CW / 2, y: top, z: zc });
  const bl = P({ x: -CW / 2, y: top - CH, z: zc });
  const br = P({ x: CW / 2, y: top - CH, z: zc });
  // The reply drifts in a touch while it is read; the cover drifts with it.
  const rs = 1 + 0.008 * intro;
  const rcx = REPLY.x + REPLY.w / 2;
  const rcy = REPLY.y + REPLY.h / 2;
  const inReply = (x: number, y: number): XY => ({ x: rcx + (x - rcx) * rs, y: rcy + (y - rcy) * rs });
  const fromRow = (a: XY, b: Pt): XY => ({ x: lerp(a.x, b.x, morph), y: lerp(a.y, b.y, morph) });
  const cardM = quadMatrix(
    CARD_PX,
    CARD_PH,
    fromRow(inReply(COVER.x, COVER.y), tl),
    fromRow(inReply(COVER.x + COVER.w, COVER.y), tr),
    fromRow(inReply(COVER.x, COVER.y + COVER_H), bl),
    fromRow(inReply(COVER.x + COVER.w, COVER.y + COVER_H), br),
  );
  const mtl = P({ x: -CW / 2, y: -top, z: zc });
  const mtr = P({ x: CW / 2, y: -top, z: zc });
  const mbl = P({ x: -CW / 2, y: -(top - CH), z: zc });
  const mbr = P({ x: CW / 2, y: -(top - CH), z: zc });
  const reflM = quadMatrix(CARD_PX, CARD_PH, mtl, mtr, mbl, mbr);
  const reflO = 0.2 * interpolate(top - CH, [0, 90], [1, 0], clamp) * land;
  const lit = interpolate(frame, [T.slam, T.slam + 6], [0, 1], clamp);
  const sweep = interpolate(frame, [T.lock, T.lock + 14], [0, 1], clamp);

  /* --- floor: the line the blocks stand on, run across the whole panel in screen space */
  const fa = P({ x: -300, y: 0, z: FRONT });
  const fb = P({ x: 200, y: 0, z: FRONT });
  const floorAtX = (x: number) => fa.y + ((x - fa.x) * (fb.y - fa.y)) / (fb.x - fa.x || 1);
  const fl = { x: -40, y: floorAtX(-40) };
  const fr = { x: W + 40, y: floorAtX(W + 40) };
  const floorY = base.y;

  const EDGE = { l: 18, r: 26, t: 14, b: 34 };
  const mask = `linear-gradient(90deg, transparent 0px, #000 ${EDGE.l}px, #000 ${W - EDGE.r}px, transparent ${W}px), linear-gradient(180deg, transparent 0px, #000 ${EDGE.t}px, #000 ${H - EDGE.b}px, transparent ${H}px)`;

  // Draw order: far to near.
  const solids = [
    ...bars.map((b) => ({ key: `bar-${b.i}`, z: b.z, faces: facesOf(b.box, eye), kind: 'bar' as const })),
    { key: 'tower', z: P({ x: 0, y: top / 2, z: 0 }).z, faces: towerFaces, kind: 'tower' as const },
  ].sort((a, b) => b.z - a.z);

  const fillOf = (kind: 'bar' | 'tower', face: Face['kind']) => {
    if (kind === 'tower') return face === 'front' ? 'url(#perf-tf)' : face === 'top' ? '#CDEFFF' : 'url(#perf-ts)';
    return face === 'front' ? 'url(#perf-bf)' : face === 'top' ? '#EEF2F7' : '#8C99AE';
  };

  const sfx = (
    <>
      <Sfx src={asmr.key(0)} at={1} volume={0.16} />
      <Sfx src={asmr.key(2)} at={4} volume={0.16} />
      <Sfx src={asmr.swishSoft} at={T.morph0} volume={0.22} />
      <Sfx src={asmr.tap(1)} at={T.morph1} volume={0.24} />
      <Sfx src={asmr.swishLong} at={T.launch - 7} volume={0.32} />
      <Sfx src={asmr.thump} at={T.launch} volume={0.2} />
      <Sfx src={asmr.pop(4)} at={T.lock} volume={0.36} />
      <Sfx src={asmr.tick(1)} at={T.lock} volume={0.3} />
      <Sfx src={asmr.swishSoft} at={T.pull0} volume={0.14} />
      <Sfx src={asmr.beam} at={T.that} volume={0.26} />
      {barTicks(T).map((f, i) => (
        <Sfx key={`bt${f}`} src={asmr.tick(i)} at={f} volume={0.2} />
      ))}
      <Sfx src={asmr.tap(2)} at={T.usual} volume={0.26} />
      {climbTicks(T).map((f, i, all) => (
        <Sfx key={`ct${f}`} src={asmr.tick(i)} at={f} volume={0.18 + (0.14 * i) / Math.max(1, all.length - 1)} />
      ))}
      <Sfx src={asmr.thump} at={T.slam} volume={0.3} />
      <Sfx src={asmr.pop(5)} at={T.slam} volume={0.44} />
    </>
  );

  return (
    <Panel drift={false} sfx={sfx}>
      <div style={{ position: 'absolute', inset: 0, translate: `${jolt.x.toFixed(2)}px ${jolt.y.toFixed(2)}px` }}>
        {/* Claude's reply, as the conversation left it: it falls away as its row lifts */}
        {replyO > 0.01 ? (
          <div
            style={{
              ...card,
              position: 'absolute',
              left: REPLY.x,
              top: REPLY.y,
              width: REPLY.w,
              height: REPLY.h,
              boxSizing: 'border-box',
              opacity: replyO,
              transform: `translateY(${(34 * morph).toFixed(2)}px) scale(${(rs - 0.06 * morph).toFixed(4)})`,
            }}
          >
            <div style={{ position: 'absolute', left: MARK.x - REPLY.x, top: MARK.y - REPLY.y }}>
              <BrandGlyph name="claude" size={MARK.size} uid="perf-reply" />
            </div>
          </div>
        ) : null}

        {/* the world: masked at the panel's edges so it never spills past it */}
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', WebkitMaskImage: mask, WebkitMaskComposite: 'source-in', maskImage: mask, maskComposite: 'intersect' }}>
          {/* bloom behind the crown: on the lock, brighter on the slam */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: `radial-gradient(circle ${(150 + 120 * crown.s).toFixed(0)}px at ${crown.x.toFixed(1)}px ${(crown.y + 40 * crown.s).toFixed(1)}px, rgba(86,204,242,${(0.26 * lockGlow + 0.14 * slamGlow).toFixed(3)}) 0%, rgba(61,155,249,${(0.12 * lockGlow + 0.08 * slamGlow).toFixed(3)}) 42%, rgba(37,110,255,0) 74%)`,
            }}
          />
          <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            <defs>
              <linearGradient id="perf-tf" gradientUnits="userSpaceOnUse" x1={base.x} y1={base.y} x2={crown.x} y2={crown.y}>
                <stop offset="0%" stopColor={GRAD.c} />
                <stop offset="55%" stopColor={GRAD.b} />
                <stop offset="100%" stopColor={GRAD.a} />
              </linearGradient>
              <linearGradient id="perf-ts" gradientUnits="userSpaceOnUse" x1={base.x} y1={base.y} x2={crown.x} y2={crown.y}>
                <stop offset="0%" stopColor="#1846C4" />
                <stop offset="100%" stopColor="#3E9AE6" />
              </linearGradient>
              <linearGradient id="perf-bf" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#B9C3D1" />
                <stop offset="100%" stopColor="#97A4B7" />
              </linearGradient>
              <linearGradient id="perf-sheen" gradientUnits="userSpaceOnUse" x1="0" y1={floorY} x2="0" y2={floorY + 110}>
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.75} />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="perf-fade" gradientUnits="userSpaceOnUse" x1="0" y1={floorY} x2="0" y2={floorY + 90}>
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.32} />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
              </linearGradient>
              <mask id="perf-refl" maskUnits="userSpaceOnUse" x={-200} y={-200} width={W + 400} height={H + 400}>
                <rect x={-200} y={-200} width={W + 400} height={H + 400} fill="url(#perf-fade)" />
              </mask>
              <linearGradient id="perf-rail" gradientUnits="userSpaceOnUse" x1="0" y1={yUsual} x2="0" y2={yTop}>
                <stop offset="0%" stopColor={ms.logo.c} />
                <stop offset="100%" stopColor={ms.logo.a} />
              </linearGradient>
              <filter id="perf-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>

            <g opacity={land}>
              {/* the floor: a soft sheen below the line the blocks stand on */}
              <polygon points={`${fl.x},${fl.y} ${fr.x},${fr.y} ${fr.x},${H + 60} ${fl.x},${H + 60}`} fill="url(#perf-sheen)" />
              <line x1={fl.x} y1={fl.y} x2={fr.x} y2={fr.y} stroke="rgba(29,29,31,0.14)" strokeWidth={1.5} />

              {/* streaks of light behind the tower while the camera rides (drawn motion blur) */}
              {STREAKS.map((m, i) => {
                const o = m.o * interpolate(speed, [0.12, 0.6], [0, 0.55], clamp) * interpolate(frame, [T.lock, T.lock + 8], [1, 0], clamp);
                if (o <= 0.01) return null;
                const a = P(m);
                const b = prev(m);
                if (a.z < 200 || b.z < 200) return null;
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const len = Math.hypot(dx, dy);
                if (len < 6) return null;
                const k = Math.min(1.6, 150 / len);
                return <line key={i} x1={a.x} y1={a.y} x2={a.x + dx * k} y2={a.y + dy * k} stroke={`rgba(61,155,249,${o.toFixed(3)})`} strokeWidth={m.w} strokeLinecap="round" />;
              })}

              {/* reflections in the floor */}
              <g mask="url(#perf-refl)">
                {solids.map((s) => {
                  const b = s.kind === 'tower' ? tower : bars.find((x) => `bar-${x.i}` === s.key)?.box;
                  if (!b) return null;
                  const m = mirror(b);
                  return facesOf(m, eye)
                    .filter((f) => f.kind !== 'top')
                    .map((f) => <polygon key={`${s.key}-r-${f.kind}`} points={poly(P, f.c)} fill={fillOf(s.kind, f.kind)} />);
                })}
              </g>

              {/* charge at the card's foot before the launch */}
              {charge > 0 ? <ellipse cx={base.x} cy={base.y} rx={CW * base.s * 0.9} ry={10 * base.s} fill={`rgba(86,204,242,${(0.55 * charge).toFixed(3)})`} filter="url(#perf-glow)" /> : null}

              {/* the blocks: the usual posts and the tower */}
              {solids.map((s) =>
                s.faces.map((f) => (
                  <polygon
                    key={`${s.key}-${f.kind}`}
                    points={poly(P, f.c)}
                    fill={fillOf(s.kind, f.kind)}
                    stroke={s.kind === 'bar' ? 'rgba(29,29,31,0.18)' : 'rgba(255,255,255,0.18)'}
                    strokeWidth={1}
                    strokeLinejoin="round"
                  />
                )),
              )}
            </g>

            {/* the tower's glass: a specular band and light along its front edges */}
            {top - CH > 2 ? (
              <>
                <polygon
                  points={poly(P, [
                    { x: -CW / 2 + CW * 0.14, y: 0, z: FRONT - 0.3 },
                    { x: -CW / 2 + CW * 0.3, y: 0, z: FRONT - 0.3 },
                    { x: -CW / 2 + CW * 0.3, y: top - CH, z: FRONT - 0.3 },
                    { x: -CW / 2 + CW * 0.14, y: top - CH, z: FRONT - 0.3 },
                  ])}
                  fill="rgba(255,255,255,0.16)"
                />
                {/* a floor line every usual height (every tenth stronger): the tower is that many usual posts tall; they blur out at speed */}
                {Array.from({ length: Math.floor((top - CH) / U) }, (_, i) => i + 1).map((n) => {
                  const o = (n % 10 === 0 ? 0.42 : 0.16) * interpolate(speed, [0.15, 0.45], [1, 0], clamp);
                  if (o <= 0.01) return null;
                  const a = P({ x: -CW / 2, y: n * U, z: FRONT - 0.3 });
                  const b = P({ x: CW / 2, y: n * U, z: FRONT - 0.3 });
                  return <line key={`fl${n}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#FFFFFF" strokeOpacity={o} strokeWidth={n % 10 === 0 ? 1.6 : 1.1} />;
                })}
                {/* the climb: the tower fills with light up to the rail's head, a band of light at the head */}
                {climbing && frame <= T.slam + 12
                  ? (() => {
                      const hy = Math.min(head, top - CH);
                      const fade = interpolate(frame, [T.slam, T.slam + 12], [1, 0], clamp);
                      const fill = poly(P, [
                        { x: -CW / 2, y: 0, z: FRONT - 0.35 },
                        { x: CW / 2, y: 0, z: FRONT - 0.35 },
                        { x: CW / 2, y: hy, z: FRONT - 0.35 },
                        { x: -CW / 2, y: hy, z: FRONT - 0.35 },
                      ]);
                      const a = P({ x: -CW / 2, y: hy, z: FRONT - 0.4 });
                      const b = P({ x: CW / 2, y: hy, z: FRONT - 0.4 });
                      return (
                        <g opacity={fade}>
                          <polygon points={fill} fill="rgba(255,255,255,0.16)" />
                          {head < top - CH ? (
                            <>
                              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#9FEFFF" strokeWidth={12} filter="url(#perf-glow)" />
                              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#FFFFFF" strokeWidth={2.5} />
                            </>
                          ) : null}
                        </g>
                      );
                    })()
                  : null}
                {[-CW / 2, CW / 2].map((x) => {
                  const a = P({ x, y: 0, z: FRONT - 0.4 });
                  const b = P({ x, y: top - CH, z: FRONT - 0.4 });
                  return <line key={`edge${x}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#B9F3FF" strokeWidth={2} strokeOpacity={0.55 + 0.45 * speed} />;
                })}
                {/* light running up the rails on the ride */}
                {[0, 7, 14].map((d) => {
                  const y = ((frame - T.launch - d) / 12) * TOP;
                  if (y <= 0 || y > top - CH || frame > T.lock + 10) return null;
                  const y1 = Math.min(top - CH, y + 60);
                  return [-CW / 2, CW / 2].map((x) => {
                    const a = P({ x, y, z: FRONT - 0.5 });
                    const b = P({ x, y: y1, z: FRONT - 0.5 });
                    return (
                      <g key={`run${d}${x}`}>
                        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#7FE7FF" strokeWidth={8} strokeLinecap="round" filter="url(#perf-glow)" />
                        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" />
                      </g>
                    );
                  });
                })}
              </>
            ) : null}

            {/* the pulse along the floor that raises the usual posts */}
            {pulseOn > 0 ? (
              (() => {
                const a = P({ x: pulseX, y: 0.5, z: FRONT - 1 });
                const b = P({ x: pulseX + 170, y: 0.5, z: FRONT - 1 });
                return (
                  <g opacity={pulseOn}>
                    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#3D9BF9" strokeWidth={26} strokeLinecap="round" filter="url(#perf-glow)" />
                    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#7FE7FF" strokeWidth={6} strokeLinecap="round" />
                    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" />
                  </g>
                );
              })()
            ) : null}

            {/* the top line, run out from the tower on the lock */}
            {topLine > 0
              ? (() => {
                  const a = P({ x: -CW / 2 - 8, y: TOP, z: FRONT - 1 });
                  const b = P({ x: lerp(-CW / 2 - 8, ROW_L, topLine), y: TOP, z: FRONT - 1 });
                  return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={ms.grey} strokeWidth={2} strokeDasharray="7 9" strokeOpacity={0.8} />;
                })()
              : null}

            {/* the usual line across the posts' tops */}
            {usualLine > 0
              ? (() => {
                  const a = P({ x: ROW_L - 6, y: U, z: FRONT - 1 });
                  const b = P({ x: lerp(ROW_L - 6, RAIL_X, usualLine), y: U, z: FRONT - 1 });
                  return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={ms.ink2} strokeWidth={2.5} strokeLinecap="round" />;
                })()
              : null}

            {/* the rail: a notch for every usual height the light passes (longer every 5th and 10th), then the top */}
            {climbing ? (
              <>
                {(() => {
                  const a = P({ x: RAIL_X, y: U, z: FRONT - 1 });
                  const b = P({ x: RAIL_X, y: head, z: FRONT - 1 });
                  return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="url(#perf-rail)" strokeWidth={3} strokeLinecap="round" />;
                })()}
                {Array.from({ length: VIDEO.multiple }, (_, i) => i + 1)
                  .filter((k) => k * U <= head + 0.01)
                  .map((k) => {
                    const len = k % 10 === 0 ? 24 : k % 5 === 0 ? 16 : 9;
                    const a = P({ x: RAIL_X - len, y: k * U, z: FRONT - 1 });
                    const b = P({ x: RAIL_X, y: k * U, z: FRONT - 1 });
                    return <line key={`n${k}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={ms.logo.c} strokeWidth={k % 5 === 0 ? 2 : 1.4} strokeOpacity={0.85} />;
                  })}
                {frame >= T.slam
                  ? (() => {
                      const a = P({ x: RAIL_X - 26, y: TOP, z: FRONT - 1 });
                      const b = P({ x: -CW / 2 - 2, y: TOP, z: FRONT - 1 });
                      return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={ms.logo.c} strokeWidth={3} strokeLinecap="round" />;
                    })()
                  : null}
                {headLit > 0
                  ? (() => {
                      const h = P({ x: RAIL_X, y: head, z: FRONT - 1 });
                      return (
                        <g opacity={headLit}>
                          <circle cx={h.x} cy={h.y} r={16} fill="#56CCF2" filter="url(#perf-glow)" />
                          <circle cx={h.x} cy={h.y} r={6} fill="#FFFFFF" />
                        </g>
                      );
                    })()
                  : null}
              </>
            ) : null}
          </svg>

          {/* the card's reflection (while it stands on the floor) */}
          {reflO > 0.005 ? (
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: CARD_PX,
                height: CARD_PH,
                transformOrigin: '0 0',
                transform: reflM,
                opacity: reflO,
                WebkitMaskImage: 'linear-gradient(180deg, transparent 35%, #000 100%)',
                maskImage: 'linear-gradient(180deg, transparent 35%, #000 100%)',
              }}
            >
              <VideoCard v={VIDEO} width={CARD_PX} lit={lit} />
            </div>
          ) : null}

          {/* the video: the cover in Claude's row, then on the tower's crown */}
          <div style={{ position: 'absolute', left: 0, top: 0, width: CARD_PX, height: CARD_PH, transformOrigin: '0 0', transform: cardM }}>
            <VideoCard v={VIDEO} width={CARD_PX} lit={lit} />
            {/* light sweep removed: Mustafa on cut 3, "the amount of times you do the sweep … scanning all the time"; kept only where something is scanned or arrives */}
          </div>
        </div>

        {/* the video's views: in the reply's row, beside the card on the ride, docked under the top line */}
        <div
          style={{
            position: 'absolute',
            left: mix('x'),
            top: mix('y'),
            transform: `translate(${mix('tx').toFixed(2)}%, ${mix('ty').toFixed(2)}%) translateY(${(10 * (1 - rowViewsIn)).toFixed(2)}px)`,
            opacity: rowViewsIn,
            display: 'flex',
            alignItems: 'baseline',
            gap: 16,
            whiteSpace: 'nowrap',
          }}
        >
          <span style={figure(mix('size'))}>{full(VIDEO.views)}</span>
          <span style={word(52)}>views</span>
        </div>

        {/* the reply's second line, "usual": it leaves as the row lifts and comes back on his word */}
        {rowUsualIn * rowUsualOut > 0.01 ? (
          <div
            style={{
              position: 'absolute',
              left: ROW.x,
              top: ROW.usual,
              transform: `translateY(${(10 * (1 - rowUsualIn) + 26 * (1 - rowUsualOut)).toFixed(2)}px)`,
              opacity: rowUsualIn * rowUsualOut,
              display: 'flex',
              alignItems: 'baseline',
              gap: 16,
              whiteSpace: 'nowrap',
            }}
          >
            <span style={word(52)}>usual</span>
            <span style={figure(68)}>{full(VIDEO.usual)}</span>
            <span style={word(52)}>views</span>
          </div>
        ) : null}

        {/* the multiple: counting with the rail, slamming on "posts." */}
        {multOn > 0 ? (
          <div
            style={{
              position: 'absolute',
              left: leftX - 6,
              top: multY,
              transform: `translateY(-50%) scale(${multScale.toFixed(4)})`,
              transformOrigin: '0% 50%',
              opacity: multOn,
              whiteSpace: 'nowrap',
            }}
          >
            <span
              style={{
                display: 'inline-block',
                fontSize: 240,
                fontWeight: 700,
                letterSpacing: '-0.055em',
                lineHeight: 1,
                paddingRight: 14,
                backgroundImage: logoGradient,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {count}×
            </span>
          </div>
        ) : null}

        {/* "usual", over the posts */}
        {usualOn > 0 ? (
          <div
            style={{
              position: 'absolute',
              left: leftX,
              top: yUsual - 24,
              transform: `translateY(${(-100 + 30 * (1 - usualOn)).toFixed(2)}%)`,
              opacity: usualOn,
              display: 'flex',
              alignItems: 'baseline',
              gap: 16,
              whiteSpace: 'nowrap',
            }}
          >
            <span style={word(52)}>usual</span>
            <span style={figure(76)}>{full(VIDEO.usual)}</span>
            <span style={word(52)}>views</span>
          </div>
        ) : null}
      </div>
    </Panel>
  );
};

/* ------------------------------------------------------------------ sound timing */

/** One tick per frame at most as the usual posts rise (every other post, in the order the pulse reaches them). */
const barTicks = (T: Times) => {
  const fs = SHAPE.map((_, i) => Math.round(barAt(i, T) + 3)).filter((_, i) => i % 2 === 0);
  return [...new Set(fs)].sort((a, b) => a - b);
};

/** A tick each time the rail's light passes a notch, at most one a frame. */
const climbTicks = (T: Times) => {
  const out: number[] = [];
  for (let f = T.climb0; f <= T.slam; f++) if (countAt(f, T) > countAt(f - 1, T) || f === T.climb0) out.push(f);
  return out;
};

/** The last frame (≤ f) the count stepped up: the number pops a little each time. */
const lastTick = (f: number, T: Times) => {
  for (let g = f; g >= T.climb0; g--) if (countAt(g, T) > countAt(g - 1, T)) return g;
  return T.climb0;
};
