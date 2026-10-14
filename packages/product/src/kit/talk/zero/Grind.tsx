import React from 'react';
import { Easing, Img, interpolate, interpolateColors, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { logoGradient, ms } from '../../../theme';
import { Odometer } from '../mk/common';
import { PANEL, Panel, Ring, clamp } from '../Panel';
import { topPost } from './data';

/**
 * grind: "You find an idea, film it, post it, reply to everyone, check the numbers —"
 *
 * The treadmill as a loop (BRIEF.md "motif"). Five stations stand on one ring,
 * clockwise from 12 o'clock: idea, film, post, reply, numbers. A light (the
 * runner, the frame's one accent) races the ring and hits each station on its
 * word; the station lights up and plays its own metaphor:
 *   idea     a bulb switches on, rays and sparks (word "idea")
 *   film     a viewfinder over his own TikTok cover: brackets snap, REC blinks ("film")
 *   post     his top post (ig-effort) flicks into a grid of his posts ("post")
 *   reply    chat bubbles pop in faster than his blue replies can keep up ("reply", bursting on "everyone")
 *   numbers  bars rise ("check") and the post's real views roll in ("numbers")
 * The camera starts close on the idea and drifts station to station, pulling
 * back each time, so the loop is revealed by "check". Then the runner
 * accelerates into a streak, lapping faster and faster: the scene ends with the
 * loop running, all five stations lit, for `again` to rewind.
 *
 * Built as a small 3D rig computed per frame (projection below) rather than CSS
 * 3D, so the end state is exact numbers `again` can rhyme with. Motion blur is
 * drawn, not sampled: the runner's trail grows with its speed (CameraMotionBlur
 * over the panel's transparent ground would lift the frame; see media-kit HANDOFF).
 *
 * Truth:
 * - Real assets: his posts from public/posts (ig-effort is his top post, topPost
 *   in data.ts; the grid is eight more of his Instagram posts; the film station
 *   is his TikTok cover tt-rightperson). The views figure is topPost.views
 *   (2,164,673, get_top_performing_posts_with_patterns), truncated to "2.1M".
 * - Illustrative (drawn for the film): the ring, the runner and its laps; the
 *   moment of posting and the grid reflow; the bubbles (no words in them, no
 *   third parties, no counts); the bar heights (a shape, not data); the views
 *   counting up from nothing (the landing value is real); "REC".
 */

/* ------------------------------------------------------------------ the rig */

type V3 = { x: number; y: number; z: number };
export type GrindCam = { t: V3; d: number; pitch: number; yaw: number; roll: number };

/**
 * The ring in world units (about px at the overview). `again` should copy
 * these to pick the same ring up: radius 330, cards 170 standing 18 above the
 * floor, focal 1500, station i at i·72° clockwise from 12 o'clock (far side).
 */
export const RING = { r: 330, card: 170, lift: 18, focal: 1500, track: 18 } as const;
export const STATIONS = ['idea', 'film', 'post', 'reply', 'numbers'] as const;
/** Where the camera rests from "check" to the cut: the whole loop, centred in the panel. */
export const OVERVIEW: GrindCam = { t: { x: 0, y: 64, z: 0 }, d: 1460, pitch: 32, yaw: 0, roll: 0 };

const rad = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const stationAngle = (i: number) => i * 72;
const onRing = (deg: number, y = 0): V3 => ({ x: RING.r * Math.sin(rad(deg)), y, z: RING.r * Math.cos(rad(deg)) });
const cardFoot = (i: number) => onRing(stationAngle(i), RING.lift);
const cardCentre = (i: number) => onRing(stationAngle(i), RING.lift + RING.card / 2);

type Projected = { x: number; y: number; s: number; z: number };

/** A look-at camera `d` away from target `t`, pitched down, yawed; returns panel px, scale and depth for a world point. */
const projector = (c: GrindCam) => {
  const ca = Math.cos(rad(c.pitch));
  const sa = Math.sin(rad(c.pitch));
  const cb = Math.cos(rad(c.yaw));
  const sb = Math.sin(rad(c.yaw));
  const pos = { x: c.t.x - c.d * sb * ca, y: c.t.y + c.d * sa, z: c.t.z - c.d * cb * ca };
  const f = { x: sb * ca, y: -sa, z: cb * ca };
  const rl = Math.hypot(f.z, f.x);
  const r = { x: f.z / rl, y: 0, z: -f.x / rl };
  const u = { x: f.y * r.z - f.z * r.y, y: f.z * r.x - f.x * r.z, z: f.x * r.y - f.y * r.x };
  return (p: V3): Projected => {
    const dx = p.x - pos.x;
    const dy = p.y - pos.y;
    const dz = p.z - pos.z;
    const X = dx * r.x + dy * r.y + dz * r.z;
    const Y = dx * u.x + dy * u.y + dz * u.z;
    const Z = dx * f.x + dy * f.y + dz * f.z;
    const s = RING.focal / Math.max(Z, 1);
    return { x: PANEL.width / 2 + X * s, y: PANEL.height / 2 - Y * s, s, z: Z };
  };
};

type Key = GrindCam & { f: number; ease?: (t: number) => number };

const camAt = (frame: number, ks: Key[]): GrindCam => {
  if (frame <= ks[0].f) return ks[0];
  for (let i = 1; i < ks.length; i++) {
    if (frame <= ks[i].f) {
      const a = ks[i - 1];
      const b = ks[i];
      const t = (b.ease ?? Easing.inOut(Easing.cubic))((frame - a.f) / (b.f - a.f));
      return {
        t: { x: lerp(a.t.x, b.t.x, t), y: lerp(a.t.y, b.t.y, t), z: lerp(a.t.z, b.t.z, t) },
        d: lerp(a.d, b.d, t),
        pitch: lerp(a.pitch, b.pitch, t),
        yaw: lerp(a.yaw, b.yaw, t),
        roll: lerp(a.roll, b.roll, t),
      };
    }
  }
  return ks[ks.length - 1];
};

/* ------------------------------------------------------------- the schedule */

/**
 * Word frames, robust to Whisper's spelling: each anchor tries a few forms and
 * only accepts a hit inside this beat (beatAt searches the rest of the take
 * too, and "every" also occurs in "every morning"). The five station words are
 * required and throw if missing; "everyone" and "numbers" fall back.
 */
const makeSchedule = (at: GraphicProps['at'], frames: number) => {
  const find = (forms: string[]) => {
    for (const p of forms) {
      try {
        const v = at(p);
        if (v > -60 && v < frames + 2) return v;
      } catch {
        // try the next form
      }
    }
    return null;
  };
  const need = (forms: string[]) => {
    const v = find(forms);
    if (v === null) throw new Error(`Grind: none of ${forms.map((f) => `"${f}"`).join(', ')} is spoken in this beat`);
    return v;
  };
  // The graphic is up from frame 0 (after the camera's pull-back); a word said
  // during the move lands as early as it can be seen.
  const I = Math.max(4, need(['idea', 'ideas']));
  const F = Math.max(I + 6, need(['film', 'films', 'filmed']));
  const P = Math.max(F + 6, need(['post', 'posts', 'posted']));
  const R = Math.max(P + 6, need(['reply', 'replies', 'replied', 'respond']));
  const C = Math.max(R + 10, need(['check', 'checked', 'checking']));
  const E = Math.min(C - 4, Math.max(R + 4, find(['everyone', 'every one', 'everybody']) ?? lerp(R, C, 0.5)));
  const N = Math.max(C + 5, find(['numbers', 'number', 'stats']) ?? C + 18);
  // The runner waits at each station while it fires, then dashes to the next;
  // the waits shrink (0.45 → 0.25 of the gap) so the first lap already speeds up.
  // At reply it is stuck until after "everyone".
  const hI = I + 0.45 * (F - I);
  const hF = F + 0.35 * (P - F);
  const hP = P + 0.25 * (R - P);
  const hR = Math.min(C - 7, Math.max(E + 2, E + 0.3 * (C - E)));
  return { I, F, P, R, E, C, N, hI, hF, hP, hR, go: C + 2 };
};
type Schedule = ReturnType<typeof makeSchedule>;

/** After "check": the runner kicks off at 4°/frame and ramps to a lap every 12 frames (30°/frame) over 30 frames, then holds that speed for as long as the beat runs. */
const W1 = 4;
const WMAX = 30;
const RAMP = 30;
const lapsAfter = (dt: number) => {
  if (dt <= 0) return 0;
  if (dt <= RAMP) {
    const u = dt / RAMP;
    return RAMP * (W1 * u + ((WMAX - W1) * Math.pow(u, 2.5)) / 2.5);
  }
  return RAMP * (W1 + (WMAX - W1) / 2.5) + WMAX * (dt - RAMP);
};

/** The runner's angle (degrees clockwise from 12 o'clock) at frame t. */
const runnerAt = (t: number, S: Schedule) => {
  const dash = Easing.inOut(Easing.cubic);
  const seg = (f0: number, f1: number, a0: number, a1: number, e: (x: number) => number = dash) => lerp(a0, a1, e(Math.min(1, Math.max(0, (t - f0) / (f1 - f0)))));
  if (t < S.I) return seg(0, S.I, -46, 0, Easing.out(Easing.cubic));
  if (t < S.hI) return 0;
  if (t < S.F) return seg(S.hI, S.F, 0, 72);
  if (t < S.hF) return 72;
  if (t < S.P) return seg(S.hF, S.P, 72, 144);
  if (t < S.hP) return 144;
  if (t < S.R) return seg(S.hP, S.R, 144, 216);
  if (t < S.hR) return 216;
  if (t < S.C) return seg(S.hR, S.C, 216, 288);
  return 288 + lapsAfter(t - S.go);
};

/** Frame at which the runner reaches `deg` after "check" (it only moves forward). */
const timeOf = (deg: number, S: Schedule) => {
  let lo = S.go;
  let hi = S.go + 4000;
  for (let k = 0; k < 40; k++) {
    const mid = (lo + hi) / 2;
    if (288 + lapsAfter(mid - S.go) < deg) lo = mid;
    else hi = mid;
  }
  return hi;
};

/** 0 → 1 → 0 over ~9 frames after the runner last passed station i on a later lap. */
const passPulse = (i: number, frame: number, S: Schedule) => {
  if (frame < S.go) return 0;
  const a = stationAngle(i);
  const target = a + 360 * Math.floor((runnerAt(frame, S) - a) / 360);
  if (target <= 288.001) return 0;
  return interpolate(frame - timeOf(target, S), [0, 2, 9], [0, 1, 0], clamp);
};

/* ------------------------------------------------------------- the stations */

const BASE = RING.card; // a station card is laid out at 170 px and scaled by the projection
const RADIUS = 34;
const fadeBase: React.CSSProperties = { position: 'absolute', inset: 0 };

const CardFace: React.FC<{ lit: number; children: React.ReactNode; clip?: boolean }> = ({ lit, children, clip }) => (
  <>
    <div
      style={{
        ...fadeBase,
        borderRadius: RADIUS,
        background: ms.white,
        border: `1.5px solid ${lit > 0.5 ? 'rgba(61,155,249,0.35)' : ms.line}`,
        boxShadow: '0 22px 46px rgba(29,29,31,0.13), 0 5px 12px rgba(29,29,31,0.06)',
      }}
    />
    <div style={{ ...fadeBase, borderRadius: RADIUS, overflow: clip ? 'hidden' : 'visible', filter: `grayscale(${1 - lit})`, opacity: 0.5 + 0.5 * lit }}>{children}</div>
  </>
);

/** idea: a bulb switches on, flickers, its rays and a burst of sparks pop. */
const IdeaArt: React.FC<{ t: number; frame: number; pulse: number }> = ({ t, frame, pulse }) => {
  const on = interpolate(t, [0, 7], [0, 1], clamp);
  const flick = on > 0 && on < 1 ? 0.5 + 0.5 * Math.abs(Math.sin(frame * 2.3)) : 1;
  const glow = Math.min(1, on * flick) + pulse * 0.6;
  const spark = interpolate(t, [3, 18], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <svg width={BASE} height={BASE} viewBox="0 0 170 170" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <defs>
        <radialGradient id="grind-bulb" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor={ms.logo.a} />
          <stop offset="55%" stopColor={ms.logo.b} />
          <stop offset="100%" stopColor={ms.logo.c} />
        </radialGradient>
        <radialGradient id="grind-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(86,204,242,0.55)" />
          <stop offset="100%" stopColor="rgba(86,204,242,0)" />
        </radialGradient>
      </defs>
      <g transform="translate(85 88) scale(1.18) translate(-60 -62)">
        <circle cx="60" cy="50" r={58} fill="url(#grind-halo)" opacity={Math.min(1, glow) * 0.9} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const a = rad(-180 + i * 30);
          const r0 = 44;
          const r1 = 44 + 15 * Math.min(1.3, glow);
          return <line key={i} x1={60 + Math.cos(a) * r0} y1={50 + Math.sin(a) * r0} x2={60 + Math.cos(a) * r1} y2={50 + Math.sin(a) * r1} stroke={ms.logo.b} strokeWidth={4.5} strokeLinecap="round" opacity={Math.min(1, glow)} />;
        })}
        {spark > 0 && spark < 1
          ? Array.from({ length: 10 }, (_, k) => {
              const a = rad(k * 36 - 90);
              const r = 52 + 46 * spark;
              return <circle key={k} cx={60 + Math.cos(a) * r} cy={50 + Math.sin(a) * r} r={4.2 * (1 - spark)} fill={k % 2 ? ms.logo.a : ms.logo.c} />;
            })
          : null}
        <path
          d="M60 18c-17 0-30 13-30 29 0 10 5 17 11 23 4 4 6 8 6 13h26c0-5 2-9 6-13 6-6 11-13 11-23 0-16-13-29-30-29z"
          fill={on > 0 ? 'url(#grind-bulb)' : ms.fill}
          fillOpacity={on > 0 ? 0.25 + 0.75 * Math.min(1, glow) : 1}
          stroke={ms.ink}
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
        <path d="M52 62c3-6 13-6 16 0" stroke={on > 0 ? ms.white : ms.grey} strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.9} />
        <rect x="47" y="87" width="26" height="8" rx="3" fill={ms.ink} />
        <rect x="50" y="98" width="20" height="7" rx="3" fill={ms.ink} />
      </g>
    </svg>
  );
};

/** film: his own TikTok cover seen through a camera: the screen wakes, brackets snap in, focus locks, REC blinks. */
const FilmArt: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { fps } = useVideoConfig();
  const on = interpolate(t, [0, 5], [0, 1], clamp);
  const snap = spring({ frame: t - 1, fps, config: { damping: 13, mass: 0.5, stiffness: 220 }, durationInFrames: 14 });
  const inset = lerp(2, 16, snap);
  const arm = 30;
  const rec = t >= 4 && (t - 4) % 22 < 15;
  const focus = spring({ frame: t - 5, fps, config: { damping: 14, mass: 0.5, stiffness: 200 }, durationInFrames: 14 });
  const focusBlink = t > 22 ? 0 : t > 12 ? ((t - 12) % 6 < 3 ? 1 : 0.35) : 1;
  const corner = (x: number, y: number, sx: number, sy: number) => `M${x} ${y + sy * arm}V${y}H${x + sx * arm}`;
  return (
    <div style={{ ...fadeBase, borderRadius: RADIUS, overflow: 'hidden', background: '#0b0d12' }}>
      <Img
        src={staticFile('posts/tt-rightperson-cover.jpg')}
        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '44% 36%', display: 'block', filter: `brightness(${0.32 + 0.68 * on}) saturate(${0.2 + 0.8 * on})`, scale: String(1.18 - 0.1 * on - 0.0006 * Math.max(0, t)) }}
      />
      <div style={{ ...fadeBase, background: 'radial-gradient(ellipse 75% 75% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.42) 100%)' }} />
      <svg width={BASE} height={BASE} viewBox="0 0 170 170" style={{ position: 'absolute', inset: 0, opacity: on }}>
        <g stroke={ms.white} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={corner(inset, inset, 1, 1)} />
          <path d={corner(170 - inset, inset, -1, 1)} />
          <path d={corner(inset, 170 - inset, 1, -1)} />
          <path d={corner(170 - inset, 170 - inset, -1, -1)} />
        </g>
        <rect
          x={67 - 19 * lerp(1.7, 1, focus)}
          y={79 - 19 * lerp(1.7, 1, focus)}
          width={38 * lerp(1.7, 1, focus)}
          height={38 * lerp(1.7, 1, focus)}
          fill="none"
          stroke="#ffd60a"
          strokeWidth={3}
          opacity={t >= 5 ? focusBlink * (t > 26 ? 0 : 1) : 0}
        />
        <circle cx={inset + 22} cy={inset + 24} r={7.5} fill="#ff3b30" opacity={rec ? 1 : 0.25} />
        <text x={inset + 35} y={inset + 31.5} fill={ms.white} fontSize={21} fontWeight={700} letterSpacing="0.02em" style={{ fontFamily: 'inherit' }}>
          REC
        </text>
      </svg>
    </div>
  );
};

/** post: his top post flicks in from above and lands first in a grid of his posts; the rest reflow one slot along. */
const GRID = ['ig-butterflies', 'ig-grocery', 'ig-pattern', 'ig-cold', 'ig-pray', 'ig-deepsleep', 'ig-facecard', 'ig-rude', 'ig-save'];
const NEW_POST = 'ig-effort'; // topPost in data.ts: "Words are cute. Effort is cuter."
const TILE = 44;
const GAP = 5;
const PAD = 14;
const slotXY = (s: number) => ({ x: PAD + (s % 3) * (TILE + GAP), y: PAD + Math.floor(s / 3) * (TILE + GAP) });
const tileStyle: React.CSSProperties = { position: 'absolute', width: TILE, height: TILE, borderRadius: 7, overflow: 'hidden', background: ms.fill };
const imgFill: React.CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };

const PostArt: React.FC<{ t: number }> = ({ t }) => {
  const { fps } = useVideoConfig();
  const fly = spring({ frame: t, fps, config: { damping: 14, mass: 0.6, stiffness: 170 }, durationInFrames: 18 });
  const s0 = slotXY(0);
  const nx = lerp(s0.x + 120, s0.x, fly);
  const ny = lerp(s0.y - 150, s0.y, fly);
  const nScale = lerp(2.5, 1, fly);
  const nRot = lerp(16, 0, fly);
  const flash = interpolate(t, [6, 8, 14], [0, 0.75, 0], clamp);
  return (
    <>
      <div style={{ ...fadeBase, borderRadius: RADIUS, overflow: 'hidden' }}>
        {GRID.map((key, k) => {
          const sh = spring({ frame: t - 3 - k * 0.7, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });
          const a = slotXY(k);
          const b = slotXY(k + 1);
          return (
            <div key={key} style={{ ...tileStyle, left: lerp(a.x, b.x, sh), top: lerp(a.y, b.y, sh), opacity: k === GRID.length - 1 ? 1 - sh : 1 }}>
              <Img src={staticFile(`posts/${key}.jpg`)} style={imgFill} />
            </div>
          );
        })}
      </div>
      {t >= -1 ? (
        <div
          style={{
            ...tileStyle,
            left: nx,
            top: ny,
            transformOrigin: '0 0',
            transform: `scale(${nScale}) rotate(${nRot}deg)`,
            opacity: interpolate(t, [-1, 2], [0, 1], clamp),
            boxShadow: `0 ${10 * (1 - fly) + 2}px ${24 * (1 - fly) + 4}px rgba(29,29,31,${0.28 * (1 - fly) + 0.08})`,
          }}
        >
          <Img src={staticFile(`posts/${NEW_POST}.jpg`)} style={imgFill} />
          <div style={{ ...fadeBase, background: ms.white, opacity: flash }} />
        </div>
      ) : null}
    </>
  );
};

/**
 * reply: grey bubbles (someone typing) pop in on a spiral that spills past the
 * card, faster and faster, bursting on "everyone"; every fifth is his blue
 * reply, falling behind. No words in any bubble (third parties stay off screen).
 */
const BUBBLES = 15;
const bubbleTimes = (S: Schedule) => {
  const span = S.E + 9 - (S.R + 2);
  return Array.from({ length: BUBBLES }, (_, k) => S.R + 2 + span * Math.pow(k / (BUBBLES - 1), 0.55));
};
const bubbleXY = (k: number) => {
  const r = k === 0 ? 0 : 14 + 76 * Math.sqrt(k / (BUBBLES - 1));
  const a = rad(k * 137.508 + 200);
  return { x: r * Math.cos(a) * 1.05, y: r * Math.sin(a) * 0.74 + 6 };
};
const isMine = (k: number) => k % 5 === 2;

const ReplyArt: React.FC<{ frame: number; S: Schedule; lit: number }> = ({ frame, S, lit }) => {
  const { fps } = useVideoConfig();
  const times = bubbleTimes(S);
  return (
    <>
      <svg width={84} height={84} viewBox="0 0 24 24" style={{ position: 'absolute', left: 43, top: 43, opacity: 0.16 + 0.5 * (1 - lit) }}>
        <path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z" fill={ms.ink} />
      </svg>
      {times.map((st, k) => {
        const t = frame - st;
        if (t < 0) return null;
        const p = spring({ frame: t, fps, config: { damping: 12, mass: 0.5, stiffness: 190 }, durationInFrames: 16 });
        const { x, y } = bubbleXY(k);
        const mine = isMine(k);
        const side = x < 0 ? -1 : 1;
        const bob = Math.sin(frame * 0.22 + k * 1.7) * 1.6;
        const rot = lerp(side * 14, side * 3, p);
        return (
          <div
            key={k}
            style={{
              position: 'absolute',
              left: 85 + x - 29,
              top: 85 + y - 18 + bob,
              width: 58,
              height: 37,
              transform: `scale(${p}) rotate(${rot}deg)`,
              zIndex: k,
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 19,
                background: mine ? logoGradient : '#ececf1',
                border: mine ? 'none' : `1.5px solid ${ms.white}`,
                boxShadow: '0 8px 18px rgba(29,29,31,0.16)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: -4,
                [side < 0 ? 'right' : 'left']: 8,
                width: 14,
                height: 14,
                borderRadius: 3,
                background: mine ? ms.logo.c : '#ececf1',
                transform: 'rotate(45deg)',
              }}
            />
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
              {[0, 1, 2].map((d) => (
                <div key={d} style={{ width: 7, height: 7, borderRadius: 4, background: mine ? ms.white : '#8e8e93', opacity: 0.45 + 0.55 * Math.abs(Math.sin((frame + k * 3) * 0.3 - d * 0.9)) }} />
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
};

/** numbers: bars rise on "check" and tick on every lap; the post's real views roll in and land on "numbers". */
const BARS = [0.36, 0.58, 0.46, 0.8, 1];
const VIEWS = `${Math.floor(topPost.views / 1e5) / 10}M`; // 2,164,673 → "2.1M" (truncated, never rounded up)

const NumbersArt: React.FC<{ frame: number; S: Schedule; pulse: number; lit: number }> = ({ frame, S, pulse, lit }) => {
  const roll = interpolate(frame, [S.C + 2, S.N + 5], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const shown = interpolate(frame, [S.C, S.C + 4], [0, 1], clamp);
  return (
    <>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 14, display: 'flex', justifyContent: 'center', opacity: shown }}>
        <Odometer text={VIEWS} p={roll} style={{ fontSize: 52, fontWeight: 700, letterSpacing: '-0.045em', color: ms.ink, lineHeight: 1 }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', fontSize: 20, fontWeight: 600, color: ms.grey, letterSpacing: '-0.01em', opacity: shown }}>views</div>
      <div style={{ position: 'absolute', left: 28, right: 28, top: 148, height: 2, borderRadius: 1, background: ms.line }} />
      {BARS.map((h, i) => {
        const rise = interpolate(frame, [S.C - 1 + i * 1.6, S.C + 9 + i * 1.6], [0.55, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
        const tick = 1 + pulse * (i % 2 ? -0.12 : 0.1);
        const v = Math.max(0.08, h * rise * tick);
        const last = i === BARS.length - 1;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 28 + i * 24,
              width: 17,
              top: 146 - 50 * v,
              height: 50 * v,
              borderRadius: 5,
              background: lit < 1 ? interpolateColors(lit, [0, 1], ['#8e8e93', '#a9cdfb']) : last ? logoGradient : '#a9cdfb',
            }}
          />
        );
      })}
    </>
  );
};

/* ------------------------------------------------------------------- scene */

const TRACK = '#dcdde2';
const DIAL = '#b8b9c0';

export const Grind: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const S = makeSchedule(at, frames);
  const fires = [S.I, S.F, S.P, S.R, S.C];

  // Camera: close on the idea, then station to station, holding while each one
  // fires and moving fast between them, pulling back every time; the whole loop by "check".
  const ctr = (i: number) => cardCentre(i);
  const keysList: Key[] = [
    { f: 0, t: ctr(0), d: 1120, pitch: 31, yaw: -17, roll: -4 },
    { f: S.I + 3, t: ctr(0), d: 780, pitch: 24, yaw: -7, roll: 0, ease: Easing.out(Easing.cubic) },
    { f: S.hI, t: ctr(0), d: 750, pitch: 23, yaw: -5, roll: 0 },
    { f: S.F, t: ctr(1), d: 820, pitch: 22, yaw: 5, roll: 1.2 },
    { f: S.hF, t: ctr(1), d: 790, pitch: 22, yaw: 6, roll: 1 },
    { f: S.P, t: ctr(2), d: 900, pitch: 23, yaw: 8, roll: 0 },
    { f: S.hP, t: ctr(2), d: 870, pitch: 23, yaw: 8, roll: 0 },
    { f: S.R, t: ctr(3), d: 940, pitch: 24, yaw: -6, roll: -1 },
    { f: S.hR, t: ctr(3), d: 900, pitch: 24, yaw: -7, roll: -1 },
    { f: S.C, ...OVERVIEW },
  ];
  for (let k = 1; k < keysList.length; k++) keysList[k].f = Math.max(keysList[k].f, keysList[k - 1].f + 1);
  const cam = camAt(frame, keysList);
  const proj = projector(cam);
  const dofK = interpolate(cam.d, [800, OVERVIEW.d], [0.0055, 0], clamp);

  const phi = runnerAt(frame, S);
  const speed = Math.abs(phi - runnerAt(frame - 1, S));
  const enter = interpolate(frame, [0, 5], [0, 1], clamp);
  const reveal = interpolate(frame, [0, 13], [0, 180], { ...clamp, easing: Easing.out(Easing.cubic) });
  const revealed = (deg: number) => Math.abs(((((deg % 360) + 540) % 360) - 180)) <= reveal + 0.01;

  /* floor: the track, its dial, the lit lap, pads, shadows, the runner and its trail */
  const STEP = 3;
  const track: React.ReactNode[] = [];
  const lit: React.ReactNode[] = [];
  const litTo = Math.min(360, Math.max(0, phi));
  for (let a = 0; a < 360; a += STEP) {
    const mid = a + STEP / 2;
    if (!revealed(mid)) continue;
    const p0 = proj(onRing(a));
    const p1 = proj(onRing(a + STEP));
    if (p0.z < 60 || p1.z < 60) continue;
    const w = (RING.track * (p0.s + p1.s)) / 2;
    track.push(<line key={a} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={TRACK} strokeWidth={w} strokeLinecap="round" />);
    if (mid <= litTo) lit.push(<line key={`l${a}`} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke="rgba(61,155,249,0.16)" strokeWidth={w * 0.5} strokeLinecap="round" />);
  }
  const dial: React.ReactNode[] = [];
  for (let a = 12; a < 360; a += 12) {
    if (a % 72 === 0 || !revealed(a)) continue;
    const p = proj(onRing(a));
    if (p.z < 60) continue;
    dial.push(<circle key={a} cx={p.x} cy={p.y} r={2.8 * p.s} fill={DIAL} />);
  }
  const ellipseAt = (c: V3, r: number) => {
    const m = proj(c);
    const n = proj({ ...c, z: c.z - r });
    const f = proj({ ...c, z: c.z + r });
    return { cx: m.x, cy: m.y, rx: r * m.s, ry: Math.abs(n.y - f.y) / 2, z: m.z };
  };
  const pads = STATIONS.map((_, i) => {
    const e = ellipseAt(onRing(stationAngle(i)), 34);
    if (e.z < 60 || !revealed(stationAngle(i))) return null;
    const on = interpolate(frame, [fires[i], fires[i] + 4], [0, 1], clamp);
    const hit = interpolate(frame, [fires[i], fires[i] + 14], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    const shadow = ellipseAt(onRing(stationAngle(i)), 92);
    return (
      <g key={i}>
        <ellipse cx={shadow.cx} cy={shadow.cy} rx={shadow.rx} ry={shadow.ry} fill="url(#grind-shadow)" />
        <ellipse cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} fill={on > 0.5 ? 'rgba(86,204,242,0.22)' : ms.white} stroke={on > 0.5 ? ms.logo.b : '#c7c7cc'} strokeWidth={2.4 * proj(onRing(stationAngle(i))).s} />
        {hit > 0 && hit < 1 ? <ellipse cx={e.cx} cy={e.cy} rx={e.rx * (1 + 1.6 * hit)} ry={e.ry * (1 + 1.6 * hit)} fill="none" stroke={ms.logo.b} strokeWidth={3 * (1 - hit) + 0.5} opacity={1 - hit} /> : null}
      </g>
    );
  });

  // The trail is drawn motion blur: its length follows the runner's speed.
  const trailDeg = Math.min(250, speed * 5.5);
  const TRAIL_N = 34;
  const trail: React.ReactNode[] = [];
  if (trailDeg > 1.5) {
    for (let k = 0; k < TRAIL_N; k++) {
      const a0 = phi - trailDeg + (trailDeg * k) / TRAIL_N;
      const a1 = phi - trailDeg + (trailDeg * (k + 1)) / TRAIL_N;
      const p0 = proj(onRing(a0, 2));
      const p1 = proj(onRing(a1, 2));
      if (p0.z < 60 || p1.z < 60) continue;
      const u = (k + 1) / TRAIL_N;
      const w = RING.track * ((p0.s + p1.s) / 2) * (0.3 + 0.7 * u);
      const col = interpolateColors(u, [0, 0.6, 1], [ms.logo.a, ms.logo.b, ms.logo.c]);
      trail.push(
        <g key={k}>
          <line x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={ms.logo.a} strokeOpacity={0.16 * Math.pow(u, 1.2)} strokeWidth={w * 2.6} strokeLinecap="round" />
          <line x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={col} strokeOpacity={Math.pow(u, 1.5)} strokeWidth={w * 1.05} strokeLinecap="round" />
        </g>,
      );
    }
  }
  const head = proj(onRing(phi, 2));
  const runnerO = interpolate(frame, [0, 4], [0, 1], clamp);

  /* stations: billboards standing on the ring, sorted far to near */
  const cards = STATIONS.map((name, i) => {
    const foot = proj(cardFoot(i));
    const centre = proj(cardCentre(i));
    if (centre.z < 170) return null;
    const delay = (Math.min(stationAngle(i), 360 - stationAngle(i)) / 180) * 9;
    const appear = spring({ frame: frame - delay, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
    const t = frame - fires[i];
    const litP = interpolate(t, [-1, 5], [0, 1], clamp);
    const pulse = passPulse(i, frame, S);
    // The hit: the card jumps toward the lens and settles; "numbers" stays big until it has been read.
    const bump =
      i === 4
        ? interpolate(t, [0, 5, S.N - S.C + 12, S.N - S.C + 26], [0, 0.32, 0.3, 0], clamp)
        : interpolate(t, [0, 4, 20], [0, 0.16, 0], { ...clamp, easing: Easing.out(Easing.quad) });
    const scale = foot.s * (0.55 + 0.45 * appear) * (1 + bump + pulse * 0.06);
    const blur = Math.min(6, Math.abs(centre.z - cam.d) * dofK);
    return {
      z: centre.z,
      node: (
        <div
          key={name}
          style={{
            position: 'absolute',
            left: foot.x - BASE / 2,
            top: foot.y - BASE,
            width: BASE,
            height: BASE,
            transformOrigin: '50% 100%',
            transform: `scale(${scale})`,
            opacity: appear,
            filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : undefined,
          }}
        >
          {/* the hit rings sit behind the card, so they read as a halo and never cross its content */}
          <Ring p={interpolate(t, [2, 20], [0, 1], clamp)} radius={98} />
          {pulse > 0 ? <Ring p={0.3 + 0.7 * (1 - pulse)} radius={92} width={2.5} color={ms.logo.a} /> : null}
          <CardFace lit={litP} clip={name === 'film'}>
            {name === 'idea' ? <IdeaArt t={t} frame={frame} pulse={pulse} /> : null}
            {name === 'film' ? <FilmArt t={t} frame={frame} /> : null}
            {name === 'post' ? <PostArt t={t} /> : null}
            {name === 'reply' ? <ReplyArt frame={frame} S={S} lit={litP} /> : null}
            {name === 'numbers' ? <NumbersArt frame={frame} S={S} pulse={pulse} lit={litP} /> : null}
          </CardFace>
        </div>
      ),
    };
  })
    .filter((c): c is { z: number; node: React.ReactElement } => c !== null)
    .sort((a, b) => b.z - a.z);

  /* sound: each station's own sound on its word, pops for the bubbles, one whoosh on the pull-back, ticks on every lap */
  const bubbles = bubbleTimes(S);
  const laps: number[] = [];
  for (let n = 1; n < 80; n++) {
    const tp = timeOf(288 + 72 * n, S);
    if (tp >= frames - 1) break;
    laps.push(Math.round(tp));
  }
  const pullMid = Math.round((S.hR + S.C) / 2);
  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={0} volume={0.18} />
      <Sfx src={asmr.key(2)} at={Math.round(S.I)} volume={0.34} />
      <Sfx src={asmr.pop(1)} at={Math.round(S.I) + 4} volume={0.3} />
      <Sfx src={asmr.swishSoft} at={Math.round(S.hI)} volume={0.1} />
      <Sfx src={asmr.tap(1)} at={Math.round(S.F)} volume={0.4} />
      <Sfx src={asmr.tick(1)} at={Math.round(S.F) + 5} volume={0.26} />
      <Sfx src={asmr.swish} at={Math.round(S.P) - 5} volume={0.15} />
      <Sfx src={asmr.pop(3)} at={Math.round(S.P) + 5} volume={0.36} />
      {bubbles.map((b, k) => (
        <Sfx key={`b${k}`} src={asmr.pop(Math.min(5, Math.floor(k / 3)))} at={Math.round(b) + 2} volume={isMine(k) ? 0.24 : 0.13 + 0.05 * ((k % 3) / 2)} />
      ))}
      <Sfx src={whoosh.air.src} at={pullMid - Math.round(whoosh.air.peak * 30)} volume={0.28} />
      <Sfx src={asmr.tick(0)} at={Math.round(S.C)} volume={0.3} />
      <Sfx src={asmr.pop(4)} at={Math.round(S.N) + 5} volume={0.26} />
      {laps.map((f, k) => (
        <Sfx key={`l${k}`} src={asmr.tick(k)} at={f} volume={0.08 + 0.05 * Math.min(1, k / 8)} />
      ))}
    </>
  );

  // Everything stays inside the panel: a soft feathered edge instead of a hard clip, so stations
  // leaving frame in the close-ups fade out before the caption band and the window.
  const feather = 'linear-gradient(to right, transparent 0px, #000 34px, #000 calc(100% - 34px), transparent 100%)';
  const featherV = 'linear-gradient(to bottom, transparent 0px, #000 26px, #000 calc(100% - 26px), transparent 100%)';

  return (
    <Panel drift={false} sfx={sfx}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: PANEL.width,
          height: PANEL.height,
          overflow: 'hidden',
          WebkitMaskImage: `${feather}, ${featherV}`,
          WebkitMaskComposite: 'source-in',
          maskImage: `${feather}, ${featherV}`,
          maskComposite: 'intersect',
          opacity: enter,
        }}
      >
        <div style={{ position: 'absolute', inset: 0, transform: `rotate(${cam.roll}deg)` }}>
          <svg width={PANEL.width} height={PANEL.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            <defs>
              <radialGradient id="grind-shadow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(29,29,31,0.13)" />
                <stop offset="100%" stopColor="rgba(29,29,31,0)" />
              </radialGradient>
              <radialGradient id="grind-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(86,204,242,0.6)" />
                <stop offset="45%" stopColor="rgba(61,155,249,0.22)" />
                <stop offset="100%" stopColor="rgba(37,110,255,0)" />
              </radialGradient>
              <radialGradient id="grind-dot" cx="35%" cy="30%" r="75%">
                <stop offset="0%" stopColor={ms.logo.a} />
                <stop offset="52%" stopColor={ms.logo.b} />
                <stop offset="100%" stopColor={ms.logo.c} />
              </radialGradient>
            </defs>
            {track}
            {lit}
            {dial}
            {pads}
            <g opacity={runnerO}>
              {trail}
              {head.z > 60 ? (
                <>
                  <circle cx={head.x} cy={head.y} r={40 * head.s} fill="url(#grind-glow)" />
                  <circle cx={head.x} cy={head.y} r={13 * head.s} fill="url(#grind-dot)" />
                  <circle cx={head.x - 3.5 * head.s} cy={head.y - 3.5 * head.s} r={3.6 * head.s} fill="rgba(255,255,255,0.85)" />
                </>
              ) : null}
            </g>
          </svg>
          {cards.map((c) => c.node)}
        </div>
      </div>
    </Panel>
  );
};
