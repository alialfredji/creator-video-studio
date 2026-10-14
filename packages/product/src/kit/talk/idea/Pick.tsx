import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { logoGradient, ms } from '../../../theme';
import { LightSweep, shake } from '../mk/common';
import { PANEL, Panel, Ring, clamp } from '../Panel';
import { OutlierCard } from './common';
import { OUTLIERS, PICKED } from './data';

/*
 * "Pick one that fits your audience" (No idea what to post, beat `pick`, split, 69 frames).
 *
 *   Pick      the wall of outliers the previous beat left (lit, multiples showing); a focus
 *             bracket hops across it, card to card
 *   one       the bracket locks on OUTLIERS[0] (= PICKED, 27×); the rest fall back into depth,
 *             greying out, while it lifts out of the wall to the lens, lit, a ring off it
 *   that      it holds, centred and big
 *   fits      it shrinks in place while two circles slide in from the sides behind it: his
 *             audience's territory ("firm boundaries and self-respect") and the post's subtopic
 *             ("relationship red flags"); their overlap forms exactly where the post sits
 *   audience  they lock: the overlap lights up in the mark's gradient, a check pops on the post
 *
 * The fit is the approved Reasons 'fit' (two circles slide together, the overlap glows, a check),
 * scaled up with its real labels and with the picked post sitting in the overlap: it belongs to
 * both, so it fits.
 *
 * Truth (data.ts): PICKED is OUTLIERS[0] (get_universe_post); the wall's cards are the other
 * OUTLIERS rows (universe_content). Labels are verbatim: PICKED.fitsTerritory (one of his
 * audience territories, get_audience) and PICKED.subtopic. Third-party posts: anonymous cards
 * only (platform mark, views, multiple), as OutlierCard draws them.
 * ILLUSTRATIVE (staged for the film): the wall layout, the bracket's hops (browsing), the fall,
 * and the Venn itself (Mysocial scored the post's fit with his account; the diagram draws that
 * idea, not a product screen). The fit score (0.63) is deliberately not shown.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670
const CX = W / 2;
const CY = H / 2;
const PERSPECTIVE = 1800;

/* ------------------------------------------------------------------ the wall */

const CW = 170;
const CH = (CW * 16) / 9;
const GAP = 22;
const COLS = 4;
const ROWS = 2;
/** OUTLIERS indices by row; 0 (PICKED) top, right of centre. */
const GRID = [
  [3, 6, 0, 5],
  [1, 4, 7, 2],
];
type Cell = { i: number; c: number; r: number; x: number; y: number };
const CELLS: Cell[] = GRID.flatMap((row, r) =>
  row.map((i, c) => ({ i, c, r, x: (c - (COLS - 1) / 2) * (CW + GAP), y: (r - (ROWS - 1) / 2) * (CH + GAP) })),
);
const cellOf = (i: number) => CELLS.find((c) => c.i === i)!;
const PICK_CELL = cellOf(0);

/** The picked card is drawn at this width and scaled: big (front) → small (in the overlap). */
const FRONT_W = 330;
const FRONT_H = (FRONT_W * 16) / 9;
const K = FRONT_W / CW;
const SMALL_W = 150;
const SMALL = SMALL_W / FRONT_W;

/* ------------------------------------------------------------------ the Venn */

const R = 285;
/** Centre distance when locked (overlap 2R − D = 200 wide, the post sits in it). */
const D_END = 370;
const D_START = 700;
const LABEL_SIZE = 42;
/** Crescent centre offset from its circle's centre: the crescent is D wide, centred on CX ∓ R when locked. */
const LABEL_OFF = R - D_END / 2;
const LABELS = {
  audience: 'firm boundaries\nand self-respect',
  post: 'relationship\nred flags',
};
// The two labels are PICKED's own, split over two lines here.
if (LABELS.audience.replace('\n', ' ') !== PICKED.fitsTerritory || LABELS.post.replace('\n', ' ') !== PICKED.subtopic) {
  throw new Error('Pick: labels drifted from data.ts PICKED');
}

/* ------------------------------------------------------------------ pieces */

/** Four corner brackets around a w×h box: the focus of a camera, in the mark's blue. */
const Brackets: React.FC<{ w: number; h: number; glow: number; opacity?: number }> = ({ w, h, glow, opacity = 1 }) => {
  const arm = 38;
  const sw = 6;
  const d = (sx: number, sy: number) => {
    const x = sx < 0 ? 0 : w;
    const y = sy < 0 ? 0 : h;
    return `M${x - sx * arm} ${y} L${x} ${y} L${x} ${y - sy * arm}`;
  };
  return (
    <svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity, filter: `drop-shadow(0 0 ${6 + 10 * glow}px rgba(86,204,242,${0.5 + 0.4 * glow}))` }}>
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sy]) => (
        <path key={`${sx}${sy}`} d={d(sx, sy)} fill="none" stroke={ms.logo.b} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
};

const Check: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ width: size, height: size, borderRadius: '50%', background: logoGradient, border: `4px solid ${ms.white}`, boxShadow: '0 12px 30px rgba(37,110,255,0.35), 0 0 40px rgba(86,204,242,0.55)', display: 'grid', placeItems: 'center' }}>
    <svg viewBox="0 0 24 24" style={{ width: size * 0.56, height: size * 0.56 }}>
      <path d="M5 12.5l4.4 4.4L19 7.3" fill="none" stroke={ms.white} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);

/* ------------------------------------------------------------------ scene */

export const Pick: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // His words → frames, kept in order.
  const one = Math.max(6, at('one'));
  const fits = Math.max(one + 12, at('fits'));
  const lock = Math.max(fits + 14, at('audience'));
  /** The circles start moving a little before "fits", so they're travelling as he says it. */
  const venn = Math.max(one + 11, fits - 6);

  /* ---- the bracket's hops over the wall, then the lock on "one" */
  const hops: Array<{ f: number; cell: Cell }> = [
    { f: 0, cell: cellOf(1) },
    { f: Math.max(2, Math.round(one * 0.3)), cell: cellOf(7) },
    { f: Math.max(Math.max(2, Math.round(one * 0.3)) + 3, one - 4), cell: PICK_CELL },
  ];
  /** How hovered a card is (0–1): it rises a little while the bracket sits on it. */
  const hoverOf = (c: Cell) => {
    let v = 0;
    hops.forEach((h, k) => {
      if (h.cell !== c || k === hops.length - 1) return;
      const end = hops[k + 1].f;
      v = Math.max(v, Math.min(interpolate(frame, [h.f, h.f + 2], [0, 1], clamp), interpolate(frame, [end, end + 2], [1, 0], clamp)));
    });
    return v;
  };
  const hopPos = (f: number) => {
    let x = hops[0].cell.x;
    let y = hops[0].cell.y;
    for (let k = 1; k < hops.length; k++) {
      const p = spring({ frame: f - hops[k].f, fps, config: { damping: 200, mass: 0.4 }, durationInFrames: 6 });
      x += (hops[k].cell.x - hops[k - 1].cell.x) * p;
      y += (hops[k].cell.y - hops[k - 1].cell.y) * p;
    }
    return { x, y };
  };
  const bp = hopPos(frame);
  const bracketIn = spring({ frame: frame + 2, fps, config: { damping: 14, mass: 0.5, stiffness: 190 }, durationInFrames: 8 });
  const lockSnap = spring({ frame: frame - one, fps, config: { damping: 12, mass: 0.45, stiffness: 220 }, durationInFrames: 10 });

  /* ---- the wall: a slow truck across the beat; the rest fall away on "one" */
  const t = interpolate(frame, [0, Math.max(1, frames)], [0, 1], clamp);
  const rig = { x: interpolate(t, [0, 1], [10, -14]), y: 0, z: interpolate(t, [0, 1], [-70, -40]), rx: interpolate(t, [0, 1], [11, 8]), ry: interpolate(t, [0, 1], [-9, -5]) };
  const rigT = `translate3d(${rig.x}px, ${rig.y}px, ${rig.z}px) rotateX(${rig.rx}deg) rotateY(${rig.ry}deg)`;
  const fallOf = (c: Cell) => {
    const delay = Math.hypot(c.x - PICK_CELL.x, c.y - PICK_CELL.y) / 260;
    return interpolate(frame, [one + delay, one + delay + 12], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  };

  /* ---- the picked card: lift to the lens on "one", shrink into the overlap from `venn` */
  const lift = spring({ frame: frame - one, fps, config: { damping: 200, mass: 0.8, stiffness: 120 }, durationInFrames: 16 });
  const shrink = spring({ frame: frame - venn, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 16 });
  const lerp = (a: number, b: number, p = lift) => a + (b - a) * p;
  const arc = Math.sin(Math.PI * lift) * 110;
  const settled = interpolate(frame, [one + 14, frames], [0, 1], clamp);
  const bob = Math.sin((frame - one) / 13) * 4 * settled * (1 - shrink);
  const jolt = shake(frame, lock, 4, 8, 'pick-lock');
  const bump = lock <= frame ? 1 + 0.05 * Math.sin(interpolate(frame, [lock, lock + 8], [0, Math.PI], clamp)) : 1;
  const cardScale = lerp(1 / K, 1) * interpolate(shrink, [0, 1], [1, SMALL]) * bump;
  const cardT =
    `translate3d(${(lerp(rig.x, 0) + jolt.x).toFixed(2)}px, ${(lerp(rig.y, bob) + jolt.y).toFixed(2)}px, ${(lerp(rig.z, 0) + arc).toFixed(2)}px) ` +
    `rotateX(${lerp(rig.rx, 0).toFixed(3)}deg) rotateY(${lerp(rig.ry, 0).toFixed(3)}deg) ` +
    `translate3d(${lerp(PICK_CELL.x, 0).toFixed(2)}px, ${lerp(PICK_CELL.y, 0).toFixed(2)}px, 0px) scale(${cardScale.toFixed(4)})`;
  const ring = interpolate(frame, [one + 4, one + 20], [0, 1], clamp);
  const bloom = interpolate(frame, [one + 2, one + 12], [0, 1], clamp) * (1 - 0.6 * shrink);

  /* ---- the Venn: circles slide together from `venn`, lock on "audience" */
  const slide = interpolate(frame, [venn, lock - 1], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const vennIn = interpolate(frame, [venn, venn + 7], [0, 1], clamp);
  const d = interpolate(slide, [0, 1], [D_START, D_END]);
  const cs = interpolate(slide, [0, 1], [0.86, 1]) * bump;
  const r = R * cs;
  const cx1 = CX - d / 2;
  const cx2 = CX + d / 2;
  const draw = interpolate(frame, [venn, venn + 16], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const glow = interpolate(frame, [lock - 1, lock + 5], [0, 1], clamp);
  const labelIn = interpolate(frame, [venn + 5, venn + 13], [0, 1], clamp);
  const check = spring({ frame: frame - lock - 1, fps, config: { damping: 11, mass: 0.45, stiffness: 200 }, durationInFrames: 14 });
  const pulse = interpolate(frame, [lock, lock + 18], [0, 1], clamp);
  const sweep = interpolate(frame, [lock + 2, lock + 20], [0, 1], clamp);
  const circ = 2 * Math.PI * r;
  /** Nothing holds still: a slow push over the beat, and the lit overlap breathes. */
  const push = interpolate(frame, [0, Math.max(1, frames)], [0.985, 1.03], clamp);
  const breathe = 0.9 + 0.1 * Math.sin((frame - lock) / 5);

  const EDGE = 50;
  const mask = `linear-gradient(90deg, transparent 0px, #000 ${EDGE}px, #000 ${W - EDGE}px, transparent ${W}px), linear-gradient(180deg, transparent 0px, #000 ${EDGE * 0.6}px, #000 ${H - EDGE * 0.6}px, transparent ${H}px)`;

  const sfx = (
    <>
      <Sfx src={asmr.tick(0)} at={0} volume={0.2} />
      <Sfx src={asmr.tick(1)} at={hops[1].f} volume={0.2} />
      <Sfx src={asmr.tick(2)} at={hops[2].f} volume={0.22} />
      <Sfx src={asmr.tap(1)} at={one} volume={0.34} />
      <Sfx src={asmr.pop(2)} at={one + 1} volume={0.3} />
      <Sfx src={asmr.swishSoft} at={one + 2} volume={0.24} />
      <Sfx src={asmr.swishLong} at={venn} volume={0.22} />
      <Sfx src={asmr.tick(3)} at={venn + 8} volume={0.18} />
      <Sfx src={asmr.pop(5)} at={lock} volume={0.42} />
      <Sfx src={asmr.chimeLow} at={lock + 1} volume={0.26} />
      <Sfx src={asmr.tick(0)} at={lock + 6} volume={0.24} />
    </>
  );

  return (
    <Panel drift={false} sfx={sfx}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${push.toFixed(4)})` }}>
        {/* the wall, masked at the panel's edges */}
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', WebkitMaskImage: mask, WebkitMaskComposite: 'source-in', maskImage: mask, maskComposite: 'intersect' }}>
          <div style={{ position: 'absolute', inset: 0, perspective: PERSPECTIVE }}>
            <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: rigT }}>
              {CELLS.filter((c) => c.i !== 0).map((c) => {
                const f = fallOf(c);
                if (f >= 1) return null;
                const hover = hoverOf(c);
                return (
                  <div
                    key={c.i}
                    style={{
                      position: 'absolute',
                      left: CX - CW / 2,
                      top: CY - CH / 2,
                      width: CW,
                      height: CH,
                      transform: `translate3d(${c.x}px, ${c.y + f * 40}px, ${(-f * 620 + hover * 24).toFixed(1)}px) rotateX(${(f * 28).toFixed(2)}deg)`,
                      opacity: 1 - f,
                      filter: f > 0.02 ? `grayscale(${f}) blur(${(f * 7).toFixed(2)}px)` : undefined,
                    }}
                  >
                    <OutlierCard o={OUTLIERS[c.i]} width={CW} lit={1 - f} seed={c.i} />
                  </div>
                );
              })}
              {/* the bracket, hopping card to card until the lock */}
              {frame < one ? (
                <div style={{ position: 'absolute', left: CX - CW / 2 - 14, top: CY - CH / 2 - 14, width: CW + 28, height: CH + 28, transform: `translate3d(${bp.x}px, ${bp.y}px, 30px) scale(${0.8 + 0.2 * bracketIn})` }}>
                  <Brackets w={CW + 28} h={CH + 28} glow={0} opacity={Math.min(1, bracketIn * 1.4)} />
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* the Venn: his audience (left) and the post's subtopic (right) */}
        {vennIn > 0 ? (
          <>
            <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: vennIn }}>
              <defs>
                <clipPath id="pick-l">
                  <circle cx={cx1} cy={CY} r={r} />
                </clipPath>
                <radialGradient id="pick-g" cx="50%" cy="38%" r="72%">
                  <stop offset="0%" stopColor={ms.logo.a} />
                  <stop offset="55%" stopColor={ms.logo.b} />
                  <stop offset="100%" stopColor={ms.logo.c} />
                </radialGradient>
              </defs>
              <circle cx={cx1} cy={CY} r={r} fill="rgba(255,255,255,0.92)" style={{ filter: 'drop-shadow(0 24px 50px rgba(29,29,31,0.08))' }} />
              <circle cx={cx2} cy={CY} r={r} fill="rgba(255,255,255,0.92)" style={{ filter: 'drop-shadow(0 24px 50px rgba(29,29,31,0.08))' }} />
              <g clipPath="url(#pick-l)">
                <circle cx={cx2} cy={CY} r={r} fill="url(#pick-g)" opacity={0.16 + 0.84 * glow * breathe} style={{ filter: glow > 0 ? `drop-shadow(0 0 ${(24 * glow * breathe).toFixed(1)}px ${ms.logo.a})` : undefined }} />
              </g>
              {[cx1, cx2].map((cx, k) => (
                <circle
                  key={k}
                  cx={cx}
                  cy={CY}
                  r={r}
                  fill="none"
                  stroke={ms.ink}
                  strokeWidth={4.5}
                  strokeDasharray={circ}
                  strokeDashoffset={circ * (1 - draw)}
                  transform={`rotate(${k ? -90 : 90} ${cx} ${CY})`}
                />
              ))}
            </svg>
            {/* the lens's light sweep on the lock */}
            {sweep > 0 && sweep < 1 ? (
              <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, clipPath: `circle(${r}px at ${cx1}px ${CY}px)` }}>
                <div style={{ position: 'absolute', inset: 0, clipPath: `circle(${r}px at ${cx2 - cx1 + cx1}px ${CY}px)`, overflow: 'hidden' }}>
                  <LightSweep p={sweep} color="255,255,255" opacity={0.5} width={0.25} />
                </div>
              </div>
            ) : null}
            {[
              { text: LABELS.audience, x: cx1 - LABEL_OFF * cs, from: -1 },
              { text: LABELS.post, x: cx2 + LABEL_OFF * cs, from: 1 },
            ].map((l) => (
              <div
                key={l.text}
                style={{
                  position: 'absolute',
                  left: l.x - 200,
                  width: 400,
                  top: CY - LABEL_SIZE * 1.1,
                  textAlign: 'center',
                  whiteSpace: 'pre',
                  fontSize: LABEL_SIZE,
                  fontWeight: 650,
                  lineHeight: 1.1,
                  letterSpacing: '-0.03em',
                  color: ms.ink,
                  opacity: labelIn,
                  translate: `${(1 - labelIn) * l.from * 30}px 0`,
                }}
              >
                {l.text}
              </div>
            ))}
          </>
        ) : null}

        {/* light behind the picked card */}
        {bloom > 0 ? (
          <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle 340px at ${CX}px ${CY}px, rgba(86,204,242,${0.3 * bloom}) 0%, rgba(61,155,249,${0.14 * bloom}) 42%, rgba(37,110,255,0) 74%)` }} />
        ) : null}

        {/* the picked card: out of the wall, to the lens, into the overlap */}
        <div style={{ position: 'absolute', inset: 0, perspective: PERSPECTIVE }}>
          <div style={{ position: 'absolute', left: CX - FRONT_W / 2, top: CY - FRONT_H / 2, width: FRONT_W, height: FRONT_H, transformStyle: 'preserve-3d', transform: cardT }}>
            <OutlierCard o={OUTLIERS[0]} width={FRONT_W} lit={1} seed={0} style={{ boxShadow: `0 ${30 + 20 * lift}px ${70 + 30 * lift}px rgba(29,29,31,${0.28 + 0.1 * lift}), 0 0 ${80 * lift * (1 - glow)}px rgba(86,204,242,${0.35 * lift})` }} />
            {/* the bracket rides with it from the lock, closes in and hands over to the card's lit edge */}
            {frame >= one && frame < one + 12 ? (
              <div style={{ position: 'absolute', left: -14 * K * (1 - lockSnap) - 6 * K, top: -14 * K * (1 - lockSnap) - 6 * K, right: -14 * K * (1 - lockSnap) - 6 * K, bottom: -14 * K * (1 - lockSnap) - 6 * K }}>
                <Brackets w={FRONT_W + 2 * (14 * K * (1 - lockSnap) + 6 * K)} h={FRONT_H + 2 * (14 * K * (1 - lockSnap) + 6 * K)} glow={lockSnap} opacity={interpolate(frame, [one + 5, one + 11], [1, 0], clamp)} />
              </div>
            ) : null}
            <div style={{ position: 'absolute', inset: 0, borderRadius: 26 * (FRONT_W / 300), overflow: 'hidden' }}>
              <LightSweep p={interpolate(frame, [one + 6, one + 22], [0, 1], clamp)} color="255,255,255" opacity={0.28} />
            </div>
            <div style={{ position: 'absolute', inset: 0 }}>
              <Ring p={ring} radius={FRONT_H * 0.42} width={6} />
            </div>
          </div>
        </div>

        {/* the check, on the post, in the overlap */}
        {check > 0 ? (
          <div style={{ position: 'absolute', left: CX - 44, top: CY + (FRONT_H * SMALL) / 2 - 44, transform: `scale(${check})` }}>
            <Check size={88} />
            <div style={{ position: 'absolute', inset: 0 }}>
              <Ring p={pulse} radius={56} width={4} />
            </div>
          </div>
        ) : null}
      </div>
    </Panel>
  );
};
