import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { Dot } from '../../../lib/Logo';
import { readFrames } from '../../../lib/read';
import { ms } from '../../../theme';
import { BOX, CANVAS, Stage, clamp, headlineSize, keys, shake } from '../../../kit/talk/mk/common';
import { UI, WORDS } from './data';

/**
 * DeadEnd: the contrast, as the product draws it (UI.app.regularLink).
 *
 * 1. "From TikTok, YouTube or email, a normal link opens a browser." rises on
 *    top. Under it a 3D phone (the kit's titanium-edge iPhone, Store.tsx) with
 *    three regular links fanned in depth in front of its glass, each pill
 *    carrying its source mark (TikTok, YouTube, a drawn Mail tile) and the
 *    plain instagram.com/yourhandle. A drawn finger taps them one by one (three
 *    taps); each pill shoots into the glass and ripples out.
 * 2. On the third landing the phone slides up an in-app browser sheet: the
 *    product's regular-link page (a grab handle, "Regular link", the browser bar
 *    with its lock, the generic profile chrome with a grey Follow, the
 *    logged-out wall "Sign in to subscribe or like this video" and a grey
 *    "Sign in"). It lands with a dull thud and a small kick of the frame while
 *    the camera pushes in on it.
 * 3. "Logged out: no follow, no like, no comment." rises phrase by phrase, and
 *    each "no …" stamps onto the sheet as a small grey chip with a tick.
 *    Clean, not angry: grey, white and the one gradient full stop. A dead end,
 *    not an error.
 *
 * Words: data.ts only (WORDS.deadEnd1/2, UI.app.regularLink, UI.instagramUrl;
 * "yourhandle" is the handle in UI.instagramUrl; "Follow" is the generic
 * Instagram chrome the brief allows). No numbers anywhere: the status bar has
 * no clock and the profile's stats are bars. The browser bar shows the link
 * that was tapped (UI.instagramUrl); the product's own sample host
 * (UI.app.regularLink.host, youtube.com) is one prop away (`address`).
 *
 * Every moving part reads the frame itself, so the Stage's motion blur (on
 * during the flights and the push) sees it.
 */

/* ------------------------------------------------------------------ timing */

export const LEN = 105;

/** The finger's three taps; each link flies FLY frames into the glass. */
const TAPS = [8, 16, 24] as const;
const FLY = 8;
const LAND = TAPS.map((t) => t + FLY) as unknown as readonly [number, number, number];
/** The third landing slides the sheet up; it lands with the thud at WALL. */
const SHEET = LAND[2];
const WALL = SHEET + 11;
/** On the thud the camera moves in to look: the push onto the sheet. */
const PUSH = { from: WALL, to: WALL + 16 } as const;

/**
 * Reading budgets (lib/read.ts): deadEnd1 (61 characters) is 104 frames,
 * deadEnd2 (43) is 77, and LEN is 105, so neither line can have its full
 * ceiling. The frames left after the first line is legible are split in
 * proportion to the two budgets: line 1 fully legible 11 → 61 (50 frames,
 * 48%), line 2 on screen 65 → 104 (40 frames, 52%), its phrases landing one
 * by one. The picture sets both lines up (craft.md: about 50% for a line the
 * viewer has watched being set up).
 */
const R1 = readFrames(WORDS.deadEnd1);
const R2 = readFrames(WORDS.deadEnd2);
/** The first line's three lines have risen. */
const LEGIBLE1 = 11;
/** The handover: line 1 fades over 4 frames around LINE1_OUT, line 2 rises 2 frames after it. */
const LINE1_OUT = LEGIBLE1 + Math.round(((LEN - LEGIBLE1 - 4) * R1) / (R1 + R2));
const LINE2 = LINE1_OUT + 2;
/** "no follow," "no like," "no comment." rise; each chip stamps STAMP frames later with a tick. */
const NO = [LINE2 + 6, LINE2 + 13, LINE2 + 20] as const;
const STAMP = 2;

/** Its moments, for a later voice alignment (lib/Warp). */
export const SYNC = {
  tap1: TAPS[0],
  tap2: TAPS[1],
  tap3: TAPS[2],
  sheet: SHEET,
  wall: WALL,
  line2: LINE2,
  noFollow: NO[0],
  noLike: NO[1],
  noComment: NO[2],
  landed: NO[2] + 8,
} as const;

/* ---------------------------------------------------------------- geometry */

/** The phone, in its own px (an iPhone's 393 × 852 pt at about 2×), as Store.tsx draws it. */
const PW = 820;
const PH = 1776;
const BZ = 18;
const PR = 132;
const SW = PW - 2 * BZ;
const SH = PH - 2 * BZ;
const SR = PR - BZ;

/** The phone's UI is the system font, like the kit's phones; the headline stays BR Sonoma. */
const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, 'Helvetica Neue', Arial, sans-serif";

/** The sheet's landed top (screen px). */
const SHEET_Y = 560;
/** A tapped link sinks into the glass just under where it hovered (phone px, from its rest position). */
const SINK = { dx: 16, dy: 36 };

/** The three regular links, fanned in depth in front of the glass (phone px; z toward the lens). */
type Source = { mark: 'tiktok' | 'youtube' | 'mail'; x: number; y: number; z: number; rz: number };
const SOURCES: readonly Source[] = [
  { mark: 'tiktok', x: 392, y: 470, z: 300, rz: -4 },
  { mark: 'youtube', x: 436, y: 660, z: 210, rz: 2.5 },
  { mark: 'mail', x: 404, y: 850, z: 130, rz: -1.5 },
];
const PILL = { h: 120, pad: 44, gap: 22, mark: 80, size: 66 } as const;
/** The finger presses a pill right of its text, clear of the mark. */
const TAP_DX = 330;

/** The camera's pivot in the safe box: where the focus point lands. */
const PIVOT = { x: BOX.width / 2, y: 820 };
/**
 * The world fades out under the headline (box px), so the phone's top never sits
 * behind the line: both headlines end by box y 270 (three lines at 72.7 and 76 px).
 */
const MASK = 'linear-gradient(to bottom, transparent 0px, transparent 306px, #000 396px, #000 100%)';
/** Where the sheet's top edge (phone y BZ + SHEET_Y) sits in the box once the camera has pushed in. */
const SHEET_TOP_BOX = 404;

const FINGER_TILT = -26;

/* ------------------------------------------------------------------ camera */

type Cam = { s: number; fx: number; fy: number; rx: number; ry: number; rz: number };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Shot A: the phone held a little back and turned, the links in front of it.
 * Shot B: the push onto the sheet (the tilt eases out so its type reads flat).
 * Both creep so no frame is still.
 */
const camAt = (f: number): Cam => {
  const push = interpolate(f, [PUSH.from, PUSH.to], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const creepA = interpolate(f, [0, PUSH.from], [0, 1], clamp);
  const creepC = interpolate(f, [PUSH.to, LEN], [0, 1], clamp);
  const a: Cam = { s: 0.6 + 0.02 * creepA, fx: 410, fy: 760, rx: 6, ry: -10 + 2 * creepA, rz: 1.5 };
  // the sheet's top edge stays at SHEET_TOP_BOX while the camera creeps (fy follows s), so the chips stay inside the safe box
  const sC = 0.88 + 0.012 * creepC;
  const c: Cam = { s: sC, fx: 410, fy: BZ + SHEET_Y + (PIVOT.y - SHEET_TOP_BOX) / sC, rx: 3, ry: -4 + 2 * creepC, rz: 0.5 };
  return {
    s: Math.exp(lerp(Math.log(a.s), Math.log(c.s), push)),
    fx: lerp(a.fx, c.fx, push),
    fy: lerp(a.fy, c.fy, push),
    rx: lerp(a.rx, c.rx, push),
    ry: lerp(a.ry, c.ry, push),
    rz: lerp(a.rz, c.rz, push),
  };
};

/* ------------------------------------------------------------------ motion */

/** Where link k meets the glass (phone px). */
const sinkAt = (k: number) => ({ x: SOURCES[k].x + SINK.dx, y: SOURCES[k].y + SINK.dy });

/** A pill's place at frame f: hovering in front of the glass, then sinking into it where it is (no path crosses another pill). */
const pillAt = (k: number, f: number) => {
  const src = SOURCES[k];
  const tap = TAPS[k];
  const to = sinkAt(k);
  const t = interpolate(f, [tap, tap + FLY], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const press = f >= tap - 1 && f <= tap + 1 ? 1 : 0;
  const bob = Math.sin((f + k * 7) / 9) * 4 * (1 - t);
  return {
    x: lerp(src.x, to.x, t),
    y: lerp(src.y, to.y, t) + bob,
    z: src.z * (1 - t),
    rz: src.rz * (1 - t),
    scale: (1 - 0.5 * t) * (1 - 0.04 * press),
    o: interpolate(t, [0.7, 1], [1, 0], clamp),
    gone: t >= 1,
  };
};

/** The finger (phone px, z above the glass): in from the bottom right, three presses, out. */
const fingerAt = (f: number) => {
  const pt = (k: number) => ({ x: SOURCES[k].x + TAP_DX, y: SOURCES[k].y + 16 });
  const off0 = { x: 1180, y: 1500 };
  const off1 = { x: 1240, y: 1750 };
  const xy = (key: 'x' | 'y') =>
    keys(
      f,
      [
        [0, off0[key]],
        [TAPS[0] - 2, pt(0)[key]],
        [TAPS[0] + 2, pt(0)[key]],
        [TAPS[1] - 2, pt(1)[key]],
        [TAPS[1] + 2, pt(1)[key]],
        [TAPS[2] - 2, pt(2)[key]],
        [TAPS[2] + 2, pt(2)[key]],
        [TAPS[2] + 12, off1[key]],
      ],
      Easing.inOut(Easing.cubic),
    );
  const hover = (k: number) => SOURCES[k].z + 90;
  const down = (k: number) => SOURCES[k].z + 6;
  const z = keys(
    f,
    [
      [0, 460],
      [TAPS[0] - 3, hover(0)],
      [TAPS[0], down(0)],
      [TAPS[0] + 3, hover(0)],
      [TAPS[1] - 3, hover(1)],
      [TAPS[1], down(1)],
      [TAPS[1] + 3, hover(1)],
      [TAPS[2] - 3, hover(2)],
      [TAPS[2], down(2)],
      [TAPS[2] + 3, hover(2)],
      [TAPS[2] + 12, 460],
    ],
    Easing.inOut(Easing.sin),
  );
  return { x: xy('x'), y: xy('y'), z, on: f <= TAPS[2] + 12 };
};

/* ------------------------------------------------------------------ pieces */

/** A generic mail tile: an envelope on blue (no vendor's icon). */
const MailMark: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.29, background: 'linear-gradient(180deg, #4ea1ff 0%, #1a6cf0 100%)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
    <svg width={size * 0.58} height={size * 0.58 * 0.78} viewBox="0 0 36 28" fill="none">
      <rect x={1.5} y={1.5} width={33} height={25} rx={4} stroke="#fff" strokeWidth={2.8} />
      <path d="M3.5 4.5L18 15.5 32.5 4.5" stroke="#fff" strokeWidth={2.8} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  </div>
);

/** A regular link as an app shows it: the source's mark and the plain address. */
const RegularLink: React.FC<{ mark: Source['mark']; url: string }> = ({ mark, url }) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: PILL.gap,
      height: PILL.h,
      padding: `0 ${PILL.pad}px`,
      boxSizing: 'border-box',
      borderRadius: 999,
      background: ms.white,
      border: `1.5px solid ${ms.line}`,
      boxShadow: '0 30px 70px rgba(29,29,31,0.16), 0 6px 16px rgba(29,29,31,0.08)',
      fontSize: PILL.size,
      fontWeight: 600,
      letterSpacing: '-0.02em',
      color: ms.ink,
      whiteSpace: 'nowrap',
    }}
  >
    {mark === 'mail' ? <MailMark size={PILL.mark} /> : <BrandGlyph name={mark} size={PILL.mark} uid={`de-${mark}`} />}
    {url}
  </div>
);

/** A fingertip seen from above, pointing up; its contact point is the element's origin (Store.tsx). */
const Finger: React.FC = () => (
  <svg width={150} height={600} viewBox="0 0 150 600" style={{ position: 'absolute', left: -75, top: -40, overflow: 'visible' }}>
    <defs>
      <linearGradient id="de-skin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#a4654a" />
        <stop offset="0.24" stopColor="#d49c7e" />
        <stop offset="0.52" stopColor="#e7b497" />
        <stop offset="0.8" stopColor="#cf977a" />
        <stop offset="1" stopColor="#965a41" />
      </linearGradient>
      <linearGradient id="de-skin-v" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="0.25" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#3a1f12" stopOpacity="0.22" />
      </linearGradient>
      <linearGradient id="de-nail" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f8e6dd" />
        <stop offset="0.22" stopColor="#efc9b8" />
        <stop offset="1" stopColor="#dda28c" />
      </linearGradient>
    </defs>
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill="url(#de-skin)" />
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill="url(#de-skin-v)" />
    <path d="M 46 44 C 46 24 58 15 75 15 C 92 15 104 24 104 44 L 103 116 C 103 127 92 133 75 133 C 58 133 47 127 47 116 Z" fill="url(#de-nail)" stroke="#bf826b" strokeOpacity={0.45} strokeWidth={1.6} />
    <path d="M 51 36 C 55 24 64 19 75 19 C 86 19 95 24 99 36" stroke="#ffffff" strokeOpacity={0.75} strokeWidth={4} fill="none" strokeLinecap="round" />
    <path d="M 62 60 C 64 82 64 100 63 116" stroke="#ffffff" strokeOpacity={0.28} strokeWidth={6} fill="none" strokeLinecap="round" />
    <path d="M 43 128 C 56 146 94 146 107 128" stroke="#a96d53" strokeOpacity={0.45} strokeWidth={3} fill="none" strokeLinecap="round" />
    <path d="M 38 262 C 58 253 92 253 112 262" stroke="#8a5038" strokeOpacity={0.32} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    <path d="M 42 275 C 60 268 90 268 108 275" stroke="#8a5038" strokeOpacity={0.22} strokeWidth={2} fill="none" strokeLinecap="round" />
  </svg>
);

/** The status glyphs (signal, wifi, battery) without a clock: no number on screen. */
const StatusGlyphs: React.FC = () => (
  <div style={{ position: 'absolute', right: 62, top: 50, display: 'flex', alignItems: 'center', gap: 12 }}>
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

const Bar: React.FC<{ w: number; h?: number; c?: string; style?: React.CSSProperties }> = ({ w, h = 14, c = '#d1d1d6', style }) => (
  <div style={{ width: w, height: h, borderRadius: h / 2, background: c, flexShrink: 0, ...style }} />
);

/** The app the link was tapped in: a plain light screen (structure only, no words). */
const AppBehind: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, background: ms.white }}>
    <div style={{ position: 'absolute', left: 36, top: 150, display: 'flex', alignItems: 'center', gap: 20 }}>
      <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(160deg, #e5e5ea, #c7c7cc)' }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Bar w={240} h={16} c="#bdbdc4" />
        <Bar w={150} h={12} />
      </div>
    </div>
    <div style={{ position: 'absolute', left: 36, right: 36, top: 254, height: 560, borderRadius: 28, background: ms.fill }} />
    <div style={{ position: 'absolute', left: 36, top: 850, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Bar w={520} h={16} c="#bdbdc4" />
      <Bar w={380} h={12} />
    </div>
    <div style={{ position: 'absolute', left: 36, right: 36, top: 960, height: 560, borderRadius: 28, background: ms.fill }} />
  </div>
);

/** A link lands on the glass: a soft disc and a ring leave the point (screen px). */
const Ripple: React.FC<{ at: number; x: number; y: number }> = ({ at, x, y }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [at, at + 12], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  if (p <= 0 || p >= 1) return null;
  const r = 60 + 150 * p;
  return (
    <>
      <div style={{ position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', background: `radial-gradient(circle, rgba(174,174,178,${(0.35 * (1 - p)).toFixed(3)}) 0%, rgba(174,174,178,0) 70%)` }} />
      <div style={{ position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: `5px solid rgba(174,174,178,${(0.9 * (1 - p)).toFixed(3)})`, boxSizing: 'border-box' }} />
    </>
  );
};

const LockGlyph: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <rect x="4.5" y="10.5" width="15" height="11" rx="3" stroke={color} strokeWidth={2.2} />
    <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
  </svg>
);

const UserGlyph: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="8.5" r="4.2" stroke={color} strokeWidth={2.2} />
    <path d="M4.5 20.5c1.2-4 4.1-6 7.5-6s6.3 2 7.5 6" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
  </svg>
);

type SheetWords = { label: string; address: string; handle: string; follow: string; wall: string; button: string; nos: readonly string[] };

/** The in-app browser sheet: the product's regular-link page (SmartLinksVisuals), logged out. Screen px. */
const Sheet: React.FC<SheetWords> = ({ label, address, handle, follow, wall, button, nos }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < SHEET) return null;
  const p = spring({ frame: f - SHEET, fps, config: { damping: 200, mass: 0.8 }, durationInFrames: 12 });
  const top = SH - (SH - SHEET_Y) * p;
  const wallLines = wall.includes(' or ') ? wall.replace(' or ', '\nor ').split('\n') : [wall];
  const faint = '#86868b';
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top, height: SH - SHEET_Y + 200, background: ms.white, borderRadius: '44px 44px 0 0', boxShadow: '0 -24px 70px rgba(29,29,31,0.20)', fontFamily: SYS, color: ms.ink }}>
      <div style={{ position: 'absolute', left: SW / 2 - 36, top: 12, width: 72, height: 10, borderRadius: 5, background: '#d1d1d6' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 26, height: 48, lineHeight: '48px', textAlign: 'center', fontSize: 46, fontWeight: 600, color: faint }}>{label}</div>
      {/* the browser bar */}
      <div style={{ position: 'absolute', left: 28, right: 28, top: 84, height: 84, borderRadius: 24, background: ms.fill, display: 'flex', alignItems: 'center', gap: 14, padding: '0 28px', boxSizing: 'border-box' }}>
        <LockGlyph size={32} color={ms.ink2} />
        <span style={{ fontSize: 46, fontWeight: 500, color: ms.ink2, letterSpacing: '-0.01em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{address}</span>
      </div>
      {/* the profile, as the page shows it when you are logged out */}
      <div style={{ position: 'absolute', left: 36, top: 196, width: 104, height: 104, borderRadius: '50%', background: 'linear-gradient(160deg, #e5e5ea, #c7c7cc)' }} />
      <div style={{ position: 'absolute', left: 164, top: 198, fontSize: 52, fontWeight: 700, letterSpacing: '-0.01em', lineHeight: '56px' }}>{handle}</div>
      <div style={{ position: 'absolute', left: 164, top: 272, display: 'flex', gap: 22 }}>
        <Bar w={96} />
        <Bar w={104} />
        <Bar w={88} />
      </div>
      <div style={{ position: 'absolute', left: 36, right: 36, top: 324, height: 72, borderRadius: 18, background: '#e9e9ed', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 46, fontWeight: 600, color: ms.grey }}>{follow}</div>
      <div style={{ position: 'absolute', left: 36, right: 36, top: 420, height: 2, background: ms.line }} />
      {/* the wall */}
      <div style={{ position: 'absolute', left: SW / 2 - 44, top: 436, width: 88, height: 88, borderRadius: '50%', background: ms.fill, display: 'grid', placeItems: 'center' }}>
        <UserGlyph size={50} color="#aeaeb2" />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 540, textAlign: 'center', fontSize: 50, fontWeight: 500, lineHeight: '61px', color: faint, whiteSpace: 'pre' }}>{wallLines.join('\n')}</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 686, display: 'flex', justifyContent: 'center' }}>
        <div style={{ height: 72, padding: '0 44px', borderRadius: 36, background: ms.fill, border: `1.5px solid ${ms.line}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', fontSize: 46, fontWeight: 600, color: faint }}>{button}</div>
      </div>
      {/* the three small words: each stamps in with its tick */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 790, height: 64, display: 'flex', justifyContent: 'center', gap: 14 }}>
        {nos.map((w, i) => {
          const at = NO[i] + STAMP;
          const s = f < at ? 0 : spring({ frame: f - at, fps, config: { damping: 14, mass: 0.5, stiffness: 220 }, durationInFrames: 12 });
          if (f < at) return null;
          return (
            <div
              key={w}
              style={{
                height: 64,
                padding: '0 14px',
                borderRadius: 32,
                background: ms.fill,
                border: `1.5px solid ${ms.line}`,
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                fontSize: 46,
                fontWeight: 600,
                letterSpacing: '-0.01em',
                color: ms.ink2,
                whiteSpace: 'nowrap',
                opacity: Math.min(1, s * 2.5),
                scale: String(1.35 - 0.35 * s),
              }}
            >
              {w}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** The screen: the app behind, the ripples, the scrim and the sheet, the island on top. */
const Screen: React.FC<SheetWords> = (words) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = f < SHEET ? 0 : spring({ frame: f - SHEET, fps, config: { damping: 200, mass: 0.8 }, durationInFrames: 12 });
  return (
    <div style={{ position: 'absolute', inset: 0, background: ms.white, fontFamily: SYS }}>
      <AppBehind />
      {LAND.map((at, k) => (
        <Ripple key={k} at={at} x={sinkAt(k).x - BZ} y={sinkAt(k).y - BZ} />
      ))}
      <div style={{ position: 'absolute', inset: 0, background: `rgba(29,29,31,${(0.22 * p).toFixed(3)})` }} />
      <Sheet {...words} />
      <StatusGlyphs />
      <div style={{ position: 'absolute', left: SW / 2 - 124, top: 24, width: 248, height: 72, borderRadius: 36, background: '#000' }} />
    </div>
  );
};

/** The phone: titanium edge, black bezel, the screen, a little thickness behind it and its shadow on the ground (Store.tsx). */
const Phone: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: PW, height: PH, transformStyle: 'preserve-3d' }}>
    <div style={{ position: 'absolute', left: 50, top: 70, width: PW, height: PH, borderRadius: PR, background: 'rgba(29,29,31,0.22)', filter: 'blur(46px)', transform: 'translateZ(-70px)' }} />
    {[1, 2, 3, 4, 5, 6].map((k) => (
      <div key={k} style={{ position: 'absolute', inset: 0, borderRadius: PR, background: 'linear-gradient(135deg, #b9bbc0 0%, #77797e 45%, #a9abb0 70%, #6c6e73 100%)', transform: `translateZ(${-k * 2.6}px)` }} />
    ))}
    <div style={{ position: 'absolute', inset: 0, borderRadius: PR, background: 'linear-gradient(135deg, #e4e5e8 0%, #8d8f94 40%, #d0d1d5 62%, #7b7d82 100%)', padding: 4, boxSizing: 'border-box' }}>
      <div style={{ position: 'absolute', inset: 4, borderRadius: PR - 4, background: '#0b0b0c' }} />
      <div style={{ position: 'absolute', left: BZ, top: BZ, width: SW, height: SH, borderRadius: SR, overflow: 'hidden', background: ms.white }}>
        {children}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(125deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 38%)', pointerEvents: 'none' }} />
      </div>
    </div>
  </div>
);

/** The world under the camera: the phone, the three links in front of its glass, the finger. Reads the frame itself. */
const World: React.FC<SheetWords & { url: string }> = ({ url, ...words }) => {
  const f = useCurrentFrame();
  const cam = camAt(f);
  const kick = shake(f, WALL, 3, 7, 'deadend');
  const fg = fingerAt(f);
  return (
    <div style={{ position: 'absolute', left: -BOX.left, top: 0, width: CANVAS.width, height: CANVAS.height - BOX.top, WebkitMaskImage: MASK, maskImage: MASK }}>
      <div style={{ position: 'absolute', inset: 0, perspective: 2200, perspectiveOrigin: `${BOX.left + PIVOT.x}px ${PIVOT.y}px` }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 0,
            height: 0,
            transformStyle: 'preserve-3d',
            transformOrigin: '0 0',
            transform: `translate3d(${(BOX.left + PIVOT.x + kick.x).toFixed(2)}px, ${(PIVOT.y + kick.y).toFixed(2)}px, 0) scale3d(${cam.s.toFixed(4)}, ${cam.s.toFixed(4)}, ${cam.s.toFixed(4)}) rotateX(${cam.rx.toFixed(3)}deg) rotateY(${cam.ry.toFixed(3)}deg) rotateZ(${cam.rz.toFixed(3)}deg) translate3d(${-cam.fx}px, ${-cam.fy}px, 0)`,
          }}
        >
          <Phone>
            <Screen {...words} />
          </Phone>
          {/* the three regular links, back to front */}
          {[2, 1, 0].map((k) => {
            const p = pillAt(k, f);
            if (p.gone) return null;
            return (
              <div key={k} style={{ position: 'absolute', left: p.x, top: p.y, width: 0, height: 0, transform: `translate3d(0, 0, ${p.z.toFixed(2)}px) rotateZ(${p.rz.toFixed(3)}deg) scale(${p.scale.toFixed(4)})` }}>
                <div style={{ position: 'absolute', left: 0, top: 0, transform: 'translate(-50%, -50%)', opacity: p.o }}>
                  <RegularLink mark={SOURCES[k].mark} url={url} />
                </div>
              </div>
            );
          })}
          {fg.on ? (
            <>
              {/* its shadow on the glass: soft and offset while it hovers, tight when it presses */}
              <div style={{ position: 'absolute', left: fg.x + fg.z * 0.22, top: fg.y + fg.z * 0.42, width: 0, height: 0, transform: `translateZ(1px) rotate(${FINGER_TILT}deg)` }}>
                <div style={{ position: 'absolute', left: -52, top: -30, width: 104, height: 520, borderRadius: 52, background: `rgba(20,12,8,${interpolate(fg.z, [120, 460], [0.26, 0.08], clamp).toFixed(3)})`, filter: `blur(${(6 + fg.z * 0.08).toFixed(1)}px)` }} />
              </div>
              <div style={{ position: 'absolute', left: fg.x, top: fg.y, width: 0, height: 0, transform: `translateZ(${(fg.z + 4).toFixed(2)}px) rotate(${FINGER_TILT}deg)` }}>
                <div style={{ position: 'absolute', left: 0, top: 0, filter: 'blur(0.6px)' }}>
                  <Finger />
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------- type */

type KWord = { text: string; at: number };

/** Words of a text grouped into lines of the given word counts (the text stays verbatim). */
const groupWords = (text: string, counts: readonly number[], ats: readonly number[]): KWord[][] => {
  const words = text.split(' ');
  const lines: KWord[][] = [];
  let i = 0;
  const atOf = (k: number) => ats[Math.min(ats.length - 1, k)] ?? 0;
  counts.forEach((n) => {
    lines.push(words.slice(i, i + n).map((w, j) => ({ text: w, at: atOf(i + j) })));
    i += n;
  });
  // a text with more words than the counts cover keeps them on its last line
  if (i < words.length) lines[lines.length - 1].push(...words.slice(i).map((w, j) => ({ text: w, at: atOf(i + j) })));
  return lines;
};

/**
 * Kinetic lines: each word rises out of its line's mask at its own frame; the
 * last word's full stop is the gradient dot (the frame's one accent). `out`
 * fades the block up and away over 4 frames around that frame.
 */
const Kinetic: React.FC<{ lines: KWord[][]; size: number; top: number; out?: number }> = ({ lines, size, top, out }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lh = size * 1.18;
  const o = out === undefined ? 0 : interpolate(f, [out - 2, out + 2], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  if (o >= 1) return null;
  const creep = 1 + 0.012 * interpolate(f, [0, LEN], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top, opacity: 1 - o, translate: `0px ${(-26 * o).toFixed(2)}px`, scale: String(creep.toFixed(4)), transformOrigin: '50% 0%' }}>
      {lines.map((words, i) => (
        <div key={i} style={{ height: lh, overflow: 'hidden', display: 'flex', justifyContent: 'center', gap: size * 0.24 }}>
          {words.map((w, j) => {
            const p = spring({ frame: f - w.at, fps, config: { damping: 200, mass: 0.5, stiffness: 200 }, durationInFrames: 9 });
            const stop = i === lines.length - 1 && j === words.length - 1 && w.text.endsWith('.');
            return (
              <div key={j} style={{ display: 'flex', alignItems: 'baseline', fontSize: size, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.18, whiteSpace: 'pre', color: ms.ink, transform: `translateY(${((1 - p) * lh).toFixed(2)}px)` }}>
                {stop ? w.text.slice(0, -1) : w.text}
                {stop ? <Dot size={size * 0.2} style={{ marginLeft: size * 0.06 }} /> : null}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------- scene */

/** Line 1 on three lines (3 / 5 / 3 words), line 2 on three (2 / 4 / 2: "Logged out:", "no follow, no like,", "no comment."). */
const LINES1 = [3, 5, 3] as const;
const LINES2 = [2, 4, 2] as const;

type Props = {
  line1?: string;
  line2?: string;
  /** The link that was tapped, shown in the browser bar. The product's own sample host is UI.app.regularLink.host. */
  address?: string;
  label?: string;
  wall?: string;
  button?: string;
  follow?: string;
};

export const DeadEnd: React.FC<Props> = ({
  line1 = WORDS.deadEnd1,
  line2 = WORDS.deadEnd2,
  address = UI.instagramUrl,
  label = UI.app.regularLink.label,
  wall = UI.app.regularLink.wall,
  button = UI.app.regularLink.button,
  follow = 'Follow',
}) => {
  const f = useCurrentFrame();
  const words1 = line1.split(' ');
  // line i rises at 2i; its words share the frame (three lines in place by LEGIBLE1)
  const ats1 = words1.map((_, i) => (i < LINES1[0] ? 0 : i < LINES1[0] + LINES1[1] ? 2 : 4));
  const lines1 = groupWords(line1, LINES1, ats1);
  const words2 = line2.split(' ');
  // "Logged out:" on LINE2, then each "no …" phrase on its own frame
  const ats2 = words2.map((_, i) => (i < 2 ? LINE2 : NO[Math.min(2, Math.floor((i - 2) / 2))]));
  const lines2 = groupWords(line2, LINES2, ats2);
  const handle = address.split('/').pop() ?? address;
  // the three small words, verbatim from line 2: "no follow", "no like", "no comment"
  const nos = line2.slice(line2.indexOf(':') + 1).split(',').map((s) => s.replace('.', '').trim());
  const size1 = headlineSize(lines1.map((l) => l.map((w) => w.text).join(' ')).join('\n'), 76);
  const size2 = headlineSize(lines2.map((l) => l.map((w) => w.text).join(' ')).join('\n'), 76);
  // motion blur while the links fly and the camera pushes
  const moving = f >= TAPS[0] - 1 && f <= PUSH.to + 1;
  return (
    <Stage
      drift={false}
      blur={moving ? 5 : 0}
      sfx={
        <>
          {TAPS.map((t, i) => (
            <Sfx key={`tap${i}`} src={asmr.tap(i)} at={t} volume={0.36} />
          ))}
          <Sfx src={asmr.swishSoft} at={SHEET} volume={0.2} />
          <Sfx src={asmr.thump} at={WALL} volume={0.3} />
          {NO.map((t, i) => (
            <Sfx key={`tick${i}`} src={asmr.tick(i)} at={t + STAMP} volume={0.3} />
          ))}
        </>
      }
    >
      <World url={address} label={label} address={address} handle={handle} follow={follow} wall={wall} button={button} nos={nos} />
      <Kinetic lines={lines1} size={size1} top={0} out={LINE1_OUT} />
      {f >= LINE2 - 1 ? <Kinetic lines={lines2} size={size2} top={0} /> : null}
    </Stage>
  );
};
