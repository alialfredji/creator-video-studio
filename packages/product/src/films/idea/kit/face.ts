import { type Pt, arc, lerp, qbez } from './geom';
import { type EaseFn, type EaseName, EASE, easeOf } from './time';

/**
 * EXPRESSIONS: the comedy lives here. A face is a handful of numbers, so expressions blend (a squint
 * melting into a frown) and a blink can ride on top of anything.
 */
export type Expr = {
  /** eye openness: 1 round dot … 0 shut */
  eyes: number;
  /** shut-eye curve: +1 ^ (laughing), -1 ‿ (content), 0 a flat line */
  arc: number;
  /** eye-dot size (surprise ~1.5) */
  size: number;
  /** brows drawn: 0 none … 1 */
  brow: number;
  /** brow height: -1 low (cross) … 1 high (surprised) */
  browY: number;
  /** brow slant: + inner ends up (worried) … - inner ends down (angry, determined) */
  browTilt: number;
  /** one brow up: + the back brow, - the front brow (thinking) */
  browAsym: number;
  /** mouth curve: -1 frown … 1 smile */
  smile: number;
  /** mouth open: 0 a line … 1 wide */
  open: number;
  /** mouth width multiplier */
  mouthW: number;
  /** a wobbly mouth: 0 … 1 (frustrated, gritting) */
  wave: number;
  /** mouth pushed to one side, -1 back … 1 toward the face */
  mouthX: number;
  /** "!" over the head, 0 … 1 */
  bang: number;
  /** a sweat drop, 0 … 1 */
  sweat: number;
};

const neutral: Expr = { eyes: 1, arc: 0, size: 1, brow: 0, browY: 0, browTilt: 0, browAsym: 0, smile: 0.12, open: 0, mouthW: 1, wave: 0, mouthX: 0, bang: 0, sweat: 0 };

/** The expression set. Blend with `exprTrack`, or spread one and change a field. */
export const EXPR = {
  neutral,
  /** squinting up at an idea that isn't there yet: one brow up, mouth pushed aside */
  think: { ...neutral, eyes: 0.32, brow: 1, browY: -0.1, browTilt: -0.2, browAsym: 1, smile: -0.05, mouthW: 0.62, mouthX: 0.7 } as Expr,
  /** brows down hard, mouth a scribble */
  frustrated: { ...neutral, eyes: 0.72, brow: 1, browY: -0.75, browTilt: -1, smile: -0.45, mouthW: 1.25, wave: 1, sweat: 0 } as Expr,
  /** wide eyes, brows up, mouth an "o", and a "!" */
  surprised: { ...neutral, eyes: 1, size: 1.45, brow: 1, browY: 1, browTilt: 0.25, smile: 0, open: 0.85, mouthW: 0.72, bang: 1 } as Expr,
  /** laughing eyes, a big open smile */
  joy: { ...neutral, eyes: 0, arc: 1, brow: 0.7, browY: 0.55, browTilt: 0.2, smile: 1, open: 0.85, mouthW: 1.35 } as Expr,
  /** set brows, a flat pressed mouth */
  determined: { ...neutral, eyes: 0.78, brow: 1, browY: -0.4, browTilt: -0.75, smile: -0.12, mouthW: 0.85, mouthX: -0.25 } as Expr,
  /** heavy lids, nothing going on (lying staring up, bored) */
  blank: { ...neutral, eyes: 0.6, smile: 0, mouthW: 0.55, brow: 0 } as Expr,
  /** content, eyes shut in a smile */
  content: { ...neutral, eyes: 0, arc: -1, smile: 0.7, mouthW: 1.1 } as Expr,
  /** puffing, mouth open, a sweat drop: tired */
  tired: { ...neutral, eyes: 0.55, brow: 1, browY: -0.1, browTilt: 0.7, smile: -0.2, open: 0.35, mouthW: 0.8, sweat: 1 } as Expr,
  /** wide, gleeful grin, eyes open: mischief, an idea forming */
  grin: { ...neutral, eyes: 0.9, brow: 1, browY: 0.3, browTilt: -0.3, smile: 1, open: 0.35, mouthW: 1.35 } as Expr,
} satisfies Record<string, Expr>;
export type ExprName = keyof typeof EXPR;

export const blendExpr = (a: Expr, b: Expr, u: number): Expr => {
  const out = {} as Expr;
  for (const k of Object.keys(a) as Array<keyof Expr>) out[k] = lerp(a[k], b[k], u);
  return out;
};

export type ExprLike = Expr | ExprName;
const resolve = (e: ExprLike): Expr => (typeof e === 'string' ? EXPR[e] : e);

/** Eye closure 0..1 from a list of blink frames (each blink: 2 frames shut, a half-open drawing either side). */
export const blinkAt = (t: number, at: number[]): number => {
  let c = 0;
  for (const b of at) {
    const d = t - b;
    if (d >= 0 && d < 2) c = Math.max(c, 1);
    else if ((d >= -2 && d < 0) || (d >= 2 && d < 4)) c = Math.max(c, 0.55);
  }
  return c;
};

/**
 * An expression over time: exprTrack([[0, 'neutral'], [12, 'think', 'snap']], [40, 66]). Keys like
 * poseTrack's (default ease: a quick 'snap', faces change fast); the second list is blink frames.
 */
export const exprTrack = (keys: Array<[number, ExprLike, (EaseFn | EaseName)?]>, blinks: number[] = []) => (t: number): Expr => {
  let e: Expr;
  if (t <= keys[0][0]) e = resolve(keys[0][1]);
  else {
    e = resolve(keys[keys.length - 1][1]);
    for (let i = 1; i < keys.length; i++) {
      if (t < keys[i][0]) {
        const u = easeOf(keys[i][2], EASE.snap)((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
        e = blendExpr(resolve(keys[i - 1][1]), resolve(keys[i][1]), u);
        break;
      }
    }
  }
  const shut = blinkAt(t, blinks);
  return shut > 0 ? { ...e, eyes: e.eyes * (1 - shut) } : e;
};

/* ------------------------------------------------------------- drawing */

/** One face mark in head-local px (head centre at 0,0, the head's up is -y, radius `r`). */
export type FaceMark = { kind: 'line'; pts: Pt[]; w: number; draw?: number } | { kind: 'blob'; pts: Pt[] };

/**
 * The face as marks, for a head of radius `r` facing `face` (-1..1), gazing `look`. Sizes are in
 * head-local px; the caller places, rotates and squashes them with the head.
 */
export const faceMarks = (e: Expr, face: number, look: [number, number], r: number, lineW: number): FaceMark[] => {
  const k = r / 41;
  const out: FaceMark[] = [];
  const fx = face * 15 * k;
  const sep = 23 * k * (1 - 0.28 * Math.abs(face));
  const gx = look[0] * 3.4 * k;
  const gy = look[1] * 2.8 * k;
  const ey = 1 * k + gy;
  const eyeR = 5.3 * (k >= 0.75 ? k : 0.75 * Math.pow(k / 0.75, 0.6)) * e.size;
  const eyesX = [fx - sep / 2 + gx, fx + sep / 2 + gx];
  // eyes
  for (const ex of eyesX) {
    const o = e.eyes;
    if (o > 0.24) {
      out.push({ kind: 'blob', pts: arc([ex, ey], eyeR, eyeR * Math.min(1, 0.18 + o * 0.86), 0, 360, 0, 18) });
    } else {
      const w = 7 * k * Math.max(1, e.size * 0.9);
      const lift = e.arc * 4.2 * k;
      out.push({ kind: 'line', pts: qbez([ex - w, ey + lift * 0.4], [ex, ey - lift * 1.3], [ex + w, ey + lift * 0.4], 10), w: lineW * 0.92 });
    }
  }
  // brows
  if (e.brow > 0.03) {
    const back = face >= 0 ? 0 : 1;
    eyesX.forEach((ex, i) => {
      const innerSide = i === 0 ? 1 : -1; // the inner end points toward the other eye
      const asym = (i === back ? e.browAsym : -e.browAsym * 0.3) * 2.8 * k;
      const by = ey - (10.5 + e.browY * 4) * k - asym;
      const half = 6.6 * k;
      const tilt = e.browTilt * 3.2 * k;
      const innerPt: Pt = [ex + innerSide * half, by - tilt];
      const outerPt: Pt = [ex - innerSide * half, by + tilt * 0.4];
      out.push({ kind: 'line', pts: [outerPt, innerPt], w: lineW * 0.9, draw: Math.min(1, e.brow) });
    });
  }
  // mouth: a smile bows down in the middle, a frown up
  const mx = fx * 1.12 + e.mouthX * 5 * k;
  const my = 19 * k;
  const mw = 18 * k * e.mouthW * (1 - 0.18 * Math.abs(face));
  const corner = my - e.smile * 3.4 * k;
  if (e.open > 0.1) {
    const top = qbez([mx - mw / 2, corner], [mx, my + e.smile * 1.6 * k - e.open * 2.2 * k], [mx + mw / 2, corner], 10);
    const bottom = qbez([mx + mw / 2, corner], [mx, my + e.smile * 7.5 * k + e.open * 12 * k], [mx - mw / 2, corner], 12);
    const shape = [...top, ...bottom.slice(1)];
    out.push({ kind: 'blob', pts: shape });
    out.push({ kind: 'line', pts: [...shape, shape[1]], w: lineW * 0.85 });
  } else {
    const n = 14;
    const pts: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const bowY = e.smile * 6.2 * k * (1 - 4 * (u - 0.5) * (u - 0.5));
      pts.push([mx - mw / 2 + mw * u, corner + bowY + e.wave * 3.1 * k * Math.sin(u * Math.PI * 4)]);
    }
    out.push({ kind: 'line', pts, w: lineW });
  }
  return out;
};
