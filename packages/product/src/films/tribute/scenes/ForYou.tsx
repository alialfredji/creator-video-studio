import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { clock } from '../grid';
import { holdFrames, linesOf, type ScriptLine } from '../script';
import { Line, SAFE16, TStage, Window, estimateWidth, shake } from '../look';
import { readFrames } from '../../../lib/read';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { StillImg, Studio } from './foryou/still';
import { MarkPair, UNLIT_LOOK, type MarkLook } from './foryou/marks';
import { Beam, GAP, tAlong } from './foryou/beam';
import { NextPost, POST_ASPECT, RealPost, type RealKey } from './foryou/post';
import { bump, clamp, falloff } from './foryou/util';

/*
 * 5 · Now give it to your AI. It works for you. Not instead of you. (Film beats 48–64, 251 frames.) Cut 2.
 *
 * Mustafa on cut 1: "so boring… not visual… I want it to be faster." So: twelve shots, a cut on every one
 * or two beats, the camera always moving, the type big over the pictures.
 *
 *   0    B48   the beam of everything (from Understood) swoops in; ChatGPT slams in on the kick, grey
 *   16   B49   Claude slams in on the next; "Now give it to your AI." holds under them
 *   27         the beam's head, the blue dot, reaches the gap between them and parts in two
 *   32   B50   cut closer: they take it in, their colour floods in, the beam drains into them
 *   63   B52   the build, no words: the `lights` studio, its lamps striking from the centre out on the
 *              beats, intercut with the marks glowing in front of those same lamps; faster at the pickup
 *              (118, 122), and the flash on B56
 *   126  B56   out of the flash, out of the lit marks, his next post bursts toward the lens (the real
 *              nextIdea hook) with his real posts around it: "It works for you."
 *   157  B58   cut closer on the post as the light crosses it
 *   188  B60   the `chair` still, the human beat, quiet: "Not instead of you."
 *   219  B62   cut in closer on the empty chair; a slow push to the end
 */

const C = clock('foryou');
export const LEN = C.len;
const B = C.b;

const [GIVE, WORKS, NOT] = linesOf('foryou');
/** Frames a line takes to arrive; look.tsx's Line starts 2 frames early, so it is in by `at + ARRIVE - 2`. */
const ARRIVE = 6;

/** Each line's window on this scene's clock. */
const win = (l: ScriptLine) => ({ from: C.B(l.land), to: Math.min(LEN, C.B(l.until)) });
// Reading time (script.ts holdFrames): every line stays fully legible that long after it has arrived.
for (const l of [GIVE, WORKS, NOT]) {
  const w = win(l);
  const legible = w.to - (w.from + ARRIVE - 2);
  if (legible < holdFrames(l, readFrames)) throw new Error(`ForYou: "${l.text}" is legible ${legible} frames, needs ${holdFrames(l, readFrames)}`);
}

/** The shots, [from, to) on the scene clock, each cut on a beat (or the pickup's 8ths and 16ths). */
const SHOT = {
  slam: [B(0), B(2)],
  close: [B(2), B(4)],
  lights1: [B(4), B(5)],
  marks1: [B(5), B(6)],
  lights2: [B(6), B(7)],
  marks2: [B(7), B(7.5)],
  lights3: [B(7.5), B(7.75)],
  marks3: [B(7.75), B(8)],
  burst: [B(8), B(10)],
  tight: [B(10), B(12)],
  chair: [B(12), B(14)],
  chairIn: [B(14), LEN],
} as const;
// Rule 2 of cut 2: the picture changes at least every 2 beats; the shots tile the scene with no gaps.
{
  const list = Object.values(SHOT);
  list.forEach(([a, b], i) => {
    if (b - a > B(2) + 1) throw new Error(`ForYou: a shot holds ${b - a} frames, more than two beats`);
    if (i > 0 && list[i - 1][1] !== a) throw new Error('ForYou: the shots leave a gap');
  });
  if (list[list.length - 1][1] !== LEN) throw new Error('ForYou: the shots do not fill the scene');
}

const T = {
  slam1: B(0),
  slam2: B(1),
  /** the beam's head reaches the gap and parts, and both halves are in by the cut */
  arrive: B(2) - 5,
  lit: B(2),
  pulse: B(3),
  flash: B(8),
} as const;
/** The lamps strike from the centre out (lamp steps 0–5), on the beats and 8ths of the build. */
const LAMP_AT = [B(4), B(4.5), B(5), B(6), B(6.5), B(7)] as const;

/* ------------------------------------------------------------------ type */

/** The line positions. Left-anchored supers break where a person would say them. */
const GIVE_AT = { y: 772, size: 118 } as const;
const LEFT = SAFE16.left + 30;
const WORKS_AT = { y: 500, size: 150 } as const;
const NOT_AT = { y: 318, size: 150 } as const;
/** The post in the tight shot, and the chair's left edge in the `chair` still at its widest (measured). */
const TIGHT = { x: 1290, y: 540, w: 680 } as const;
const CHAIR_LEFT = 1060;
const breakBefore = (text: string, word: string) => text.replace(` ${word} `, `\n${word} `);
const WORKS_TEXT = breakBefore(WORKS.text, 'for');
const NOT_TEXT = breakBefore(NOT.text, 'of');
{
  const wide = (t: string, size: number) => Math.max(...t.split('\n').map((r) => estimateWidth(r, size)));
  if (wide(GIVE.text, GIVE_AT.size) * 1.03 > SAFE16.right - SAFE16.left) throw new Error('ForYou: the first line is wider than the safe box');
  if (GIVE_AT.y + (GIVE_AT.size * 1.12) / 2 > SAFE16.bottom) throw new Error('ForYou: the first line is below the safe box');
  // Each left-anchored line keeps clear of its picture's subject: the post card (at its widest, in the tight
  // shot) and the chair (its left edge in the wide shot; the close shot puts it further right).
  for (const [t, a, edge] of [
    [WORKS_TEXT, WORKS_AT, TIGHT.x - TIGHT.w / 2 - 60],
    [NOT_TEXT, NOT_AT, CHAIR_LEFT - 20],
  ] as const) {
    const right = LEFT + wide(t, a.size) * 1.04;
    if (right > edge) throw new Error(`ForYou: "${t}" reaches x ${Math.round(right)}, past ${Math.round(edge)}`);
    const h = t.split('\n').length * a.size * 1.12;
    if (a.y - h / 2 < SAFE16.top || a.y + h / 2 > SAFE16.bottom) throw new Error(`ForYou: "${t}" is outside the safe box`);
  }
}

/** A left-anchored line: look.tsx's Line, held by its left edge (with its own slow push). */
const LeftLine: React.FC<{ text: string; y: number; size: number; hold: number; push?: number }> = ({ text, y, size, hold, push = 0.03 }) => {
  const f = useCurrentFrame();
  const s = 1 + interpolate(f, [0, hold], [0, push], clamp);
  return (
    <Line
      text={text}
      x={LEFT}
      y={y}
      size={size}
      align="left"
      lineHeight={1.04}
      hold={hold}
      push={0}
      style={{ transform: `translate(0%, -50%) scale(${s.toFixed(4)})`, transformOrigin: '0% 50%' }}
    />
  );
};

/** Darkening under the type, so it reads over any picture. */
const Scrim: React.FC<{ kind: 'bottom' | 'left' | 'topLeft' }> = ({ kind }) => {
  const bg =
    kind === 'bottom'
      ? 'linear-gradient(to top, rgba(4,5,8,0.82) 0%, rgba(4,5,8,0.62) 22%, rgba(4,5,8,0) 52%)'
      : kind === 'left'
        ? 'linear-gradient(to right, rgba(4,5,8,0.86) 0%, rgba(4,5,8,0.72) 30%, rgba(4,5,8,0.3) 50%, rgba(4,5,8,0) 64%)'
        : 'radial-gradient(ellipse 1150px 620px at 420px 300px, rgba(5,6,8,0.7) 0%, rgba(5,6,8,0.5) 45%, rgba(5,6,8,0) 100%)';
  return <AbsoluteFill style={{ background: bg, pointerEvents: 'none' }} />;
};

/* ------------------------------------------------------------------ light */

/** The dot's light behind the marks (the only blue besides the dot: it is the dot's). */
const DotBloom: React.FC<{ x: number; y: number; o: number; r?: number }> = ({ x, y, o, r = 1 }) =>
  o > 0 ? <AbsoluteFill style={{ background: `radial-gradient(ellipse ${980 * r}px ${470 * r}px at ${x}px ${y}px, ${falloff('61,155,249', 0.34 * o)})` }} /> : null;

/** The flash: a white-hot core in front for a few frames (the impact), a cool halo behind that spreads as it fades. */
const flashCore = (f: number) => 0.95 * bump(f, T.flash, 1, 5);
const flashHalo = (f: number) => 0.75 * bump(f, T.flash, 1, 24);
const Halo: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const f = useCurrentFrame() + T.flash;
  const h = flashHalo(f);
  if (h <= 0) return null;
  const spread = interpolate(f, [T.flash, T.flash + 18], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse ${1400 + spread * 900}px ${500 + spread * 220}px at ${x}px ${y}px, ${falloff('214,240,255', h)})` }} />;
};
const Core: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const c = flashCore(useCurrentFrame() + T.flash);
  if (c <= 0) return null;
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse 1250px 460px at ${x}px ${y}px, ${falloff('255,255,255', c)})` }} />;
};

/* ------------------------------------------------------------------ the marks' looks */

const lookAt = (lit: number, power: number, extra: Partial<MarkLook> = {}): MarkLook => ({ ...UNLIT_LOOK, lit, power, ...extra });

/** A mark slamming in: from 1.42× toward the lens down onto its place in 4 frames, a small recoil, settled by 10. */
const slam = (f: number, at: number) =>
  f < at + 4
    ? interpolate(f, [at, at + 4], [1.42, 1], { ...clamp, easing: Easing.in(Easing.quad) })
    : interpolate(f, [at + 4, at + 6, at + 10], [1, 0.972, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });

/* ------------------------------------------------------------------ shots */

/** The marks and the beam in camera space, scaled about the gap. */
const Rig: React.FC<{ s: number; dx?: number; dy?: number; children: React.ReactNode }> = ({ s, dx = 0, dy = 0, children }) => (
  <AbsoluteFill style={{ transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${s.toFixed(4)})`, transformOrigin: `${GAP.x}px ${GAP.y}px` }}>{children}</AbsoluteFill>
);

/** The beam's head along the swoop, its tail, the parting, and how much of it is left. */
const beamAt = (f: number) => {
  // by distance travelled: in at speed (the beam was already rushing), a steady approach, a soft landing in the gap
  const head = tAlong(interpolate(f, [T.slam1, T.arrive], [0, 1], { ...clamp, easing: Easing.bezier(0.3, 0.35, 0.55, 1) }), 0.16);
  const part = interpolate(f, [T.arrive, T.lit - 1], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const tail = f < T.arrive ? head - 0.62 : interpolate(f, [T.arrive, T.arrive + 20], [0.38, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const intensity = interpolate(f, [T.arrive + 16, T.arrive + 26], [1, 0], clamp);
  return { head, part, tail, intensity };
};

/** 0–32: the dark studio (lamps off); ChatGPT slams in, then Claude; the beam swoops into the gap and parts. */
const SlamShot: React.FC = () => {
  const f = useCurrentFrame();
  const b = beamAt(f);
  const k1 = shake(f, T.slam1 + 4, 9, 10, 'fy-slam1');
  const k2 = shake(f, T.slam2 + 4, 10, 10, 'fy-slam2');
  const hit = (at: number) => 0.32 * bump(f, at + 4, 1, 6);
  return (
    <AbsoluteFill>
      <Studio f={f} at={LAMP_AT} z={1.3} fy={470} blur={6} base={0.27} />
      <DotBloom x={GAP.x} y={GAP.y} o={0.25 * bump(f, T.arrive + 2, 6, 10)} />
      <Rig s={interpolate(f, [0, SHOT.slam[1]], [1, 1.035])} dx={k1.x + k2.x} dy={k1.y + k2.y}>
        <Beam f={f} {...b} />
        <MarkPair
          cx={GAP.x}
          cy={GAP.y}
          k={1}
          looks={[lookAt(0, 0, { hot: hit(T.slam1) }), lookAt(0, 0, { hot: hit(T.slam2) })]}
          scales={[slam(f, T.slam1), slam(f, T.slam2)]}
          show={[true, f >= T.slam2]}
        />
      </Rig>
      <Scrim kind="bottom" />
    </AbsoluteFill>
  );
};

/** 32–63: closer. They take it in: their colour floods in, the rest of the beam drains into them, the glow charges. */
const CloseShot: React.FC = () => {
  const local = useCurrentFrame();
  const f = local + SHOT.close[0];
  const b = beamAt(f);
  const lit = interpolate(f, [T.lit, T.lit + 6], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const power =
    interpolate(f, [T.lit, T.lit + 2, T.lit + 16, SHOT.close[1]], [0, 0.82, 0.44, 0.62], { ...clamp, easing: Easing.out(Easing.cubic) }) + 0.16 * bump(f, T.pulse, 1, 9);
  const look = lookAt(lit, power, { surge: 0.45 * bump(f, T.lit + 1, 1, 9) });
  return (
    <AbsoluteFill>
      <Studio f={f} at={LAMP_AT} z={1.5} fy={470} blur={11} base={0.27} />
      <DotBloom x={GAP.x} y={GAP.y} o={0.35 + 0.5 * power} r={1.15} />
      <Rig s={interpolate(local, [0, SHOT.close[1] - SHOT.close[0]], [1.14, 1.2])}>
        <Beam f={f} {...b} />
        <MarkPair cx={GAP.x} cy={GAP.y} k={1} looks={[look, look]} />
      </Rig>
      <Scrim kind="bottom" />
    </AbsoluteFill>
  );
};

/** The studio, wide: its lamps striking on the beats. z0 → z1 is the push over the shot. */
const LightsShot: React.FC<{ from: number; to: number; z0: number; z1: number; flares?: number }> = ({ from, to, z0, z1, flares = 1 }) => {
  const local = useCurrentFrame();
  const f = local + from;
  return <Studio f={f} at={LAMP_AT} z={interpolate(local, [0, to - from], [z0, z1])} fy={480} base={0.17} lift={0.6} flares={flares} />;
};

/** The marks in front of the studio's lamps (bokeh), glowing with them; k0 → k1 their size over the shot. */
const MarksShot: React.FC<{ from: number; to: number; k0: number; k1: number; power: [number, number]; surgeAt?: number; inhale?: boolean }> = ({
  from,
  to,
  k0,
  k1,
  power,
  surgeAt,
  inhale = false,
}) => {
  const local = useCurrentFrame();
  const f = local + from;
  const t = interpolate(local, [0, to - from], [0, 1], clamp);
  const p = interpolate(t, [0, 1], power, { easing: inhale ? Easing.in(Easing.quad) : Easing.out(Easing.quad) });
  const look = lookAt(1, p, { surge: surgeAt === undefined ? 0 : 0.3 * bump(f, surgeAt, 1, 8) });
  const k = interpolate(t, [0, 1], [k0, k1], { easing: inhale ? Easing.in(Easing.quad) : Easing.linear });
  return (
    <AbsoluteFill>
      <Studio f={f} at={LAMP_AT} z={1.42} fy={480} blur={11} base={0.2} lift={0.55} flares={0.7} />
      <DotBloom x={960} y={480} o={0.3 + 0.6 * p} r={1.2 * k} />
      <MarkPair cx={960} cy={480} k={k} looks={[look, look]} />
    </AbsoluteFill>
  );
};

/* -- the burst: his next post out of the lit marks -- */

const POST = { x: 1312, y: 520, w: 510 } as const;
/** The real posts that come out with it: where each one goes (`stay` ones settle around it, the others fly past the lens). */
const AROUND: Array<{ id: RealKey; x: number; y: number; w: number; rot: number; stay: boolean }> = [
  { id: 'ig-grocery', x: 1735, y: 250, w: 290, rot: 6, stay: true },
  { id: 'ig-butterflies', x: 1745, y: 840, w: 310, rot: -5, stay: true },
  { id: 'ig-deepsleep', x: 1010, y: 880, w: 260, rot: 4, stay: true },
  { id: 'ig-secure', x: 2350, y: 120, w: 760, rot: 12, stay: false },
  { id: 'ig-divinely', x: 1900, y: -380, w: 820, rot: -9, stay: false },
  { id: 'ig-save', x: 2300, y: 1250, w: 780, rot: -14, stay: false },
];
/**
 * Where the burst comes from: the marks, reframed onto the right half under the flash's white-out, so the
 * left half is the line's alone (nothing ever sits under the type).
 */
const ORIGIN = { x: 1300, y: 500 } as const;

const BurstShot: React.FC = () => {
  const local = useCurrentFrame();
  const f = local + SHOT.burst[0];
  // the marks: white-hot on the flash, then they fall back behind what came out of them
  const back = interpolate(f, [T.flash + 1, T.flash + 15], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const markLook = lookAt(1, 0.9 - 0.4 * back, { hot: 0.9 * bump(f, T.flash, 1, 4), heat: bump(f, T.flash, 1, 16) });
  // the post: from the gap toward the lens, landing on the right
  const out = interpolate(f, [T.flash + 1, T.flash + 13], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const settle = interpolate(f, [T.flash + 13, SHOT.burst[1]], [0, 1], clamp);
  const px = ORIGIN.x + (POST.x - ORIGIN.x) * out;
  const py = ORIGIN.y + (POST.y - ORIGIN.y) * out;
  const ps = (0.07 + 0.93 * out) * (1 + 0.025 * settle);
  const prot = -11 + 13 * out - 1.5 * settle;
  return (
    <AbsoluteFill>
      <Studio f={f} at={LAMP_AT} z={1.46 + 0.05 * (local / (SHOT.burst[1] - SHOT.burst[0]))} fy={480} blur={14} base={0.3} lift={0.42} flares={0.4} />
      <Halo x={ORIGIN.x} y={ORIGIN.y} />
      <AbsoluteFill style={{ opacity: 1 - 0.6 * back, filter: back > 0.02 ? `blur(${(6 * back).toFixed(2)}px)` : undefined }}>
        <DotBloom x={ORIGIN.x} y={ORIGIN.y} o={0.9 * (1 - back) + 0.2} r={1.2} />
        <MarkPair cx={ORIGIN.x} cy={ORIGIN.y} k={1.0 - 0.22 * back} looks={[markLook, markLook]} />
      </AbsoluteFill>
      {AROUND.map((a, i) => {
        // the ones that settle land with the post; the others fly past the lens and are gone in a third of a second
        const go = interpolate(f, [T.flash + 1 + i * 0.6, T.flash + (a.stay ? 14 : 10) + i * 0.6], [0, 1], {
          ...clamp,
          easing: a.stay ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
        });
        if (go <= 0) return null;
        if (!a.stay && go >= 1) return null;
        const x = ORIGIN.x + (a.x - ORIGIN.x) * go;
        const y = ORIGIN.y + (a.y - ORIGIN.y) * go;
        const w = a.w * (0.06 + 0.94 * go);
        const drift = a.stay ? settle : 0;
        return (
          <div
            key={a.id}
            style={{
              position: 'absolute',
              left: x - w / 2 + drift * (i - 1) * 8,
              top: y - (w * POST_ASPECT) / 2 - drift * 6,
              rotate: `${(a.rot * go).toFixed(2)}deg`,
              opacity: a.stay ? Math.min(1, go * 3) : Math.min(1, go * 4) * (1 - interpolate(go, [0.55, 1], [0, 1], clamp)),
              filter: a.stay ? `blur(${(2.5 * go).toFixed(2)}px) brightness(${(1 - 0.45 * go).toFixed(3)})` : `blur(${(2 + 18 * go).toFixed(2)}px) brightness(0.85)`,
              boxShadow: '0 30px 80px rgba(0,0,0,0.5)',
              borderRadius: Math.round(w * 0.045),
            }}
          >
            <RealPost id={a.id} w={w} />
          </div>
        );
      })}
      <div
        style={{
          position: 'absolute',
          left: px - POST.w / 2,
          top: py - (POST.w * POST_ASPECT) / 2,
          scale: ps.toFixed(4),
          rotate: `${prot.toFixed(2)}deg`,
          filter: out < 0.98 ? `blur(${(5 * (1 - out)).toFixed(2)}px)` : undefined,
          borderRadius: Math.round(POST.w * 0.045),
          boxShadow: '0 40px 110px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.06)',
        }}
      >
        <NextPost w={POST.w} />
      </div>
      <Core x={ORIGIN.x} y={ORIGIN.y} />
      <Scrim kind="left" />
      <WhiteOut f={f} />
    </AbsoluteFill>
  );
};

/** The peak, full frame for an instant (gone before the line has to be read). */
const WHITE_OUT = [0.82, 0.42, 0.13, 0] as const;
const WhiteOut: React.FC<{ f: number }> = ({ f }) => {
  const o = interpolate(f - T.flash, [0, 1, 2, 3], [...WHITE_OUT], clamp);
  return o > 0 ? <AbsoluteFill style={{ background: `rgba(255,255,255,${o.toFixed(3)})` }} /> : null;
};
if (T.flash + WHITE_OUT.length - 1 > win(WORKS).from + ARRIVE - 2) throw new Error('ForYou: the white-out outlasts the arrival of "It works for you."');

/** 157–188: closer on the post, turned a little toward the light as a sweep crosses it; his posts drift in depth. */
const TightShot: React.FC = () => {
  const local = useCurrentFrame();
  const f = local + SHOT.tight[0];
  const t = interpolate(local, [0, SHOT.tight[1] - SHOT.tight[0]], [0, 1], clamp);
  const W = TIGHT.w;
  const sweep = interpolate(local, [2, 20], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const depth: Array<{ id: RealKey; x: number; y: number; w: number; rot: number; blur: number }> = [
    { id: 'ig-grocery', x: 1800, y: 170, w: 380, rot: 7, blur: 7 },
    { id: 'ig-butterflies', x: 1830, y: 960, w: 400, rot: -6, blur: 7 },
    { id: 'ig-deepsleep', x: 930, y: 960, w: 300, rot: 5, blur: 9 },
  ];
  return (
    <AbsoluteFill>
      <Studio f={f} at={LAMP_AT} z={1.62 + 0.06 * t} fy={470} blur={18} base={0.26} lift={0.36} flares={0.25} />
      <DotBloom x={1290} y={540} o={0.35} r={1.2} />
      {depth.map((d, i) => (
        <div
          key={d.id}
          style={{
            position: 'absolute',
            left: d.x - d.w / 2 - t * (12 + i * 10),
            top: d.y - (d.w * POST_ASPECT) / 2 + t * (i === 1 ? -10 : 8),
            rotate: `${d.rot}deg`,
            filter: `blur(${d.blur}px) brightness(0.5)`,
            borderRadius: Math.round(d.w * 0.045),
          }}
        >
          <RealPost id={d.id} w={d.w} />
        </div>
      ))}
      <AbsoluteFill style={{ perspective: 2400 }}>
        <div
          style={{
            position: 'absolute',
            left: TIGHT.x - W / 2,
            top: TIGHT.y - (W * POST_ASPECT) / 2,
            transform: `rotateY(${(-13 + 6 * t).toFixed(2)}deg) rotateX(${(4 - 2 * t).toFixed(2)}deg) scale(${(1 + 0.04 * t).toFixed(4)})`,
            borderRadius: Math.round(W * 0.045),
            boxShadow: '0 50px 130px rgba(0,0,0,0.7)',
          }}
        >
          <NextPost w={W} />
          <div style={{ position: 'absolute', inset: 0, borderRadius: Math.round(W * 0.045), overflow: 'hidden' }}>
            <SweepBand p={sweep} />
          </div>
        </div>
      </AbsoluteFill>
      <Scrim kind="left" />
    </AbsoluteFill>
  );
};

/** A soft white band of light crossing a card (look.tsx's LightSweep, warmer and wider). */
const SweepBand: React.FC<{ p: number }> = ({ p }) => {
  if (p <= 0 || p >= 1) return null;
  const left = -60 + p * 160;
  return (
    <div
      style={{
        position: 'absolute',
        top: '-60%',
        bottom: '-60%',
        left: `${left}%`,
        width: '55%',
        transform: 'rotate(18deg)',
        background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.16) 50%, rgba(255,255,255,0) 100%)',
      }}
    />
  );
};

/** The empty chair, waiting: a still and a slow push, quiet. */
const ChairShot: React.FC<{ from: number; to: number; z0: number; z1: number }> = ({ from, to, z0, z1 }) => {
  const local = useCurrentFrame();
  const z = interpolate(local, [0, to - from], [z0, z1], { easing: Easing.inOut(Easing.sin) });
  return (
    <AbsoluteFill>
      <StillImg name="chair" z={z} fx={1000} fy={560} filter="brightness(0.82) saturate(0.9)" />
      <Scrim kind="topLeft" />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ the scene */

export const ForYou: React.FC = () => (
  <TStage
    ground="night"
    sfx={
      <>
        {/* The beam lands in the AI on the cut to the close shot: a quick rise to a hard stop. */}
        <Sfx src={whoosh.fast.src} at={T.lit - Math.round(whoosh.fast.peak * 30)} volume={0.3} />
        {/* One impact, on the flash: a cinematic swell peaking on it, a felt thump, the crystal shimmer. */}
        <Sfx src={whoosh.cinematic.src} at={T.flash - Math.round(whoosh.cinematic.peak * 30)} volume={0.3} />
        <Sfx src={asmr.thump} at={T.flash} volume={0.35} />
        <Sfx src={asmr.sparkle} at={T.flash - 4} volume={0.3} />
      </>
    }
  >
    <Window from={SHOT.slam[0]} to={SHOT.slam[1]} name="slam: the beam, ChatGPT, Claude">
      <SlamShot />
    </Window>
    <Window from={SHOT.close[0]} to={SHOT.close[1]} name="close: they take it in">
      <CloseShot />
    </Window>
    <Window from={SHOT.lights1[0]} to={SHOT.lights1[1]} name="lights 1">
      <LightsShot from={SHOT.lights1[0]} to={SHOT.lights1[1]} z0={1} z1={1.06} />
    </Window>
    <Window from={SHOT.marks1[0]} to={SHOT.marks1[1]} name="marks 1">
      <MarksShot from={SHOT.marks1[0]} to={SHOT.marks1[1]} k0={1.28} k1={1.34} power={[0.6, 0.72]} surgeAt={SHOT.marks1[0]} />
    </Window>
    <Window from={SHOT.lights2[0]} to={SHOT.lights2[1]} name="lights 2">
      <LightsShot from={SHOT.lights2[0]} to={SHOT.lights2[1]} z0={1.15} z1={1.23} />
    </Window>
    <Window from={SHOT.marks2[0]} to={SHOT.marks2[1]} name="marks 2">
      <MarksShot from={SHOT.marks2[0]} to={SHOT.marks2[1]} k0={1.42} k1={1.46} power={[0.78, 0.86]} surgeAt={SHOT.marks2[0]} />
    </Window>
    <Window from={SHOT.lights3[0]} to={SHOT.lights3[1]} name="lights 3 (pickup)">
      <LightsShot from={SHOT.lights3[0]} to={SHOT.lights3[1]} z0={1.32} z1={1.36} flares={1.4} />
    </Window>
    <Window from={SHOT.marks3[0]} to={SHOT.marks3[1]} name="marks 3 (the inhale)">
      <MarksShot from={SHOT.marks3[0]} to={SHOT.marks3[1]} k0={1.5} k1={1.46} power={[0.9, 0.55]} inhale />
    </Window>
    <Window from={SHOT.burst[0]} to={SHOT.burst[1]} name="burst: his next post">
      <BurstShot />
    </Window>
    <Window from={SHOT.tight[0]} to={SHOT.tight[1]} name="tight: the post">
      <TightShot />
    </Window>
    <Window from={SHOT.chair[0]} to={SHOT.chair[1]} name="chair">
      <ChairShot from={SHOT.chair[0]} to={SHOT.chair[1]} z0={1} z1={1.045} />
    </Window>
    <Window from={SHOT.chairIn[0]} to={SHOT.chairIn[1]} name="chair, closer">
      <ChairShot from={SHOT.chairIn[0]} to={SHOT.chairIn[1]} z0={1.3} z1={1.36} />
    </Window>

    <Window from={win(GIVE).from} to={win(GIVE).to} name={GIVE.text}>
      <Line text={GIVE.text} y={GIVE_AT.y} size={GIVE_AT.size} hold={win(GIVE).to - win(GIVE).from} push={0.03} />
    </Window>
    <Window from={win(WORKS).from} to={win(WORKS).to} name={WORKS.text}>
      <LeftLine text={WORKS_TEXT} y={WORKS_AT.y} size={WORKS_AT.size} hold={win(WORKS).to - win(WORKS).from} />
    </Window>
    <Window from={win(NOT).from} to={win(NOT).to} name={NOT.text}>
      <LeftLine text={NOT_TEXT} y={NOT_AT.y} size={NOT_AT.size} hold={win(NOT).to - win(NOT).from} push={0.025} />
    </Window>
  </TStage>
);
