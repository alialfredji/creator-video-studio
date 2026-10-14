import React, { useId } from 'react';
import { INK, PAPER, RULER, mixHex } from './palette';
import { type Pt, arc, dist, fillet, lerpPt, qbez } from './geom';
import { Stroke } from './Ink';
import {
  type Build,
  type Pose,
  type PoseLike,
  CREATOR_BUILD,
  blendPose,
  jointsOf,
  resolvePose,
  settleOf,
} from './rig';
import { type Expr, type ExprLike, EXPR, faceMarks } from './face';

/**
 * THE CREATOR: the film's hero, a stick figure about 300 px tall in a backwards cap.
 *
 *   const body = poseTrack([[0, 'stand'], [8, 'sit', 'over'], [14, 'sitThink']]);
 *   const face = exprTrack([[0, 'neutral'], [14, 'think']], [40]);
 *   const t = twos(frame);                       // the drawing runs on twos
 *   <Creator x={0} y={0} pose={body(t)} expr={face(t)} track={body} t={t} />
 *
 * - `x, y` is the point on the page the figure stands on: with a planted pose (plant 1) its lowest point
 *   rests there, so move `y` along an arc for a jump and put `y` on top of a pile to stand on it.
 * - `track` + `t` draw Disney "multiples" on fast moves: ghost limbs and a speed arc behind any hand or
 *   foot that moved more than 36 px since the last drawing. Pass the same track you posed from.
 * - `draw` 0..1 draws the figure on in pen order: back toe → legs → torso → arms → hands → head → cap →
 *   face. `lead` adds a line before it (ink flowing out of something into the back toe).
 * - The head is opaque paper. An arm whose hand is above the head's middle passes BEHIND it, so raised
 *   arms read beside the head; keep a catch or a hold up and forward, not straight overhead (a stick
 *   figure's arms barely reach the top of its big head).
 * - The cap hops up off the head with surprise (expr.bang) and raised brows.
 * - Line weight is `weight` (INK.w) at any `scale`: one pen draws big and small figures.
 * - `creatorJoints()` gives the placed joints in world px (hands, head, crown, chin, feet) for props:
 *   a held phone, the caught idea, a thought cloud's bubbles.
 */
export type CreatorProps = {
  x: number;
  y: number;
  scale?: number;
  pose: PoseLike;
  expr?: ExprLike;
  /** alias of `expr` */
  expression?: ExprLike;
  t?: number;
  track?: (t: number) => Pose;
  smear?: boolean;
  draw?: number;
  /** 1 hand-drawn (default) … 0 ruler */
  hand?: number;
  weight?: number;
  seed?: string;
  cap?: boolean;
  /** world y of the floor for the contact shadow (default `y`); false hides it */
  shadow?: number | false;
  build?: Build;
  opacity?: number;
  /**
   * A lead-in line (world px) the pen draws BEFORE the figure, ending where the figure starts (its back
   * toe): ink flowing out of something into the drawing. Its tail follows the pen `leadTail` px behind
   * (default 140), so it travels into the figure and is gone once the legs are drawn.
   */
  lead?: Pt[];
  leadTail?: number;
};

/** One line (or filled blob) of the creator, in world px. */
export type CreatorPart = {
  name: string;
  pts: Pt[];
  w: number;
  closed?: boolean;
  /** fill the loop with ink (a cap) or 'paper' (the opaque head) once it is drawn */
  fill?: boolean | 'paper';
  blob?: boolean;
  taper?: [number, number];
  /** render order (pen order is the list order): higher draws on top */
  z: number;
};

/** World-px joints of a placed, posed creator (after plant and squash). */
export const creatorJoints = (pose: PoseLike, at: { x: number; y: number; scale?: number; t?: number; weight?: number; build?: Build }) => {
  const p = resolvePose(pose, at.t ?? 0);
  const b = at.build ?? CREATOR_BUILD;
  const s = at.scale ?? 1;
  const j = jointsOf(p, b);
  const { map, sx, sy } = settleOf(p, j, b, (at.weight ?? INK.w) / 2 / s);
  const W = (q: Pt): Pt => {
    const m = map(q);
    return [at.x + m[0] * s, at.y + m[1] * s];
  };
  return {
    hip: W(j.hip),
    neck: W(j.neck),
    shoulder: W(j.shoulder),
    head: W(j.head),
    headR: [b.headR * sx * s, b.headR * sy * s] as [number, number],
    /** the top of the head (where a "!" or a thought starts) */
    crown: W(headLocal(j, [0, -b.headR])),
    chin: W(headLocal(j, [p.face * 13, b.headR * 0.9])),
    handF: W(j.handF),
    handB: W(j.handB),
    wristF: W(j.wristF),
    wristB: W(j.wristB),
    elbowF: W(j.elbowF),
    elbowB: W(j.elbowB),
    kneeF: W(j.kneeF),
    kneeB: W(j.kneeB),
    footF: W(j.ankleF),
    footB: W(j.ankleB),
    toeF: W(j.toeF),
    toeB: W(j.toeB),
  };
};

/** A point in the head's own frame (centre 0,0, up -y) → rig px. */
const headLocal = (j: ReturnType<typeof jointsOf>, q: Pt): Pt => {
  const a = (j.headAng * Math.PI) / 180;
  return [j.head[0] + q[0] * Math.cos(a) - q[1] * Math.sin(a), j.head[1] + q[0] * Math.sin(a) + q[1] * Math.cos(a)];
};

/**
 * The creator as an ordered list of world-px parts (pen order). Exposed so a scene can draw the figure
 * its own way (a custom draw-on, a part dissolving), but most scenes just use <Creator>.
 */
export const creatorParts = (
  pose: Pose,
  expr: Expr,
  at: {
    x: number;
    y: number;
    scale?: number;
    weight?: number;
    build?: Build;
    cap?: boolean;
    /** 0 none, 1 a tuft, 2 a bun, 3 a ponytail, 4 curls (the audience's variety) */
    hair?: number;
    /** false: seen from behind (no face) */
    showFace?: boolean;
  },
): CreatorPart[] => {
  const b = at.build ?? CREATOR_BUILD;
  const s = at.scale ?? 1;
  const w = at.weight ?? INK.w;
  const j = jointsOf(pose, b);
  const { map } = settleOf(pose, j, b, w / 2 / s);
  const W = (q: Pt): Pt => {
    const m = map(q);
    return [at.x + m[0] * s, at.y + m[1] * s];
  };
  const L = (pts: Pt[]) => pts.map(W);
  const H = (q: Pt) => W(headLocal(j, q));
  const parts: CreatorPart[] = [];
  const knee = 10;
  // An arm whose hand is above the head's middle passes BEHIND the (opaque) head; one below it (a hand
  // on the chin, on a hip) is drawn in front.
  const behind = (hand: Pt) => {
    const a = (-j.headAng * Math.PI) / 180;
    const dx = hand[0] - j.head[0];
    const dy = hand[1] - j.head[1];
    return dx * Math.sin(a) + dy * Math.cos(a) < b.headR * 0.3;
  };
  const zB = behind(j.handB) ? 2 : 7;
  const zF = behind(j.handF) ? 3 : 8;
  parts.push({ name: 'legs', pts: L(fillet([j.toeB, j.ankleB, j.kneeB, j.hip, j.kneeF, j.ankleF, j.toeF], knee)), w, z: 0 });
  parts.push({ name: 'torso', pts: L(qbez(j.hip, j.ctrl, j.neck, 14)), w, z: 1 });
  parts.push({ name: 'armB', pts: L(fillet([j.shoulder, j.elbowB, j.wristB], 9)), w, z: zB });
  parts.push({ name: 'armF', pts: L(fillet([j.shoulder, j.elbowF, j.wristF], 9)), w, z: zF });
  const hr = b.handR * (1 - 0.32 * pose.grip);
  const hand = (c: Pt, wr: Pt, name: string, z: number) => {
    const a0 = (Math.atan2(wr[1] - c[1], wr[0] - c[0]) * 180) / Math.PI;
    parts.push({ name, pts: L(arc(c, hr, hr, a0, 360, 0, 16)), w: w * 0.86, closed: true, taper: [0.7, 0.5], z: z + 0.5 });
  };
  hand(j.handB, j.wristB, 'handB', zB);
  hand(j.handF, j.wristF, 'handF', zF);
  const R = b.headR;
  parts.push({ name: 'head', pts: arc([0, 0], R, R, -118, 360, 0, 44).map(H), w, closed: true, taper: [0.55, 0.4], fill: 'paper', z: 4 });
  if (at.cap !== false) {
    const sgn = pose.face >= 0 ? 1 : -1;
    // The cap hops up off the head with surprise (and settles back when the brows come down).
    const lift = Math.max(0, expr.browY) * 3 + expr.bang * 13;
    const backA = -90 - 77 * sgn;
    const frontA = -90 + 64 * sgn;
    const rr = R + 2.5;
    const crownArc = arc([0, 0], rr, rr, frontA, backA - frontA + (sgn > 0 ? 0 : 0), 0, 30);
    const back: Pt = crownArc[crownArc.length - 1];
    const front: Pt = crownArc[0];
    const band = qbez(back, [(back[0] + front[0]) / 2 - sgn * 4, Math.max(back[1], front[1]) + 5], front, 10);
    const up = (q: Pt): Pt => [q[0] - sgn * lift * 0.25, q[1] - lift];
    parts.push({ name: 'crown', pts: [...crownArc, ...band.slice(1)].map(up).map(H), w: w * 0.9, closed: true, fill: true, z: 5 });
    const brimLen = 31 * (0.42 + 0.58 * Math.min(1, Math.abs(pose.face) * 1.6));
    const brimDir: Pt = [-sgn, 0.2];
    const bl = Math.hypot(brimDir[0], brimDir[1]);
    const tip: Pt = [back[0] + (brimDir[0] / bl) * brimLen, back[1] + (brimDir[1] / bl) * brimLen + 3];
    parts.push({ name: 'brim', pts: [H(up([back[0] + sgn * 4, back[1] - 1])), H(up(lerpPt(back, tip, 0.5))), H(up(tip))], w: w * 1.3, taper: [1, 0.55], z: 5 });
  }
  if (at.hair) {
    const sgn = pose.face >= 0 ? 1 : -1;
    const hw = w * 0.85;
    if (at.hair === 1) {
      [-0.35, 0, 0.35].forEach((o, i) => {
        const a = ((-90 + o * 40) * Math.PI) / 180;
        const base: Pt = [Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98];
        const tip: Pt = [base[0] * 1.32 + o * 6, base[1] * 1.36];
        parts.push({ name: `hair${i}`, pts: [base, tip].map(H), w: hw, taper: [1, 0.3], z: 5 });
      });
    } else if (at.hair === 2) {
      const c: Pt = [-sgn * R * 0.62, -R * 0.92];
      parts.push({ name: 'hair0', pts: arc(c, R * 0.34, R * 0.32, -100, 360, 0, 18).map(H), w: hw, closed: true, fill: true, z: 3.9 });
    } else if (at.hair === 3) {
      const a: Pt = [-sgn * R * 0.86, -R * 0.5];
      parts.push({ name: 'hair0', pts: qbez(a, [-sgn * R * 1.7, -R * 0.2], [-sgn * R * 1.25, R * 0.75], 12).map(H), w: hw * 1.25, taper: [1, 0.3], z: 5 });
    } else {
      for (let i = 0; i < 5; i++) {
        const ang = -160 + i * 35;
        const c: Pt = [Math.cos((ang * Math.PI) / 180) * R * 1.02, Math.sin((ang * Math.PI) / 180) * R * 1.02];
        parts.push({ name: `hair${i}`, pts: arc(c, R * 0.2, R * 0.2, ang - 90, 300, 0, 12).map(H), w: hw * 0.85, z: 5 });
      }
    }
  }
  const marks = at.showFace === false ? [] : faceMarks(expr, pose.face, pose.look, R, w * INK.face);
  for (const [i, m] of marks.entries()) {
    if (m.kind === 'blob') parts.push({ name: `face${i}`, pts: m.pts.map(H), w: 0, blob: true, z: 6 });
    else parts.push({ name: `face${i}`, pts: m.pts.map(H), w: m.w, z: 6 });
  }
  if (expr.bang > 0.02) {
    // "!" floats above the head in WORLD up, however the figure is lying
    const hc = H([0, 0]);
    const top: Pt = [hc[0], hc[1] - R * s];
    const k = Math.min(1, expr.bang);
    const up = -(R * 0.55 + 30) * s * k;
    const x0 = top[0] + 6 * s;
    parts.push({ name: 'bang', pts: [[x0 + 2 * s, top[1] + up - 24 * s * k], [x0, top[1] + up]], w: w * 1.05, taper: [1, 0.45], z: 9 });
    parts.push({ name: 'bangDot', pts: arc([x0 - 0.5 * s, top[1] + up + 10 * s * k], 3.6 * s * k + 1, 3.6 * s * k + 1, 0, 360, 0, 12), w: 0, blob: true, z: 9 });
  }
  if (expr.sweat > 0.02) {
    const sgn = pose.face >= 0 ? 1 : -1;
    const c = H([-sgn * (R + 6), -R * 0.25 + (1 - expr.sweat) * 6]);
    const r = 4.2 * s;
    const drop: Pt[] = [[c[0], c[1] - r * 2.2], ...arc([c[0], c[1]], r, r, -20, 220, 0, 12), [c[0], c[1] - r * 2.2]];
    parts.push({ name: 'sweat', pts: drop, w: w * 0.55, closed: true, z: 9 });
  }
  return parts;
};

const partLen = (p: CreatorPart) => {
  if (p.blob) return 14;
  let L = 0;
  for (let i = 1; i < p.pts.length; i++) L += dist(p.pts[i - 1], p.pts[i]);
  return Math.max(6, L);
};

/** Draw a list of parts with a shared 0..1 pen progress. */
export const DrawParts: React.FC<{ parts: CreatorPart[]; draw?: number; hand?: number; seed: string; opacity?: number; fillColor?: string }> = ({
  parts,
  draw = 1,
  hand = 1,
  seed,
  opacity = 1,
  fillColor,
}) => {
  const lens = parts.map(partLen);
  const total = lens.reduce((a, b) => a + b, 0);
  const ink = fillColor ?? mixHex(RULER.color, INK.color, hand);
  let acc = 0;
  const drawn = parts.map((p, i) => {
    const start = acc / total;
    acc += lens[i];
    const end = acc / total;
    const u = draw >= 1 ? 1 : draw <= start ? 0 : Math.min(1, (draw - start) / (end - start));
    return { p, u, i };
  });
  drawn.sort((a, b) => a.p.z - b.p.z || a.i - b.i);
  return (
    <g opacity={opacity}>
      {drawn.map(({ p, u }) => {
        if (u <= 0) return null;
        if (p.blob) {
          return <Stroke key={p.name} pts={p.pts} w={0.01} closed fill={ink} hand={hand} seed={`${seed}:${p.name}`} boil={0.7} draw={0} />;
        }
        const fill = p.fill && u >= 1 ? (p.fill === 'paper' ? PAPER.ground : ink) : undefined;
        return <Stroke key={p.name} pts={p.pts} w={p.w} hand={hand} closed={p.closed} fill={fill} taper={p.taper} draw={u} seed={`${seed}:${p.name}`} />;
      })}
    </g>
  );
};

/** The creator. See the module comment. */
export const Creator: React.FC<CreatorProps> = (props) => {
  const { x, y, scale = 1, weight = INK.w, hand = 1, seed = 'creator', cap = true, build = CREATOR_BUILD, opacity = 1 } = props;
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const t = props.t ?? 0;
  const pose = resolvePose(props.pose, t);
  const e = props.expr ?? props.expression;
  const expr = e ? (typeof e === 'string' ? EXPR[e] : e) : EXPR.neutral;
  const at = { x, y, scale, weight, build, cap };
  const parts = creatorParts(pose, expr, at);

  // Multiples: ghost limbs between the last drawing and this one when a hand or foot moved fast.
  const ghosts: React.ReactNode[] = [];
  if (props.track && props.smear !== false && (props.draw ?? 1) >= 1) {
    const prev = props.track(t - 2);
    const jNow = creatorJoints(pose, at);
    const jPrev = creatorJoints(prev, at);
    const limbs: Array<{ key: 'handF' | 'handB' | 'toeF' | 'toeB'; part: string }> = [
      { key: 'handF', part: 'armF' },
      { key: 'handB', part: 'armB' },
      { key: 'toeF', part: 'legs' },
      { key: 'toeB', part: 'legs' },
    ];
    const fast = limbs.filter((l) => dist(jNow[l.key], jPrev[l.key]) > 36 * scale);
    if (fast.length) {
      [0.4, 0.72].forEach((u, gi) => {
        const mid = blendPose(prev, pose, u);
        const gp = creatorParts(mid, expr, { ...at, cap: false });
        const names = new Set(fast.map((f) => f.part));
        gp.filter((p) => names.has(p.name)).forEach((p) => {
          ghosts.push(<Stroke key={`g${gi}${p.name}`} pts={p.pts} w={weight * (0.42 + 0.14 * gi)} opacity={0.32 + 0.16 * gi} hand={hand} seed={`${seed}:ghost${gi}${p.name}`} taper={[0.4, 0.3]} />);
        });
      });
      fast.forEach((f) => {
        const pts: Pt[] = [jPrev[f.key], creatorJoints(blendPose(prev, pose, 0.33), at)[f.key], creatorJoints(blendPose(prev, pose, 0.66), at)[f.key], jNow[f.key]];
        ghosts.push(<Stroke key={`arc${f.key}`} pts={pts} w={weight * 0.5} opacity={0.5} hand={hand} seed={`${seed}:arc${f.key}`} taper={[0.15, 0.8]} smooth={2} />);
      });
    }
  }

  // Contact shadow: soft graphite on the floor, smaller and fainter as the figure leaves the ground.
  let shadow: React.ReactNode = null;
  if (props.shadow !== false) {
    const floor = typeof props.shadow === 'number' ? props.shadow : y;
    const pts = parts.filter((p) => !p.name.startsWith('face') && p.name !== 'bang' && p.name !== 'bangDot').flatMap((p) => p.pts);
    let low = -Infinity;
    for (const q of pts) low = Math.max(low, q[1]);
    const near = pts.filter((q) => q[1] > low - 30 * scale);
    let x0 = Infinity;
    let x1 = -Infinity;
    for (const q of near) {
      x0 = Math.min(x0, q[0]);
      x1 = Math.max(x1, q[0]);
    }
    const height = Math.max(0, floor - low);
    const k = Math.max(0, 1 - height / (300 * scale));
    if (k > 0 && Number.isFinite(x0)) {
      const cx = (x0 + x1) / 2;
      const rx = ((x1 - x0) / 2 + 26 * scale) * (0.55 + 0.45 * k);
      shadow = (
        <g>
          <defs>
            <radialGradient id={`sh${uid}`}>
              <stop offset="0" stopColor="#1d1d1f" stopOpacity={0.16 * k} />
              <stop offset="0.6" stopColor="#1d1d1f" stopOpacity={0.07 * k} />
              <stop offset="1" stopColor="#1d1d1f" stopOpacity={0} />
            </radialGradient>
          </defs>
          <ellipse cx={cx} cy={floor + 2 * scale} rx={rx} ry={Math.max(3, rx * 0.13)} fill={`url(#sh${uid})`} />
        </g>
      );
    }
  }

  // A lead-in: the pen travels along it first, its tail chasing the pen into the figure.
  let figureDraw = Number.isFinite(props.draw) ? (props.draw as number) : 1;
  let leadNode: React.ReactNode = null;
  if (props.lead && props.lead.length > 1 && figureDraw < 1) {
    let Ll = 0;
    for (let i = 1; i < props.lead.length; i++) Ll += dist(props.lead[i - 1], props.lead[i]);
    const Lp = parts.reduce((a, p) => a + partLen(p), 0);
    const pen = figureDraw * (Ll + Lp);
    const tail = props.leadTail ?? 140;
    const a = Math.max(0, pen - tail) / Ll;
    const b = Math.min(pen, Ll) / Ll;
    if (b > a) leadNode = <Stroke pts={props.lead} draw={b} from={a} w={weight} hand={hand} seed={`${seed}:lead`} taper={[0.45, 1]} />;
    figureDraw = Math.max(0, (pen - Ll) / Lp);
  }
  const drawnK = Math.max(0, Math.min(1, (figureDraw - 0.12) / 0.25));

  return (
    <g opacity={opacity}>
      {drawnK > 0 ? <g opacity={drawnK}>{shadow}</g> : null}
      {ghosts}
      {leadNode}
      {figureDraw > 0 ? <DrawParts parts={parts} draw={figureDraw} hand={hand} seed={seed} /> : null}
    </g>
  );
};
