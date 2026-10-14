import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { Dot } from '../../../lib/Logo';
import { readFrames } from '../../../lib/read';
import { logoGradient, ms } from '../../../theme';
import { kit, openedIllustrative, viewersCopy } from '../../../films/talk/media-kit/data';
import { BOX, Bloom, CANVAS, LinkPill, Stage, clamp, springs } from './common';

/**
 * Opened: "It tells you / who opened it." The feature nobody else has, made to
 * feel alive (cut 2, 2026-10-11: "more impactful… more cinematic").
 *
 * 1. The line, out of the light. The cut comes from the dark turn punching
 *    through its glowing full stop, so frame 0 is light flooding in, the camera
 *    still travelling forward and settling on the line. Its full stop lands and
 *    beats twice: the live pulse, introduced.
 * 2. Through the line. After ~70% of its reading time the camera flies through
 *    it (the two lines part past the lens) into the kit's world: his avatar with
 *    a live dot, his name and the kit's link, in front of a slowly turning dot
 *    globe (abstract dots, no map, no outlines).
 * 3. Who opened it. Each open is a ping on the globe whose signal arcs into the
 *    kit: the kit pulses, a radar ring ripples out across the globe lighting the
 *    dots it passes, and the visit lands as a row of the kit's real "Viewers"
 *    list (connect-web MediakitPanel/VisitorTable.jsx), drawn the way the
 *    product draws it on a narrow screen: company and when, location and where
 *    they came from, which sections they read (the 8-dot strip) and for how
 *    long. The older visit lands first; the newest inserts on top, as the list
 *    orders them. The camera keeps pushing in, kicked by each ping.
 *
 * There is NO push notification for an open in the product, so none is drawn.
 *
 * ILLUSTRATIVE (data.ts `openedIllustrative`): the visits are the shape of the
 * feature, no real visitor; no company, person or logo. Which dots of the Read
 * strip are lit is illustrative too (READ_ILLUSTRATIVE below: data.ts has no
 * field for it). Ping positions on the globe are abstract, not geography.
 *
 * One accent at a time: the full stop, then the kit's live dot and what it
 * sends out (the pings, the signal, the rings). Everything else is ink and white,
 * apart from the Read strip's lit dots, in the product's own blue.
 */

type Visit = {
  readonly who: string;
  readonly where: string;
  readonly when: string;
  /** Time on the kit, as the product formats it ("1m 40s", "52s"). */
  readonly read?: string;
  /** Referrer host, or "Direct". */
  readonly from?: string;
  /** Section keys read (SECTION_ORDER); falls back to READ_ILLUSTRATIVE. */
  readonly sections?: readonly string[];
};

const LINE = 'It tells you\nwho opened it.';

/* ------------------------------------------------------------------ timing */

/** The line reads through the light from here on. */
const LEGIBLE = 4;
/** The full stop pops in from DOT_AT and has landed by DOT_AT + 4; it beats on landing and again BEAT frames later. */
const DOT_AT = 8;
const DOT_LANDS = DOT_AT + 4;
const BEAT = 18;
/**
 * The fly-through starts once the line has had ~70% of its reading time
 * (one-liner rule); the first ~4 frames of the push still read, hence the -3.
 */
const PUSH_AT = LEGIBLE + Math.round(0.7 * readFrames(LINE.replace('\n', ' '))) - 3;
const PUSH = [PUSH_AT, PUSH_AT + 16] as const;
/** The camera tilts up while it lands, leaving headroom for the Viewers list. */
const TILT = [PUSH_AT + 4, PUSH_AT + 18] as const;
/** A ping on the globe, oldest visit first; its signal takes COMET frames to reach the kit. */
const PINGS = [PUSH_AT + 11, PUSH_AT + 37] as const;
const COMET = 6;
const IMPACTS = PINGS.map((p) => p + 1 + COMET);
/** A visit's row lands in the Viewers list DROP frames after its signal hits the kit. */
const DROP = 7;
const LANDS = IMPACTS.map((i) => i + DROP);
/** The newest row (on top, landed last) holds for ~60% of the reading time of who, where and when. */
const newest = openedIllustrative[0];
export const LEN = LANDS[LANDS.length - 1] + Math.round(0.6 * readFrames(`${newest.who} ${newest.where} · ${newest.when}`));
/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = { dot: DOT_LANDS, push: PUSH[0], pushed: PUSH[1], pings: PINGS, lands: LANDS } as const;

/* ------------------------------------------------------------------ camera */

/**
 * One camera over three planes: the line (z 0), the kit (Z_KIT) and the globe
 * (Z_GLOBE). A plane at depth z draws at scale P / (P - (z + camZ)); the camera
 * looks through (AX, AY) at world y lookY. At rest (after the fly-through) the
 * kit plane is at scale 1, so its world px are screen px.
 */
const P = 1600;
const AX = CANVAS.width / 2;
const AY = 900;
const Z_KIT = -1400;
const Z_GLOBE = -2000;
/** World y of the avatar's centre; at rest it sits at screen y AY + (KIT_Y - LOOK[1]). */
const KIT_Y = 900;
const LOOK = [900, 790] as const;
/** The globe sits right behind the avatar at rest, about 640 px in radius on screen. */
const GLOBE_R = 880;
const GLOBE_Y = LOOK[1] + (KIT_Y - LOOK[1]) * ((P - (Z_GLOBE - Z_KIT)) / P);

/** A soft bump: 0 until t > 0, peaks at 1 when t = tau, then decays. */
const bump = (t: number, tau = 2) => (t <= 0 ? 0 : (t / tau) * Math.exp(1 - t / tau));

const makeCamera = (impacts: readonly number[]) => {
  const camZ = (f: number) => {
    const travel =
      f < 16
        ? interpolate(f, [0, 16], [-320, 0], { ...clamp, easing: Easing.out(Easing.cubic) }) // still moving out of the punch-through, settling
        : f < PUSH[0]
          ? interpolate(f, [16, PUSH[0]], [0, 60], clamp) // a slow push on the line
          : f < PUSH[1]
            ? interpolate(f, PUSH, [60, -Z_KIT], { ...clamp, easing: Easing.inOut(Easing.cubic) }) // through it
            : interpolate(f, [PUSH[1], LEN], [-Z_KIT, -Z_KIT + 145], clamp); // a slow push on the kit
    return travel + impacts.reduce((s, at) => s + 34 * bump(f - at), 0);
  };
  const lookY = (f: number) => interpolate(f, TILT, LOOK, { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const project = (f: number, x: number, y: number, z: number) => {
    const s = P / (P - (z + camZ(f)));
    return { x: AX + (x - AX) * s, y: AY + (y - lookY(f)) * s, s };
  };
  return { camZ, project };
};

/* ------------------------------------------------------------------- globe */

type V3 = { x: number; y: number; z: number };

/** The globe leans its north toward the lens and turns slowly. */
const LEAN = 0.38;
const spin = (f: number) => -0.2 + 0.0022 * f;

const toView = (p: V3, th: number): V3 => {
  const x = p.x * Math.cos(th) + p.z * Math.sin(th);
  const z1 = -p.x * Math.sin(th) + p.z * Math.cos(th);
  return { x, y: p.y * Math.cos(LEAN) - z1 * Math.sin(LEAN), z: p.y * Math.sin(LEAN) + z1 * Math.cos(LEAN) };
};

/** The point of the globe that shows at (u, v), in fractions of its radius from its centre (y down), when it is turned to `th`. */
const fromView = (u: number, v: number, th: number): V3 => {
  const y2 = -v;
  const z2 = Math.sqrt(Math.max(0, 1 - u * u - v * v));
  const y = y2 * Math.cos(LEAN) + z2 * Math.sin(LEAN);
  const z1 = -y2 * Math.sin(LEAN) + z2 * Math.cos(LEAN);
  return { x: u * Math.cos(th) - z1 * Math.sin(th), y, z: u * Math.sin(th) + z1 * Math.cos(th) };
};

/** Dots along parallels every 4°, evenly spaced along each one: reads as a globe, shows no map. */
const GLOBE: V3[] = (() => {
  const pts: V3[] = [];
  let row = 0;
  for (let lat = -78; lat <= 86; lat += 4, row++) {
    const phi = (lat * Math.PI) / 180;
    const c = Math.cos(phi);
    const n = Math.max(8, Math.round(90 * c));
    for (let k = 0; k < n; k++) {
      const lon = ((k + (row % 2) * 0.5) / n) * Math.PI * 2;
      pts.push({ x: c * Math.sin(lon), y: Math.sin(phi), z: c * Math.cos(lon) });
    }
  }
  return pts;
})();

/** Where each ping shows on the globe when it fires (left for the first visit, up-right for the newest). */
const PING_UV: ReadonlyArray<readonly [number, number]> = [
  [-0.52, -0.12],
  [0.46, -0.16],
];
const PING_PTS = PING_UV.map(([u, v], i) => fromView(u, v, spin(PINGS[i])));

const RING_LIFE = 44;
const RING_ECHO = 6;

/** A point on the quadratic arc from a to b that bows upward (the signal's path). */
const arcPoint = (a: { x: number; y: number }, b: { x: number; y: number }, t: number) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  let nx = -dy / len;
  let ny = dx / len;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const c = { x: (a.x + b.x) / 2 + nx * len * 0.32, y: (a.y + b.y) / 2 + ny * len * 0.32 };
  const m = 1 - t;
  return { x: m * m * a.x + 2 * m * t * c.x + t * t * b.x, y: m * m * a.y + 2 * m * t * c.y + t * t * b.y };
};

/* ------------------------------------------------------------------ pieces */

/**
 * The Read strip, as VisitorTable.jsx orders it: one dot per kit section, lit
 * for the ones the visitor read (primary #2772FF), the rest grey (#D2D2D7).
 */
const SECTION_ORDER = ['header', 'summary', 'brands', 'channels', 'audience', 'topPosts', 'rates', 'contact'] as const;
/** ILLUSTRATIVE: which sections each generic visitor read (data.ts has no field for it), newest first like the rows. */
const READ_ILLUSTRATIVE: ReadonlyArray<readonly string[]> = [
  ['header', 'summary', 'channels', 'audience', 'topPosts', 'rates'],
  ['header', 'summary', 'channels'],
];
const DOT_ON = '#2772FF';
const DOT_OFF = '#D2D2D7';

/** The Viewers panel (the product's Section card): label, then one row per visitor. Canvas px. */
const PANEL_TOP = 262;
const PANEL_HEAD = 84;
const PANEL_FOOT = 10;
const ROW_H = 222;

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{ fontSize: 32, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: ms.grey, lineHeight: 1 }}>{children}</span>
);

/** One visitor, the product's six cells on three lines: company · when / location · from / read · time. */
const ViewerRow: React.FC<{ visit: Visit; lit: readonly string[]; litAt: number; flash: number }> = ({ visit, lit, litAt, flash }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  let rank = 0;
  return (
    <div style={{ position: 'absolute', inset: 0, padding: '22px 40px 0', boxSizing: 'border-box', background: `rgba(39,114,255,${0.07 * flash})` }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 24, height: 62 }}>
        <span style={{ fontSize: 54, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.1, color: ms.ink, whiteSpace: 'nowrap' }}>{visit.who}</span>
        <span style={{ fontSize: 40, fontWeight: 500, letterSpacing: '-0.01em', color: ms.ink2, whiteSpace: 'nowrap' }}>{visit.when}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 24, height: 54, marginTop: 4 }}>
        <span style={{ fontSize: 42, fontWeight: 500, letterSpacing: '-0.01em', color: ms.ink2, whiteSpace: 'nowrap' }}>{visit.where}</span>
        {visit.from ? (
          <span style={{ display: 'flex', alignItems: 'baseline', gap: 14, whiteSpace: 'nowrap' }}>
            <Label>From</Label>
            <span style={{ fontSize: 40, fontWeight: 500, letterSpacing: '-0.01em', color: ms.ink2 }}>{visit.from}</span>
          </span>
        ) : null}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 44, height: 50, marginTop: 6 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Label>Read</Label>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {SECTION_ORDER.map((key) => {
              const on = lit.includes(key);
              const pop = on ? spring({ frame: frame - litAt - 2 * rank++, fps, config: springs.dot, durationInFrames: 12 }) : 0;
              return (
                <span key={key} style={{ position: 'relative', width: 18, height: 18, borderRadius: '50%', background: DOT_OFF, opacity: on ? 1 : 0.75 }}>
                  {on ? <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: DOT_ON, scale: String(pop), opacity: Math.min(1, pop * 2) }} /> : null}
                </span>
              );
            })}
          </span>
        </span>
        {visit.read ? (
          <span style={{ display: 'flex', alignItems: 'baseline', gap: 14, whiteSpace: 'nowrap' }}>
            <Label>Time</Label>
            <span style={{ fontSize: 40, fontWeight: 500, letterSpacing: '-0.01em', color: ms.ink2 }}>{visit.read}</span>
          </span>
        ) : null}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------- scene */

const HEAD_SIZE = 116;
const HEAD_LH = HEAD_SIZE * 1.1;
/** Avatar diameter and the live dot, in kit px (screen px at rest). */
const AV = 236;
const LIVE = 54;
const LIVE_AT = (AV / 2) * Math.SQRT1_2;

export const Opened: React.FC<{
  title?: string;
  visits?: ReadonlyArray<Visit>;
  label?: string;
  name?: string;
  url?: string;
  avatar?: string;
}> = ({ title = LINE, visits = openedIllustrative, label = viewersCopy.sectionLabel, name = kit.name, url = kit.url, avatar = kit.avatar }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // The list is newest first; play it oldest first so the newest lands last, on top.
  const shown: ReadonlyArray<Visit> = visits.slice(0, PINGS.length);
  const events = shown
    .map((v, k) => ({ v, lit: v.sections ?? READ_ILLUSTRATIVE[k] ?? ([] as readonly string[]) }))
    .reverse()
    .map((e, i) => ({ ...e, ping: PINGS[i], impact: IMPACTS[i], land: LANDS[i], at: PING_PTS[i] }));
  const cam = makeCamera(events.map((e) => e.impact));
  const z = cam.camZ(frame);
  const kc = cam.project(frame, AX, KIT_Y, Z_KIT);
  const gc = cam.project(frame, AX, GLOBE_Y, Z_GLOBE);
  const R = GLOBE_R * gc.s;
  const th = spin(frame);

  const headO = interpolate(z, [260, 1000], [1, 0], clamp);
  const headBlur = interpolate(z, [110, 1000], [0, 22], clamp);
  /** The line parts as the camera goes through it: the top line flies up, the bottom one down. */
  const part = 300 * Math.pow(interpolate(z, [60, 960], [0, 1], clamp), 1.4);
  const kitIn = interpolate(z, [140, 640], [0, 1], clamp);
  const kitBlur = interpolate(z, [140, 1250], [12, 0], clamp);
  const globeIn = interpolate(z, [60, 1000], [0.7, 1], clamp);
  const globeBlur = interpolate(z, [60, 900], [2.4, 0], clamp);
  const flood = interpolate(frame, [0, 10], [1, 0], { ...clamp, easing: Easing.out(Easing.quad) });
  const hit = events.reduce((s, e) => s + bump(frame - e.impact), 0);
  const breathe = 0.5 + 0.5 * Math.sin((frame / 30) * Math.PI * 2);
  const dotP = spring({ frame: frame - DOT_AT, fps, config: springs.dot, durationInFrames: 16 });

  // Radar rings from the kit, and how much each globe dot is lit by them.
  const rings = events.flatMap((e) =>
    [0, 1].flatMap((k) => {
      const a = (frame - e.impact - k * RING_ECHO) / RING_LIFE;
      if (a < 0 || a >= 1) return [];
      return [{ r: 108 * kc.s + 1150 * (1 - Math.pow(1 - a, 2.4)), o: (k ? 0.55 : 1) * Math.pow(1 - a, 1.3), w: 1 + 3.5 * (1 - a) }];
    }),
  );
  const dots = GLOBE.map((p, i) => {
    const v = toView(p, th);
    if (v.z <= 0.04) return null;
    const x = gc.x + R * v.x;
    const y = gc.y - R * v.y;
    let lit = 0;
    for (const rg of rings) {
      const d = Math.hypot(x - kc.x, y - kc.y) - rg.r;
      lit += rg.o * Math.exp(-(d * d) / (2 * 46 * 46));
    }
    const rad = ((1.5 + 2.6 * v.z) * R) / 640 + 3 * lit;
    const op = Math.min(0.95, (0.07 + 0.22 * v.z) * globeIn + 0.6 * lit);
    return <circle key={i} cx={x} cy={y} r={rad} fill={lit > 0.25 ? ms.logo.b : ms.ink} fillOpacity={op} />;
  });

  // Pings where it was opened, and each one's signal arcing into the kit.
  const pings = events.map((e, i) => {
    if (frame < e.ping) return null;
    const v = toView(e.at, th);
    if (v.z <= 0.04) return null;
    const at = { x: gc.x + R * v.x, y: gc.y - R * v.y };
    const pop = spring({ frame: frame - e.ping, fps, config: springs.dot, durationInFrames: 14 });
    const latest = i === events.length - 1 || frame < events[i + 1].ping;
    const age = frame - e.ping;
    const trail: React.ReactNode[] = [];
    if (frame > e.ping && frame <= e.impact) {
      const t = interpolate(frame, [e.ping + 1, e.impact], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
      for (let k = 0; k < 18; k++) {
        const tk = t - k * 0.022;
        if (tk < 0) break;
        const q = arcPoint(at, kc, tk);
        trail.push(<circle key={`c${k}`} cx={q.x} cy={q.y} r={Math.max(1.2, 8.5 - k * 0.42)} fill={k === 0 ? 'url(#mk-op-dot)' : ms.logo.a} fillOpacity={k === 0 ? 1 : 0.85 * (1 - k / 18)} />);
      }
    }
    const route = interpolate(frame, [e.ping, e.ping + 3, e.impact, e.impact + 12], [0, 0.35, 0.35, 0], clamp);
    const routePath = Array.from({ length: 25 }, (_, k) => arcPoint(at, kc, k / 24));
    return (
      <g key={i}>
        {route > 0 ? <polyline points={routePath.map((q) => `${q.x},${q.y}`).join(' ')} fill="none" stroke={ms.logo.b} strokeOpacity={route} strokeWidth={2} strokeDasharray="2 9" strokeLinecap="round" /> : null}
        {[0, 5].map((d) => {
          const a = (age - d) / 26;
          if (a < 0 || a >= 1) return null;
          return <circle key={`r${d}`} cx={at.x} cy={at.y} r={12 + 80 * (1 - Math.pow(1 - a, 2))} fill="none" stroke="url(#mk-op-ring)" strokeWidth={1.2 + 3 * (1 - a)} strokeOpacity={0.9 * (1 - a)} />;
        })}
        <circle cx={at.x} cy={at.y} r={(44 + 30 * Math.exp(-age / 8)) * pop} fill="url(#mk-op-glow)" opacity={latest ? 0.7 + 0.3 * Math.exp(-age / 10) : 0.3} />
        <circle cx={at.x} cy={at.y} r={(latest ? 11 : 8) * pop} fill={latest ? 'url(#mk-op-dot)' : ms.ink} fillOpacity={latest ? 1 : 0.45} />
        {trail}
      </g>
    );
  });

  const back = (
    <>
      <svg width={CANVAS.width} height={CANVAS.height} style={{ position: 'absolute', inset: 0, filter: globeBlur > 0.05 ? `blur(${globeBlur.toFixed(2)}px)` : undefined }}>
        <defs>
          <radialGradient id="mk-op-dot" cx="28%" cy="22%" r="85%">
            <stop offset="0%" stopColor={ms.logo.a} />
            <stop offset="52%" stopColor={ms.logo.b} />
            <stop offset="100%" stopColor={ms.logo.c} />
          </radialGradient>
          <linearGradient id="mk-op-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={ms.logo.a} />
            <stop offset="100%" stopColor={ms.logo.c} />
          </linearGradient>
          <radialGradient id="mk-op-glow">
            <stop offset="0%" stopColor={ms.logo.a} stopOpacity={0.55} />
            <stop offset="100%" stopColor={ms.logo.a} stopOpacity={0} />
          </radialGradient>
          <radialGradient id="mk-op-clear">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
            <stop offset="55%" stopColor="#ffffff" stopOpacity={0.7} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="mk-op-sphere" cx="38%" cy="28%" r="75%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={0.6} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity={0.05} />
          </radialGradient>
        </defs>
        <circle cx={gc.x} cy={gc.y} r={R} fill="url(#mk-op-sphere)" opacity={globeIn} />
        <circle cx={gc.x} cy={gc.y} r={R} fill="none" stroke={ms.ink} strokeOpacity={0.07 * globeIn} strokeWidth={1.5} />
        {dots}
        <circle cx={kc.x} cy={kc.y} r={400 * kc.s} fill="url(#mk-op-clear)" opacity={kitIn} />
        {rings.map((rg, i) => (
          <circle key={i} cx={kc.x} cy={kc.y} r={rg.r} fill="none" stroke="url(#mk-op-ring)" strokeWidth={rg.w} strokeOpacity={0.8 * rg.o} />
        ))}
        {pings}
      </svg>
      <Bloom x={kc.x} y={kc.y} r={520} o={kitIn * (0.25 + 0.75 * Math.min(1, hit))} />
    </>
  );

  const front =
    flood > 0.002 ? (
      <AbsoluteFill
        style={{
          // The Turn already flashed white and landed on the plain house ground with a soft white
          // bloom, so this only carries that bloom out: white, no blue edge (a blue flood here read as a
          // second flash after the Turn's, director 2026-10-11).
          background: `radial-gradient(circle at ${AX}px ${AY}px, rgba(255,255,255,${0.42 * flood}) 0%, rgba(255,255,255,${0.22 * flood}) 35%, rgba(255,255,255,0) 75%)`,
          pointerEvents: 'none',
        }}
      />
    ) : null;

  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={0} volume={0.22} />
      <Sfx src={asmr.pop(1)} at={DOT_LANDS} volume={0.3} />
      <Sfx src={asmr.swishLong} at={PUSH[0]} volume={0.3} />
      {events.map((e, i) => (
        <React.Fragment key={i}>
          <Sfx src={asmr.tick(i + 1)} at={e.ping + 2} volume={0.26} />
          <Sfx src={asmr.pop(2 + i)} at={e.impact} volume={0.34} />
          <Sfx src={asmr.tap(i + 1)} at={e.land - 1} volume={0.34} />
          {e.lit.map((_, k) => (
            <Sfx key={k} src={asmr.tick(k)} at={e.land + 2 + 2 * k} volume={0.14} />
          ))}
        </React.Fragment>
      ))}
      {events.length > 0 ? <Sfx src={asmr.chimeLow} at={events[events.length - 1].land} volume={0.28} /> : null}
    </>
  );

  const lines = title.split('\n');

  return (
    <Stage drift={false} back={back} front={front} sfx={sfx}>
      {/* the kit: a small live object, behind the line until the camera goes through it */}
      {kitIn > 0.002 ? (
        <div style={{ position: 'absolute', left: kc.x - BOX.left, top: kc.y - BOX.top, width: 0, height: 0, scale: String(kc.s), opacity: kitIn, filter: kitBlur > 0.05 ? `blur(${kitBlur.toFixed(2)}px)` : undefined }}>
          <div style={{ position: 'absolute', left: -AV / 2, top: -AV / 2, width: AV, height: AV, scale: String(1 + 0.045 * hit) }}>
            <Img src={staticFile(avatar)} style={{ width: AV, height: AV, borderRadius: '50%', objectFit: 'cover', display: 'block', boxSizing: 'border-box', border: `6px solid ${ms.white}`, boxShadow: `0 0 0 2px ${ms.line}, 0 26px 60px rgba(29,29,31,0.2)` }} />
            <div
              style={{
                position: 'absolute',
                left: AV / 2 + LIVE_AT - LIVE / 2,
                top: AV / 2 + LIVE_AT - LIVE / 2,
                width: LIVE,
                height: LIVE,
                borderRadius: '50%',
                boxSizing: 'border-box',
                background: logoGradient,
                border: `6px solid ${ms.white}`,
                scale: String(1 + 0.4 * hit),
                boxShadow: `0 0 0 ${4 + 10 * breathe}px rgba(61,155,249,${0.16 * (1 - breathe)}), 0 0 ${12 + 34 * Math.min(1, hit)}px rgba(86,204,242,${0.3 + 0.55 * Math.min(1, hit)})`,
              }}
            />
          </div>
          <div style={{ position: 'absolute', left: -450, width: 900, top: AV / 2 + 30, textAlign: 'center', fontSize: 56, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.1, whiteSpace: 'nowrap', color: ms.ink }}>{name}</div>
          <div style={{ position: 'absolute', left: -450, width: 900, top: AV / 2 + 30 + 62 + 24, display: 'flex', justifyContent: 'center' }}>
            <LinkPill url={url} size={40} />
          </div>
        </div>
      ) : null}

      {/* the line, then the camera flies through it */}
      {headO > 0.002
        ? lines.map((line, i) => {
            const wy = LOOK[0] + (i - (lines.length - 1) / 2) * HEAD_LH;
            const rise = spring({ frame: frame + 5 - i * 3, fps, config: { damping: 200, mass: 0.6, stiffness: 140 }, durationInFrames: 14 });
            const pt = cam.project(frame, AX, wy + (1 - rise) * 34 + (i - (lines.length - 1) / 2) * 2 * part, 0);
            const stop = i === lines.length - 1 && line.endsWith('.');
            const d = HEAD_SIZE * 0.2;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: pt.x - BOX.left,
                  top: pt.y - BOX.top,
                  translate: '-50% -50%',
                  scale: String(pt.s),
                  opacity: headO * interpolate(rise, [0, 0.5], [0, 1], clamp),
                  filter: headBlur > 0.05 ? `blur(${headBlur.toFixed(2)}px)` : undefined,
                  display: 'flex',
                  alignItems: 'baseline',
                  fontSize: HEAD_SIZE,
                  fontWeight: 700,
                  letterSpacing: '-0.045em',
                  lineHeight: 1.1,
                  whiteSpace: 'pre',
                  color: ms.ink,
                }}
              >
                {stop ? line.slice(0, -1) : line}
                {stop ? (
                  <span style={{ position: 'relative', display: 'inline-block', marginLeft: HEAD_SIZE * 0.06, width: d, height: d }}>
                    <Dot size={d} style={{ scale: String(dotP), opacity: Math.min(1, dotP * 2) }} />
                    {[DOT_LANDS - 1, DOT_LANDS - 1 + BEAT].map((at) => {
                      const a = (frame - at) / 22;
                      if (a < 0 || a >= 1) return null;
                      const r = d * (0.6 + 2.8 * (1 - Math.pow(1 - a, 2)));
                      return <span key={at} style={{ position: 'absolute', left: d / 2 - r, top: d / 2 - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `${2 + 2 * (1 - a)}px solid ${ms.logo.b}`, boxSizing: 'border-box', opacity: 0.75 * (1 - a) }} />;
                    })}
                  </span>
                ) : null}
              </div>
            );
          })
        : null}

      {/* who opened it: the kit's Viewers list, a row per visitor, newest inserted on top */}
      {(() => {
        if (events.length === 0) return null;
        // How far each row is in (0..1): the first arrives with the panel, later ones insert above it.
        const ins = events.map((e) => spring({ frame: frame - e.impact, fps, config: springs.settle, durationInFrames: 10 }));
        const show = ins[0];
        if (show <= 0.001) return null;
        const height = PANEL_HEAD + ROW_H + ins.slice(1).reduce((a, b) => a + b, 0) * ROW_H + PANEL_FOOT;
        return (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: PANEL_TOP - BOX.top,
              width: BOX.width,
              height,
              overflow: 'hidden',
              boxSizing: 'border-box',
              borderRadius: 36,
              background: ms.white,
              border: `1px solid ${ms.line}`,
              boxShadow: '0 34px 80px rgba(29,29,31,0.12), 0 8px 22px rgba(29,29,31,0.05)',
              transformOrigin: '50% 100%',
              translate: `0 ${(1 - show) * 46}px`,
              scale: String(0.96 + 0.04 * show),
              opacity: interpolate(show, [0, 0.35], [0, 1], clamp),
            }}
          >
            <div style={{ position: 'absolute', left: 40, top: 36 }}>
              <Label>{label}</Label>
            </div>
            {events.map((e, i) => {
              // Older rows slide down; a new one opens in place under the label (clipped), as a live list adds an item.
              const above = ins.slice(i + 1).reduce((a, b) => a + b, 0);
              const own = i === 0 ? 1 : ins[i];
              const flash = interpolate(frame, [e.impact, e.land, e.land + 22], [0, 1, 0], clamp);
              return (
                <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: PANEL_HEAD + above * ROW_H, height: own * ROW_H, overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', left: 0, right: 0, top: -(1 - own) * 36, height: ROW_H, opacity: interpolate(i === 0 ? show : own, [0.15, 0.7], [0, 1], clamp) }}>
                    <ViewerRow visit={e.v} lit={e.lit} litAt={e.land + 2} flash={flash} />
                  </div>
                  <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 1.5, background: ms.line }} />
                </div>
              );
            })}
          </div>
        );
      })()}
    </Stage>
  );
};
