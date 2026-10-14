import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { LogoSting } from '../../../lib/sting';
import { Dot, LOGO_DOTS, LOGO_DOT_D } from '../../../lib/Logo';
import { ArrowUpRight } from '../../../lib/icons';
import { ms } from '../../../theme';
import { BOX, LightSweep, Stage, clamp } from './common';

/**
 * The close, the film's last frame. We cut into a rush: three dots at three
 * depths come out of deep space toward the lens on a helix (rack focus, light
 * trails), hang one breath in a loose triangle as the camera creeps in, then
 * snap into the Mysocial mark dead centre. The house choir sting lands on the
 * lock; light floods out, a ring leaves the mark, a glint crosses it. The
 * camera pulls back to the end card as "Mysocial" rises, the mysocial.io pill
 * opens out of a dot, "Free to start" lands, and the card holds still for the
 * last 30 frames.
 *
 * Everything that moves is computed inside child components (each calls
 * useCurrentFrame itself), so Stage's motion blur samples it per sub-frame.
 */

/* ------------------------------------------------------------------ timing (frames) */

/** The dots meet: the sting's landing. */
const LOCK = 28;
/** Each dot's flight out of the depth. */
const FLY = 26;
/** Arrival of each dot by LOGO_DOTS index (0 bottom-left, 1 top, 2 bottom-right): top, then clockwise. */
const ARRIVE = [19, 13, 16] as const;
/** All three hang in a loose triangle and draw a breath … */
const BREATH = 20;
/** … then snap together. */
const SNAP = 24;
const CAM_AT = LOCK + 5;
const NAME_AT = LOCK + 12;
const PILL_AT = LOCK + 19;
const CTA_AT = LOCK + 26;
/** Everything has landed by about frame 68; the card then holds still for the last 30 frames. */
export const LEN = 98;
/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = { lock: LOCK, name: NAME_AT, pill: PILL_AT, cta: CTA_AT, landed: 68 } as const;

/* ------------------------------------------------------------------ layout (box px, the settled end card) */

/** The mark on the end card; the camera's zoom at the lock (the mark locks ~430 px, dead centre of the safe area). */
const S = 320;
const Z0 = 1.35;
const M = { x: BOX.width / 2, y: 296 };
const NAME = 'Mysocial';
const NAME_SIZE = 180;
const NAME_TOP = 462;
const PILL_TOP = 748;
const PILL_SIZE = 68;
const PILL_H = 136;
const CTA_TOP = 920;
const CTA_SIZE = 56;

/* ------------------------------------------------------------------ the flight */

const D = S * LOGO_DOT_D;
/** The dots' centroid in the mark's box: they sit on a circle around it, a third of a turn apart. */
const CU = (LOGO_DOTS[0].u + LOGO_DOTS[1].u + LOGO_DOTS[2].u) / 3;
const CV = (LOGO_DOTS[0].v + LOGO_DOTS[1].v + LOGO_DOTS[2].v) / 3;
/** Perspective: a dot DEPTH px behind the card, through a LENS px lens, shows at LENS / (LENS + depth) of its size. */
const LENS = 1000;
const DEPTH = 4200;
/** Turns of the helix each dot unwinds on its way in, and how much wider the helix is in the distance. */
const TWIST = 0.85 * 2 * Math.PI;
const FAR = 1.4;
const eDepth = Easing.bezier(0.3, 0, 0.18, 1);
const eTwist = Easing.bezier(0.2, 0.15, 0.25, 1);
const eWide = Easing.bezier(0.2, 0, 0.3, 1);
const eSnap = Easing.in(Easing.cubic);
const eBreath = Easing.inOut(Easing.sin);

/** The triangle's radius (× the mark's own): loose while they gather, a breath out, then the snap. */
const spread = (t: number) =>
  t < SNAP ? interpolate(t, [BREATH, SNAP], [1.7, 1.84], { ...clamp, easing: eBreath }) : interpolate(t, [SNAP, LOCK], [1.84, 1], { ...clamp, easing: eSnap });
/** The triangle's turn (rad): a slow clockwise drift, then the twist home on the snap. */
const spin = (t: number) =>
  ((t < SNAP ? interpolate(t, [-12, SNAP], [-34, -11], clamp) : interpolate(t, [SNAP, LOCK], [-11, 0], { ...clamp, easing: eSnap })) * Math.PI) / 180;
/** On the breath the dots lean toward the lens a touch, and settle back as they snap. */
const lean = (t: number) =>
  t < SNAP ? interpolate(t, [BREATH, SNAP], [1, 1.05], { ...clamp, easing: eBreath }) : interpolate(t, [SNAP, LOCK], [1.05, 1], { ...clamp, easing: eSnap });
/** The lock: a quick swell and a small recoil, settled in about 15 frames. */
const pulse = (t: number) => (t <= LOCK ? 1 : 1 + 0.11 * Math.exp(-(t - LOCK) / 4) * Math.sin((Math.PI * (t - LOCK)) / 6));

/**
 * Dot k at (fractional) frame t, in the mark's own box (0…S). From LOCK on it
 * is exactly LOGO_DOTS[k] (spread 1, turn 0, scale 1): the real mark.
 */
const dotAt = (k: number, t: number) => {
  const p = interpolate(t, [ARRIVE[k] - FLY, ARRIVE[k]], [0, 1], clamp);
  const s = LENS / (LENS + DEPTH * (1 - eDepth(p)));
  const th = spin(t) - TWIST * (1 - eTwist(p));
  const ox = (LOGO_DOTS[k].u - CU) * S;
  const oy = (LOGO_DOTS[k].v - CV) * S;
  const f = spread(t) * (1 + FAR * (1 - eWide(p))) * s;
  return {
    x: CU * S + (ox * Math.cos(th) - oy * Math.sin(th)) * f,
    y: CV * S + (ox * Math.sin(th) + oy * Math.cos(th)) * f,
    d: D * s * lean(t),
    s,
  };
};

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** Far dots are paler (air between them and us) … */
const haze = (s: number) => 0.62 + 0.38 * smooth(0.25, 0.75, s);
/** … and a little soft: the lens racks to the card as they arrive. */
const defocus = (s: number) => 3.5 * (1 - smooth(0.3, 0.85, s));
const blurOf = (px: number) => (px > 0.05 ? `blur(${px.toFixed(2)}px)` : undefined);

/** The camera: creeping in through the flight and the breath, still on the lock, then pulling back to the end card. */
const useCam = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const creep = interpolate(frame, [0, LOCK], [0.94, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const cam = spring({ frame: frame - CAM_AT, fps, config: { damping: 200, mass: 0.9 }, durationInFrames: 26 });
  return { k: (Z0 + (1 - Z0) * cam) * creep, y: interpolate(cam, [0, 1], [BOX.height / 2, M.y]) };
};

/* ------------------------------------------------------------------ pieces */

const GHOSTS = 7;
const GHOST_GAP = 0.75;

/** The three dots, their light trails, the lock pulse and the glint. In the mark's own box. */
const Mark: React.FC = () => {
  const t = useCurrentFrame();
  const dots = [0, 1, 2].map((k) => ({ k, ...dotAt(k, t) }));
  const trails = dots.flatMap(({ k, x, y }) => {
    const before = dotAt(k, t - 1);
    const gate = t < LOCK ? interpolate(Math.hypot(x - before.x, y - before.y) * Z0, [3, 16], [0, 1], clamp) : 0;
    if (gate <= 0) return [];
    return Array.from({ length: GHOSTS }, (_, j) => {
      const g = dotAt(k, t - (j + 1) * GHOST_GAP);
      const d = g.d * (1 - 0.035 * (j + 1));
      const o = gate * 0.3 * (1 - (j + 1) / (GHOSTS + 1)) * haze(g.s);
      return <Dot key={`${k}-${j}`} size={d} style={{ position: 'absolute', left: g.x - d / 2, top: g.y - d / 2, opacity: o, filter: blurOf(defocus(g.s) + j * 0.5) }} />;
    });
  });
  const glint = interpolate(t, [LOCK + 6, LOCK + 18], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const mask = LOGO_DOTS.map(({ u, v }) => `radial-gradient(circle ${D / 2}px at ${u * S}px ${v * S}px, #000 ${D / 2 - 0.75}px, transparent ${D / 2}px)`).join(', ');
  return (
    <div style={{ position: 'absolute', left: M.x - S / 2, top: M.y - S / 2, width: S, height: S, scale: String(pulse(t)) }}>
      {trails}
      {[...dots]
        .sort((a, b) => a.s - b.s)
        .map(({ k, x, y, d, s }) => (
          <Dot key={k} size={d} style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, opacity: haze(s), filter: blurOf(defocus(s)) }} />
        ))}
      {glint > 0 && glint < 1 ? (
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', WebkitMaskImage: mask, maskImage: mask }}>
          <LightSweep p={glint} angle={24} width={0.36} color="255,255,255" opacity={0.6} />
        </div>
      ) : null}
    </div>
  );
};

/** On the lock a ring in the mark's gradient leaves it, a thin echo behind it; both are gone before the name. */
const Rings: React.FC = () => {
  const t = useCurrentFrame();
  const out = Easing.out(Easing.cubic);
  const ring = (at: number, len: number, reach: number, w0: number, w1: number, o: number, id: string) => {
    const a = interpolate(t, [at, at + len], [0, 1], clamp);
    if (a <= 0 || a >= 1) return null;
    const r = S * (0.56 + reach * out(a));
    const w = w0 + (w1 - w0) * a;
    return (
      <svg key={id} width={2 * (r + w)} height={2 * (r + w)} style={{ position: 'absolute', left: M.x - r - w, top: M.y - r - w, overflow: 'visible', opacity: o * Math.pow(1 - a, 1.6) }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={ms.logo.a} />
            <stop offset="0.52" stopColor={ms.logo.b} />
            <stop offset="1" stopColor={ms.logo.c} />
          </linearGradient>
        </defs>
        <circle cx={r + w} cy={r + w} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={w} />
      </svg>
    );
  };
  return (
    <>
      {ring(LOCK + 3, 16, 0.95, 3, 1, 0.4, 'close-echo')}
      {ring(LOCK, 18, 1.2, 8, 2.5, 0.9, 'close-ring')}
    </>
  );
};

/** "Mysocial" rises letter by letter out of a line under the mark. */
const Name: React.FC = () => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: NAME_TOP, height: NAME_SIZE * 1.3, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
      <div style={{ fontSize: NAME_SIZE, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.3, color: ms.ink, whiteSpace: 'pre' }}>
        {[...NAME].map((ch, i) => {
          const p = spring({ frame: t - NAME_AT - i * 1.3, fps, config: { damping: 200, mass: 0.5, stiffness: 180 }, durationInFrames: 14 });
          return (
            <span key={i} style={{ display: 'inline-block', translate: `0px ${(1 - p) * 1.05}em`, opacity: interpolate(p, [0, 0.35], [0, 1], clamp) }}>
              {ch}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/** The way in: a dark dot pops, opens into the mysocial.io pill, the words arrive. */
const Pill: React.FC<{ url: string }> = ({ url }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (t < PILL_AT) return null;
  const pop = spring({ frame: t - PILL_AT, fps, config: { damping: 13, mass: 0.5, stiffness: 210 }, durationInFrames: 14 });
  const open = spring({ frame: t - PILL_AT - 4, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const words = interpolate(open, [0.35, 0.95], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: PILL_TOP, display: 'flex', justifyContent: 'center' }}>
      <div style={{ scale: String(pop), filter: `drop-shadow(0px 18px 32px rgba(29,29,31,${(0.2 * open).toFixed(3)}))` }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            height: PILL_H,
            boxSizing: 'border-box',
            padding: '0 54px 0 64px',
            borderRadius: 999,
            background: ms.ink,
            color: ms.white,
            fontSize: PILL_SIZE,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
            clipPath: `inset(0px calc((50% - ${PILL_H / 2}px) * ${(1 - open).toFixed(4)}) round ${PILL_H / 2}px)`,
          }}
        >
          <span style={{ opacity: words, translate: `0px ${(1 - words) * 14}px` }}>{url}</span>
          <span style={{ display: 'flex', opacity: words, translate: `${(1 - words) * -10}px ${(1 - words) * 10}px` }}>
            <ArrowUpRight size={58} color={ms.white} />
          </span>
        </div>
      </div>
    </div>
  );
};

/** "Free to start" rises out of a line under the pill. */
const Cta: React.FC<{ text: string }> = ({ text }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: t - CTA_AT, fps, config: { damping: 200, mass: 0.55 }, durationInFrames: 14 });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: CTA_TOP, height: CTA_SIZE * 1.35, overflow: 'hidden', textAlign: 'center' }}>
      <div style={{ fontSize: CTA_SIZE, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.35, color: ms.ink2, translate: `0px ${(1 - p) * 1.1}em`, opacity: interpolate(p, [0, 0.4], [0, 1], clamp) }}>
        {text}
      </div>
    </div>
  );
};

/** The end card in its own coordinates, under the camera (zoomed about the mark, then the pull-back). */
const Card: React.FC<{ url: string; cta: string }> = ({ url, cta }) => {
  const { k, y } = useCam();
  return (
    <div style={{ position: 'absolute', inset: 0, transformOrigin: `${M.x}px ${M.y}px`, transform: `translateY(${y - M.y}px) scale(${k})` }}>
      <Rings />
      <Mark />
      <Name />
      <Pill url={url} />
      <Cta text={cta} />
    </div>
  );
};

/**
 * The light, full canvas: a white pool and a soft glow in the mark's colours
 * (a Gaussian falloff, so no disc edge). Faint and far on the cut, gathering
 * on the breath, flooding out on the lock, settling to a soft halo on the card.
 */
const Light: React.FC = () => {
  const t = useCurrentFrame();
  const { k, y } = useCam();
  const x = BOX.left + BOX.width / 2;
  const cy = BOX.top + y;
  const a = interpolate(t, [0, BREATH, SNAP, LOCK, LOCK + 2, LOCK + 24], [0.14, 0.2, 0.28, 0.36, 0.44, 0.18], clamp);
  const r = interpolate(t, [0, LOCK, LOCK + 3, LOCK + 24], [1.5, 1.7, 3, 2.1], clamp) * S * k;
  const pool = interpolate(t, [BREATH - 6, LOCK, LOCK + 3, LOCK + 24], [0, 0.6, 1, 0.85], clamp);
  const glow = (m: number, c: string) => `rgba(${c},${(a * m).toFixed(4)})`;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: pool,
          background: `radial-gradient(circle ${(S * 1.3 * k).toFixed(1)}px at ${x}px ${cy.toFixed(1)}px, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.5) 40%, rgba(255,255,255,0) 100%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle ${r.toFixed(1)}px at ${x}px ${cy.toFixed(1)}px, ${glow(1, '86,204,242')} 0%, ${glow(0.8, '78,190,245')} 20%, ${glow(0.4, '61,155,249')} 40%, ${glow(0.13, '50,135,252')} 60%, ${glow(0.027, '37,110,255')} 80%, rgba(37,110,255,0) 100%)`,
        }}
      />
    </>
  );
};

export const Close: React.FC<{ url?: string; cta?: string }> = ({ url = 'mysocial.io', cta = 'Free to start' }) => (
  <Stage
    blur={6}
    back={<Light />}
    sfx={
      <>
        {/* the house logo reveal (choir, Mustafa's pick): it swells under the flight and lands on the lock */}
        <LogoSting at={LOCK} />
        <Sfx src={asmr.pop(3)} at={PILL_AT + 2} volume={0.4} />
        <Sfx src={asmr.swishSoft} at={PILL_AT + 5} volume={0.22} />
        <Sfx src={asmr.tick(1)} at={CTA_AT + 4} volume={0.24} />
      </>
    }
  >
    <Card url={url} cta={cta} />
  </Stage>
);
