import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { readFrames } from '../../../lib/read';
import { Dot } from '../../../lib/Logo';
import { font, ms } from '../../../theme';
import { BOX, LinkPill, Stage, clamp, keys, springs } from '../../../kit/talk/mk/common';
import { UI, WORDS } from './data';

/**
 * Devices (Answer-LinkTools cut 2, scene 6): the honest beat.
 *
 * Three devices stand on one 3D stage in the safe box: an iPhone and an Android
 * phone in front, a desktop browser window behind them, all three holding the
 * same smart link (UI.shortLink in a message bubble). The headline rises over
 * them. The camera pushes onto the iPhone: a finger taps the link, the app opens
 * straight into the Instagram profile view (drawn generically: an avatar circle,
 * "yourhandle", a Follow button) and Follow lights blue with a ring. A pan to the
 * Android: the same. A pan up to the browser window: a cursor clicks the link, the
 * address bar fills with instagram.com/yourhandle and the page loads in the
 * browser, Follow left neutral: the web fallback. As it lands the headline rolls
 * line by line from WORDS.devices1 to WORDS.devices2, and the camera pulls back
 * to all three for the hold.
 *
 * Calm on purpose: no slams, no light sweeps; the camera moves and the devices
 * answer. Sound: three taps, two pops (the apps opening), one soft thud (the web
 * page landing), a tick on the switch.
 *
 * Truth notes:
 * - Words: the two headlines and the link from data.ts; "yourhandle" is the path
 *   of UI.instagramUrl; "Follow" is Instagram's own button label, drawn generically
 *   as the brief allows (no real handle, face, post or name). No numbers anywhere:
 *   the profile's counts are placeholder bars and the status bars carry no clock.
 * - A desktop browser gets a plain 302 to the web URL (docs/smartlink-feature.md
 *   §4.3), which is what the window shows: the page, in the browser, not the app.
 * - STAGED: the message bubbles the link arrives in, the taps and their timing.
 *   The hardware is generic (a titanium phone with an island, a graphite phone
 *   with a hole-punch camera, a window with an address bar): no brand marks.
 */

/* ---------------------------------------------------------------- timeline */

export const LEN = 150;

const T = {
  /** devices1 starts rising. */
  head: 2,
  /** The camera eases onto the iPhone … */
  push1: 6,
  /** … and is on it. */
  onIphone: 18,
  tap1: 20,
  open1: 24,
  follow1: 30,
  /** The pan to the Android (the camera lifts mid-way, so the phones never whip past faster than the blur can smooth) … */
  pan2: 32,
  onAndroid: 48,
  tap2: 50,
  open2: 54,
  follow2: 59,
  /** The pan up to the browser window … */
  pan3: 61,
  onBrowser: 71,
  click3: 73,
  /** The address bar fills and the page starts loading … */
  fallback: 77,
  /** … and has landed (the thud). */
  landed3: 81,
  /** The headline rolls to devices2. */
  switch: 81,
  /** The pull-back to all three … */
  wide: 89,
  /** … settled; the hold, drifting, to the cut. */
  settled: 111,
} as const;

/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = {
  tap1: T.tap1,
  open1: T.open1,
  follow1: T.follow1,
  tap2: T.tap2,
  open2: T.open2,
  follow2: T.follow2,
  click: T.click3,
  fallback: T.fallback,
  landed: T.landed3,
  switch: T.switch,
  wide: T.settled,
} as const;

/** Each headline line rises LINE_STAGGER frames after the one above it, legible about 8 frames after it starts. */
const LINE_STAGGER = 3;
/**
 * Reading budget (craft.md: readFrames is a ceiling; about 70% for a headline, about
 * 50% for a line the viewer saw set up). devices1 is legible from the taps to the
 * switch (65 of its 107 frames, 61%); devices2, the generator's own line already
 * seen in the Generator scene, from the roll to the cut (53 of 108, 49%).
 */
export const BUDGET = {
  devices1: { legible: T.switch - (T.head + 2 * LINE_STAGGER + 8), read: readFrames(WORDS.devices1) },
  devices2: { legible: LEN - (T.switch + 2 + 2 * LINE_STAGGER + 8), read: readFrames(WORDS.devices2) },
} as const;

/* ------------------------------------------------------------------ layout */

/** The headline lines: the data.ts strings, broken after the given word indexes (never retyped). */
const breakAfter = (text: string, after: number[]) => {
  const words = text.split(' ');
  const lines: string[] = [];
  let line: string[] = [];
  words.forEach((w, i) => {
    line.push(w);
    if (after.includes(i) || i === words.length - 1) {
      lines.push(line.join(' '));
      line = [];
    }
  });
  return lines;
};
const L1 = breakAfter(WORDS.devices1, [3, 8]);
const L2 = breakAfter(WORDS.devices2, [4, 7]);
/** BR Sonoma 700 at -0.045em runs about 0.47 em a character; 0.5 keeps a margin inside the safe width. */
const fitSize = (lines: string[], wanted: number) => Math.min(wanted, BOX.width / (Math.max(...lines.map((l) => l.length)) * 0.5 + 0.5));
const HEAD_SIZE = Math.floor(Math.min(fitSize(L1, 74), fitSize(L2, 74)));
const HEAD_TOP = 12;
const HEAD_LH = HEAD_SIZE * 1.18;

/** The devices' viewport under the headline (box px): its edges fade so a device the camera has pushed past dissolves instead of cropping. */
const ZONE = { top: 300, height: BOX.height - 300 } as const;
/** The zone's centre: where the camera's focus point lands. */
const ZC = { x: BOX.width / 2, y: ZONE.height / 2 } as const;

/** The phones, drawn at an iPhone's 393 × 852 pt at about 2× and scaled onto the stage. */
const PHONE = { w: 820, h: 1776, scale: 0.35 } as const;
type Kind = 'iphone' | 'android';
const CHROME: Record<Kind, { pr: number; bz: number; edge: string }> = {
  iphone: { pr: 132, bz: 18, edge: 'linear-gradient(135deg, #e4e5e8 0%, #8d8f94 40%, #d0d1d5 62%, #7b7d82 100%)' },
  android: { pr: 100, bz: 16, edge: 'linear-gradient(135deg, #6b6d73 0%, #2b2c30 40%, #55575d 62%, #1f2023 100%)' },
};

/** Where the three stand (zone px, centres; z toward the lens). */
const IP = { x: 240, y: 570, z: 0 } as const;
const AN = { x: 700, y: 570, z: 0 } as const;
const WIN = { x: 470, y: 110, z: -220, w: 800, h: 270 } as const;
const TOOL_H = 80;

/** The device UI's own type: SF on the Mac that renders (the kit's phones do the same). */
const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, 'Helvetica Neue', Arial, sans-serif";

const HANDLE = UI.instagramUrl.slice(UI.instagramUrl.lastIndexOf('/') + 1);
const FOLLOW = 'Follow';

/* ------------------------------------------------------------------ camera */

/**
 * The shots, as keyed tracks: a focus point (fx, fy, zone px) brought to the zone's
 * centre at scale s with a tilt; focusZ is the plane in focus (dof), k how fast the
 * others go soft with distance. Wide and tilted on the cut, onto the iPhone, across
 * to the Android (a small lift mid-pan), up to the window, back out, then a slow
 * push through the hold so the last frames still move.
 */
const camAt = (f: number) => ({
  s: keys(f, [[0, 0.84], [T.push1, 0.88], [T.onIphone, 2], [T.pan2, 2], [T.pan2 + 8, 1.35], [T.onAndroid, 2], [T.pan3, 2], [T.onBrowser, 1.18], [T.wide, 1.18], [T.settled, 0.89], [LEN, 0.92]]),
  fx: keys(f, [[0, ZC.x], [T.push1, ZC.x], [T.onIphone, IP.x], [T.pan2, IP.x], [T.onAndroid, AN.x], [T.pan3, AN.x], [T.onBrowser, WIN.x], [T.wide, WIN.x], [T.settled, ZC.x]]),
  fy: keys(f, [[0, ZC.y + 16], [T.push1, ZC.y + 6], [T.onIphone, IP.y - 120], [T.pan2, IP.y - 120], [T.onAndroid, AN.y - 120], [T.pan3, AN.y - 120], [T.onBrowser, WIN.y + 90], [T.wide, WIN.y + 90], [T.settled, ZC.y]]),
  rx: keys(f, [[0, 13], [T.push1, 10], [T.onIphone, 4], [T.pan3, 4], [T.onBrowser, 7], [T.wide, 7], [T.settled, 9], [LEN, 8.4]]),
  ry: keys(f, [[0, -10], [T.push1, -8], [T.onIphone, 6], [T.pan2, 6], [T.onAndroid, -6], [T.pan3, -6], [T.onBrowser, 0], [T.wide, 0], [T.settled, -5], [LEN, -3]]),
  rz: keys(f, [[0, 1.8], [T.push1, 1.4], [T.onIphone, 0.5], [T.pan3, 0.5], [T.onBrowser, 0], [T.wide, 0], [T.settled, 1], [LEN, 0.7]]),
  focusZ: keys(f, [[0, -110], [T.push1, -110], [T.onIphone, 0], [T.pan3, 0], [T.onBrowser, WIN.z], [T.wide, WIN.z], [T.settled, -110]]),
  k: keys(f, [[0, 0.008], [T.push1, 0.008], [T.onIphone, 0.02], [T.wide, 0.02], [T.settled, 0.008]]),
});

/** Frames the camera is moving fast enough to want motion blur (5 samples: at 3 a pan leaves visible ghost edges on the bezels). */
const moving = (f: number) =>
  (f >= T.push1 && f <= T.onIphone + 1) || (f >= T.pan2 && f <= T.onAndroid + 1) || (f >= T.pan3 && f <= T.onBrowser + 1) || (f >= T.wide && f <= T.settled + 1);

/* ------------------------------------------------------------------ pieces */

const rgb = (a: [number, number, number], b: [number, number, number], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
const GREY: [number, number, number] = [229, 229, 234];
const BLUE: [number, number, number] = [37, 110, 255];
const INK: [number, number, number] = [29, 29, 31];
const WHITE: [number, number, number] = [255, 255, 255];

/** Signal, wifi and battery at the top right of a screen; no clock (no numbers in this film beyond "1" and "Five"). */
const StatusGlyphs: React.FC = () => (
  <div style={{ position: 'absolute', right: 60, top: 50, display: 'flex', alignItems: 'center', gap: 12 }}>
    <svg width={38} height={24} viewBox="0 0 19 12">
      {[0, 1, 2, 3].map((k) => (
        <rect key={k} x={k * 5} y={9 - k * 3} width={3.4} height={3 + k * 3} rx={1} fill={ms.ink} />
      ))}
    </svg>
    <svg width={34} height={24} viewBox="0 0 17 12" fill={ms.ink}>
      <path d="M8.5 2.4c2.3 0 4.4.9 6 2.4l1.2-1.2A10.2 10.2 0 0 0 8.5.7 10.2 10.2 0 0 0 1.3 3.6l1.2 1.2a8.5 8.5 0 0 1 6-2.4Z" />
      <path d="M8.5 5.8c1.4 0 2.6.5 3.6 1.4l1.2-1.2a6.8 6.8 0 0 0-4.8-2 6.8 6.8 0 0 0-4.8 2l1.2 1.2c1-.9 2.2-1.4 3.6-1.4Z" />
      <path d="M8.5 9.1c.5 0 .9.2 1.2.5L8.5 10.8 7.3 9.6c.3-.3.7-.5 1.2-.5Z" />
    </svg>
    <div style={{ position: 'relative', width: 52, height: 25, borderRadius: 8, border: '2.5px solid rgba(29,29,31,0.4)', boxSizing: 'border-box', padding: 2.5 }}>
      <div style={{ width: '100%', height: '100%', borderRadius: 4, background: ms.ink }} />
      <div style={{ position: 'absolute', right: -6, top: 7, width: 3, height: 8, borderRadius: 2, background: 'rgba(29,29,31,0.4)' }} />
    </div>
  </div>
);

const avatar = (s: number): React.CSSProperties => ({ width: s, height: s, borderRadius: '50%', background: 'linear-gradient(160deg, #e5e5ea 0%, #c7c7cc 100%)', flexShrink: 0 });
const bar = (w: number, h: number, c = '#e5e5ea'): React.CSSProperties => ({ width: w, height: h, borderRadius: h / 2, background: c });

/** The message the link arrived in (screen px): an earlier bubble, then the bubble with the smart link. */
const BUBBLE = { x: 124, y: 330, h: 170 } as const;
const PILL_SIZE = 38;
/** The pill's centre, where the finger presses (screen px). */
const PILL_AT = { x: BUBBLE.x + 30 + 275, y: BUBBLE.y + BUBBLE.h / 2 } as const;

const ReceivedScreen: React.FC<{ sw: number; url: string }> = ({ sw, url }) => (
  <div style={{ position: 'absolute', inset: 0, background: ms.white, fontFamily: SYS, color: ms.ink }}>
    <StatusGlyphs />
    <div style={{ position: 'absolute', left: 44, top: 224, ...avatar(56) }} />
    <div style={{ position: 'absolute', left: BUBBLE.x, top: 196, width: 320, height: 84, borderRadius: 30, background: '#f2f2f7' }} />
    <div style={{ position: 'absolute', left: 44, top: BUBBLE.y + BUBBLE.h - 56, ...avatar(56) }} />
    <div style={{ position: 'absolute', left: BUBBLE.x, top: BUBBLE.y, width: sw - BUBBLE.x - 40, height: BUBBLE.h, borderRadius: 34, background: '#f2f2f7', display: 'flex', alignItems: 'center', paddingLeft: 30, boxSizing: 'border-box' }}>
      <LinkPill url={url} size={PILL_SIZE} style={{ fontFamily: font.sans }} />
    </div>
  </div>
);

/** The Instagram profile view, generic: the handle, an avatar, counts as bars, Follow, a grid. Follow lights at `follow`. */
const FOLLOW_BTN = { x: 44, y: 560, h: 104 } as const;
const AppScreen: React.FC<{ sw: number; open: number; follow: number }> = ({ sw, open, follow }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inP = spring({ frame: frame - open, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
  const lit = frame < follow ? 0 : spring({ frame: frame - follow, fps, config: springs.dot, durationInFrames: 16 });
  const l = Math.min(1, lit);
  const ring = interpolate(frame, [follow, follow + 14], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const breathe = l * (0.3 + 0.08 * Math.sin(frame / 7));
  const tile = (sw - 4) / 3;
  return (
    <div style={{ position: 'absolute', inset: 0, background: ms.white, fontFamily: SYS, color: ms.ink, opacity: interpolate(inP, [0, 0.4], [0, 1], clamp), scale: String(1.06 - 0.06 * inP) }}>
      <StatusGlyphs />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 138, textAlign: 'center', fontSize: 46, fontWeight: 700, letterSpacing: '-0.01em' }}>{HANDLE}</div>
      <div style={{ position: 'absolute', left: 44, top: 236, ...avatar(196) }} />
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ position: 'absolute', left: 292 + i * 160, top: 292, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <div style={bar(74, 28, '#c7c7cc')} />
          <div style={bar(108, 16)} />
        </div>
      ))}
      <div style={{ position: 'absolute', left: 44, top: 462, ...bar(220, 26, '#c7c7cc') }} />
      <div style={{ position: 'absolute', left: 44, top: 506, ...bar(380, 16) }} />
      <div style={{ position: 'absolute', left: FOLLOW_BTN.x, top: FOLLOW_BTN.y, width: sw - 2 * FOLLOW_BTN.x, height: FOLLOW_BTN.h }}>
        {ring > 0 && ring < 1 ? (
          <div style={{ position: 'absolute', inset: -ring * 70, borderRadius: 24 + ring * 70, border: `5px solid ${ms.logo.b}`, opacity: 0.9 * (1 - ring) }} />
        ) : null}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 22,
            background: rgb(GREY, BLUE, l),
            boxShadow: `0 ${14 * l}px ${34 * l}px rgba(37,110,255,${breathe.toFixed(3)})`,
            scale: String(0.98 + 0.02 * lit),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 46,
            fontWeight: 600,
            letterSpacing: '-0.01em',
            color: rgb(INK, WHITE, l),
          }}
        >
          {FOLLOW}
        </div>
      </div>
      {Array.from({ length: 9 }, (_, k) => (
        <div key={k} style={{ position: 'absolute', left: (k % 3) * (tile + 2), top: 740 + Math.floor(k / 3) * (tile + 2), width: tile, height: tile, background: k % 2 === 0 ? '#ececf0' : '#e2e2e7' }} />
      ))}
    </div>
  );
};

/** The phone: an edge (titanium or graphite), a black bezel, the screen, an island or a hole-punch camera, a home bar, a gloss. */
const PhoneBody: React.FC<{ kind: Kind; children: React.ReactNode }> = ({ kind, children }) => {
  const { pr, bz, edge } = CHROME[kind];
  const sw = PHONE.w - 2 * bz;
  const sh = PHONE.h - 2 * bz;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: PHONE.w, height: PHONE.h, borderRadius: pr, background: edge, boxSizing: 'border-box' }}>
      <div style={{ position: 'absolute', inset: 4, borderRadius: pr - 4, background: '#0b0b0c' }} />
      <div style={{ position: 'absolute', left: bz, top: bz, width: sw, height: sh, borderRadius: pr - bz, overflow: 'hidden', background: ms.white }}>
        {children}
        {kind === 'iphone' ? (
          <div style={{ position: 'absolute', left: sw / 2 - 124, top: 24, width: 248, height: 72, borderRadius: 36, background: '#000' }} />
        ) : (
          <div style={{ position: 'absolute', left: sw / 2 - 25, top: 30, width: 50, height: 50, borderRadius: '50%', background: '#000', boxShadow: 'inset 0 0 0 7px #17181b' }} />
        )}
        <div style={{ position: 'absolute', left: sw / 2 - (kind === 'iphone' ? 130 : 90), bottom: 22, width: kind === 'iphone' ? 260 : 180, height: 10, borderRadius: 5, background: 'rgba(29,29,31,0.22)' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(125deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 38%)', pointerEvents: 'none' }} />
      </div>
    </div>
  );
};

/** A fingertip seen from above, pointing up; its contact point is the element's origin (the kit's finger, zero/Store). */
const Finger: React.FC<{ uid: string }> = ({ uid }) => (
  <svg width={150} height={600} viewBox="0 0 150 600" style={{ position: 'absolute', left: -75, top: -40, overflow: 'visible' }}>
    <defs>
      <linearGradient id={`${uid}-skin`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#a4654a" />
        <stop offset="0.24" stopColor="#d49c7e" />
        <stop offset="0.52" stopColor="#e7b497" />
        <stop offset="0.8" stopColor="#cf977a" />
        <stop offset="1" stopColor="#965a41" />
      </linearGradient>
      <linearGradient id={`${uid}-skin-v`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="0.25" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#3a1f12" stopOpacity="0.22" />
      </linearGradient>
      <linearGradient id={`${uid}-nail`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f8e6dd" />
        <stop offset="0.22" stopColor="#efc9b8" />
        <stop offset="1" stopColor="#dda28c" />
      </linearGradient>
    </defs>
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill={`url(#${uid}-skin)`} />
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill={`url(#${uid}-skin-v)`} />
    <path d="M 46 44 C 46 24 58 15 75 15 C 92 15 104 24 104 44 L 103 116 C 103 127 92 133 75 133 C 58 133 47 127 47 116 Z" fill={`url(#${uid}-nail)`} stroke="#bf826b" strokeOpacity={0.45} strokeWidth={1.6} />
    <path d="M 51 36 C 55 24 64 19 75 19 C 86 19 95 24 99 36" stroke="#ffffff" strokeOpacity={0.75} strokeWidth={4} fill="none" strokeLinecap="round" />
    <path d="M 62 60 C 64 82 64 100 63 116" stroke="#ffffff" strokeOpacity={0.28} strokeWidth={6} fill="none" strokeLinecap="round" />
    <path d="M 43 128 C 56 146 94 146 107 128" stroke="#a96d53" strokeOpacity={0.45} strokeWidth={3} fill="none" strokeLinecap="round" />
    <path d="M 38 262 C 58 253 92 253 112 262" stroke="#8a5038" strokeOpacity={0.32} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    <path d="M 42 275 C 60 268 90 268 108 275" stroke="#8a5038" strokeOpacity={0.22} strokeWidth={2} fill="none" strokeLinecap="round" />
  </svg>
);
const FINGER_TILT = -26;
const HOVER = 60;
const DOWN = 4;

/**
 * A device on the stage: a plane at depth z (its shadow on the ground behind it), its
 * face going soft when the lens is on another plane. The filter sits on the face, not
 * on the 3D group (opacity or blur on a preserve-3d group flattens it, craft.md).
 */
const Plane: React.FC<{ x: number; y: number; z: number; w: number; h: number; r: number; blur: number; children: React.ReactNode }> = ({ x, y, z, w, h, r, blur, children }) => {
  const soft = blur > 0.05;
  return (
    <div style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, transformStyle: 'preserve-3d', transform: `translateZ(${z}px)` }}>
      <div style={{ position: 'absolute', left: 34, top: 58, width: w, height: h, borderRadius: r, background: 'rgba(29,29,31,0.2)', filter: 'blur(40px)', transform: 'translateZ(-60px)' }} />
      <div style={{ position: 'absolute', inset: 0, transformStyle: soft ? undefined : 'preserve-3d', filter: soft ? `blur(${blur.toFixed(2)}px)` : undefined }}>{children}</div>
    </div>
  );
};

/** A phone on the stage, with its finger: it comes in from the lower right, presses the link, lifts away. */
const PhoneDevice: React.FC<{ kind: Kind; x: number; y: number; blur: number; tap: number; open: number; follow: number; url: string }> = ({ kind, x, y, blur, tap, open, follow, url }) => {
  const frame = useCurrentFrame();
  const bz = CHROME[kind].bz;
  const sw = PHONE.w - 2 * bz;
  const w = PHONE.w * PHONE.scale;
  const h = PHONE.h * PHONE.scale;
  const g = { x: bz + PILL_AT.x + 6, y: bz + PILL_AT.y + 10 };
  const off = { x: PHONE.w + 120, y: 1500 };
  const show = frame >= tap - 14 && frame <= tap + 13;
  const fx = keys(frame, [[tap - 14, off.x], [tap - 3, g.x], [tap + 3, g.x], [tap + 13, off.x + 80]]);
  const fy = keys(frame, [[tap - 14, off.y], [tap - 3, g.y], [tap + 3, g.y], [tap + 13, off.y + 140]]);
  const fz = keys(frame, [[tap - 14, 260], [tap - 4, HOVER], [tap, DOWN], [tap + 3, 70], [tap + 13, 300]], Easing.inOut(Easing.sin));
  const ring = interpolate(frame, [tap, tap + 12], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <Plane x={x} y={y} z={0} w={w} h={h} r={CHROME[kind].pr * PHONE.scale} blur={blur}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: PHONE.w, height: PHONE.h, transformOrigin: '0 0', transform: `scale(${PHONE.scale})`, transformStyle: 'preserve-3d' }}>
        <PhoneBody kind={kind}>
          {/* the message stays under the app as it arrives, so the open never flashes a blank screen */}
          {frame < open + 8 ? <ReceivedScreen sw={sw} url={url} /> : null}
          {frame >= open ? <AppScreen sw={sw} open={open} follow={follow} /> : null}
        </PhoneBody>
        {ring > 0 && ring < 1 ? (
          <div style={{ position: 'absolute', left: g.x - 60, top: g.y - 60, width: 120, height: 120, borderRadius: '50%', border: `4px solid ${ms.logo.b}`, scale: String(0.5 + ring * 1.2), opacity: 0.8 * (1 - ring), transform: 'translateZ(2px)' }} />
        ) : null}
        {show ? (
          <>
            <div style={{ position: 'absolute', left: fx + fz * 0.22, top: fy + fz * 0.42, width: 0, height: 0, transform: `translateZ(1px) rotate(${FINGER_TILT}deg)` }}>
              <div style={{ position: 'absolute', left: -52, top: -30, width: 104, height: 520, borderRadius: 52, background: `rgba(20,12,8,${interpolate(fz, [DOWN, 300], [0.3, 0.08], clamp).toFixed(3)})`, filter: `blur(${(6 + fz * 0.1).toFixed(1)}px)` }} />
            </div>
            <div style={{ position: 'absolute', left: fx, top: fy, width: 0, height: 0, transform: `translateZ(${fz + 4}px) rotate(${FINGER_TILT}deg)` }}>
              <Finger uid={`al-dev-${kind}`} />
            </div>
          </>
        ) : null}
      </div>
    </Plane>
  );
};

/** A pointer arrow (window px); its tip is the element's origin. */
const Cursor: React.FC = () => (
  <svg width={30} height={42} viewBox="0 0 30 42" style={{ position: 'absolute', left: -2, top: -2, overflow: 'visible', filter: 'drop-shadow(0px 3px 4px rgba(0,0,0,0.25))' }}>
    <path d="M2 2 L2 31 L9.5 24 L14.5 38 L20 35.5 L15 22 L26 22 Z" fill="#111" stroke="#fff" strokeWidth={2.2} strokeLinejoin="round" />
  </svg>
);

/**
 * The browser window: a toolbar with an address field, the page under it. Before the
 * click the page is the message with the link and the field is empty; on the click the
 * field fills with instagram.com/yourhandle, a loading line crosses under the toolbar
 * and the profile loads in the browser, its Follow neutral.
 */
const FIELD = { x: 90, w: WIN.w - 90 - 26, h: 56 } as const;
const WIN_PILL = 30;
const WIN_BUBBLE = { w: 540, h: 100 } as const;
/** The pill's centre in the window (the click point). */
const WIN_PILL_AT = { x: WIN.w / 2, y: TOOL_H + (WIN.h - TOOL_H) / 2 } as const;

const BrowserWindow: React.FC<{ click: number; fallback: number; landed: number; url: string }> = ({ click, fallback, landed, url }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const address = interpolate(frame, [fallback, fallback + 7], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const load = interpolate(frame, [fallback, landed + 2], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  // the message page stays while the new page loads, leaves, and only then the profile arrives (one slot, never two pages at once)
  const gone = interpolate(frame, [landed - 5, landed - 2], [1, 0], clamp);
  const page = frame < landed - 2 ? 0 : spring({ frame: frame - (landed - 2), fps, config: { damping: 200, mass: 0.55 }, durationInFrames: 10 });
  const pw = WIN.h - TOOL_H;
  // the cursor: in from below the window, onto the link on a slight arc, a press, then it drifts off the link and idles
  const target = { x: WIN_PILL_AT.x + 12, y: WIN_PILL_AT.y + 6 };
  const show = frame >= click - 12;
  const cx = keys(frame, [[click - 12, WIN.w + 40], [click - 2, target.x], [click + 4, target.x], [landed + 22, target.x + 86]]) + (frame > landed + 22 ? 3 * Math.sin(frame / 11) : 0);
  const cy = keys(frame, [[click - 12, WIN.h + 70], [click - 7, target.y + 36], [click - 2, target.y], [click + 4, target.y], [landed + 22, target.y + 48]]) + (frame > landed + 22 ? 2 * Math.sin(frame / 13 + 1) : 0);
  const press = frame >= click && frame < click + 6 ? 1 - 0.12 * Math.sin((Math.PI * (frame - click)) / 6) : 1;
  const ring = interpolate(frame, [click, click + 12], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: 'absolute', inset: 0, borderRadius: 22, background: ms.white, border: `1px solid ${ms.line}`, boxSizing: 'border-box', overflow: 'hidden', fontFamily: SYS, color: ms.ink }}>
      {/* toolbar */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: TOOL_H, background: '#f5f5f7', borderBottom: `1px solid ${ms.line}` }}>
        {[0, 1, 2].map((k) => (
          <div key={k} style={{ position: 'absolute', left: 22 + k * 24, top: TOOL_H / 2 - 7, width: 14, height: 14, borderRadius: '50%', background: '#d1d1d6' }} />
        ))}
        <div style={{ position: 'absolute', left: FIELD.x, top: (TOOL_H - FIELD.h) / 2, width: FIELD.w, height: FIELD.h, borderRadius: 14, background: ms.white, border: `1px solid ${ms.line}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 14, padding: '0 18px', overflow: 'hidden' }}>
          {address > 0 ? (
            <svg width={24} height={24} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, opacity: address }}>
              <rect x="5" y="10.5" width="14" height="10" rx="2.5" stroke={ms.ink2} strokeWidth={2} />
              <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" stroke={ms.ink2} strokeWidth={2} strokeLinecap="round" />
            </svg>
          ) : (
            <svg width={24} height={24} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
              <circle cx="10.5" cy="10.5" r="6.5" stroke="#aeaeb2" strokeWidth={2.2} />
              <path d="M15.5 15.5L20.5 20.5" stroke="#aeaeb2" strokeWidth={2.2} strokeLinecap="round" />
            </svg>
          )}
          <span style={{ fontSize: 32, fontWeight: 500, letterSpacing: '-0.01em', whiteSpace: 'nowrap', clipPath: `inset(0 ${((1 - address) * 100).toFixed(2)}% 0 0)` }}>{UI.instagramUrl}</span>
        </div>
        {load > 0 && load < 1 ? <div style={{ position: 'absolute', left: 0, bottom: -1, height: 4, width: `${(load * 100).toFixed(2)}%`, background: ms.logo.c, opacity: 1 - interpolate(load, [0.85, 1], [0, 1], clamp) }} /> : null}
      </div>
      {/* the page: the message with the link, then the profile in the browser */}
      {gone > 0 ? (
        <div style={{ position: 'absolute', left: WIN.w / 2 - WIN_BUBBLE.w / 2, top: TOOL_H + (pw - WIN_BUBBLE.h) / 2, width: WIN_BUBBLE.w, height: WIN_BUBBLE.h, borderRadius: 26, background: '#f2f2f7', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: gone, scale: String(0.96 + 0.04 * gone) }}>
          <LinkPill url={url} size={WIN_PILL} style={{ fontFamily: font.sans }} />
        </div>
      ) : null}
      {page > 0 ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: TOOL_H, height: pw, opacity: interpolate(page, [0, 0.5], [0, 1], clamp), translate: `0px ${((1 - page) * 24).toFixed(2)}px` }}>
          <div style={{ position: 'absolute', left: 40, top: 32, ...avatar(100) }} />
          <div style={{ position: 'absolute', left: 170, top: 40, fontSize: 36, fontWeight: 700, letterSpacing: '-0.01em' }}>{HANDLE}</div>
          <div style={{ position: 'absolute', left: 170, top: 100, ...bar(180, 16) }} />
          <div style={{ position: 'absolute', left: 372, top: 100, ...bar(120, 16) }} />
          <div style={{ position: 'absolute', right: 40, top: 54, width: 150, height: 54, borderRadius: 12, border: '2px solid #c7c7cc', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 600, color: ms.ink2 }}>
            {FOLLOW}
          </div>
          {[0, 1, 2, 3, 4].map((k) => (
            <div key={k} style={{ position: 'absolute', left: 40 + k * 150, top: 160, width: 140, height: 140, background: k % 2 === 0 ? '#ececf0' : '#e2e2e7', borderRadius: 4 }} />
          ))}
        </div>
      ) : null}
      {/* the cursor */}
      {show ? (
        <div style={{ position: 'absolute', left: cx, top: cy, width: 0, height: 0 }}>
          {ring > 0 && ring < 1 ? <div style={{ position: 'absolute', left: -30, top: -30, width: 60, height: 60, borderRadius: '50%', border: `3px solid ${ms.logo.b}`, scale: String(0.5 + ring * 1.4), opacity: 0.8 * (1 - ring) }} /> : null}
          <div style={{ position: 'absolute', left: 0, top: 0, scale: String(press), transformOrigin: '2px 2px' }}>
            <Cursor />
          </div>
        </div>
      ) : null}
    </div>
  );
};

/* ---------------------------------------------------------------- headline */

/** A headline that rises line by line (the kit's Headline), and can leave the same way: each line rolls up and out of its own box. */
const Lines: React.FC<{ lines: string[]; at: number; out: number | null }> = ({ lines, at, out }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (out !== null && frame > out + 2 * (lines.length - 1) + 9) return null;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: HEAD_TOP }}>
      {lines.map((line, i) => {
        const p = spring({ frame: frame - at - i * LINE_STAGGER, fps, config: { damping: 200, mass: 0.6, stiffness: 140 }, durationInFrames: 12 });
        const o = out === null ? 0 : interpolate(frame, [out + i * 2, out + i * 2 + 8], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
        const stop = i === lines.length - 1 && line.endsWith('.');
        return (
          <div key={i} style={{ height: HEAD_LH, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', translate: `0 ${((1 - p) * HEAD_LH - o * HEAD_LH).toFixed(2)}px`, opacity: 1 - o, fontSize: HEAD_SIZE, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.18, whiteSpace: 'pre', color: ms.ink }}>
              {stop ? line.slice(0, -1) : line}
              {stop ? <Dot size={HEAD_SIZE * 0.2} style={{ marginLeft: HEAD_SIZE * 0.06 }} /> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const Headline: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <Lines lines={L1} at={T.head} out={T.switch} />
      {frame >= T.switch ? <Lines lines={L2} at={T.switch + 2} out={null} /> : null}
    </>
  );
};

/* ------------------------------------------------------------------- stage */

const maskY = `linear-gradient(to bottom, transparent 0px, #000 52px, #000 ${ZONE.height - 44}px, transparent ${ZONE.height}px)`;
const maskX = `linear-gradient(to right, transparent 0px, #000 26px, #000 ${BOX.width - 26}px, transparent ${BOX.width}px)`;

/** The three devices under the camera. Reads the frame itself (fractional under the blur) so every move is sampled. */
const Rig: React.FC<{ url: string }> = ({ url }) => {
  const frame = useCurrentFrame();
  const cam = camAt(frame);
  const blurOf = (z: number) => Math.min(6, Math.abs(z - cam.focusZ) * cam.k);
  const rig = `translate3d(${ZC.x}px, ${ZC.y}px, 0) scale3d(${cam.s.toFixed(4)}, ${cam.s.toFixed(4)}, ${cam.s.toFixed(4)}) rotateX(${cam.rx.toFixed(3)}deg) rotateY(${cam.ry.toFixed(3)}deg) rotateZ(${cam.rz.toFixed(3)}deg) translate3d(${(-cam.fx).toFixed(2)}px, ${(-cam.fy).toFixed(2)}px, 0)`;
  return (
    <div style={{ position: 'absolute', inset: 0, perspective: 2000, perspectiveOrigin: `${ZC.x}px ${ZC.y}px` }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformStyle: 'preserve-3d', transformOrigin: '0 0', transform: rig }}>
        <Plane x={WIN.x} y={WIN.y} z={WIN.z} w={WIN.w} h={WIN.h} r={22} blur={blurOf(WIN.z)}>
          <BrowserWindow click={T.click3} fallback={T.fallback} landed={T.landed3} url={url} />
        </Plane>
        <PhoneDevice kind="iphone" x={IP.x} y={IP.y} blur={blurOf(IP.z)} tap={T.tap1} open={T.open1} follow={T.follow1} url={url} />
        <PhoneDevice kind="android" x={AN.x} y={AN.y} blur={blurOf(AN.z)} tap={T.tap2} open={T.open2} follow={T.follow2} url={url} />
      </div>
    </div>
  );
};

/**
 * The devices' viewport. While the camera moves, the rig renders under its own
 * motion blur with 15 samples (the Stage's blur stops at 5, which leaves the
 * bezels as five separate echoes on a whip; 15 is the next count whose 8-bit
 * opacities sum back to exactly 100%, media-kit HANDOFF). Sounds stay outside it.
 */
const World: React.FC<{ url: string }> = ({ url }) => {
  const frame = useCurrentFrame();
  const rig = <Rig url={url} />;
  return (
    <div style={{ position: 'absolute', left: 0, top: ZONE.top, width: BOX.width, height: ZONE.height, overflow: 'hidden', WebkitMaskImage: `${maskY}, ${maskX}`, WebkitMaskComposite: 'source-in', maskImage: `${maskY}, ${maskX}`, maskComposite: 'intersect' }}>
      {moving(frame) ? (
        <CameraMotionBlur samples={15} shutterAngle={180}>
          {rig}
        </CameraMotionBlur>
      ) : (
        rig
      )}
    </div>
  );
};

export const Devices: React.FC<{ url?: string }> = ({ url = UI.shortLink }) => (
    <Stage
      drift={false}
      sfx={
        <>
          <Sfx src={asmr.tap(0)} at={T.tap1} volume={0.36} />
          <Sfx src={asmr.pop(1)} at={T.open1} volume={0.3} />
          <Sfx src={asmr.tap(1)} at={T.tap2} volume={0.34} />
          <Sfx src={asmr.pop(3)} at={T.open2} volume={0.3} />
          <Sfx src={asmr.tap(2)} at={T.click3} volume={0.28} />
          <Sfx src={asmr.thump} at={T.landed3 - 2} volume={0.14} />
          <Sfx src={asmr.tick(1)} at={T.switch + 5} volume={0.3} />
        </>
      }
    >
      <Headline />
      <World url={url} />
    </Stage>
);
