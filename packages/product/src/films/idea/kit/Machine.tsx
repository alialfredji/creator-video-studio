import React from 'react';
import { PAPER, RULER, INK, mixHex } from './palette';
import { type Pt, arc, lerp, place, qbez } from './geom';
import { Doodle, Hatch, Stroke } from './Ink';
import { IdeaDot } from './Idea';
import { ik2 } from './rig';

/**
 * THE MACHINE: drawn with a ruler. A boxy body on treads, one round lens, an arm with a stamp, a
 * scanner. Technical-drawing grey (#8e8e93): perfectly still lines, construction lines overshooting the
 * corners, centre marks on every circle, a light 45° hatch, a dimension line under it.
 *
 * `hand` 0 → 1 is its transformation (scene 6): the same lines take the creator's pen (ink, boil,
 * pressure), corners soften, the overshoots and hatch withdraw, and the lens's iris becomes a blue idea
 * dot. It looks finished at every value; scrub it.
 *
 *   <Machine x={900} y={0} hand={0} roll={x - x0} reach={[1100, -40]} scan={{ x0: 980, x1: 1180, y: -160, on: 1 }} t={frame} />
 *
 * Origin (x, y): the floor under the middle of its treads. About 380 px tall at scale 1, facing right.
 */
export type MachineProps = {
  x: number;
  y: number;
  scale?: number;
  /** 0 ruler and pencil … 1 the creator's hand */
  hand?: number;
  /** distance travelled (px): turns the wheels and runs the tread lugs */
  roll?: number;
  /** arm angles [upper, fore] in the rig convention (from down, + toward screen right) */
  arm?: [number, number];
  /** or: where the stamp's face should be, WORLD px (the arm solves itself) */
  reach?: Pt;
  /** 0..1 the stamp squashing on impact */
  thump?: number;
  /** a scan line across a target, WORLD px: from the lens to the line x0..x1 at height y */
  scan?: { x0: number; x1: number; y: number; on?: number };
  /** the lens looking (-1..1 each axis) */
  look?: [number, number];
  /** a small smile under the lens, 0..1 (once it is a friend) */
  smile?: number;
  /** 0..1 drawn on */
  draw?: number;
  t?: number;
  seed?: string;
};

const BODY = { x0: -128, x1: 128, y0: -258, y1: -84 };
const LENS: Pt = [44, -186];
const SHOULDER: Pt = [128, -212];
const ARM = { upper: 92, fore: 84 };

/** One side of a box as a ruler line (overshooting its corners) or a pen line (meeting round corners). */
const side = (a: Pt, b: Pt, ext: number, bowPx: number): Pt[] => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L;
  const uy = dy / L;
  const a2: Pt = [a[0] - ux * ext, a[1] - uy * ext];
  const b2: Pt = [b[0] + ux * ext, b[1] + uy * ext];
  if (Math.abs(bowPx) < 0.05) return [a2, b2];
  const mid: Pt = [(a[0] + b[0]) / 2 + uy * bowPx, (a[1] + b[1]) / 2 - ux * bowPx];
  return qbez(a2, mid, b2, 14);
};

/** A box as four sides plus round corners that grow with `hand`. */
const box = (x0: number, y0: number, x1: number, y1: number, hand: number, r1 = 26): Pt[][] => {
  const r = lerp(0, r1, hand);
  const ext = lerp(Math.min(16, 0.22 * Math.min(Math.abs(x1 - x0), Math.abs(y1 - y0)) + 3), 0, Math.min(1, hand * 1.6));
  const bow = lerp(0, 4, hand);
  const out: Pt[][] = [];
  out.push(side([x0 + r, y0], [x1 - r, y0], ext, bow));
  out.push(side([x1, y0 + r], [x1, y1 - r], ext, bow));
  out.push(side([x1 - r, y1], [x0 + r, y1], ext, bow));
  out.push(side([x0, y1 - r], [x0, y0 + r], ext, bow));
  if (r > 0.5) {
    out.push(arc([x1 - r, y0 + r], r, r, -90, 90, 0, 8));
    out.push(arc([x1 - r, y1 - r], r, r, 0, 90, 0, 8));
    out.push(arc([x0 + r, y1 - r], r, r, 90, 90, 0, 8));
    out.push(arc([x0 + r, y0 + r], r, r, 180, 90, 0, 8));
  }
  return out;
};

/** A circle's centre mark: the draughtsman's crosshair, overshooting the circle. */
const centreMark = (c: Pt, r: number): Pt[][] => [
  [
    [c[0] - r - 9, c[1]],
    [c[0] + r + 9, c[1]],
  ],
  [
    [c[0], c[1] - r - 9],
    [c[0], c[1] + r + 9],
  ],
];

export const Machine: React.FC<MachineProps> = ({
  x,
  y,
  scale = 1,
  hand = 0,
  roll = 0,
  arm,
  reach,
  thump = 0,
  scan,
  look = [0, 0],
  smile = 0,
  draw = 1,
  t = 0,
  seed = 'machine',
}) => {
  const h = Math.max(0, Math.min(1, hand));
  const ruler = 1 - h;
  const W = (pts: Pt[]) => place(pts, [x, y], 0, scale);
  const w = INK.w * 0.92;
  const thin = INK.w * 0.5;
  const sk = { hand: h, w, seed };
  const hatchCol = mixHex(RULER.hatch, INK.color, h);

  // body
  const bodySides = box(BODY.x0, BODY.y0, BODY.x1, BODY.y1, h, 30).map(W);
  const bodyFill = W([
    [BODY.x0, BODY.y0],
    [BODY.x1, BODY.y0],
    [BODY.x1, BODY.y1],
    [BODY.x0, BODY.y1],
  ]);
  // treads: a stadium, four wheels, lugs that run with `roll`
  const tread = W([...arc([-112, -36], 36, 36, 90, 180, 0, 20), ...arc([112, -36], 36, 36, -90, 180, 0, 20), [-112, 0]]);
  const wheels: Pt[] = [-105, -35, 35, 105].map((wx) => [wx, -36] as Pt);
  const spin = (roll / 22) * (180 / Math.PI);
  const lugs: Pt[][] = [];
  const per = 2 * 224 + 2 * Math.PI * 36;
  for (let k = 0; k < 22; k++) {
    let s = (((k * per) / 22 - roll) % per + per) % per;
    let p: Pt;
    let n: Pt;
    if (s < 224) {
      p = [-112 + s, 0];
      n = [0, -1];
    } else if ((s -= 224) < Math.PI * 36) {
      const a = Math.PI / 2 - s / 36;
      p = [112 + Math.cos(a) * 36, -36 + Math.sin(a) * 36];
      n = [-Math.cos(a), -Math.sin(a)];
    } else if ((s -= Math.PI * 36) < 224) {
      p = [112 - s, -72];
      n = [0, 1];
    } else {
      s -= 224;
      const a = -Math.PI / 2 - s / 36;
      p = [-112 + Math.cos(a) * 36, -36 + Math.sin(a) * 36];
      n = [-Math.cos(a), -Math.sin(a)];
    }
    lugs.push(W([p, [p[0] + n[0] * 8, p[1] + n[1] * 8]]));
  }

  // arm: angles, or IK to put the stamp face at `reach`
  let a = arm ?? [128, -64];
  if (reach) {
    const local: Pt = [(reach[0] - x) / scale, (reach[1] - y) / scale];
    const wrist: Pt = [local[0], local[1] - 62];
    a = ik2(SHOULDER, wrist, ARM.upper, ARM.fore, -1);
  }
  const dir = (deg: number): Pt => [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
  const u1 = dir(a[0]);
  const u2 = dir(a[0] + a[1]);
  const elbow: Pt = [SHOULDER[0] + u1[0] * ARM.upper, SHOULDER[1] + u1[1] * ARM.upper];
  const wrist: Pt = [elbow[0] + u2[0] * ARM.fore, elbow[1] + u2[1] * ARM.fore];
  const sq = Math.max(0, Math.min(1, thump));
  const sw = 92 * (1 + sq * 0.12);
  const shh = 34 * (1 - sq * 0.3);
  const stampTop = wrist[1] + 28;
  const handle = box(wrist[0] - 9, wrist[1], wrist[0] + 9, stampTop, h, 6).map(W);
  const block = box(wrist[0] - sw / 2, stampTop, wrist[0] + sw / 2, stampTop + shh, h, 10).map(W);
  const armLine = (p: Pt, q: Pt, o: number): Pt[][] => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = (-(q[1] - p[1]) / L) * o;
    const ny = ((q[0] - p[0]) / L) * o;
    return [
      W([
        [p[0] + nx, p[1] + ny],
        [q[0] + nx, q[1] + ny],
      ]),
      W([
        [p[0] - nx, p[1] - ny],
        [q[0] - nx, q[1] - ny],
      ]),
    ];
  };

  const lens = W([LENS])[0];
  const lx = look[0] * 6 * scale;
  const ly = look[1] * 5 * scale;
  const iris: Pt = [lens[0] + lx, lens[1] + ly];
  const blue = Math.max(0, Math.min(1, (h - 0.45) / 0.4));
  const vent: Pt[][] = [0, 1, 2, 3].map((i) => W([[-104, -152 + i * 15], [-46, -152 + i * 15]]));
  const bolts: Pt[] = (
    [
      [BODY.x0 + 16, BODY.y0 + 16],
      [BODY.x1 - 16, BODY.y0 + 16],
      [BODY.x0 + 16, BODY.y1 - 16],
      [BODY.x1 - 16, BODY.y1 - 16],
    ] as Pt[]
  ).map((p) => W([p])[0]);
  const seam = W([
    [BODY.x0 + 6, -110],
    [BODY.x1 - 6, -110],
  ]);
  const antenna = W([
    [-70, BODY.y0],
    [-70, BODY.y0 - 46],
  ]);
  const antBall = W([[-70, BODY.y0 - 54]])[0];

  const reveal = (k: number) => Math.max(0, Math.min(1, (draw - k) / 0.25));
  return (
    <g>
      {/* scanner beam (under the body) */}
      {scan && (scan.on ?? 1) > 0 ? (
        <g opacity={scan.on ?? 1}>
          <path d={`M${iris[0]} ${iris[1]}L${scan.x0} ${scan.y}L${scan.x1} ${scan.y}Z`} fill={mixHex(RULER.color, INK.color, h)} opacity={0.07} />
          <Stroke pts={[iris, [scan.x0, scan.y]]} w={thin * 0.8} hand={h} seed={`${seed}:b0`} />
          <Stroke pts={[iris, [scan.x1, scan.y]]} w={thin * 0.8} hand={h} seed={`${seed}:b1`} />
          <Stroke pts={[[scan.x0 - 6, scan.y], [scan.x1 + 6, scan.y]]} w={w * 0.75} hand={h} seed={`${seed}:sl`} taper={[1, 1]} />
        </g>
      ) : null}

      {/* the treads */}
      <g opacity={reveal(0)}>
        <Stroke pts={tread} {...sk} closed fill={PAPER.ground} draw={Math.min(1, draw * 3)} seed={`${seed}:tr`} />
        {wheels.map((c, i) => {
          const wc = W([c])[0];
          const rr = 21 * scale;
          const sp = place(
            [
              [-rr * 0.8, 0],
              [rr * 0.8, 0],
            ],
            wc,
            spin + i * 30,
          );
          return (
            <g key={i}>
              <Stroke pts={arc(wc, rr, rr, -90, 360, 0, 28)} {...sk} closed fill={PAPER.ground} seed={`${seed}:w${i}`} />
              <Stroke pts={sp} hand={h} w={thin} seed={`${seed}:sp${i}`} />
              <Stroke pts={arc(wc, 5 * scale, 5 * scale, 0, 360, 0, 10)} hand={h} w={thin} closed seed={`${seed}:hub${i}`} />
            </g>
          );
        })}
        {lugs.map((l, i) => (
          <Stroke key={i} pts={l} hand={h} w={thin} seed={`${seed}:lug${i}`} />
        ))}
      </g>

      {/* the body */}
      <g opacity={reveal(0.15)}>
        <path d={'M' + bodyFill.map((p) => `${p[0]} ${p[1]}`).join('L') + 'Z'} fill={PAPER.ground} />
        {ruler > 0.02 ? <Hatch shape={bodyFill} angle={-45} gap={17 * scale} w={INK.w * 0.32} hand={0} rulerColor={hatchCol} opacity={0.75 * ruler} seed={`${seed}:hatch`} /> : null}
        <Doodle paths={bodySides} {...sk} draw={Math.min(1, (draw - 0.15) * 2.2)} seed={`${seed}:body`} />
        <Doodle paths={vent} hand={h} w={thin} seed={`${seed}:vent`} />
        <Stroke pts={seam} hand={h} w={thin} seed={`${seed}:seam`} />
        {bolts.map((b, i) => (
          <Stroke key={i} pts={arc(b, 4.5 * scale, 4.5 * scale, 0, 360, 0, 10)} hand={h} w={thin * 0.9} closed seed={`${seed}:bolt${i}`} />
        ))}
        <Stroke pts={antenna} {...sk} seed={`${seed}:ant`} />
        <Stroke pts={arc(antBall, 8 * scale, 8 * scale, -90, 360, 0, 14)} {...sk} closed fill={PAPER.ground} seed={`${seed}:antb`} />
      </g>

      {/* the lens: rings, a glint, and (as it learns the hand) a blue idea for an iris */}
      <g opacity={reveal(0.4)}>
        <Stroke pts={arc(lens, 48 * scale, 48 * scale, -90, 360, 0, 40)} {...sk} closed fill={PAPER.ground} seed={`${seed}:l0`} />
        <Stroke pts={arc(lens, 35 * scale, 35 * scale, -90, 360, 0, 32)} hand={h} w={thin} closed seed={`${seed}:l1`} opacity={1 - blue} />
        <Stroke pts={arc(iris, 16 * scale, 16 * scale, -90, 360, 0, 20)} hand={h} w={w * 0.8} closed seed={`${seed}:l2`} opacity={1 - blue} />
        <Stroke pts={arc([iris[0] - 7 * scale, iris[1] - 7 * scale], 3 * scale, 3 * scale, 0, 360, 0, 8)} hand={h} w={thin} closed seed={`${seed}:gl`} opacity={1 - blue} />
        {blue > 0 ? <IdeaDot x={iris[0]} y={iris[1]} r={19 * scale * (0.6 + 0.4 * blue)} t={t} glow={blue} opacity={blue} ping={false} bob={0} /> : null}
        {ruler > 0.02 ? <Doodle paths={centreMark(lens, 48 * scale)} hand={0} w={INK.w * 0.28} opacity={ruler} seed={`${seed}:cm`} /> : null}
        {smile > 0.01 ? <Stroke pts={qbez([lens[0] - 18 * scale, lens[1] + 62 * scale], [lens[0], lens[1] + 73 * scale], [lens[0] + 18 * scale, lens[1] + 62 * scale], 12)} hand={h} w={w * 0.7} draw={smile} seed={`${seed}:smile`} /> : null}
      </g>

      {/* the arm and its stamp */}
      <g opacity={reveal(0.6)}>
        {[...armLine(SHOULDER, elbow, 8), ...armLine(elbow, wrist, 7)].map((l, i) => (
          <Stroke key={i} pts={l} hand={h} w={w * 0.8} seed={`${seed}:arm${i}`} />
        ))}
        {[SHOULDER, elbow].map((c, i) => {
          const wc = W([c])[0];
          return <Stroke key={i} pts={arc(wc, (i ? 11 : 14) * scale, (i ? 11 : 14) * scale, -90, 360, 0, 18)} {...sk} closed fill={PAPER.ground} seed={`${seed}:j${i}`} />;
        })}
        <path
          d={(() => {
            const q = W([
              [wrist[0] - sw / 2, stampTop],
              [wrist[0] + sw / 2, stampTop],
              [wrist[0] + sw / 2, stampTop + shh],
              [wrist[0] - sw / 2, stampTop + shh],
            ]);
            return 'M' + q.map((p) => `${p[0]} ${p[1]}`).join('L') + 'Z';
          })()}
          fill={PAPER.ground}
        />
        <Doodle paths={handle} {...sk} seed={`${seed}:hdl`} />
        <Doodle paths={block} {...sk} seed={`${seed}:blk`} />
        {ruler > 0.02 ? (
          <Hatch
            shape={W([
              [wrist[0] - sw / 2, stampTop + shh * 0.62],
              [wrist[0] + sw / 2, stampTop + shh * 0.62],
              [wrist[0] + sw / 2, stampTop + shh],
              [wrist[0] - sw / 2, stampTop + shh],
            ])}
            angle={-45}
            gap={8 * scale}
            w={INK.w * 0.3}
            hand={0}
            rulerColor={hatchCol}
            opacity={ruler}
            seed={`${seed}:sh`}
          />
        ) : null}
      </g>

      {/* the draughtsman's dimension line under it (ruler only) */}
      {ruler > 0.02 ? (
        <g opacity={ruler * reveal(0.8)}>
          <Doodle
            paths={[
              W([
                [-150, 26],
                [150, 26],
              ]),
              W([
                [-150, 16],
                [-150, 36],
              ]),
              W([
                [150, 16],
                [150, 36],
              ]),
              W([
                [-136, 20],
                [-150, 26],
                [-136, 32],
              ]),
              W([
                [136, 20],
                [150, 26],
                [136, 32],
              ]),
            ]}
            hand={0}
            w={INK.w * 0.3}
            seed={`${seed}:dim`}
          />
        </g>
      ) : null}
    </g>
  );
};

/** Where the machine's stamp face is (world px) for arm angles, and where its lens is. */
export const machinePoints = (x: number, y: number, scale = 1, arm: [number, number] = [128, -64]) => {
  const dir = (deg: number): Pt => [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
  const u1 = dir(arm[0]);
  const u2 = dir(arm[0] + arm[1]);
  const elbow: Pt = [SHOULDER[0] + u1[0] * ARM.upper, SHOULDER[1] + u1[1] * ARM.upper];
  const wrist: Pt = [elbow[0] + u2[0] * ARM.fore, elbow[1] + u2[1] * ARM.fore];
  const w = (p: Pt): Pt => [x + p[0] * scale, y + p[1] * scale];
  return { lens: w(LENS), stamp: w([wrist[0], wrist[1] + 62]), shoulder: w(SHOULDER), top: w([0, BODY.y0]) };
};
