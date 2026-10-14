import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FRAMING_MOVE, GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { LogoSting } from '../../../lib/sting';
import { Dot, LOGO_DOTS, LOGO_DOT_D } from '../../../lib/Logo';
import { ms } from '../../../theme';
import { PANEL, Panel, clamp } from '../Panel';

/**
 * built: "That's why I built Mysocial." The turn of the film, on the zoom.
 *
 * The camera pushes in on his face (the film's 16-frame move). As it settles
 * the words land on the glass above his head, one by one with his voice, big:
 * "That's why I built". Three dots come out of the depth behind them, from
 * where the name will stand, unwinding on a helix with light trails; the line
 * lifts and shrinks to make room; the dots hang a breath in a loose triangle
 * and snap into the Mysocial mark exactly on "Mysocial". On the lock: a soft
 * full-canvas flash, a bloom in the mark's colours, a ring, the quick house
 * lock sting (D), and "Mysocial" rises beside the mark. Then one sweep of the
 * mark's light runs across the lockup, and it holds, drifting, until the cut.
 *
 * Readable things stay in the top band (panel-local y 0–340, white with a deep
 * shadow, as in OverTitle); the scrim, bloom and flash are atmosphere on the
 * full canvas. Nothing is drawn on screen that he doesn't say; the mark is the
 * real geometry (LOGO_DOTS). No figures, so nothing to source.
 *
 * Timing follows his words: "why" and "built" land their words, "Mysocial" is
 * the lock. The flight scales down when he says it fast, and everything holds
 * if the beat runs long.
 */

/* ------------------------------------------------------------------ geometry (panel px) */

/** Readable band: on the zoom his head starts about 330 px into the panel. */
const BAND = 340;
/** The film's push (FRAMING_MOVE frames, ease in-out) has covered the band with his take by about frame 10. */
const ENTER = Math.round(FRAMING_MOVE * 0.62);
const SHADOW = '0 4px 14px rgba(0,0,0,0.6), 0 20px 60px rgba(0,0,0,0.4)';
const TRACK = -0.045;
/** In a line-height-1 box of BR Sonoma the caps sit from 0.17 to 0.87 em (ascent 974, descent 234, cap 700 per 1000): cap centre at 0.52 em. */
const CAP_C = 0.52;

/** Line 1, "That's why I built": lands big in the middle of the band, then lifts and shrinks over the name. */
const LINE1: Array<{ text: string; group: 0 | 1 }> = [
  { text: "That's", group: 0 },
  { text: 'why', group: 0 },
  { text: 'I', group: 1 },
  { text: 'built', group: 1 },
];
const L1 = { size: 112, y0: 116, y1: 86, s1: 0.56 };

/** Line 2, the lockup: the mark, then "Mysocial" at NAME_SIZE. */
const NAME = 'Mysocial';
const NAME_SIZE = 150;
/** BR Sonoma Bold advance widths (em) of M y s o c i a l, from BRSonoma-Bold.otf (hmtx), so the glint and the centring are exact. */
const ADV = [0.925, 0.573, 0.521, 0.617, 0.607, 0.268, 0.595, 0.268];
const LETTER_W = ADV.map((a) => (a + TRACK) * NAME_SIZE);
const LETTER_X = LETTER_W.map((_, i) => LETTER_W.slice(0, i).reduce((n, w) => n + w, 0));
const NAME_W = LETTER_W.reduce((n, w) => n + w, 0);
/** The mark's box (its dots fill it: diameter 0.4272 of the box). */
const S = 146;
const GAP = 30;
const MARK_X = (PANEL.width - (S + GAP + NAME_W)) / 2;
const NAME_X = MARK_X + S + GAP;
const L2_CY = 246;
const NAME_TOP = L2_CY - CAP_C * NAME_SIZE;
const MARK_TOP = L2_CY - S / 2;

/* ------------------------------------------------------------------ the flight (adapted from mk/Close.tsx) */

const D = S * LOGO_DOT_D;
const CU = (LOGO_DOTS[0].u + LOGO_DOTS[1].u + LOGO_DOTS[2].u) / 3;
const CV = (LOGO_DOTS[0].v + LOGO_DOTS[1].v + LOGO_DOTS[2].v) / 3;
/** The mark's centroid in band px. */
const MC = { x: MARK_X + CU * S, y: MARK_TOP + CV * S };
/** Where the dots come out of the depth: the far end of where the name will stand, so they sweep the band to the mark. */
const VP = { x: NAME_X + NAME_W * 0.7, y: L2_CY + 8 };
const LENS = 1000;
const DEPTH = 4200;
const TWIST = 0.85 * 2 * Math.PI;
const FAR = 1.4;
/** Frames before the lock each dot arrives, by LOGO_DOTS index (0 bottom-left, 1 top, 2 bottom-right): top first, then clockwise. */
const ARR = [8, 12, 10] as const;
const FLY = 16;
/** They hang in a loose triangle from BREATH frames before the lock, then snap together over the last SNAP. */
const BREATH = 7;
const SNAP = 4;
const eDepth = Easing.bezier(0.3, 0, 0.18, 1);
const eTwist = Easing.bezier(0.2, 0.15, 0.25, 1);
const eWide = Easing.bezier(0.2, 0, 0.3, 1);
const eSnap = Easing.in(Easing.cubic);
const eBreath = Easing.inOut(Easing.sin);

/** Everything a piece needs to know about the beat. `k` < 1 compresses the flight when he says it fast. */
type Timing = { words: [number, number]; lock: number; room: number; k: number; frames: number };

/** The triangle's radius (× the mark's own), its turn (rad) and its lean toward the lens, at u frames from the lock. */
const spread = (u: number, k: number) =>
  u < -SNAP * k
    ? interpolate(u, [-BREATH * k, -SNAP * k], [1.38, 1.5], { ...clamp, easing: eBreath })
    : interpolate(u, [-SNAP * k, 0], [1.5, 1], { ...clamp, easing: eSnap });
const spin = (u: number, k: number) =>
  ((u < -SNAP * k
    ? interpolate(u, [-(ARR[1] + FLY) * k, -SNAP * k], [-34, -11], clamp)
    : interpolate(u, [-SNAP * k, 0], [-11, 0], { ...clamp, easing: eSnap })) *
    Math.PI) /
  180;
const lean = (u: number, k: number) =>
  u < -SNAP * k
    ? interpolate(u, [-BREATH * k, -SNAP * k], [1, 1.06], { ...clamp, easing: eBreath })
    : interpolate(u, [-SNAP * k, 0], [1.06, 1], { ...clamp, easing: eSnap });
/** The lock: a quick swell and a small recoil, settled in about 15 frames. */
const pulse = (u: number) => (u <= 0 ? 1 : 1 + 0.11 * Math.exp(-u / 4) * Math.sin((Math.PI * u) / 6));

/**
 * Dot i at u frames from the lock, in band px. Each dot travels straight at the
 * screen to its place in the (turning, breathing) triangle; seen through a lens
 * centred on VP it rushes out of the name's spot, growing, to the mark. From
 * the lock on it is exactly LOGO_DOTS[i]: the real mark.
 */
const dotAt = (i: number, u: number, k: number) => {
  const arrive = -ARR[i] * k;
  const p = interpolate(u, [arrive - FLY * k, arrive], [0, 1], clamp);
  const s = LENS / (LENS + DEPTH * (1 - eDepth(p)));
  const th = spin(u, k) - TWIST * (1 - eTwist(p));
  const ox = (LOGO_DOTS[i].u - CU) * S;
  const oy = (LOGO_DOTS[i].v - CV) * S;
  const f = spread(u, k) * (1 + FAR * (1 - eWide(p)));
  const wx = MC.x + (ox * Math.cos(th) - oy * Math.sin(th)) * f;
  const wy = MC.y + (ox * Math.sin(th) + oy * Math.cos(th)) * f;
  return { x: VP.x + (wx - VP.x) * s, y: VP.y + (wy - VP.y) * s, d: D * s * lean(u, k), s, p };
};

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const haze = (s: number) => 0.55 + 0.45 * smooth(0.25, 0.75, s);
const defocus = (s: number) => 3.5 * (1 - smooth(0.3, 0.85, s));
const blurOf = (px: number) => (px > 0.05 ? `blur(${px.toFixed(2)}px)` : undefined);

/** The light that runs across the lockup after the lock: its centre in band px. */
const sweepX = (u: number) => interpolate(u, [4, 20], [MARK_X - 90, NAME_X + NAME_W + 130], { ...clamp, easing: Easing.inOut(Easing.cubic) });

/** A slanted band of light centred (at mid-height) on x = c px of a w × h element. */
const ANG = (105 * Math.PI) / 180;
const sweepGradient = (c: number, w: number, h: number, stops: Array<[number, string]>) => {
  const len = Math.abs(w * Math.sin(ANG)) + Math.abs(h * Math.cos(ANG));
  const base = (c - w / 2) * Math.sin(ANG) + len / 2;
  return `linear-gradient(105deg, ${stops.map(([o, col]) => `${col} ${(base + o).toFixed(1)}px`).join(', ')})`;
};

/* ------------------------------------------------------------------ pieces (each reads the frame itself) */

/** Line 1: each word lands on the glass (from large and soft, like the push), then the line lifts and shrinks over the name. */
const LineOne: React.FC<{ T: Timing }> = ({ T }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const room = spring({ frame: frame - T.room, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const y = interpolate(room, [0, 1], [L1.y0, L1.y1]);
  const sc = interpolate(room, [0, 1], [1, L1.s1]);
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: y - CAP_C * L1.size,
        display: 'flex',
        justifyContent: 'center',
        transformOrigin: `50% ${CAP_C * L1.size}px`,
        scale: String(sc),
        opacity: 1 - 0.08 * room,
      }}
    >
      {LINE1.map((w, i) => {
        // "That's" lands as the push settles, "why" on its word; "I" just before "built" (no anchor on a
        // one-letter word Whisper might drop), "built" on its word.
        const first = LINE1.findIndex((x) => x.group === w.group) === i;
        const landAt = w.group === 0 ? (first ? ENTER : T.words[0]) : first ? T.words[1] - 4 : T.words[1];
        const p = spring({ frame: frame - landAt, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 9 });
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              marginLeft: i === 0 ? 0 : '0.175em',
              fontSize: L1.size,
              fontWeight: 700,
              letterSpacing: `${TRACK}em`,
              lineHeight: 1,
              whiteSpace: 'pre',
              color: ms.white,
              textShadow: SHADOW,
              scale: String(1.38 - 0.38 * p),
              opacity: interpolate(p, [0, 0.45], [0, 1], clamp),
              filter: blurOf((1 - p) * 10),
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

const GHOSTS = 6;
const GHOST_GAP = 0.75;

/** The three dots: their flight, trails, the lock pulse and the glint. Drawn in band px. */
const Mark: React.FC<{ T: Timing }> = ({ T }) => {
  const frame = useCurrentFrame();
  const u = frame - T.lock;
  const first = -(ARR[1] + FLY) * T.k;
  if (u < first) return null;
  const dots = [0, 1, 2].map((i) => ({ i, ...dotAt(i, u, T.k) }));
  const trails = dots.flatMap(({ i, x, y }) => {
    const before = dotAt(i, u - 1, T.k);
    const gate = u < 0 ? interpolate(Math.hypot(x - before.x, y - before.y), [2.5, 14], [0, 1], clamp) : 0;
    if (gate <= 0) return [];
    return Array.from({ length: GHOSTS }, (_, j) => {
      const g = dotAt(i, u - (j + 1) * GHOST_GAP, T.k);
      if (g.p <= 0) return null;
      const d = g.d * (1 - 0.04 * (j + 1));
      const o = gate * 0.32 * (1 - (j + 1) / (GHOSTS + 1)) * haze(g.s);
      return <Dot key={`${i}-${j}`} size={d} style={{ position: 'absolute', left: g.x - d / 2, top: g.y - d / 2, opacity: o, filter: blurOf(defocus(g.s) + j * 0.5) }} />;
    });
  });
  const pl = pulse(u);
  const glintC = sweepX(u) - MARK_X;
  const glint = u >= 4 && glintC > -80 && glintC < S + 80;
  const mask = LOGO_DOTS.map(({ u: du, v }) => `radial-gradient(circle ${D / 2}px at ${du * S}px ${v * S}px, #000 ${D / 2 - 0.75}px, transparent ${D / 2}px)`).join(', ');
  return (
    <div style={{ position: 'absolute', inset: 0, transformOrigin: `${MC.x}px ${MC.y}px`, scale: String(pl) }}>
      {trails}
      {[...dots]
        .sort((a, b) => a.s - b.s)
        .map(({ i, x, y, d, s, p }) =>
          p <= 0 ? null : (
            <Dot
              key={i}
              size={d}
              style={{
                position: 'absolute',
                left: x - d / 2,
                top: y - d / 2,
                opacity: haze(s) * interpolate(p, [0, 0.12], [0, 1], clamp),
                filter: blurOf(defocus(s)),
                boxShadow: `0 ${(4 * s).toFixed(1)}px ${(16 * s).toFixed(1)}px rgba(0,0,0,${(0.4 * s).toFixed(3)})`,
              }}
            />
          ),
        )}
      {glint ? (
        <div
          style={{
            position: 'absolute',
            left: MARK_X,
            top: MARK_TOP,
            width: S,
            height: S,
            WebkitMaskImage: mask,
            maskImage: mask,
            background: sweepGradient(glintC, S, S, [
              [-60, 'rgba(255,255,255,0)'],
              [0, 'rgba(255,255,255,0.7)'],
              [60, 'rgba(255,255,255,0)'],
            ]),
          }}
        />
      ) : null}
    </div>
  );
};

/** On the lock a ring in the mark's gradient leaves it, with a thin echo; both gone in about 18 frames. */
const Rings: React.FC<{ T: Timing }> = ({ T }) => {
  const u = useCurrentFrame() - T.lock;
  const out = Easing.out(Easing.cubic);
  const ring = (at: number, len: number, reach: number, w0: number, w1: number, o: number, id: string) => {
    const a = interpolate(u, [at, at + len], [0, 1], clamp);
    if (a <= 0 || a >= 1) return null;
    const r = S * (0.56 + reach * out(a));
    const w = w0 + (w1 - w0) * a;
    return (
      <svg key={id} width={2 * (r + w)} height={2 * (r + w)} style={{ position: 'absolute', left: MC.x - r - w, top: MC.y - r - w, overflow: 'visible', opacity: o * Math.pow(1 - a, 1.6) }}>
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
      {ring(2, 15, 0.7, 3, 1, 0.45, 'built-echo')}
      {ring(0, 17, 0.9, 7, 2, 0.9, 'built-ring')}
    </>
  );
};

/** "Mysocial" rises beside the mark on the lock, letter by letter; then the mark's light runs through it. */
const Name: React.FC<{ T: Timing }> = ({ T }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = frame - T.lock;
  const xs = sweepX(u) - NAME_X;
  const glinting = u >= 4 && xs > -120 && xs < NAME_W + 120;
  return (
    <div style={{ position: 'absolute', left: NAME_X, top: NAME_TOP, height: NAME_SIZE, whiteSpace: 'pre', fontSize: NAME_SIZE, fontWeight: 700, letterSpacing: `${TRACK}em`, lineHeight: 1 }}>
      {[...NAME].map((ch, i) => {
        const p = spring({ frame: u + 2 - i * 0.7, fps, config: { damping: 200, mass: 0.5, stiffness: 180 }, durationInFrames: 10 });
        if (p <= 0.001) return null;
        return (
          <span
            key={i}
            style={{
              position: 'absolute',
              left: LETTER_X[i],
              top: 0,
              width: LETTER_W[i],
              color: ms.white,
              textShadow: SHADOW,
              translate: `0px ${((1 - p) * 0.32).toFixed(4)}em`,
              opacity: interpolate(p, [0, 0.4], [0, 1], clamp),
              filter: blurOf((1 - p) * 5),
            }}
          >
            {ch}
            {glinting ? (
              <span
                style={{
                  position: 'absolute',
                  inset: 0,
                  color: 'transparent',
                  textShadow: 'none',
                  backgroundImage: sweepGradient(xs - LETTER_X[i], LETTER_W[i], NAME_SIZE, [
                    [-120, 'rgba(86,204,242,0)'],
                    [-42, 'rgba(86,204,242,0.95)'],
                    [0, 'rgba(61,155,249,1)'],
                    [36, 'rgba(37,110,255,0.9)'],
                    [112, 'rgba(37,110,255,0)'],
                  ]),
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                }}
              >
                {ch}
              </span>
            ) : null}
          </span>
        );
      })}
    </div>
  );
};

/** The band's camera: a slow push-in across the beat, and a small kick on the lock. */
const Band: React.FC<{ T: Timing; children: React.ReactNode }> = ({ T, children }) => {
  const frame = useCurrentFrame();
  const u = frame - T.lock;
  const push = interpolate(frame, [ENTER, Math.max(ENTER + 1, T.frames)], [0.985, 1.025], clamp);
  const kick = u <= 0 ? 0 : 0.02 * Math.exp(-u / 5) * Math.sin((Math.PI * u) / 7);
  const x = interpolate(frame, [ENTER, Math.max(ENTER + 1, T.frames)], [6, -6], clamp);
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: PANEL.width, height: BAND, transformOrigin: `${PANEL.width / 2}px ${L2_CY - 30}px`, translate: `${x.toFixed(2)}px 0px`, scale: String(push + kick) }}>
      {children}
    </div>
  );
};

/**
 * Atmosphere, full canvas (drawn from the panel's origin at canvas 70, 250):
 * a soft scrim at the top so white type reads whatever the room behind him,
 * and the bloom in the mark's colours that gathers before the lock, floods on
 * it and settles to a halo. Neither reaches his face with any weight.
 */
const Atmosphere: React.FC<{ T: Timing }> = ({ T }) => {
  const frame = useCurrentFrame();
  const u = frame - T.lock;
  const scrim = interpolate(frame, [ENTER + 1, ENTER + 7], [0, 1], clamp);
  const a = interpolate(u, [-10, 0, 2, 16], [0, 0.16, 0.42, 0.2], clamp);
  const r = interpolate(u, [-10, 0, 3, 16], [110, 190, 300, 230], clamp);
  const x = PANEL.left + MC.x;
  const y = PANEL.top + MC.y;
  const c = (m: number, rgb: string) => `rgba(${rgb},${(a * m).toFixed(4)})`;
  return (
    <div style={{ position: 'absolute', left: -PANEL.left, top: -PANEL.top, width: 1080, height: 1920, pointerEvents: 'none' }}>
      <AbsoluteFill
        style={{
          opacity: scrim,
          background: 'linear-gradient(180deg, rgba(0,0,0,0.36) 0px, rgba(0,0,0,0.3) 300px, rgba(0,0,0,0.14) 520px, rgba(0,0,0,0.04) 620px, rgba(0,0,0,0) 700px)',
        }}
      />
      {a > 0 ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle ${r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, ${c(0.9, '255,255,255')} 0%, ${c(1, '86,204,242')} 14%, ${c(0.62, '78,190,245')} 32%, ${c(0.3, '61,155,249')} 52%, ${c(0.1, '50,135,252')} 72%, rgba(37,110,255,0) 100%)`,
          }}
        />
      ) : null}
    </div>
  );
};

/** A subtle white flash over the whole canvas on the lock: 0.2 for a frame, gone in four. */
const FlashFrame: React.FC<{ T: Timing }> = ({ T }) => {
  const u = useCurrentFrame() - T.lock;
  const o = interpolate(u, [-1, 0, 1, 4], [0, 0.2, 0.11, 0], clamp);
  if (o <= 0) return null;
  return <div style={{ position: 'absolute', left: -PANEL.left, top: -PANEL.top, width: 1080, height: 1920, background: `rgba(255,255,255,${o.toFixed(3)})`, pointerEvents: 'none' }} />;
};

/* ------------------------------------------------------------------ the scene */

export const Built: React.FC<GraphicProps> = ({ at, frames }) => {
  // "That's" opens the beat (frame 0) but the band is still the light ground until the push covers it.
  const why = Math.max(at('why'), ENTER + 3);
  const built = Math.max(at('built'), why + 6);
  const lock = Math.max(at('Mysocial'), built + 2, ENTER + 10);
  const T: Timing = {
    words: [why, built],
    lock,
    room: Math.max(lock - 10, built + 4),
    k: interpolate(lock - ENTER, [14, 27], [0.55, 1], clamp),
    frames,
  };
  return (
    <Panel
      drift={false}
      sfx={
        <>
          {/* the push in on his face: a pass-by whoosh peaking mid-move */}
          <Sfx src={whoosh.air.src} at={Math.round(FRAMING_MOVE / 2) - Math.round(whoosh.air.peak * 30)} volume={0.26} />
          {/* the words landing on the glass */}
          <Sfx src={asmr.swishSoft} at={ENTER} volume={0.16} />
          <Sfx src={asmr.tick(0)} at={why + 2} volume={0.16} />
          <Sfx src={asmr.tick(2)} at={built + 2} volume={0.18} />
          {/* the quick house lock (sting D: a swish while they fly, thump, click, sparkle), over in half a second under his voice */}
          <LogoSting at={lock} variant="D" />
        </>
      }
    >
      <Atmosphere T={T} />
      <Band T={T}>
        <Rings T={T} />
        <Mark T={T} />
        <Name T={T} />
        <LineOne T={T} />
      </Band>
      <FlashFrame T={T} />
    </Panel>
  );
};
