import React, { useId } from 'react';
import { INK, Machine, PAPER, type Pt, Stroke, arc, qbez, useInk } from '../../kit';

/**
 * THE MACHINE, FACING LEFT (toward the creator), with a body: the kit's Machine mirrored about its own
 * middle, tipped on its front tread (`lean`), squashed on the floor (`squash`), hopping (`lift`), its
 * lines shivering (`wobble`, a displacement on top of the boil its `hand` brings) and blinking (`blink`).
 *
 * `reach` is WORLD px (where the stamp's face goes) whatever the lean and squash: the arm is solved in
 * the machine's own frame. `holds` draws things that ride on the stamp's top (a spark, a phone) in that
 * frame, unmirrored, given the stamp face's position there.
 */
export type FriendProps = {
  x: number;
  hand: number;
  roll: number;
  reach: Pt;
  look: [number, number];
  smile?: number;
  /** the frame on ones (the lens's idea dot is light) */
  t: number;
  lean?: number;
  squash?: number;
  lift?: number;
  shiver?: Pt;
  wobble?: number;
  blink?: number;
  seed?: string;
  /**
   * The creator's hand spreading over it from its eye: inside a soft circle of radius `r` (machine
   * frame, centred on the iris) it is drawn at `hand` 1; outside, at the `hand` above. Omit (or r 0)
   * for one drawing.
   */
  ink?: number;
  /** a sputter: 0..1 progress of a little ruled grey puff rising off its antenna (scene 5 ends on it) */
  puff?: number;
  /** drawn over the lens's iris (centre given, machine frame), under the eyelid: the memory as its eye */
  eye?: (iris: Pt) => React.ReactNode;
  holds?: (stamp: Pt) => React.ReactNode;
};

/** Front tread end (the lean pivots on it), relative to the middle. */
const FRONT = -148;
/** the lens (machine frame, facing left), relative to its middle */
export const LENS: Pt = [-44, -186];
/** The iris centre in the machine's frame for a gaze (screen terms). */
export const irisOf = (x: number, look: [number, number]): Pt => [x + LENS[0] + look[0] * 6, LENS[1] + look[1] * 5];

/** The machine's frame → world: squash about its foot, tip about its front tread, lift and shiver. */
export const friendFrame = (p: { x: number; lean?: number; squash?: number; lift?: number; shiver?: Pt }) => {
  const sq = p.squash ?? 0;
  const sx = 1 + sq * 0.5;
  const sy = 1 - sq;
  const a = (-(p.lean ?? 0) * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const px = p.x + FRONT;
  const dx = (p.shiver?.[0] ?? 0);
  const dy = (p.shiver?.[1] ?? 0) - (p.lift ?? 0);
  const toWorld = (q: Pt): Pt => {
    const qx = p.x + (q[0] - p.x) * sx;
    const qy = q[1] * sy;
    const rx = qx - px;
    return [px + rx * c - qy * s + dx, rx * s + qy * c + dy];
  };
  const toLocal = (w: Pt): Pt => {
    const wx = w[0] - dx - px;
    const wy = w[1] - dy;
    const rx = wx * c + wy * s;
    const ry = -wx * s + wy * c;
    return [p.x + (rx + px - p.x) / sx, ry / sy];
  };
  const transform = `translate(${dx} ${dy}) rotate(${(a * 180) / Math.PI} ${px} 0) translate(${p.x} 0) scale(${sx} ${sy}) translate(${-p.x} 0)`;
  return { toWorld, toLocal, transform };
};

export const Friend: React.FC<FriendProps> = ({ x, hand, roll, reach, look, smile = 0, t, lean = 0, squash = 0, lift = 0, shiver, wobble = 0, blink = 0, seed = 'friend', ink = 0, puff = 0, eye, holds }) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const { boil } = useInk();
  const fr = friendFrame({ x, lean, squash, lift, shiver });
  const local = fr.toLocal(reach);
  // the drawing is mirrored about x: its reach and gaze are mirrored with it
  const mReach: Pt = [2 * x - local[0], local[1]];
  const mLook: [number, number] = [-look[0], look[1]];
  const iris = irisOf(x, look);
  const w = Math.max(0, Math.min(1, wobble));
  return (
    <g transform={fr.transform}>
      {w > 0.01 ? (
        <defs>
          <filter id={`wob${uid}`} x={x - 460} y={-520} width={920} height={640} filterUnits="userSpaceOnUse">
            <feTurbulence type="fractalNoise" baseFrequency="0.022 0.03" numOctaves={2} seed={boil % 97} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={w * 13} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      ) : null}
      <g filter={w > 0.01 ? `url(#wob${uid})` : undefined}>
        {ink > 0.5 ? (
          <>
            <defs>
              <radialGradient id={`inkIn${uid}`} cx={iris[0]} cy={iris[1]} r={ink} gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#fff" />
                <stop offset="0.78" stopColor="#fff" />
                <stop offset="1" stopColor="#000" />
              </radialGradient>
              <radialGradient id={`inkOut${uid}`} cx={iris[0]} cy={iris[1]} r={ink} gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#000" />
                <stop offset="0.78" stopColor="#000" />
                <stop offset="1" stopColor="#fff" />
              </radialGradient>
              <mask id={`mIn${uid}`} maskUnits="userSpaceOnUse" x={x - 700} y={-800} width={1400} height={1000}>
                <rect x={x - 700} y={-800} width={1400} height={1000} fill={`url(#inkIn${uid})`} />
              </mask>
              <mask id={`mOut${uid}`} maskUnits="userSpaceOnUse" x={x - 700} y={-800} width={1400} height={1000}>
                <rect x={x - 700} y={-800} width={1400} height={1000} fill={`url(#inkOut${uid})`} />
              </mask>
            </defs>
            <g mask={`url(#mOut${uid})`}>
              <g transform={`translate(${2 * x} 0) scale(-1 1)`}>
                <Machine x={x} y={0} hand={hand} roll={roll} reach={mReach} look={mLook} smile={smile} t={t} seed={seed} />
              </g>
            </g>
            <g mask={`url(#mIn${uid})`}>
              <g transform={`translate(${2 * x} 0) scale(-1 1)`}>
                <Machine x={x} y={0} hand={1} roll={roll} reach={mReach} look={mLook} smile={smile} t={t} seed={seed} />
              </g>
            </g>
          </>
        ) : (
          <g transform={`translate(${2 * x} 0) scale(-1 1)`}>
            <Machine x={x} y={0} hand={hand} roll={roll} reach={mReach} look={mLook} smile={smile} t={t} seed={seed} />
          </g>
        )}
        {eye ? eye(iris) : null}
        {blink > 0 ? <Eyelid c={iris} k={blink} hand={hand} seed={`${seed}:lid`} /> : null}
      </g>
      {puff > 0 && puff < 1 ? <Puff x={x + 70} y={-312} p={puff} /> : null}
      {holds ? holds(local) : null}
    </g>
  );
};

/** The machine's sputter: three ruled grey rings drifting up off its antenna ball and fading (p 0 → 1). */
const Puff: React.FC<{ x: number; y: number; p: number }> = ({ x, y, p }) => {
  const e = 1 - (1 - p) * (1 - p);
  return (
    <g opacity={1 - p * p}>
      {[0, 1, 2].map((i) => {
        const r = (5 + i * 3.5) * (0.6 + 0.6 * e);
        const c: Pt = [x + (i - 1) * 9 * e + 4 * i, y - 14 - (22 + i * 16) * e];
        return <Stroke key={i} pts={arc(c, r, r, -90, 360, 0, 16)} closed hand={0} w={INK.w * 0.7} seed={`puff${i}`} />;
      })}
    </g>
  );
};

/** A blink over the lens's iris: half shut (0.5), shut (1), or shut in a smile (2: an arch, like a laugh). */
const Eyelid: React.FC<{ c: Pt; k: number; hand: number; seed: string }> = ({ c, k, hand, seed }) => {
  const r = 34;
  if (k >= 2) {
    return (
      <g>
        <circle cx={c[0]} cy={c[1]} r={r} fill={PAPER.ground} />
        <Stroke pts={qbez([c[0] - 19, c[1] + 6], [c[0], c[1] - 14], [c[0] + 19, c[1] + 6], 12)} w={INK.w * 0.85} hand={hand} seed={`${seed}:j`} />
      </g>
    );
  }
  if (k >= 1) {
    return (
      <g>
        <circle cx={c[0]} cy={c[1]} r={r} fill={PAPER.ground} />
        <Stroke pts={qbez([c[0] - 18, c[1] + 2], [c[0], c[1] + 12], [c[0] + 18, c[1] + 2], 12)} w={INK.w * 0.8} hand={hand} seed={`${seed}:a`} />
      </g>
    );
  }
  const top = arc(c, r, r, 180, 180, 0, 20);
  return (
    <g>
      <path d={'M' + top.map((p) => `${p[0]} ${p[1]}`).join('L') + 'Z'} fill={PAPER.ground} />
      <Stroke pts={[[c[0] - r + 3, c[1]], [c[0] + r - 3, c[1]]]} w={INK.w * 0.75} hand={hand} seed={`${seed}:h`} />
    </g>
  );
};
