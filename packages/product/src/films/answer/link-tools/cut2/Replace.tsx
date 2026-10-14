import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { Check } from '../../../lib/icons';
import { font, logoGradient, ms } from '../../../theme';
import { BOX, LightSweep, LinkPill, Stage, clamp, keys, shake, springs } from '../../../kit/talk/mk/common';
import { UI, WORDS } from './data';

/**
 * Replace: steps 4 and 5 ("Replace your links", "Test from several source apps").
 *
 * 1. Frame 0 is already tight on a phone's bio: a profile (avatar, "yourhandle",
 *    bars) with its link field holding the long instagram.com URL. The copied
 *    smart-link pill is mid-flight from the lens, big and soft, on a swish.
 * 2. It lands in the field (frame 10): the old URL is knocked out of the field,
 *    the field's edge flashes blue, the frame kicks. Step 4 ticks.
 * 3. The camera pulls back: the phone settles right of centre, three source-app
 *    chips (TikTok and YouTube marks from BrandGlyph, a generic Mail envelope)
 *    fly in from depth on the left, a finger comes in.
 * 4. Three tests: the finger taps a chip, a light pulse travels the gap into the
 *    screen, the app view slides up (a profile view, logged in: Follow lights
 *    blue with a ring) and the chip earns its check. Each next tap drops the
 *    view and opens it afresh, so every source is seen to open the app. Step 5
 *    ticks after the third. The last frames hold the end state, creeping.
 *
 * Words: WORDS.steps[3], WORDS.steps[4], UI.shortLink, UI.instagramUrl, and
 * the product's "Follow". "yourhandle" is the generic handle the brief allows.
 * Numbers: none (the profile's counts are bars; the status bar has no clock).
 * The profile chrome is drawn generically: nobody's avatar, post or name.
 *
 * Motion is computed inside components that read the frame themselves, so the
 * Stage's motion blur sees it; blur is on only for the fly-in and the pull-back.
 */

/* ------------------------------------------------------------------ timing */

/** The pill lands in the field. */
const LAND = 10;
/** The camera starts its pull-back … */
const PULL = 24;
/** … and arrives on the wide shot. */
const WIDE = 38;
/** Step rows slide in during the pull-back; step 4 ticks as the shot widens. */
const ROW_IN = [PULL + 2, PULL + 10] as const;
const STEP4 = 30;
/** The three chips fly in. */
const CHIPS = [30, 35, 40] as const;
/** The finger. */
const FINGER_IN = 36;
const FINGER_OUT = 84;
/** The three taps. */
const TAP = [44, 57, 70] as const;
/** Frames the pulse takes from the chip into the screen. */
const FIRE = 5;
/** The app view slides up. */
const OPEN = [TAP[0] + FIRE, TAP[1] + FIRE, TAP[2] + FIRE] as const;
/** Follow lights (and the chip checks) this many frames after the view opens. */
const LIT = 5;
const CHECK = [OPEN[0] + LIT, OPEN[1] + LIT, OPEN[2] + LIT] as const;
/** The current view drops out over this many frames when the next chip is tapped. */
const DROP = 4;
const STEP5 = 80;

export const LEN = 90;
/** Its moments, for a later voice alignment (lib/Warp). */
export const SYNC = {
  land: LAND,
  pull: PULL,
  step4: STEP4,
  wide: WIDE,
  tap1: TAP[0],
  open1: OPEN[0],
  tap2: TAP[1],
  open2: OPEN[1],
  tap3: TAP[2],
  open3: OPEN[2],
  step5: STEP5,
} as const;

/* ---------------------------------------------------------------- geometry */

/** The phone, in its own px (an iPhone's 393 × 852 pt at about 2×), as zero/Store draws it. */
const PW = 820;
const PH = 1776;
const BZ = 18;
const PR = 132;
const SW = PW - 2 * BZ;
const SH = PH - 2 * BZ;
const SR = PR - BZ;

/** The phone UI's own type: the system font on the Mac that renders. */
const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, 'Helvetica Neue', Arial, sans-serif";

/** The bio screen (screen px): a profile with its link field. */
const BIO = {
  avatar: { cx: SW / 2, cy: 212, r: 72 },
  handle: { y: 300, size: 42 },
  stats: { y: 378 },
  bio: { y: 452 },
  field: { x: 40, y: 496, w: SW - 80, h: 104, r: 30 },
  grid: { y: 660 },
} as const;

/** The app view (screen px): the profile, logged in. */
const APP = {
  bar: { y: 120, h: 90 },
  avatar: { x: 40, y: 250, size: 180 },
  stats: { x: 262, y: 288 },
  name: { y: 470 },
  bio: { y: 514 },
  follow: { x: 40, y: 570, w: SW - 80, h: 104 },
  grid: { y: 730 },
} as const;

/** The landed pill, in the field (screen px). */
const PILL_SIZE = 44;
const PILL_H = PILL_SIZE * 2;
const PILL_AT = { x: BIO.field.x + 20, y: BIO.field.y + (BIO.field.h - PILL_H) / 2 };
/** The field's centre, phone px: the tight shot's focus. */
const FIELD_C = { x: BZ + BIO.field.x + BIO.field.w / 2, y: BZ + BIO.field.y + BIO.field.h / 2 };

/** The chips, in world px (the phone's px, beside it): their column and the three heights. */
const CHIP = 168;
const CHIP_X = -236;
const CHIP_Y = [372, 652, 932] as const;
/** Where the pulse enters the screen (world px). */
const SCREEN_IN_X = BZ + 26;

/** The camera's tilts: light 3D, settling in the tight shot; the phone held a little back on the wide shot. */
const TILT_A = { rx: 5, ry: -6, rz: 0.8 } as const;
const TILT_B = { rx: 9, ry: -11, rz: 1.8 } as const;

/* ----------------------------------------------------------------- helpers */

/** A press: down in 2 frames, back up over 5. */
const press = (frame: number, at: number) =>
  frame < at - 2 || frame > at + 5 ? 0 : frame <= at ? interpolate(frame, [at - 2, at], [0, 1], clamp) : interpolate(frame, [at, at + 5], [1, 0], clamp);

/** A thing flying in from depth toward the camera (the talk kit's flyIn, copied). */
const flyIn = (p: number, depth = 600, tiltX = 18, tiltY = 0): React.CSSProperties => ({
  transform: `translateZ(${(1 - p) * -depth}px) rotateX(${(1 - p) * tiltX}deg) rotateY(${(1 - p) * tiltY}deg)`,
  opacity: interpolate(p, [0, 0.3], [0, 1], clamp),
});

/** A ring that pulses out from an element once `p` starts (the talk kit's Ring, copied). */
const Ring: React.FC<{ p: number; radius: number; color?: string; width?: number }> = ({ p, radius, color = ms.logo.b, width = 4 }) =>
  p <= 0 || p >= 1 ? null : (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: radius * 2,
        height: radius * 2,
        marginLeft: -radius,
        marginTop: -radius,
        borderRadius: '50%',
        border: `${width}px solid ${color}`,
        scale: String(0.6 + p * 1.1),
        opacity: (1 - p) * 0.8,
        pointerEvents: 'none',
      }}
    />
  );

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ------------------------------------------------------------------ camera */

type Cam = { fx: number; fy: number; s: number; cx: number; cy: number; rx: number; ry: number; rz: number };

/**
 * A focus point on the phone (world px) brought to a box point at a zoom, with
 * a tilt. Tight on the field, a creep; the pull-back to the wide shot (the
 * phone right of centre, its top under the step rows); a creep to the end.
 */
const camAt = (f: number): Cam => {
  const pull = interpolate(f, [PULL, WIDE], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const creepA = interpolate(f, [0, PULL], [0, 1], clamp);
  const creepB = interpolate(f, [WIDE, LEN], [0, 1], clamp);
  const A: Cam = { fx: FIELD_C.x, fy: FIELD_C.y, s: 1.05 + 0.03 * creepA, cx: BOX.width / 2, cy: 640, rx: TILT_A.rx, ry: TILT_A.ry + 2 * creepA, rz: TILT_A.rz };
  const B: Cam = { fx: PW / 2, fy: PH / 2, s: 0.78 + 0.02 * creepB, cx: 632, cy: 923 - 8 * creepB, rx: TILT_B.rx, ry: TILT_B.ry + 3 * creepB, rz: TILT_B.rz };
  const m = (a: number, b: number) => lerp(a, b, pull);
  const k = shake(f, LAND, 7, 10, 'replace-land');
  return {
    fx: m(A.fx, B.fx),
    fy: m(A.fy, B.fy),
    s: Math.exp(m(Math.log(A.s), Math.log(B.s))),
    cx: m(A.cx, B.cx) + k.x,
    cy: m(A.cy, B.cy) + k.y,
    rx: m(A.rx, B.rx),
    ry: m(A.ry, B.ry),
    rz: m(A.rz, B.rz),
  };
};

/* ------------------------------------------------------------------ pieces */

const Bar: React.FC<{ w: number; h?: number; c?: string; style?: React.CSSProperties }> = ({ w, h = 16, c = '#d1d1d6', style }) => (
  <div style={{ width: w, height: h, borderRadius: h / 2, background: c, flexShrink: 0, ...style }} />
);

/** The status bar's right-hand glyphs (no clock: no numbers on screen). */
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
    <div style={{ position: 'relative', width: 52, height: 25, borderRadius: 8, border: `2.5px solid rgba(29,29,31,0.4)`, boxSizing: 'border-box', padding: 2.5 }}>
      <div style={{ width: '100%', height: '100%', borderRadius: 4, background: ms.ink }} />
      <div style={{ position: 'absolute', right: -6, top: 7, width: 3, height: 8, borderRadius: 2, background: 'rgba(29,29,31,0.4)' }} />
    </div>
  </div>
);

/** The link glyph the kit's pill uses, in grey, for the field's old URL. */
const ChainIcon: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
  </svg>
);

/** A 3-column grid of grey tiles (the profile's posts: texture, nothing readable). */
const Grid: React.FC<{ top: number; rows: number }> = ({ top, rows }) => {
  const gap = 4;
  const w = (SW - 2 * gap) / 3;
  const tones = ['#e4e4e9', '#d8d8de', '#ededf1', '#dedee3', '#e8e8ec', '#d4d4da'];
  return (
    <div style={{ position: 'absolute', left: 0, top, width: SW, display: 'grid', gridTemplateColumns: `repeat(3, ${w}px)`, gap }}>
      {Array.from({ length: rows * 3 }, (_, k) => (
        <div key={k} style={{ width: w, height: w, background: tones[(k * 5) % tones.length] }} />
      ))}
    </div>
  );
};

/** A stat column: a count bar over a label bar. */
const Stat: React.FC<{ w: number }> = ({ w }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
    <Bar w={w} h={28} c="#bfbfc6" />
    <Bar w={w * 0.72} h={14} c="#d9d9de" />
  </div>
);

/** The bio: avatar, handle, counts, a bio line, and the link field holding the long URL (then the pill). */
const BioScreen: React.FC<{ f: number; dim: number; url: string; oldUrl: string }> = ({ f, dim, url, oldUrl }) => {
  const out = interpolate(f, [LAND, LAND + 6], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const flash = interpolate(f, [LAND, LAND + 14], [1, 0], clamp);
  const sweep = interpolate(f, [LAND + 2, LAND + 18], [0, 1], clamp);
  const inField = f >= OPEN[0];
  return (
    <div style={{ position: 'absolute', inset: 0, background: ms.white, fontFamily: SYS, color: ms.ink, transformOrigin: '50% 40%', scale: String(1 - 0.05 * dim) }}>
      <StatusGlyphs />
      <div style={{ position: 'absolute', left: BIO.avatar.cx - BIO.avatar.r, top: BIO.avatar.cy - BIO.avatar.r, width: 2 * BIO.avatar.r, height: 2 * BIO.avatar.r, borderRadius: '50%', background: 'linear-gradient(160deg, #e5e5ea, #c7c7cc)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: BIO.handle.y, textAlign: 'center', fontSize: BIO.handle.size, fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1.2 }}>yourhandle</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: BIO.stats.y, display: 'flex', justifyContent: 'center', gap: 58 }}>
        <Stat w={96} />
        <Stat w={110} />
        <Stat w={88} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: BIO.bio.y, display: 'flex', justifyContent: 'center' }}>
        <Bar w={380} h={18} c="#d1d1d6" />
      </div>
      {/* the link field: the long URL, knocked out by the pill on the landing */}
      <div
        style={{
          position: 'absolute',
          left: BIO.field.x,
          top: BIO.field.y,
          width: BIO.field.w,
          height: BIO.field.h,
          borderRadius: BIO.field.r,
          background: '#f2f2f7',
          boxShadow: flash > 0 ? `0 0 0 ${(3 + 3 * flash).toFixed(1)}px rgba(61,155,249,${(0.95 * flash).toFixed(3)})` : undefined,
          overflow: 'hidden',
        }}
      >
        <div style={{ position: 'absolute', left: 26, top: 0, height: BIO.field.h, display: 'flex', alignItems: 'center', gap: 16, opacity: 1 - out, translate: `0px ${(out * 76).toFixed(1)}px` }}>
          <ChainIcon size={40} color={ms.ink2} />
          <span style={{ fontSize: 46, fontWeight: 500, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>{oldUrl}</span>
        </div>
        {/* once the app view starts covering it, the landed pill lives here so the sheet clips it */}
        {inField ? (
          <div style={{ position: 'absolute', left: PILL_AT.x - BIO.field.x, top: PILL_AT.y - BIO.field.y }}>
            <LinkPill url={url} size={PILL_SIZE} style={{ fontFamily: font.sans }} />
          </div>
        ) : null}
        <LightSweep p={sweep} opacity={0.3} width={0.35} />
      </div>
      <Grid top={BIO.grid.y} rows={5} />
      {/* the view sliding over it dims it a touch */}
      <div style={{ position: 'absolute', inset: 0, background: ms.ink, opacity: 0.12 * dim, pointerEvents: 'none' }} />
    </div>
  );
};

/** The app view, logged in: the profile with Follow lighting blue. `lit` 0 → 1 (with overshoot). */
const AppScreen: React.FC<{ lit: number; ring: number }> = ({ lit, ring }) => {
  const blue = interpolate(lit, [0, 0.6], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', inset: 0, background: ms.white, fontFamily: SYS, color: ms.ink, borderRadius: `${SR}px ${SR}px 0 0`, boxShadow: '0 -20px 60px rgba(29,29,31,0.18)' }}>
      <StatusGlyphs />
      <div style={{ position: 'absolute', left: 0, right: 0, top: APP.bar.y, height: APP.bar.h, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, fontWeight: 700, letterSpacing: '-0.01em' }}>
        yourhandle
      </div>
      <svg width={40} height={40} viewBox="0 0 24 24" fill="none" style={{ position: 'absolute', left: 36, top: APP.bar.y + APP.bar.h / 2 - 20 }}>
        <path d="M15 5l-7 7 7 7" stroke={ms.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div style={{ position: 'absolute', left: APP.avatar.x, top: APP.avatar.y, width: APP.avatar.size, height: APP.avatar.size, borderRadius: '50%', background: 'linear-gradient(160deg, #e5e5ea, #c7c7cc)' }} />
      <div style={{ position: 'absolute', left: APP.stats.x, top: APP.stats.y, width: SW - APP.stats.x - 40, display: 'flex', justifyContent: 'space-around' }}>
        <Stat w={92} />
        <Stat w={104} />
        <Stat w={88} />
      </div>
      <Bar w={300} h={22} c="#bfbfc6" style={{ position: 'absolute', left: 40, top: APP.name.y }} />
      <Bar w={440} h={16} c="#d9d9de" style={{ position: 'absolute', left: 40, top: APP.bio.y }} />
      {/* Follow: grey until the app has the viewer logged in, then the blue */}
      <div style={{ position: 'absolute', left: APP.follow.x, top: APP.follow.y, width: APP.follow.w, height: APP.follow.h, borderRadius: 22, overflow: 'visible' }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 22, background: '#efeff4' }} />
        <div style={{ position: 'absolute', inset: 0, borderRadius: 22, background: logoGradient, opacity: blue, boxShadow: `0 14px 36px rgba(37,110,255,${(0.32 * blue).toFixed(3)})` }} />
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 60, fontWeight: 700, letterSpacing: '-0.01em', color: blue > 0.5 ? ms.white : ms.ink, scale: String(1 + 0.04 * Math.max(0, lit - 1)) }}>
          Follow
        </div>
        <Ring p={ring} radius={76} width={5} />
      </div>
      <Grid top={APP.grid.y} rows={4} />
    </div>
  );
};

/** The phone: titanium edge, black bezel, the screen, a little thickness behind it and its shadow on the ground (zero/Store). */
const Phone: React.FC<{ children: React.ReactNode; gloss: number }> = ({ children, gloss }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: PW, height: PH, transformStyle: 'preserve-3d' }}>
    <div style={{ position: 'absolute', left: 50, top: 70, width: PW, height: PH, borderRadius: PR, background: 'rgba(29,29,31,0.22)', filter: 'blur(46px)', transform: 'translateZ(-70px)' }} />
    {[1, 2, 3, 4, 5, 6, 7].map((k) => (
      <div key={k} style={{ position: 'absolute', inset: 0, borderRadius: PR, background: 'linear-gradient(135deg, #b9bbc0 0%, #77797e 45%, #a9abb0 70%, #6c6e73 100%)', transform: `translateZ(${-k * 2.6}px)` }} />
    ))}
    <div style={{ position: 'absolute', inset: 0, borderRadius: PR, background: 'linear-gradient(135deg, #e4e5e8 0%, #8d8f94 40%, #d0d1d5 62%, #7b7d82 100%)', padding: 4, boxSizing: 'border-box' }}>
      <div style={{ position: 'absolute', inset: 4, borderRadius: PR - 4, background: '#0b0b0c' }} />
      <div style={{ position: 'absolute', left: BZ, top: BZ, width: SW, height: SH, borderRadius: SR, overflow: 'hidden', background: ms.white }}>
        {children}
        <div style={{ position: 'absolute', left: SW / 2 - 124, top: 24, width: 248, height: 72, borderRadius: 36, background: '#000' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(125deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 38%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
          <LightSweep p={gloss} color="255,255,255" opacity={0.5} width={0.35} />
        </div>
      </div>
    </div>
  </div>
);

/** A fingertip seen from above, pointing up; its contact point is the element's origin (zero/Store). */
const Finger: React.FC = () => (
  <svg width={150} height={600} viewBox="0 0 150 600" style={{ position: 'absolute', left: -75, top: -40, overflow: 'visible' }}>
    <defs>
      <linearGradient id="replace-skin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#a4654a" />
        <stop offset="0.24" stopColor="#d49c7e" />
        <stop offset="0.52" stopColor="#e7b497" />
        <stop offset="0.8" stopColor="#cf977a" />
        <stop offset="1" stopColor="#965a41" />
      </linearGradient>
      <linearGradient id="replace-skin-v" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="0.25" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#3a1f12" stopOpacity="0.22" />
      </linearGradient>
      <linearGradient id="replace-nail" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f8e6dd" />
        <stop offset="0.22" stopColor="#efc9b8" />
        <stop offset="1" stopColor="#dda28c" />
      </linearGradient>
    </defs>
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill="url(#replace-skin)" />
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill="url(#replace-skin-v)" />
    <path d="M 46 44 C 46 24 58 15 75 15 C 92 15 104 24 104 44 L 103 116 C 103 127 92 133 75 133 C 58 133 47 127 47 116 Z" fill="url(#replace-nail)" stroke="#bf826b" strokeOpacity={0.45} strokeWidth={1.6} />
    <path d="M 51 36 C 55 24 64 19 75 19 C 86 19 95 24 99 36" stroke="#ffffff" strokeOpacity={0.75} strokeWidth={4} fill="none" strokeLinecap="round" />
    <path d="M 62 60 C 64 82 64 100 63 116" stroke="#ffffff" strokeOpacity={0.28} strokeWidth={6} fill="none" strokeLinecap="round" />
    <path d="M 43 128 C 56 146 94 146 107 128" stroke="#a96d53" strokeOpacity={0.45} strokeWidth={3} fill="none" strokeLinecap="round" />
    <path d="M 38 262 C 58 253 92 253 112 262" stroke="#8a5038" strokeOpacity={0.32} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    <path d="M 42 275 C 60 268 90 268 108 275" stroke="#8a5038" strokeOpacity={0.22} strokeWidth={2} fill="none" strokeLinecap="round" />
  </svg>
);

/** The finger comes from the bottom-left, so its body leans that way. */
const FINGER_TILT = 28;

/** A generic mail app's envelope on a sky tile (no third-party mark). */
const MailGlyph: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.29, background: 'linear-gradient(180deg, #6fc3ff 0%, #2a8dff 100%)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
    <svg width={size * 0.64} height={size * 0.64 * 0.78} viewBox="0 0 36 28" fill="none">
      <rect x={1.5} y={1.5} width={33} height={25} rx={4} stroke={ms.white} strokeWidth={2.6} />
      <path d="M3.5 4.5L18 15.5 32.5 4.5" stroke={ms.white} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  </div>
);

/** The three source apps as house chips: a white card with the mark, a check once its link opened the app. */
const Chips: React.FC<{ f: number; fps: number }> = ({ f, fps }) => (
  <>
    {CHIPS.map((at, i) => {
      const p = spring({ frame: f - at, fps, config: { damping: 16, mass: 0.7, stiffness: 150 }, durationInFrames: 24 });
      if (p <= 0) return null;
      const pr = press(f, TAP[i]);
      const c = spring({ frame: f - CHECK[i] - 1, fps, config: { damping: 12, mass: 0.5, stiffness: 220 }, durationInFrames: 16 });
      const tapRing = interpolate(f, [TAP[i], TAP[i] + 14], [0, 1], clamp);
      const checkRing = interpolate(f, [CHECK[i] + 1, CHECK[i] + 18], [0, 1], clamp);
      const lit = c > 0.2;
      return (
        <div key={i} style={{ position: 'absolute', left: CHIP_X - CHIP / 2, top: CHIP_Y[i] - CHIP / 2, width: CHIP, height: CHIP, transformStyle: 'preserve-3d', ...flyIn(p, 700, 22, -16) }}>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 40,
              background: ms.white,
              border: `1.5px solid ${lit ? ms.logo.b : ms.line}`,
              boxShadow: lit ? `0 30px 70px rgba(37,110,255,0.16), 0 0 0 2px ${ms.logo.b}` : '0 30px 70px rgba(29,29,31,0.12), 0 6px 16px rgba(29,29,31,0.05)',
              display: 'grid',
              placeItems: 'center',
              scale: String(1 - 0.07 * pr),
            }}
          >
            {i === 0 ? <BrandGlyph name="tiktok" size={100} uid={`replace-${i}`} /> : i === 1 ? <BrandGlyph name="youtube" size={100} uid={`replace-${i}`} /> : <MailGlyph size={100} />}
            <Ring p={tapRing} radius={64} width={4} />
          </div>
          <div style={{ position: 'absolute', right: -18, top: -18, transform: 'translateZ(50px)', scale: String(Math.min(1.1, c)), opacity: interpolate(c, [0, 0.2], [0, 1], clamp) }}>
            <Check size={60} />
            <Ring p={checkRing} radius={30} />
          </div>
        </div>
      );
    })}
  </>
);

/** The link fired from a chip into the screen: a short comet across the gap, on the chip's line. */
const Pulses: React.FC<{ f: number }> = ({ f }) => (
  <>
    {TAP.map((at, i) => {
      const head = interpolate(f, [at + 1, OPEN[i]], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
      const fade = interpolate(f, [OPEN[i], OPEN[i] + 3], [1, 0], clamp);
      if (f <= at || fade <= 0) return null;
      const x0 = CHIP_X + CHIP / 2 - 10;
      const x1 = SCREEN_IN_X;
      const tail = Math.max(0, head - 0.55);
      const hx = lerp(x0, x1, head);
      const tx = lerp(x0, x1, tail);
      const id = `replace-pulse-${i}`;
      return (
        <div key={i} style={{ position: 'absolute', left: x0 - 40, top: CHIP_Y[i] - 50, width: x1 - x0 + 80, height: 100, transform: 'translateZ(24px)', opacity: fade }}>
          <svg width={x1 - x0 + 80} height={100} viewBox={`${x0 - 40} ${CHIP_Y[i] - 50} ${x1 - x0 + 80} 100`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            <defs>
              <linearGradient id={id} x1={tx} y1={0} x2={hx} y2={0} gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor={ms.logo.a} stopOpacity={0} />
                <stop offset="1" stopColor={ms.logo.c} stopOpacity={1} />
              </linearGradient>
            </defs>
            <line x1={tx} y1={CHIP_Y[i]} x2={hx} y2={CHIP_Y[i]} stroke={`url(#${id})`} strokeWidth={34} strokeLinecap="round" opacity={0.3} />
            <line x1={tx} y1={CHIP_Y[i]} x2={hx} y2={CHIP_Y[i]} stroke={`url(#${id})`} strokeWidth={12} strokeLinecap="round" />
          </svg>
          <div style={{ position: 'absolute', left: hx - (x0 - 40) - 17, top: 50 - 17, width: 34, height: 34, borderRadius: '50%', background: logoGradient, boxShadow: '0 0 30px rgba(86,204,242,0.95), 0 0 8px rgba(255,255,255,0.9)' }} />
        </div>
      );
    })}
  </>
);

/** The copied pill: from the lens into the field, a pop on the landing; it hands over to the screen's copy once the app view starts covering it. */
const FlyingPill: React.FC<{ f: number; fps: number; url: string }> = ({ f, fps, url }) => {
  if (f >= OPEN[0]) return null;
  const p = interpolate(f, [0, LAND], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const pop = f < LAND ? 0 : spring({ frame: f - LAND, fps, config: springs.pop, durationInFrames: 14 });
  // from the upper right, at the lens, inside the safe area; a slight arc into the field
  const x = BZ + PILL_AT.x + 150 * (1 - p) - 70 * Math.sin(Math.PI * p);
  const y = BZ + PILL_AT.y - 320 * (1 - p);
  const z = 520 * (1 - p);
  const soft = 7 * (1 - p);
  const scale = f < LAND ? 1 : 1 + 0.12 * (1 - pop);
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translateZ(${z.toFixed(1)}px) scale(${scale.toFixed(4)})`, transformOrigin: '0% 50%' }}>
      <div style={{ filter: `${soft > 0.3 ? `blur(${soft.toFixed(1)}px) ` : ''}drop-shadow(0px ${(10 + 30 * (1 - p)).toFixed(0)}px ${(24 + 40 * (1 - p)).toFixed(0)}px rgba(37,110,255,${(0.14 + 0.2 * (1 - p)).toFixed(3)}))` }}>
        <LinkPill url={url} size={PILL_SIZE} style={{ fontFamily: font.sans }} />
      </div>
    </div>
  );
};

/** Which app view is on screen at frame f: how far it has risen, how lit its Follow is, and its ring. */
const viewState = (f: number, fps: number) => {
  let n = -1;
  for (let i = 0; i < OPEN.length; i++) if (f >= OPEN[i]) n = i;
  if (n < 0) return { up: 0, lit: 0, ring: 0 };
  const rise = spring({ frame: f - OPEN[n], fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 9 });
  const drop = n < OPEN.length - 1 && f >= TAP[n + 1] ? interpolate(f, [TAP[n + 1], TAP[n + 1] + DROP], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) }) : 0;
  const up = drop > 0 ? 1 - drop : rise;
  const lit = f < CHECK[n] ? 0 : spring({ frame: f - CHECK[n], fps, config: springs.pop, durationInFrames: 14 });
  const ring = interpolate(f, [CHECK[n], CHECK[n] + 16], [0, 1], clamp);
  return { up, lit, ring };
};

/** The phone, the chips, the pulses and the finger, under the camera. Reads the frame itself so the Stage's motion blur sees it. */
const World: React.FC<{ url: string; oldUrl: string }> = ({ url, oldUrl }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cam = camAt(f);
  const view = viewState(f, fps);
  // the glass catches the light while the phone turns on the pull-back (not a decorative sweep)
  const gloss = interpolate(f, [PULL + 2, WIDE + 4], [0, 1], clamp);

  /* the finger: world px, height above the glass (z), presses where the chips sit */
  const hover = 96;
  const down = 6;
  const off = { x: CHIP_X - 520, y: CHIP_Y[2] + 720 };
  const tapAt = (i: number) => ({ x: CHIP_X + 10, y: CHIP_Y[i] + 12 });
  const xs: Array<[number, number]> = [[FINGER_IN, off.x], [TAP[0] - 3, tapAt(0).x], [TAP[2] + 4, tapAt(2).x], [FINGER_OUT, off.x + 140]];
  const ys: Array<[number, number]> = [[FINGER_IN, off.y], [TAP[0] - 3, tapAt(0).y]];
  const zs: Array<[number, number]> = [[FINGER_IN, 320], [TAP[0] - 3, hover]];
  TAP.forEach((t, i) => {
    if (i > 0) ys.push([t - 3, tapAt(i).y]);
    ys.push([t + 3, tapAt(i).y]);
    zs.push([t, down], [t + 4, i < 2 ? 80 : 120]);
    if (i < 2) zs.push([TAP[i + 1] - 3, hover]);
  });
  ys.push([FINGER_OUT, off.y + 300]);
  zs.push([FINGER_OUT, 320]);
  const fg = {
    x: keys(f, xs),
    y: keys(f, ys, Easing.inOut(Easing.sin)),
    z: keys(f, zs, Easing.inOut(Easing.sin)),
    on: f >= FINGER_IN && f <= FINGER_OUT,
  };

  return (
    <div style={{ position: 'absolute', inset: 0, perspective: 2200, perspectiveOrigin: `${BOX.width / 2}px ${BOX.height / 2}px` }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 0,
          height: 0,
          transformStyle: 'preserve-3d',
          transformOrigin: '0 0',
          transform: `translate3d(${cam.cx.toFixed(2)}px, ${cam.cy.toFixed(2)}px, 0) scale3d(${cam.s.toFixed(4)}, ${cam.s.toFixed(4)}, ${cam.s.toFixed(4)}) rotateX(${cam.rx.toFixed(3)}deg) rotateY(${cam.ry.toFixed(3)}deg) rotateZ(${cam.rz.toFixed(3)}deg) translate3d(${(-cam.fx).toFixed(2)}px, ${(-cam.fy).toFixed(2)}px, 0)`,
        }}
      >
        <Phone gloss={gloss}>
          <BioScreen f={f} dim={view.up} url={url} oldUrl={oldUrl} />
          {view.up > 0 ? (
            <div style={{ position: 'absolute', inset: 0, translate: `0px ${(SH * (1 - view.up)).toFixed(1)}px` }}>
              <AppScreen lit={view.lit} ring={view.ring} />
            </div>
          ) : null}
        </Phone>
        <Chips f={f} fps={fps} />
        <Pulses f={f} />
        <FlyingPill f={f} fps={fps} url={url} />
        {fg.on ? (
          <>
            {/* its shadow on the ground: soft and offset while it hovers, tight when it presses */}
            <div style={{ position: 'absolute', left: fg.x + fg.z * 0.22, top: fg.y + fg.z * 0.42, width: 0, height: 0, transform: `translateZ(1px) rotate(${FINGER_TILT}deg)` }}>
              <div style={{ position: 'absolute', left: -52, top: -30, width: 104, height: 520, borderRadius: 52, background: `rgba(20,12,8,${interpolate(fg.z, [down, 320], [0.3, 0.08], clamp).toFixed(3)})`, filter: `blur(${(6 + fg.z * 0.1).toFixed(1)}px)` }} />
            </div>
            <div style={{ position: 'absolute', left: fg.x, top: fg.y, width: 0, height: 0, transform: `translateZ(${(fg.z + 60).toFixed(1)}px) rotate(${FINGER_TILT}deg)` }}>
              <div style={{ position: 'absolute', left: 0, top: 0, filter: 'blur(0.6px)' }}>
                <Finger />
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};

/** Steps 4 and 5 at the top of the safe box: each row slides in and ticks its check when its step happens. */
const StepRows: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rows = [
    { text: WORDS.steps[3], at: ROW_IN[0], tick: STEP4 },
    { text: WORDS.steps[4], at: ROW_IN[1], tick: STEP5 },
  ];
  const sway = interpolate(f, [0, LEN], [3, -3], clamp);
  const rowH = 76;
  return (
    <div style={{ position: 'absolute', left: 0, top: 14, translate: `${sway.toFixed(2)}px 0px`, transform: 'translateZ(30px)' }}>
      {rows.map((r, i) => {
        const p = spring({ frame: f - r.at, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
        const check = f < r.tick ? 0 : spring({ frame: f - r.tick, fps, config: { damping: 12, mass: 0.5, stiffness: 220 }, durationInFrames: 16 });
        const on = check > 0.2;
        return (
          <div key={i} style={{ height: rowH, display: 'flex', alignItems: 'center', gap: 22, opacity: p, translate: `${((1 - p) * -40).toFixed(1)}px 0px` }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', border: `3px solid ${on ? ms.green : ms.line}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, position: 'relative' }}>
              <div style={{ position: 'absolute', inset: -3, scale: String(Math.min(1.08, check)), opacity: interpolate(check, [0, 0.2], [0, 1], clamp) }}>
                <Check size={52} />
              </div>
            </div>
            <div style={{ fontSize: 48, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.2, whiteSpace: 'nowrap', color: on ? ms.ink : ms.ink2 }}>{r.text}</div>
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------- scene */

/** `url` is the copied smart link; `oldUrl` the long address it replaces. Both default to data.ts. */
export const Replace: React.FC<{ url?: string; oldUrl?: string }> = ({ url = UI.shortLink, oldUrl = UI.instagramUrl }) => {
  const frame = useCurrentFrame();
  // Motion blur only for the fly-in and the pull-back (it multiplies render time).
  const moving = frame <= LAND + 2 || (frame >= PULL && frame <= WIDE + 1);
  return (
    <Stage
      drift={false}
      blur={moving ? 5 : 0}
      sfx={
        <>
          <Sfx src={asmr.swishLong} at={0} volume={0.3} />
          <Sfx src={asmr.pop(1)} at={LAND} volume={0.34} />
          <Sfx src={asmr.key(3)} at={LAND} volume={0.2} />
          <Sfx src={asmr.swishSoft} at={PULL} volume={0.2} />
          <Sfx src={asmr.tick(0)} at={STEP4 + 1} volume={0.3} />
          {CHIPS.map((at, i) => (
            <Sfx key={`c${i}`} src={asmr.tick(i + 1)} at={at + 7} volume={0.14} />
          ))}
          {TAP.map((at, i) => (
            <Sfx key={`t${i}`} src={asmr.tap(i)} at={at} volume={0.36} />
          ))}
          {OPEN.map((at, i) => (
            <Sfx key={`o${i}`} src={asmr.pop([2, 3, 5][i])} at={at + 1} volume={0.34} />
          ))}
          {CHECK.map((at, i) => (
            <Sfx key={`k${i}`} src={asmr.tick((i + 2) % 4)} at={at + 1} volume={0.18} />
          ))}
          <Sfx src={asmr.tick(1)} at={STEP5 + 1} volume={0.3} />
        </>
      }
    >
      <World url={url} oldUrl={oldUrl} />
      <StepRows />
    </Stage>
  );
};
