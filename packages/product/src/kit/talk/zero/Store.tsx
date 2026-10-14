import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr, typingFrames, whoosh } from '../../../lib/asmr';
import { BrandGlyph, GlyphName } from '../../../lib/BrandGlyph';
import { LOGO_DOTS, LOGO_DOT_D } from '../../../lib/Logo';
import { logoGradient, ms } from '../../../theme';
import { PANEL, Panel, Ring, clamp } from '../Panel';
import { LightSweep, keys } from '../mk/common';
import { APP } from './data';

/**
 * store: "Search Mysocial: Social Intelligence on the App Store, connect your accounts,"
 *
 * The call to action, shown so a viewer can do it: an iPhone in light 3D, the
 * camera following a finger. The App Store search field types APP.query from
 * "Search", the result row lands with the real icon, APP.name and APP.rating;
 * the finger taps Get around "App Store", the ring fills, Open; the camera
 * pushes through the icon (the app's real splash is the same dots on
 * #0E0E12) and pulls back out of the phone onto the app's first-run connect
 * step, whose buttons connect one by one on "connect your accounts".
 *
 * Truth notes:
 * - The script says "Social Intelligence"; the listing is APP.name
 *   ("Mysocial: Content Intelligence"). The screen always shows APP.name, so a
 *   rename is one line in data.ts.
 * - The App Store is drawn in the iOS style (system font, grey capsule Get
 *   button, grey stars) without Apple's logo, badge or tab bar glyphs.
 * - STAGED: the search goes straight from typing to the result (no suggestion
 *   list, no Search key), the large "Search" title stays up while the field is
 *   active, and the install is Get → ring → Open (no Face ID / side-button
 *   confirmation). The status bar's 9:41 and full bars are a generic iPhone.
 * - The connect step is services/connect-mobile/src/screens/onboarding/
 *   ConnectChannelScreen.tsx in the light theme: its eyebrow, title, button
 *   labels and order, the read-only promise, the three-dot ProgressMark
 *   (second dot lights once a channel is connected) and the connected title
 *   template ("%{count} channels connected"), all from locales/en.ts. Its body
 *   paragraph is left out (too small to read in the panel); the brand marks are
 *   BrandGlyph tiles where the app draws monochrome FontAwesome glyphs.
 * - STAGED: six platforms connecting in a second and a half, tap after tap,
 *   each button flipping in place to its name and a check. In the app each one
 *   is its own OAuth round trip and the screen then swaps to its connected
 *   list. The count in the final title is just the number of buttons drawn.
 * - The finger is drawn (no photo, nobody in particular).
 */

/* ---------------------------------------------------------------- geometry */

/** The phone, in its own px (an iPhone's 393 × 852 pt at about 2×). */
const PW = 820;
const PH = 1776;
const BZ = 18;
const PR = 132;
const SW = PW - 2 * BZ;
const SH = PH - 2 * BZ;
const SR = PR - BZ;

/** The iPhone UI's own type: SF on the Mac that renders. The Mysocial app uses the system font too (connect-mobile theme/typography.ts). */
const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, 'Helvetica Neue', Arial, sans-serif";
const IOS_BLUE = '#007AFF';
const IOS_FILL = '#eeeef0';

/** App Store screen (screen px). */
const ICON = { x: 40, y: 404, size: 156 };
const GET = { w: 136, h: 64, x: SW - 40 - 136, y: ICON.y + ICON.size / 2 - 32 };
const FIELD = { x: 40, y: 262, h: 92, w: SW - 80 - 150 };

/** Connect step (screen px), the app's spacing at about 2×, type enlarged for the phone screen it plays on. */
const BTN = { x: 44, w: SW - 88, h: 116, gap: 22, y0: 404 };
const btnY = (i: number) => BTN.y0 + i * (BTN.h + BTN.gap);
/** Where the finger presses a button: right of the label, clear of the check. */
const TAP_X = SW * 0.66;

/** The connect step's providers, in ConnectChannelScreen's order, with its labels (locales/en.ts onboardingV2.channel* / provider*). */
const PLATFORMS: Array<{ glyph: GlyphName; connect: string; name: string }> = [
  { glyph: 'instagram', connect: 'Connect Instagram', name: 'Instagram' },
  { glyph: 'threads', connect: 'Connect Threads', name: 'Threads' },
  { glyph: 'tiktok', connect: 'Connect TikTok', name: 'TikTok' },
  { glyph: 'youtube', connect: 'Connect YouTube', name: 'YouTube' },
  { glyph: 'linkedin', connect: 'Connect LinkedIn', name: 'LinkedIn' },
  { glyph: 'substack', connect: 'Connect Substack', name: 'Substack' },
];

/** Phone px of the screen point (x, y). */
const P = (x: number, y: number) => ({ x: x + BZ, y: y + BZ });

/** The camera's resting tilt: light 3D, the phone held a little back and turned. */
const REST = { rx: 10, ry: -13, rz: 2.5 };
/** Scale at which the icon fills the panel (its 156 px past the panel's 940). */
const THROUGH = 6.8;

/* ------------------------------------------------------------------ timing */

/** The first of several phrasings found in the beat (Whisper may write "App Store" as "AppStore"); if none is there, the first error is thrown, never a silent frame. */
const atAny = (at: GraphicProps['at'], phrases: string[]): number => {
  let first: unknown = null;
  for (const p of phrases) {
    try {
      return at(p);
    } catch (e) {
      if (first === null) first = e;
    }
  }
  throw first;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const logLerp = (a: number, b: number, t: number) => Math.exp(lerp(Math.log(a), Math.log(b), t));

const useTimes = (at: GraphicProps['at'], frames: number) => {
  const tSearch = atAny(at, ['Search']);
  // His take says "Search Mysocial on the App Store" (no "Social Intelligence"): the sweep lands on "on the". 'Social' would match "your social media" after connect.
  const tIntel = atAny(at, ['Intelligence', 'on the']);
  const tStore = atAny(at, ['App Store', 'AppStore', 'Store']);
  const tConnect = atAny(at, ['connect your accounts', 'connect']);
  const tType = tSearch + 2;
  const typeLen = APP.query.length * 2;
  const tRow = tType + typeLen + 3;
  // A short beat (his take ~30% faster than the script estimate) tightens the ring, the push and the settle
  // so the six taps and the final title still land before the cut.
  const k = Math.min(1, Math.max(0, (frames - 110) / 45));
  const ringMin = Math.round(lerp(8, 10, k));
  const pushLen = Math.round(lerp(7, 10, k));
  const settle = Math.round(lerp(6, 9, k));
  // Get is pressed on "App Store"; the install fills the gap to "connect".
  const tGet = Math.max(tRow + 18, tStore - 3);
  const tOpen = Math.round(Math.min(Math.max(tConnect - 13, tGet + ringMin), tGet + 24));
  const tOpenTap = tOpen + 5;
  const tPush = tOpenTap + 1;
  const tB = tPush + pushLen; // through the icon: the app is open
  const tTap0 = tB + settle;
  // The six taps share what is left of the beat (a cascade at 2.5 frames each when he speaks fast, at most
  // 7 when slow), the last 12 frames before the cut left for the lift to the title; the end state then holds.
  const step = Math.min(7, Math.max(2.5, (frames - 12 - tTap0) / (PLATFORMS.length - 1)));
  const taps = PLATFORMS.map((_, i) => Math.round(tTap0 + i * step));
  const tDone = taps[taps.length - 1] + 3;
  return { tSearch, tIntel, tStore, tConnect, tType, typeLen, tRow, tGet, tOpen, tOpenTap, tPush, tB, tTap0, taps, tDone };
};
type Times = ReturnType<typeof useTimes>;

/** keys() that tolerates keyframes squeezed together by a fast take: later duplicates replace earlier ones. */
const track = (frame: number, pts: Array<[number, number]>, easing: (t: number) => number = Easing.inOut(Easing.cubic)) => {
  const out: Array<[number, number]> = [];
  for (const p of pts) {
    if (out.length && p[0] <= out[out.length - 1][0]) out[out.length - 1] = [out[out.length - 1][0], p[1]];
    else out.push(p);
  }
  return keys(frame, out, easing);
};

/** A press: down in 2 frames, back up over 5. */
const press = (frame: number, at: number) =>
  frame < at - 2 || frame > at + 5 ? 0 : frame <= at ? interpolate(frame, [at - 2, at], [0, 1], clamp) : interpolate(frame, [at, at + 5], [1, 0], clamp);


/* ------------------------------------------------------------------ pieces */

const StatusBar: React.FC = () => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 120, fontFamily: SYS, color: ms.ink }}>
    <div style={{ position: 'absolute', left: 96, top: 44, fontSize: 36, fontWeight: 600, letterSpacing: '-0.01em' }}>9:41</div>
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
  </div>
);

/** Grey App Store stars, filled to the rating. */
const Stars: React.FC<{ value: number; size: number }> = ({ value, size }) => {
  const path = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';
  const row = (fill: string) => (
    <div style={{ display: 'flex', gap: size * 0.1, width: 5 * size + 4 * size * 0.1 }}>
      {[0, 1, 2, 3, 4].map((k) => (
        <svg key={k} width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
          <path d={path} fill={fill} />
        </svg>
      ))}
    </div>
  );
  const w = 5 * size + 4 * size * 0.1;
  // Fill by stars, not by width, so 4.6 shows four whole stars and 60% of the fifth.
  const whole = Math.floor(value);
  const filledW = whole * size * 1.1 + (value - whole) * size;
  return (
    <div style={{ position: 'relative', width: w, height: size }}>
      {row('#d1d1d6')}
      <div style={{ position: 'absolute', left: 0, top: 0, width: filledW, height: size, overflow: 'hidden' }}>{row('#8e8e93')}</div>
    </div>
  );
};

/** The App Store search, being used. */
const AppStoreScreen: React.FC<{ t: Times }> = ({ t }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const chars = frame < t.tType ? 0 : Math.min(APP.query.length, Math.floor((frame - t.tType) / 2) + 1);
  const typing = frame >= t.tType && chars < APP.query.length;
  const caret = frame < t.tRow + 4 && (typing || Math.floor(frame / 8) % 2 === 0);
  const rowIn = spring({ frame: frame - t.tRow, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  // Get → (press) → a ring that fills → Open → (press).
  const p1 = press(frame, t.tGet);
  const morph = interpolate(frame, [t.tGet + 1, t.tGet + 4], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const back = interpolate(frame, [t.tOpen - 2, t.tOpen + 2], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const prog = interpolate(frame, [t.tGet + 3, Math.max(t.tGet + 4, t.tOpen - 1)], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const p2 = press(frame, t.tOpenTap);
  const btnW = back > 0 ? lerp(64, GET.w, back) : lerp(GET.w, 64, morph);
  const ringO = Math.min(interpolate(morph, [0.5, 1], [0, 1], clamp), 1 - interpolate(back, [0, 0.5], [0, 1], clamp));
  const capsuleO = back > 0 ? interpolate(back, [0.3, 1], [0, 1], clamp) : 1 - interpolate(morph, [0, 0.6], [0, 1], clamp);
  const label = back > 0.4 ? 'Open' : morph < 0.3 ? 'Get' : '';
  const sweep = interpolate(frame, [t.tIntel, t.tIntel + 18], [0, 1], clamp);
  const R = 24;
  return (
    <div style={{ position: 'absolute', inset: 0, background: ms.white, fontFamily: SYS, color: ms.ink }}>
      <StatusBar />
      <div style={{ position: 'absolute', left: 40, top: 146, fontSize: 76, fontWeight: 700, letterSpacing: '-0.02em' }}>Search</div>
      {/* The field, active: typing the query from "Search" */}
      <div style={{ position: 'absolute', left: FIELD.x, top: FIELD.y, width: FIELD.w, height: FIELD.h, borderRadius: 24, background: IOS_FILL, display: 'flex', alignItems: 'center', gap: 16, padding: '0 24px', boxSizing: 'border-box' }}>
        <svg width={36} height={36} viewBox="0 0 24 24" fill="none">
          <circle cx="10.5" cy="10.5" r="6.5" stroke="#8e8e93" strokeWidth={2.6} />
          <path d="M15.5 15.5L20.5 20.5" stroke="#8e8e93" strokeWidth={2.6} strokeLinecap="round" />
        </svg>
        <span style={{ fontSize: 44, fontWeight: 400, letterSpacing: '-0.01em', whiteSpace: 'pre' }}>{APP.query.slice(0, chars)}</span>
        {caret ? <span style={{ width: 4, height: 52, borderRadius: 2, background: IOS_BLUE, marginLeft: -14 }} /> : null}
      </div>
      <div style={{ position: 'absolute', right: 40, top: FIELD.y, height: FIELD.h, display: 'flex', alignItems: 'center', fontSize: 40, color: IOS_BLUE }}>Cancel</div>
      {/* The result row */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: ICON.y - 14, height: ICON.size + 28, opacity: rowIn, translate: `0 ${(1 - rowIn) * 36}px`, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: ICON.x, top: 14, width: ICON.size, height: ICON.size, borderRadius: ICON.size * 0.2237, overflow: 'hidden', boxShadow: '0 0 0 1.5px rgba(0,0,0,0.07)' }}>
          <Img src={staticFile(APP.icon)} style={{ width: '100%', height: '100%', display: 'block' }} />
        </div>
        <div style={{ position: 'absolute', left: ICON.x + ICON.size + 24, top: 18, width: GET.x - (ICON.x + ICON.size + 24) - 16 }}>
          <div style={{ fontSize: 40, fontWeight: 600, lineHeight: 1.12, letterSpacing: '-0.015em', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{APP.name}</div>
          <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10, fontSize: 32, color: '#8e8e93' }}>
            <span style={{ fontWeight: 600, color: ms.ink2 }}>{APP.rating.toFixed(1)}</span>
            <Stars value={APP.rating} size={28} />
            <span>{APP.ratings}</span>
          </div>
        </div>
        <LightSweep p={sweep} opacity={0.22} />
      </div>
      {/* Get / ring / Open */}
      <div style={{ position: 'absolute', left: GET.x + GET.w - btnW, top: GET.y, width: btnW, height: GET.h, opacity: rowIn, scale: String(1 - 0.05 * (p1 + p2)) }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: GET.h / 2, background: IOS_FILL, opacity: capsuleO * (1 - 0.35 * (p1 + p2)) }} />
        {label ? (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34, fontWeight: 700, color: IOS_BLUE, opacity: label === 'Open' ? interpolate(back, [0.4, 1], [0, 1], clamp) : 1 - morph / 0.3 }}>{label}</div>
        ) : null}
        {ringO > 0 ? (
          <svg width={64} height={64} viewBox="0 0 64 64" style={{ position: 'absolute', left: btnW / 2 - 32, top: 0, opacity: ringO }}>
            <circle cx={32} cy={32} r={R} fill="none" stroke="#d9d9de" strokeWidth={5} />
            <circle cx={32} cy={32} r={R} fill="none" stroke={IOS_BLUE} strokeWidth={5} strokeLinecap="round" strokeDasharray={`${2 * Math.PI * R * prog} ${2 * Math.PI * R}`} transform="rotate(-90 32 32)" />
            <rect x={25} y={25} width={14} height={14} rx={3} fill={IOS_BLUE} />
          </svg>
        ) : null}
      </div>
    </div>
  );
};

/** The connect step's progress mark: three dots, the bottom-left lit (signed in), the top lit once a channel is connected. */
const ProgressMark: React.FC<{ size: number; lit2: number }> = ({ size, lit2 }) => {
  const d = size * LOGO_DOT_D;
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      {LOGO_DOTS.map((p, i) => {
        const lit = i === 0 ? 1 : i === 1 ? lit2 : 0;
        return (
          <div key={i} style={{ position: 'absolute', left: p.u * size - d / 2, top: p.v * size - d / 2, width: d, height: d, borderRadius: '50%', background: '#d1d1d6' }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: logoGradient, opacity: Math.min(1, lit), scale: String(0.6 + 0.4 * lit) }} />
          </div>
        );
      })}
    </div>
  );
};

/** The Mysocial app's first-run connect step (light theme), being used. */
const ConnectScreen: React.FC<{ t: Times }> = ({ t }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lit2 = spring({ frame: frame - (t.taps[0] + 2), fps, config: { damping: 11, mass: 0.45, stiffness: 200 }, durationInFrames: 16 });
  const done = interpolate(frame, [t.tDone, t.tDone + 5], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#F2F2F7', fontFamily: SYS, color: '#1D1D1F', overflow: 'hidden' }}>
      {/* AuthBackdrop: cyan from the top right, blue from the bottom left, light-theme strengths */}
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle ${SW * 0.75}px at ${SW * 1.02}px ${SH * -0.02}px, rgba(86,204,242,0.1), rgba(86,204,242,0))` }} />
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle ${SW * 1.15}px at ${SW * 0.02}px ${SH * 0.86}px, rgba(39,114,255,0.13), rgba(39,114,255,0))` }} />
      <StatusBar />
      <div style={{ position: 'absolute', left: SW / 2 - 39, top: 128 }}>
        <ProgressMark size={78} lit2={lit2} />
      </div>
      <div style={{ position: 'absolute', left: 44, top: 252, fontSize: 26, fontWeight: 600, letterSpacing: 2.6, color: '#0A56D6' }}>YOUR CONTENT</div>
      <div style={{ position: 'absolute', left: 44, top: 294, fontSize: 58, fontWeight: 700, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
        <span style={{ opacity: 1 - done }}>Feed your intelligence</span>
        <span style={{ position: 'absolute', left: 0, top: 0, opacity: done, translate: `0 ${(1 - done) * 16}px` }}>{`${PLATFORMS.length} channels connected`}</span>
      </div>
      {PLATFORMS.map((pl, i) => {
        const at = t.taps[i];
        const pr = press(frame, at);
        const conn = spring({ frame: frame - (at + 1), fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
        const check = spring({ frame: frame - (at + 1), fps, config: { damping: 12, mass: 0.5, stiffness: 220 }, durationInFrames: 16 });
        const contrast = i === 0; // the app's one inverted (primary) row
        const fg = contrast ? `rgb(${lerp(255, 29, conn)},${lerp(255, 29, conn)},${lerp(255, 31, conn)})` : '#1D1D1F';
        return (
          <div key={pl.glyph} style={{ position: 'absolute', left: BTN.x, top: btnY(i), width: BTN.w, height: BTN.h, scale: String(1 - 0.025 * pr) }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: 36, background: contrast ? `rgb(${lerp(29, 255, conn)},${lerp(29, 255, conn)},${lerp(31, 255, conn)})` : '#FFFFFF', border: `2px solid ${contrast ? `rgba(29,29,31,${1 - conn * 0.8})` : 'rgba(184,184,191,0.55)'}`, boxSizing: 'border-box', boxShadow: '0 2px 8px rgba(29,29,31,0.04)' }} />
            {/* the label rolls: "Connect X" up and out, the connected name up and in */}
            <div style={{ position: 'absolute', inset: 0, borderRadius: 36, overflow: 'hidden' }}>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, opacity: 1 - interpolate(conn, [0, 0.6], [0, 1], clamp), translate: `0 ${-conn * BTN.h * 0.7}px` }}>
                <BrandGlyph name={pl.glyph} size={54} uid={`store-${i}`} />
                <span style={{ fontSize: 40, fontWeight: 600, color: fg }}>{pl.connect}</span>
              </div>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, opacity: interpolate(conn, [0.3, 1], [0, 1], clamp), translate: `0 ${(1 - conn) * BTN.h * 0.7}px` }}>
                <BrandGlyph name={pl.glyph} size={54} uid={`store-c${i}`} />
                <span style={{ fontSize: 40, fontWeight: 600, color: '#1D1D1F' }}>{pl.name}</span>
              </div>
            </div>
            {/* ChannelRow's circle-check in the light theme's successStrong */}
            <div style={{ position: 'absolute', right: 30, top: BTN.h / 2 - 25, width: 50, height: 50, borderRadius: '50%', background: '#007346', display: 'flex', alignItems: 'center', justifyContent: 'center', scale: String(Math.min(1.1, check)), opacity: interpolate(check, [0, 0.2], [0, 1], clamp) }}>
              <svg width={30} height={30} viewBox="0 0 24 24" fill="none">
                <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div style={{ position: 'absolute', left: TAP_X - BTN.x, top: BTN.h / 2, width: 0, height: 0 }}>
              <Ring p={interpolate(frame, [at, at + 12], [0, 1], clamp)} radius={46} width={4} />
            </div>
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: 44, top: btnY(PLATFORMS.length) + 8, fontSize: 30, color: '#737379' }}>Read-only access. Nothing is ever posted for you.</div>
    </div>
  );
};

/** The phone: titanium edge, black bezel, the screen, a little thickness behind it and its shadow on the ground. */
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

/** A fingertip seen from above, pointing up; its contact point is the element's origin. */
const Finger: React.FC = () => (
  <svg width={150} height={600} viewBox="0 0 150 600" style={{ position: 'absolute', left: -75, top: -40, overflow: 'visible' }}>
    <defs>
      <linearGradient id="store-skin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#a4654a" />
        <stop offset="0.24" stopColor="#d49c7e" />
        <stop offset="0.52" stopColor="#e7b497" />
        <stop offset="0.8" stopColor="#cf977a" />
        <stop offset="1" stopColor="#965a41" />
      </linearGradient>
      <linearGradient id="store-skin-v" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="0.25" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#3a1f12" stopOpacity="0.22" />
      </linearGradient>
      <linearGradient id="store-nail" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f8e6dd" />
        <stop offset="0.22" stopColor="#efc9b8" />
        <stop offset="1" stopColor="#dda28c" />
      </linearGradient>
    </defs>
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill="url(#store-skin)" />
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill="url(#store-skin-v)" />
    <path d="M 46 44 C 46 24 58 15 75 15 C 92 15 104 24 104 44 L 103 116 C 103 127 92 133 75 133 C 58 133 47 127 47 116 Z" fill="url(#store-nail)" stroke="#bf826b" strokeOpacity={0.45} strokeWidth={1.6} />
    <path d="M 51 36 C 55 24 64 19 75 19 C 86 19 95 24 99 36" stroke="#ffffff" strokeOpacity={0.75} strokeWidth={4} fill="none" strokeLinecap="round" />
    <path d="M 62 60 C 64 82 64 100 63 116" stroke="#ffffff" strokeOpacity={0.28} strokeWidth={6} fill="none" strokeLinecap="round" />
    <path d="M 43 128 C 56 146 94 146 107 128" stroke="#a96d53" strokeOpacity={0.45} strokeWidth={3} fill="none" strokeLinecap="round" />
    <path d="M 38 262 C 58 253 92 253 112 262" stroke="#8a5038" strokeOpacity={0.32} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    <path d="M 42 275 C 60 268 90 268 108 275" stroke="#8a5038" strokeOpacity={0.22} strokeWidth={2} fill="none" strokeLinecap="round" />
  </svg>
);

const FINGER_TILT = -26;

/* ------------------------------------------------------------------- scene */

export const Store: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = useTimes(at, frames);
  const inB = frame >= t.tB; // through the icon: the app is open
  const drift = interpolate(frame, [0, Math.max(1, frames)], [1.2, -1.2], clamp);

  /* camera: a focus point on the phone (phone px) brought to the panel centre at scale s, with the tilt */
  const getC = P(GET.x + GET.w / 2, GET.y + GET.h / 2);
  const iconC = P(ICON.x + ICON.size / 2, ICON.y + ICON.size / 2);
  let cam: { s: number; fx: number; fy: number; rx: number; ry: number; rz: number };
  if (!inB) {
    const arrive = spring({ frame, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 16 });
    // Opens on the phone's top (it reads as an iPhone), pushes onto the field as it types, then onto the
    // result row while the name is read, then follows the finger to Get.
    // The row spans phone x 58–762, so 1.3 is as close as the camera gets with the icon and Get both in.
    const fx = track(frame, [[0, PW / 2], [t.tType + t.typeLen, 400], [t.tRow + 12, 428], [t.tGet - 16, 430], [t.tGet - 2, 440], [t.tPush, 444]]);
    const fy = track(frame, [[0, 340], [t.tType + t.typeLen, 360], [t.tRow + 12, 470], [t.tGet - 16, 480], [t.tGet - 2, 490], [t.tPush, 494]]);
    const s = track(frame, [[0, 0.96], [t.tType + t.typeLen, 1.16], [t.tRow + 12, 1.3], [t.tGet - 16, 1.33], [t.tGet - 2, 1.37], [t.tPush, 1.4]]);
    const tilt = { rx: lerp(17, REST.rx, arrive), ry: lerp(-22, REST.ry, arrive) + drift, rz: lerp(5, REST.rz, arrive) };
    const push = interpolate(frame, [t.tPush, t.tB], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
    cam = {
      s: logLerp(s, THROUGH, push),
      fx: lerp(fx, iconC.x, Math.min(1, push * 1.4)),
      fy: lerp(fy, iconC.y, Math.min(1, push * 1.4)),
      rx: lerp(tilt.rx, 0, push),
      ry: lerp(tilt.ry, 0, push),
      rz: lerp(tilt.rz, 0, push),
    };
  } else {
    const out = interpolate(frame, [t.tB, t.tB + 13], [0, 1], { ...clamp, easing: Easing.out(Easing.poly(5)) });
    const n = PLATFORMS.length - 1;
    // Close on the first buttons, easing back as it follows the finger down; on the last tap it lifts to
    // the title ("6 channels connected") over the checked rows and holds there.
    const follow = (i: number) => lerp(BZ + 478, BZ + 880, i / n);
    const scaleAt = (i: number) => lerp(1.3, 0.95, i / n);
    const fyF = track(frame, [[t.tB + 13, follow(0)], ...t.taps.map((f, i) => [f + 1, follow(i)] as [number, number]), [t.tDone + 7, BZ + 612]]);
    const sF = track(frame, [[t.tB + 13, scaleAt(0)], ...t.taps.map((f, i) => [f + 1, scaleAt(i)] as [number, number]), [t.tDone + 7, 0.96]]);
    cam = {
      s: frame < t.tB + 13 ? logLerp(2.4, scaleAt(0), out) : sF,
      fx: PW / 2,
      fy: frame < t.tB + 13 ? lerp(BZ + 330, follow(0), out) : fyF,
      rx: lerp(0, REST.rx, out),
      ry: lerp(0, REST.ry, out) + drift,
      rz: lerp(0, REST.rz, out),
    };
  }

  /* finger: phone px, height above the glass (z), presses where the UI reacts */
  const hover = 96;
  const down = 6;
  let fg: { x: number; y: number; z: number; o: number };
  if (!inB) {
    const off = { x: PW + 160, y: 1180 };
    const g = { x: getC.x + 8, y: getC.y + 6 };
    const aside = { x: g.x + 150, y: g.y + 210 };
    const pts = (k: 'x' | 'y') => [
      [t.tGet - 16, off[k]],
      [t.tGet - 4, g[k]],
      [t.tGet + 1, g[k]],
      [t.tGet + 6, aside[k]],
      [t.tOpen - 3, aside[k]],
      [t.tOpenTap - 1, g[k]],
      [t.tOpenTap + 2, g[k]],
      [t.tOpenTap + 10, off[k] + (k === 'x' ? 40 : 120)],
    ] as Array<[number, number]>;
    fg = {
      x: track(frame, pts('x'), Easing.inOut(Easing.cubic)),
      y: track(frame, pts('y'), Easing.inOut(Easing.cubic)),
      z: track(frame, [[t.tGet - 16, 300], [t.tGet - 4, hover], [t.tGet, down], [t.tGet + 3, 80], [t.tGet + 6, 150], [t.tOpen - 3, 150], [t.tOpenTap - 3, hover], [t.tOpenTap, down], [t.tOpenTap + 3, 120], [t.tOpenTap + 10, 320]]),
      o: frame < t.tGet - 16 || frame > t.tOpenTap + 10 ? 0 : 1,
    };
  } else {
    const off = { x: PW + 180, y: btnY(3) + 600 };
    const tapP = (i: number) => P(TAP_X, btnY(i) + BTN.h / 2 + 4);
    const xs: Array<[number, number]> = [[t.tB + 2, off.x], [t.tTap0 - 3, tapP(0).x], [t.tDone + 1, tapP(PLATFORMS.length - 1).x], [t.tDone + 10, off.x]];
    const ys: Array<[number, number]> = [[t.tB + 2, off.y], ...t.taps.map((f, i) => [f, tapP(i).y] as [number, number]), [t.tDone + 1, tapP(PLATFORMS.length - 1).y], [t.tDone + 10, off.y + 200]];
    const zs: Array<[number, number]> = [[t.tB + 2, 320], [t.tTap0 - 3, hover]];
    t.taps.forEach((f, i) => {
      zs.push([f, down]);
      const next = t.taps[i + 1];
      zs.push([next !== undefined ? Math.round((f + next) / 2) : f + 3, next !== undefined ? 64 : 120]);
    });
    zs.push([t.tDone + 10, 320]);
    fg = {
      x: track(frame, xs),
      y: track(frame, ys, Easing.inOut(Easing.sin)),
      z: track(frame, zs, Easing.inOut(Easing.sin)),
      o: frame < t.tB + 2 || frame > t.tDone + 10 ? 0 : 1,
    };
  }

  /* through the icon: on the cut into the app the icon (splash dots on #0E0E12) fills the panel and blows past the lens */
  const thru = interpolate(frame, [t.tB, t.tB + 7], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const thruSize = ICON.size * THROUGH * (1 + thru * 3);
  const gloss = inB ? interpolate(frame, [t.tB + 8, t.tB + 26], [0, 1], clamp) : interpolate(frame, [4, 22], [0, 1], clamp);

  const keyFrames = typingFrames(t.tType, t.tType + t.typeLen, 2, 'store');
  const mask = 'linear-gradient(to bottom, transparent 0px, #000 34px, #000 586px, transparent 666px)';
  const maskX = 'linear-gradient(to right, transparent 0px, #000 18px, #000 922px, transparent 940px)';

  return (
    <Panel
      drift={false}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.18} />
          {keyFrames.map((f, i) => (
            <Sfx key={`k${i}`} src={asmr.key(i)} at={f} volume={0.18} />
          ))}
          <Sfx src={asmr.pop(1)} at={t.tRow + 4} volume={0.3} />
          <Sfx src={asmr.tap(0)} at={t.tGet} volume={0.36} />
          <Sfx src={asmr.tick(2)} at={t.tOpen} volume={0.3} />
          <Sfx src={asmr.tap(1)} at={t.tOpenTap} volume={0.36} />
          <Sfx src={whoosh.air.src} at={Math.max(0, t.tB - Math.round(whoosh.air.peak * fps))} volume={0.32} />
          {t.taps.map((f, i) => (
            <Sfx key={`p${i}`} src={asmr.pop(i)} at={f + 2} volume={0.26} />
          ))}
          <Sfx src={asmr.chimeLow} at={t.tDone + 3} volume={0.3} />
        </>
      }
    >
      <div style={{ position: 'absolute', left: 0, top: 0, width: PANEL.width, height: PANEL.height, overflow: 'hidden', WebkitMaskImage: `${mask}, ${maskX}`, WebkitMaskComposite: 'source-in', maskImage: `${mask}, ${maskX}`, maskComposite: 'intersect' }}>
        <div style={{ position: 'absolute', inset: 0, perspective: 2200, perspectiveOrigin: `${PANEL.width / 2}px ${PANEL.height / 2}px` }}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 0,
              height: 0,
              transformStyle: 'preserve-3d',
              transformOrigin: '0 0',
              transform: `translate3d(${PANEL.width / 2}px, ${PANEL.height / 2}px, 0) scale3d(${cam.s}, ${cam.s}, ${cam.s}) rotateX(${cam.rx}deg) rotateY(${cam.ry}deg) rotateZ(${cam.rz}deg) translate3d(${-cam.fx}px, ${-cam.fy}px, 0)`,
            }}
          >
            <Phone gloss={gloss}>{inB ? <ConnectScreen t={t} /> : <AppStoreScreen t={t} />}</Phone>
            {fg.o > 0 ? (
              <>
                {/* its shadow on the glass: soft and offset while it hovers, tight when it presses */}
                <div style={{ position: 'absolute', left: fg.x + fg.z * 0.22, top: fg.y + fg.z * 0.42, width: 0, height: 0, transform: `translateZ(1px) rotate(${FINGER_TILT}deg)` }}>
                  <div style={{ position: 'absolute', left: -52, top: -30, width: 104, height: 520, borderRadius: 52, background: `rgba(20,12,8,${interpolate(fg.z, [down, 300], [0.32, 0.1], clamp)})`, filter: `blur(${(6 + fg.z * 0.1).toFixed(1)}px)` }} />
                </div>
                <div style={{ position: 'absolute', left: fg.x, top: fg.y, width: 0, height: 0, transform: `translateZ(${fg.z + 4}px) rotate(${FINGER_TILT}deg)` }}>
                  <div style={{ position: 'absolute', left: 0, top: 0, filter: 'blur(0.6px)' }}>
                    <Finger />
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
        {inB && thru < 1 ? (
          <div style={{ position: 'absolute', left: PANEL.width / 2 - thruSize / 2, top: PANEL.height / 2 - thruSize / 2, width: thruSize, height: thruSize, borderRadius: thruSize * 0.2237, overflow: 'hidden', opacity: 1 - interpolate(thru, [0.1, 0.75], [0, 1], clamp) }}>
            <Img src={staticFile(APP.icon)} style={{ width: '100%', height: '100%', display: 'block' }} />
          </div>
        ) : null}
      </div>
    </Panel>
  );
};
