import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { LogoMark } from '../../../lib/Logo';
import { readFrames } from '../../../lib/read';
import { ms } from '../../../theme';
import { BOX, CANVAS, Headline, Stage, clamp, headlineHeight, keys, shake } from '../../../kit/talk/mk/common';
import { CREATOR, UI, VIDEO, WORDS } from './data';

/**
 * Problem: the story the film exists for. A bio link opens YouTube inside Instagram, logged out.
 *
 * Close on his real Instagram profile on the kit's iPhone (his avatar, name, 35K followers, the blue
 * bio link, Edit profile / Share profile, the tabs, his post grid). A finger taps the link; Instagram's
 * in-app browser slides up as an iOS sheet (the profile shrinks and dims behind it): the browser bar
 * with its close, the page title and youtube.com, the blue loading line, then YouTube's mobile page
 * lands on it, thumbnail first: our video in the player, the title, the views line, the channel row
 * with Subscribe, the Like / Share row. "Your Instagram link opens YouTube inside Instagram." rises
 * as the sheet opens and holds for its budget while the camera leans in on the channel row. The
 * finger taps Like: YouTube's logged-out dialog ("Sign in to like this video", a Sign in button) lands
 * with a dull thud and a kick of the frame; "Logged out: no like, no subscribe." takes the headline's
 * place. The viewer taps outside it, taps Subscribe, gets "Sign in to subscribe to this channel";
 * the camera pulls back, the viewer closes the sheet, it drops, the profile is back, nothing
 * happened. One quiet beat: the Subscribe button, left floating where the sheet was, greys and fades.
 * The lost subscriber.
 *
 *   0          close on the profile, the finger coming in (every frame moves: the camera creeps)
 *   8          tap on the bio link (a ripple)
 *   10–22      the sheet slides up; headline 1 rises; the camera pulls back to the page
 *   20–34      the page loads: thumbnail, title, channel row, actions; the loading line sweeps
 *   88–104     the camera leans in on the channel row and the action row
 *   108 / 116  tap Like; dialog 1 lands (thud); headline 1 out, headline 2 in
 *   148        tap outside the dialog; it drops
 *   160 / 168  tap Subscribe; dialog 2 lands (thud)
 *   186–200    the camera pulls back so the sheet's close is in frame
 *   202 / 204  tap the close; the sheet drops; the profile is back by 216
 *   216–238    the Subscribe button greys and fades over the profile
 *
 * Words: WORDS.problem1 / problem2 (the headlines), CREATOR (handle, name, 35K followers, avatar,
 * grid), VIDEO (title, channel, 453 subscribers, 1.7K views, 79 likes, thumbnail, the host of its
 * url), UI.youtube (the dialogs, Sign in, Subscribe, Share), UI.instagram (Edit profile, followers).
 * Instagram's own label beyond data.ts: "Share profile" (the second button on one's own profile).
 *
 * Drawn from the real apps, STAGED where noted:
 * - The profile is his own view (Edit profile / Share profile). The counts row shows the one count
 *   data.ts has (35K followers); posts and following are left out, not invented. No bio text (none
 *   in data.ts). The status bar has no clock. His avatar also sits on the profile tab.
 * - The in-app browser is Instagram's (close at the left, page title over the host, more at the
 *   right, the blue loading line) presented as an iOS sheet over the shrunken profile.
 * - YouTube's mobile page is the watch page scrolled past its header: the player (our thumbnail,
 *   the red play button), title, views, channel row (the Mysocial mark stands in for the channel's
 *   avatar, which is not in data.ts), Subscribe, the like/dislike chip with the real count, Share.
 * - YouTube's logged-out dialogs are drawn as a centred card with the data.ts line and a blue
 *   Sign in pill; tapping outside dismisses the first one, as on the real page.
 * - The finger is drawn (nobody's). The Subscribe ghost at the end is the film's device, not UI.
 *
 * Motion is computed inside components that read the frame themselves, so the Stage's camera motion
 * blur sees it; blur is on only for the sheet's slide up, the two camera pushes and the sheet's drop.
 */

/* ---------------------------------------------------------------- timeline */

export const LEN = 240;

/** The finger presses the bio link. */
const TAP = 8;
/** Instagram's in-app browser slides up (a 12-frame settle) … */
const SHEET = TAP + 2;
const SHEET_LANDED = SHEET + 12;
/** … and YouTube's page loads on it as it slides, the thumbnail first. */
const PAGE_IN = SHEET + 2;
/** Headlines rise a line every LINE_GAP frames, each a 14-frame settle: legible from `landedAt`. */
const LINE_GAP = 5;
const landedAt = (at: number, lines: number) => at + (lines - 1) * LINE_GAP + 12;
/** Headline 1 rises as the sheet opens. */
const HL1_AT = SHEET;
const HL1_LANDED = landedAt(HL1_AT, 2);
const R1 = readFrames(WORDS.problem1);
/** The first dialog lands the frame headline 1 has had its full budget; the Like tap is 8 frames before. */
const D1_LAND = HL1_LANDED + R1;
const LIKE_TAP = D1_LAND - 8;
/** The camera leans in on the channel row and the actions before the tap. */
const LEAN = { from: LIKE_TAP - 20, to: LIKE_TAP - 4 } as const;
/** Headline 1 leaves as the dialog lands; headline 2 rises in its place. */
const HL1_OUT = D1_LAND;
const HL2_AT = HL1_OUT + 2;
const HL2_LANDED = landedAt(HL2_AT, 2);
const R2 = readFrames(WORDS.problem2);
/** The viewer taps outside the dialog; it drops. */
const DISMISS = D1_LAND + 32;
const SUB_TAP = DISMISS + 12;
const D2_LAND = SUB_TAP + 8;
/** The camera pulls back so the sheet's close is in frame … */
const PULL = { from: D2_LAND + 18, to: D2_LAND + 32 } as const;
/** … the viewer closes the sheet; it drops; the profile is back. */
const X_TAP = D2_LAND + 34;
const DROP = X_TAP + 2;
const DROP_LEN = 12;
const BACK = DROP + DROP_LEN;
/** The lost subscriber: the Subscribe button, left behind, greys, then fades. */
const GHOST_GREY: readonly [number, number] = [BACK, BACK + 12];
const GHOST_FADE: readonly [number, number] = [BACK + 6, LEN - 2];

if (HL2_LANDED + R2 > LEN) throw new Error(`Problem: headline 2 needs ${R2} frames after frame ${HL2_LANDED}; LEN ${LEN} leaves ${LEN - HL2_LANDED}`);
if (X_TAP + 16 > LEN) throw new Error(`Problem: the close and the quiet beat run past LEN ${LEN}`);

/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = {
  tap: TAP,
  sheet: SHEET,
  page: PAGE_IN,
  headline1: HL1_AT,
  lean: LEAN.from,
  like: LIKE_TAP,
  dialog1: D1_LAND,
  headline2: HL2_AT,
  dismiss: DISMISS,
  subscribe: SUB_TAP,
  dialog2: D2_LAND,
  pull: PULL.from,
  close: X_TAP,
  back: BACK,
  lost: GHOST_FADE[1],
} as const;

/* ---------------------------------------------------------------- geometry */

/** The phone, in its own px (an iPhone's 393 × 852 pt at about 2×), as the kit draws it (zero/Store). */
const PW = 820;
const PH = 1776;
const BZ = 18;
const PR = 132;
const SW = PW - 2 * BZ;
const SH = PH - 2 * BZ;
const SR = PR - BZ;
/** Phone px of the screen point (x, y). */
const P = (x: number, y: number) => ({ x: x + BZ, y: y + BZ });

/** The apps' UI is the system font (the kit's phones); the headlines stay BR Sonoma. */
const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, 'Helvetica Neue', Arial, sans-serif";
/** Instagram, light. */
const IG = { ink: '#000000', grey: '#737373', blue: '#0095f6', link: '#00376b', fill: '#efefef', line: '#dbdbdb' } as const;
/** YouTube, light. */
const YT = { ink: '#0f0f0f', grey: '#606060', fill: '#f2f2f2', blue: '#065fd4', red: '#ff0000', line: '#e5e5e5' } as const;

/** The profile (screen px). */
const PROF = {
  topbar: { y: 124, h: 82 },
  avatar: { x: 40, y: 236, d: 176 },
  stat: { cx: 502, y: 282 },
  name: { y: 440, size: 36 },
  link: { y: 494, h: 44, size: 34 },
  buttons: { y: 560, h: 72 },
  tabs: { y: 672, h: 68 },
  grid: { y: 744, gap: 4 },
  bottombar: { h: 150 },
} as const;
const TILE_W = (SW - 2 * PROF.grid.gap) / 3;
/** Instagram's grid tiles are 4:5 now; his post images are about 3:4, so they crop a little. */
const TILE_H = Math.round(TILE_W * 1.25);

/** The in-app browser sheet: its landed top (screen px) and its bar; the page below is in sheet px. */
const SHEET_Y = 100;
const BAR_H = 110;
const CLOSE = { x: 56, y: 55 } as const;
const PAGE = {
  player: { y: 114, h: 441 },
  title: { y: 566, size: 38, lh: 46 },
  meta: { y: 666, size: 30 },
  channel: { y: 710, h: 150, avatar: 84 },
  subscribe: { w: 200, h: 72 },
  actions: { y: 876, h: 72 },
  dialog: { w: 600, cy: 725 },
} as const;
const SUB = { x: SW - 40 - PAGE.subscribe.w, y: PAGE.channel.y + (PAGE.channel.h - PAGE.subscribe.h) / 2 } as const;
const LIKE = { x: 40, w: 236 } as const;
/** Phone px of a point on the sheet's page (sheet px). */
const sheetPt = (x: number, y: number) => P(x, y + SHEET_Y);

/** The camera's pivot on the canvas: the safe box's centre. */
const PIVOT = { x: BOX.left + BOX.width / 2, y: BOX.top + BOX.height / 2 };

const FINGER_TILT = -26;

/* ------------------------------------------------------------------ camera */

type Cam = { s: number; fx: number; fy: number; rx: number; ry: number; rz: number };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The shots: (fx, fy) is the phone point at the centre of the safe box, s the zoom (interpolated in
 * log space so a move feels even), r* the tilt (small, so the apps' type reads flat).
 *   A   close on the profile: the island at the top of the canvas, the first row of the grid at the foot
 *   B   the page: the sheet's bar just under the headline, the action row at the foot of the box
 *   B2  leaning in: the lower part of the player, the title, the channel row, the actions
 *   C0  pulled back so the sheet's close is under the headline; the profile returns in this frame
 *   C1  a creep onto the profile for the quiet beat
 */
const A: Cam = { s: 1.2, fx: 410, fy: 634, rx: 6, ry: -8, rz: 1.4 };
const B: Cam = { s: 0.95, fx: 410, fy: 436, rx: 4, ry: -5, rz: 0.6 };
const B1: Cam = { s: 0.98, fx: 412, fy: 446, rx: 4.5, ry: -4, rz: 0.7 };
const B2: Cam = { s: 1.22, fx: 410, fy: 724, rx: 5, ry: -6, rz: 0.9 };
const B3: Cam = { s: 1.25, fx: 408, fy: 728, rx: 5.5, ry: -5, rz: 1 };
const C0: Cam = { s: 1.0, fx: 410, fy: 468, rx: 5, ry: -7, rz: 1.2 };
const C1: Cam = { s: 1.06, fx: 410, fy: 490, rx: 6, ry: -6, rz: 1.4 };

const SHOTS: Array<{ f: number; c: Cam; ease: (t: number) => number }> = [
  { f: 0, c: A, ease: Easing.linear },
  { f: SHEET, c: { ...A, s: 1.21, fy: 636, ry: -7.5 }, ease: Easing.inOut(Easing.sin) },
  { f: SHEET_LANDED + 2, c: B, ease: Easing.bezier(0.5, 0, 0.12, 1) },
  { f: LEAN.from, c: B1, ease: Easing.inOut(Easing.sin) },
  { f: LEAN.to, c: B2, ease: Easing.bezier(0.45, 0, 0.1, 1) },
  { f: PULL.from, c: B3, ease: Easing.inOut(Easing.sin) },
  { f: PULL.to, c: C0, ease: Easing.bezier(0.5, 0, 0.12, 1) },
  { f: LEN - 1, c: C1, ease: Easing.inOut(Easing.sin) },
];

const camAt = (frame: number): Cam => {
  let cam: Cam = SHOTS[SHOTS.length - 1].c;
  if (frame <= SHOTS[0].f) cam = SHOTS[0].c;
  else {
    for (let i = 1; i < SHOTS.length; i++) {
      const a = SHOTS[i - 1];
      const b = SHOTS[i];
      if (frame <= b.f) {
        const t = b.ease(interpolate(frame, [a.f, b.f], [0, 1], clamp));
        cam = {
          s: Math.exp(mix(Math.log(a.c.s), Math.log(b.c.s), t)),
          fx: mix(a.c.fx, b.c.fx, t),
          fy: mix(a.c.fy, b.c.fy, t),
          rx: mix(a.c.rx, b.c.rx, t),
          ry: mix(a.c.ry, b.c.ry, t),
          rz: mix(a.c.rz, b.c.rz, t),
        };
        break;
      }
    }
  }
  // a small punch as each dialog lands
  const punch = (at: number) => (frame < at ? 0 : 0.02 * Math.exp(-(frame - at) / 3.5));
  return { ...cam, s: cam.s * (1 + punch(D1_LAND) + punch(D2_LAND)) };
};

/** The frame's kick: the sheet landing, each dialog's thud. */
const kickAt = (frame: number) => {
  const a = shake(frame, SHEET_LANDED, 2, 6, 'al-prob-sheet');
  const b = shake(frame, D1_LAND, 3, 7, 'al-prob-d1');
  const c = shake(frame, D2_LAND, 3, 7, 'al-prob-d2');
  return { x: a.x + b.x + c.x, y: a.y + b.y + c.y };
};

/* ------------------------------------------------------------------ timing */

/** The sheet's progress: 0 closed, 1 open. Up with a settle, down with an accelerating drop. */
const sheetP = (frame: number, fps: number) => {
  if (frame < SHEET) return 0;
  if (frame < DROP) return spring({ frame: frame - SHEET, fps, config: { damping: 200, mass: 0.8 }, durationInFrames: 12 });
  return 1 - interpolate(frame, [DROP, DROP + DROP_LEN], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
};

/** A press: down in 2 frames, back up over 5. */
const press = (frame: number, at: number) =>
  frame < at - 2 || frame > at + 5 ? 0 : frame <= at ? interpolate(frame, [at - 2, at], [0, 1], clamp) : interpolate(frame, [at, at + 5], [1, 0], clamp);

const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mixColor = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${Math.round(mix(A[0], B[0], t))},${Math.round(mix(A[1], B[1], t))},${Math.round(mix(A[2], B[2], t))})`;
};

/* ------------------------------------------------------------------- type */

/**
 * A headline on two balanced lines (the words stay verbatim; the break is layout only): the split
 * with the shortest longest line wins, and a first line that ends in punctuation counts three
 * characters shorter, so "Logged out: no like," / "no subscribe." beats a break inside a phrase.
 */
const twoLines = (text: string): string => {
  if (text.includes('\n')) return text;
  const words = text.split(' ');
  if (words.length < 2) return text;
  let best = text;
  let bestScore = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const score = Math.max(a.length, b.length) - (/[,:.;]$/.test(a) ? 3 : 0);
    if (score < bestScore) {
      bestScore = score;
      best = `${a}\n${b}`;
    }
  }
  return best;
};

/** A headline that can leave: it fades up and away over 4 frames around `out`, and creeps while it holds. */
const Line: React.FC<{ text: string; at: number; size: number; out?: number }> = ({ text, at, size, out }) => {
  const frame = useCurrentFrame();
  const o = out === undefined ? 0 : interpolate(frame, [out - 2, out + 2], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  if (o >= 1 || frame < at - 1) return null;
  const creep = 1 + 0.012 * interpolate(frame, [at, at + 130], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, opacity: 1 - o, translate: `0px ${(-26 * o).toFixed(2)}px`, scale: String(creep.toFixed(4)), transformOrigin: '50% 0%' }}>
      <Headline text={text} at={at} size={size} top={0} />
    </div>
  );
};

/* ------------------------------------------------------------------ glyphs */

const Stroke: React.FC<{ d: string; size: number; color: string; width?: number; box?: number; fill?: string }> = ({ d, size, color, width = 2.2, box = 24, fill = 'none' }) => (
  <svg width={size} height={size} viewBox={`0 0 ${box} ${box}`} fill={fill} style={{ display: 'block', flexShrink: 0 }}>
    <path d={d} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** iOS status glyphs at the top right (no clock: no number that isn't in data.ts). */
const StatusGlyphs: React.FC<{ color?: string }> = ({ color = ms.ink }) => (
  <div style={{ position: 'absolute', right: 62, top: 50, display: 'flex', alignItems: 'center', gap: 12 }}>
    <svg width={38} height={24} viewBox="0 0 19 12">
      {[0, 1, 2, 3].map((k) => (
        <rect key={k} x={k * 5} y={9 - k * 3} width={3.4} height={3 + k * 3} rx={1} fill={color} />
      ))}
    </svg>
    <svg width={34} height={24} viewBox="0 0 17 12" fill={color}>
      <path d="M8.5 2.4c2.3 0 4.4.9 6 2.4l1.2-1.2A10.2 10.2 0 0 0 8.5.7 10.2 10.2 0 0 0 1.3 3.6l1.2 1.2a8.5 8.5 0 0 1 6-2.4Z" />
      <path d="M8.5 5.8c1.4 0 2.6.5 3.6 1.4l1.2-1.2a6.8 6.8 0 0 0-4.8-2 6.8 6.8 0 0 0-4.8 2l1.2 1.2c1-.9 2.2-1.4 3.6-1.4Z" />
      <path d="M8.5 9.1c.5 0 .9.2 1.2.5L8.5 10.8 7.3 9.6c.3-.3.7-.5 1.2-.5Z" />
    </svg>
    <div style={{ position: 'relative', width: 52, height: 25, borderRadius: 8, border: `2.5px solid ${color}66`, boxSizing: 'border-box', padding: 2.5 }}>
      <div style={{ width: '100%', height: '100%', borderRadius: 4, background: color }} />
      <div style={{ position: 'absolute', right: -6, top: 7, width: 3, height: 8, borderRadius: 2, background: `${color}66` }} />
    </div>
  </div>
);

/** A tap on glass: a soft disc and a ring leave the point (12 frames). */
const Ripple: React.FC<{ at: number; x: number; y: number; color?: string }> = ({ at, x, y, color = '174,174,178' }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [at, at + 12], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  if (p <= 0 || p >= 1) return null;
  const r = 50 + 130 * p;
  return (
    <>
      <div style={{ position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', background: `radial-gradient(circle, rgba(${color},${(0.35 * (1 - p)).toFixed(3)}) 0%, rgba(${color},0) 70%)` }} />
      <div style={{ position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: `4px solid rgba(${color},${(0.85 * (1 - p)).toFixed(3)})`, boxSizing: 'border-box' }} />
    </>
  );
};

/* ------------------------------------------------------------------ Instagram */

type Creator = typeof CREATOR;
type Video = typeof VIDEO;

/** Instagram's own tab glyphs (grid, reels, tagged), 44 px. */
const ProfileTab: React.FC<{ k: number; on: boolean }> = ({ k, on }) => (
  <div style={{ width: 44, height: 44, opacity: on ? 1 : 0.4 }}>
    {k === 0 ? (
      <svg width={44} height={44} viewBox="0 0 24 24" fill="none" stroke={IG.ink} strokeWidth={1.8}>
        <rect x="3" y="3" width="18" height="18" rx="1.5" />
        <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
      </svg>
    ) : k === 1 ? (
      <svg width={44} height={44} viewBox="0 0 24 24" fill="none" stroke={IG.ink} strokeWidth={1.8}>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <path d="M3 8.5h18M8 3l3 5.5M13.5 3l3 5.5" />
        <path d="M10 12.5v6l5-3z" fill={IG.ink} stroke="none" />
      </svg>
    ) : (
      <svg width={44} height={44} viewBox="0 0 24 24" fill="none" stroke={IG.ink} strokeWidth={1.8}>
        <path d="M12 3L4 9v12h16V9z" />
        <circle cx="12" cy="12" r="2.4" />
        <path d="M7.5 19c.8-2.4 2.4-3.6 4.5-3.6s3.7 1.2 4.5 3.6" />
      </svg>
    )}
  </div>
);

/** One of Instagram's grey profile buttons (Edit profile, Share profile, the add-person square). */
const IgButton: React.FC<{ x: number; w: number; children: React.ReactNode }> = ({ x, w, children }) => (
  <div style={{ position: 'absolute', left: x, top: PROF.buttons.y, width: w, height: PROF.buttons.h, borderRadius: 16, background: IG.fill, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 600, letterSpacing: '-0.01em', color: IG.ink, whiteSpace: 'nowrap' }}>
    {children}
  </div>
);

/**
 * His profile, as Instagram draws his own view: the handle row, the avatar with its story-add badge,
 * the follower count, his name, the blue bio link, Edit profile / Share profile, the tabs, his posts
 * in the grid, the tab bar with his avatar on the profile tab.
 */
const ProfileScreen: React.FC<{ creator: Creator; url: string; editProfile: string; shareProfile: string; followers: string; linkTouch: { x: number; y: number } }> = ({ creator, url, editProfile, shareProfile, followers, linkTouch }) => {
  const frame = useCurrentFrame();
  const pr = press(frame, TAP);
  const host = url.replace(/^https?:\/\//, '');
  const btnW = (SW - 80 - 24 - 80 - 12) / 2;
  return (
    <div style={{ position: 'absolute', inset: 0, background: ms.white, fontFamily: SYS, color: IG.ink, overflow: 'hidden' }}>
      {/* the handle row: his handle with the account chevron; create and menu at the right */}
      <div style={{ position: 'absolute', left: 40, top: PROF.topbar.y, height: PROF.topbar.h, display: 'flex', alignItems: 'center', gap: 14 }}>
        <span style={{ fontSize: 38, fontWeight: 700, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>{creator.handle}</span>
        <Stroke d="M6 9l6 6 6-6" size={26} color={IG.ink} width={2.6} />
      </div>
      <div style={{ position: 'absolute', right: 40, top: PROF.topbar.y, height: PROF.topbar.h, display: 'flex', alignItems: 'center', gap: 34 }}>
        <svg width={44} height={44} viewBox="0 0 24 24" fill="none" stroke={IG.ink} strokeWidth={1.9} strokeLinecap="round">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <path d="M12 8v8M8 12h8" />
        </svg>
        <Stroke d="M3 6h18M3 12h18M3 18h18" size={44} color={IG.ink} width={1.9} />
      </div>
      {/* the header: his avatar (with the add-to-story badge), the count the data has */}
      <Img src={staticFile(creator.avatar)} style={{ position: 'absolute', left: PROF.avatar.x, top: PROF.avatar.y, width: PROF.avatar.d, height: PROF.avatar.d, borderRadius: '50%', objectFit: 'cover', display: 'block' }} />
      <div style={{ position: 'absolute', left: PROF.avatar.x + PROF.avatar.d - 52, top: PROF.avatar.y + PROF.avatar.d - 52, width: 50, height: 50, borderRadius: '50%', background: IG.blue, border: `4px solid ${ms.white}`, boxSizing: 'border-box', display: 'grid', placeItems: 'center' }}>
        <Stroke d="M12 6v12M6 12h12" size={26} color={ms.white} width={3} />
      </div>
      <div style={{ position: 'absolute', left: PROF.stat.cx - 160, top: PROF.stat.y, width: 320, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1 }}>{creator.followersText}</div>
        <div style={{ fontSize: 28, fontWeight: 400, color: IG.ink, lineHeight: 1.1 }}>{followers}</div>
      </div>
      {/* his name, the blue link (the row flashes under the tap) */}
      <div style={{ position: 'absolute', left: 40, top: PROF.name.y, fontSize: PROF.name.size, fontWeight: 700, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>{creator.name}</div>
      <div style={{ position: 'absolute', left: 28, top: PROF.link.y - 8, height: PROF.link.h + 16, padding: '0 12px', borderRadius: 12, background: `rgba(0,0,0,${(0.07 * pr).toFixed(3)})`, display: 'flex', alignItems: 'center', gap: 12 }}>
        <svg width={32} height={32} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
          <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" stroke={IG.link} strokeWidth={2.2} strokeLinecap="round" />
          <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke={IG.link} strokeWidth={2.2} strokeLinecap="round" />
        </svg>
        <span style={{ fontSize: PROF.link.size, fontWeight: 600, color: IG.link, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>{host}</span>
      </div>
      <Ripple at={TAP} x={linkTouch.x} y={linkTouch.y} />
      {/* Edit profile, Share profile, the add-person square */}
      <IgButton x={40} w={btnW}>{editProfile}</IgButton>
      <IgButton x={40 + btnW + 12} w={btnW}>{shareProfile}</IgButton>
      <IgButton x={40 + 2 * btnW + 24} w={80}>
        <svg width={40} height={40} viewBox="0 0 24 24" fill="none" stroke={IG.ink} strokeWidth={2} strokeLinecap="round">
          <circle cx="10" cy="8" r="3.6" />
          <path d="M3.5 19.5c.9-3.4 3.4-5.2 6.5-5.2 1.2 0 2.3.3 3.2.8M18 14v6M15 17h6" />
        </svg>
      </IgButton>
      {/* the tabs: grid (active), reels, tagged */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: PROF.tabs.y, height: PROF.tabs.h, borderBottom: `1.5px solid ${IG.line}` }}>
        {[0, 1, 2].map((k) => (
          <div key={k} style={{ position: 'absolute', left: (SW / 6) * (2 * k + 1) - 22, top: 12 }}>
            <ProfileTab k={k} on={k === 0} />
          </div>
        ))}
        <div style={{ position: 'absolute', left: 0, bottom: -1.5, width: SW / 3, height: 3, background: IG.ink }} />
      </div>
      {/* his posts */}
      {creator.grid.map((src, i) => (
        <Img
          key={src}
          src={staticFile(src)}
          style={{ position: 'absolute', left: (i % 3) * (TILE_W + PROF.grid.gap), top: PROF.grid.y + Math.floor(i / 3) * (TILE_H + PROF.grid.gap), width: TILE_W, height: TILE_H, objectFit: 'cover', display: 'block', background: IG.fill }}
        />
      ))}
      {/* the tab bar: home, search, create, reels, his avatar */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: PROF.bottombar.h, background: ms.white, borderTop: `1.5px solid ${IG.line}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-around', paddingTop: 22, boxSizing: 'border-box' }}>
        <Stroke d="M4 10.5L12 4l8 6.5V20h-5.5v-6h-5v6H4z" size={52} color={IG.ink} width={1.9} />
        <Stroke d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20.5 20.5" size={52} color={IG.ink} width={1.9} />
        <svg width={52} height={52} viewBox="0 0 24 24" fill="none" stroke={IG.ink} strokeWidth={1.9} strokeLinecap="round">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <path d="M12 8v8M8 12h8" />
        </svg>
        <svg width={52} height={52} viewBox="0 0 24 24" fill="none" stroke={IG.ink} strokeWidth={1.9}>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <path d="M3 8.5h18M8 3l3 5.5M13.5 3l3 5.5" />
          <path d="M10 12.5v6l5-3z" fill={IG.ink} stroke="none" />
        </svg>
        <Img src={staticFile(creator.avatar)} style={{ width: 54, height: 54, borderRadius: '50%', objectFit: 'cover', display: 'block', boxShadow: `0 0 0 2px ${ms.white}, 0 0 0 4px ${IG.ink}` }} />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ YouTube */

const ThumbUp: React.FC<{ size: number; color: string; down?: boolean }> = ({ size, color, down }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinejoin="round" strokeLinecap="round" style={{ display: 'block', flexShrink: 0, transform: down ? 'scale(-1)' : undefined }}>
    <path d="M7 10.5v9.5H3.5v-9.5H7Zm0 0 3.6-7.1c.3-.6.9-.9 1.5-.9 1.2 0 2.1 1 2.1 2.1V9h4.2c1.3 0 2.2 1.2 2 2.5l-1.1 6.6c-.2 1.1-1.1 1.9-2.2 1.9H7" />
  </svg>
);

/** YouTube's logged-out dialog: the data.ts line and a Sign in pill, over a scrim. Pops in from the tap, lands with the thud. */
const Dialog: React.FC<{ text: string; button: string; at: number; out?: number }> = ({ text, button, at, out }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at + 1) return null;
  const o = out === undefined ? 0 : interpolate(frame, [out, out + 5], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  if (o >= 1) return null;
  const p = spring({ frame: frame - (at + 1), fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 8 });
  const scrim = Math.min(1, p * 1.6) * (1 - o) * 0.5;
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${scrim.toFixed(3)})` }} />
      {out !== undefined ? <Ripple at={out} x={540} y={PAGE.dialog.cy + 270} color="255,255,255" /> : null}
      <div
        style={{
          position: 'absolute',
          left: (SW - PAGE.dialog.w) / 2,
          top: PAGE.dialog.cy,
          width: PAGE.dialog.w,
          boxSizing: 'border-box',
          padding: '44px 44px 40px',
          borderRadius: 28,
          background: ms.white,
          boxShadow: '0 30px 70px rgba(0,0,0,0.28), 0 8px 20px rgba(0,0,0,0.12)',
          opacity: Math.min(1, p * 1.5) * (1 - o),
          transform: `translateY(-50%) translateY(${((1 - p) * 34 + o * 14).toFixed(2)}px) scale(${(0.9 + 0.1 * p - 0.04 * o).toFixed(4)})`,
          transformOrigin: '50% 50%',
        }}
      >
        <div style={{ fontSize: 48, fontWeight: 600, lineHeight: 1.22, letterSpacing: '-0.015em', color: YT.ink }}>{text}</div>
        <div style={{ marginTop: 36, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ height: 72, padding: '0 40px', borderRadius: 36, background: YT.blue, color: ms.white, fontSize: 36, fontWeight: 600, letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', whiteSpace: 'nowrap' }}>{button}</div>
        </div>
      </div>
    </>
  );
};

/**
 * YouTube's mobile watch page, logged out, scrolled past its header: the player with our thumbnail
 * and the red play button, the title, the views, the channel row with Subscribe, the like chip with
 * the real count, Share. Loads in parts from PAGE_IN (thumbnail first). Sheet px.
 */
const YouTubePage: React.FC<{ video: Video; subscribe: string; share: string; ghostFrom: number }> = ({ video, subscribe, share, ghostFrom }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const thumb = interpolate(frame, [PAGE_IN, PAGE_IN + 6], [0, 1], clamp);
  const block = (at: number) => spring({ frame: frame - at, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 10 });
  const t1 = block(PAGE_IN + 4);
  const t2 = block(PAGE_IN + 7);
  const t3 = block(PAGE_IN + 10);
  const prLike = press(frame, LIKE_TAP);
  const prSub = press(frame, SUB_TAP);
  const rise = (p: number): React.CSSProperties => ({ opacity: p, translate: `0px ${((1 - p) * 18).toFixed(2)}px` });
  return (
    <div style={{ position: 'absolute', inset: 0, background: ms.white, fontFamily: SYS, color: YT.ink }}>
      {/* the player: our video, the red play button */}
      <div style={{ position: 'absolute', left: 0, top: PAGE.player.y, width: SW, height: PAGE.player.h, background: YT.ink, overflow: 'hidden' }}>
        <Img src={staticFile(video.thumb)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: thumb }} />
        <div style={{ position: 'absolute', left: SW / 2 - 52, top: PAGE.player.h / 2 - 37, width: 104, height: 74, borderRadius: 20, background: YT.red, display: 'grid', placeItems: 'center', opacity: thumb, boxShadow: '0 6px 20px rgba(0,0,0,0.3)' }}>
          <svg width={40} height={40} viewBox="0 0 24 24">
            <path d="M8 5.5v13l11-6.5z" fill="#fff" />
          </svg>
        </div>
      </div>
      {/* the title and the views line */}
      <div style={{ position: 'absolute', left: 40, right: 40, top: PAGE.title.y, ...rise(t1) }}>
        <div style={{ fontSize: PAGE.title.size, fontWeight: 600, lineHeight: `${PAGE.title.lh}px`, letterSpacing: '-0.015em', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{video.title}</div>
      </div>
      <div style={{ position: 'absolute', left: 40, top: PAGE.meta.y, fontSize: PAGE.meta.size, color: YT.grey, whiteSpace: 'nowrap', ...rise(t1) }}>{video.viewsText}</div>
      {/* the channel row: the mark for our channel's avatar, the name, the subscribers, Subscribe */}
      <div style={{ position: 'absolute', left: 40, right: 40, top: PAGE.channel.y, height: PAGE.channel.h, display: 'flex', alignItems: 'center', gap: 18, ...rise(t2) }}>
        <div style={{ width: PAGE.channel.avatar, height: PAGE.channel.avatar, borderRadius: '50%', background: ms.white, boxShadow: `inset 0 0 0 1.5px ${YT.line}`, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
          <LogoMark size={48} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 32, fontWeight: 600, lineHeight: '38px', letterSpacing: '-0.015em', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{video.channel}</div>
          <div style={{ marginTop: 6, fontSize: 28, color: YT.grey, whiteSpace: 'nowrap' }}>{video.channelSubscribersText}</div>
        </div>
        <div
          style={{
            width: PAGE.subscribe.w,
            height: PAGE.subscribe.h,
            borderRadius: PAGE.subscribe.h / 2,
            background: YT.ink,
            color: ms.white,
            fontSize: 34,
            fontWeight: 600,
            letterSpacing: '-0.01em',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            whiteSpace: 'nowrap',
            scale: String(1 - 0.06 * prSub),
            opacity: frame >= ghostFrom ? 0 : 1,
          }}
        >
          {subscribe}
        </div>
      </div>
      {/* the actions: the like chip with its count and the dislike, Share */}
      <div style={{ position: 'absolute', left: LIKE.x, top: PAGE.actions.y, height: PAGE.actions.h, display: 'flex', gap: 16, ...rise(t3) }}>
        <div style={{ width: LIKE.w, height: PAGE.actions.h, borderRadius: PAGE.actions.h / 2, background: YT.fill, display: 'flex', alignItems: 'center', boxSizing: 'border-box', padding: '0 26px', gap: 14, scale: String(1 - 0.06 * prLike) }}>
          <ThumbUp size={38} color={YT.ink} />
          <span style={{ fontSize: 32, fontWeight: 600, letterSpacing: '-0.01em' }}>{video.likesText}</span>
          <div style={{ width: 2, height: 38, background: '#d9d9d9', marginLeft: 'auto', marginRight: 6 }} />
          <ThumbUp size={38} color={YT.ink} down />
        </div>
        <div style={{ height: PAGE.actions.h, padding: '0 30px', borderRadius: PAGE.actions.h / 2, background: YT.fill, display: 'flex', alignItems: 'center', gap: 14, fontSize: 32, fontWeight: 600, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
          <Stroke d="M14 5l7 6.5-7 6.5v-4C8 14 5 16 3 19.5c0-6 3.5-10 11-10.5V5Z" size={38} color={YT.ink} width={1.9} />
          {share}
        </div>
      </div>
    </div>
  );
};

/** Instagram's in-app browser bar: close at the left, the page title over its host, more at the right, the blue loading line. */
const BrowserBar: React.FC<{ title: string; host: string }> = ({ title, host }) => {
  const frame = useCurrentFrame();
  const pr = press(frame, X_TAP);
  const prog = interpolate(frame, [SHEET + 2, SHEET + 16], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const progO = interpolate(frame, [SHEET + 16, SHEET + 21], [1, 0], clamp);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: BAR_H, background: ms.white, borderBottom: `1.5px solid ${IG.line}`, fontFamily: SYS, color: IG.ink }}>
      <div style={{ position: 'absolute', left: CLOSE.x - 24, top: CLOSE.y - 24, width: 48, height: 48, display: 'grid', placeItems: 'center', scale: String(1 - 0.15 * pr) }}>
        <Stroke d="M5 5l14 14M19 5L5 19" size={36} color={IG.ink} width={2.4} />
      </div>
      <div style={{ position: 'absolute', left: 110, right: 110, top: 0, height: BAR_H, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <div style={{ maxWidth: '100%', fontSize: 28, fontWeight: 700, letterSpacing: '-0.01em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 26, color: IG.grey, whiteSpace: 'nowrap' }}>
          <svg width={22} height={22} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
            <rect x="4.5" y="10.5" width="15" height="11" rx="3" stroke={IG.grey} strokeWidth={2.2} />
            <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" stroke={IG.grey} strokeWidth={2.2} strokeLinecap="round" />
          </svg>
          {host}
        </div>
      </div>
      <div style={{ position: 'absolute', right: 40, top: BAR_H / 2 - 5, display: 'flex', gap: 8 }}>
        {[0, 1, 2].map((k) => (
          <div key={k} style={{ width: 10, height: 10, borderRadius: '50%', background: IG.ink }} />
        ))}
      </div>
      {progO > 0 ? <div style={{ position: 'absolute', left: 0, bottom: -2, width: `${(prog * 100).toFixed(1)}%`, height: 5, background: IG.blue, opacity: progO }} /> : null}
    </div>
  );
};

type SheetWords = { video: Video; signInToLike: string; signInToSubscribe: string; signIn: string; subscribe: string; share: string };

/** The in-app browser as an iOS sheet: the bar, the page under it, the dialogs over the page. Screen px. */
const Sheet: React.FC<SheetWords & { p: number }> = ({ p, video, signInToLike, signInToSubscribe, signIn, subscribe, share }) => {
  if (p <= 0) return null;
  const top = SH - (SH - SHEET_Y) * p;
  const host = video.url.replace(/^https?:\/\//, '').split('/')[0];
  return (
    <div style={{ position: 'absolute', left: 0, top, width: SW, height: SH - SHEET_Y + 160, background: ms.white, borderRadius: '40px 40px 0 0', boxShadow: '0 -24px 70px rgba(0,0,0,0.28)', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: BAR_H, bottom: 0, overflow: 'hidden' }}>
        <YouTubePage video={video} subscribe={subscribe} share={share} ghostFrom={DROP} />
        <Dialog text={signInToLike} button={signIn} at={LIKE_TAP} out={DISMISS} />
        <Dialog text={signInToSubscribe} button={signIn} at={SUB_TAP} />
      </div>
      <BrowserBar title={video.title} host={host} />
    </div>
  );
};

/* ------------------------------------------------------------------ the phone */

type ScreenProps = SheetWords & { creator: Creator; editProfile: string; shareProfile: string; followers: string; linkTouch: { x: number; y: number } };

/** The glass: the profile (shrinking and dimming behind the sheet, iOS-style), the sheet, the status glyphs. */
const Screen: React.FC<ScreenProps> = ({ creator, editProfile, shareProfile, followers, linkTouch, ...sheet }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = sheetP(frame, fps);
  const behind = interpolate(p, [0, 1], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#000' }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: mix(0, 40, behind), overflow: 'hidden', transformOrigin: '50% 0%', transform: `translateY(${(22 * behind).toFixed(2)}px) scale(${(1 - 0.07 * behind).toFixed(4)})` }}>
        <ProfileScreen creator={creator} url={sheet.video.url} editProfile={editProfile} shareProfile={shareProfile} followers={followers} linkTouch={linkTouch} />
        <div style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${(0.38 * behind).toFixed(3)})` }} />
      </div>
      <Sheet p={p} {...sheet} />
      <StatusGlyphs color={behind > 0.5 ? '#ffffff' : ms.ink} />
    </div>
  );
};

/** The phone: titanium edge, black bezel, the screen, a little thickness behind it and its shadow on the ground (zero/Store). */
const Phone: React.FC<{ children: React.ReactNode }> = ({ children }) => (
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
      </div>
    </div>
  </div>
);

/** A fingertip seen from above, pointing up; its contact point is the element's origin (zero/Store, nobody in particular). */
const Finger: React.FC = () => (
  <svg width={150} height={600} viewBox="0 0 150 600" style={{ position: 'absolute', left: -75, top: -40, overflow: 'visible' }}>
    <defs>
      <linearGradient id="al-prob-skin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#a4654a" />
        <stop offset="0.24" stopColor="#d49c7e" />
        <stop offset="0.52" stopColor="#e7b497" />
        <stop offset="0.8" stopColor="#cf977a" />
        <stop offset="1" stopColor="#965a41" />
      </linearGradient>
      <linearGradient id="al-prob-skin-v" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="0.25" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#3a1f12" stopOpacity="0.22" />
      </linearGradient>
      <linearGradient id="al-prob-nail" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f8e6dd" />
        <stop offset="0.22" stopColor="#efc9b8" />
        <stop offset="1" stopColor="#dda28c" />
      </linearGradient>
    </defs>
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill="url(#al-prob-skin)" />
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill="url(#al-prob-skin-v)" />
    <path d="M 46 44 C 46 24 58 15 75 15 C 92 15 104 24 104 44 L 103 116 C 103 127 92 133 75 133 C 58 133 47 127 47 116 Z" fill="url(#al-prob-nail)" stroke="#bf826b" strokeOpacity={0.45} strokeWidth={1.6} />
    <path d="M 51 36 C 55 24 64 19 75 19 C 86 19 95 24 99 36" stroke="#ffffff" strokeOpacity={0.75} strokeWidth={4} fill="none" strokeLinecap="round" />
    <path d="M 62 60 C 64 82 64 100 63 116" stroke="#ffffff" strokeOpacity={0.28} strokeWidth={6} fill="none" strokeLinecap="round" />
    <path d="M 43 128 C 56 146 94 146 107 128" stroke="#a96d53" strokeOpacity={0.45} strokeWidth={3} fill="none" strokeLinecap="round" />
    <path d="M 38 262 C 58 253 92 253 112 262" stroke="#8a5038" strokeOpacity={0.32} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    <path d="M 42 275 C 60 268 90 268 108 275" stroke="#8a5038" strokeOpacity={0.22} strokeWidth={2} fill="none" strokeLinecap="round" />
  </svg>
);

/** Where the finger touches (phone px). */
const TOUCH = {
  link: P(300, PROF.link.y + 24),
  like: sheetPt(LIKE.x + 70, PAGE.actions.y + 38),
  miss: sheetPt(540, PAGE.dialog.cy + 270),
  sub: sheetPt(SUB.x + 108, SUB.y + 38),
  close: sheetPt(CLOSE.x + 2, CLOSE.y + 4),
} as const;

/** The finger (phone px, z above the glass): in from the lower right, five presses, out. */
const fingerAt = (f: number) => {
  const off = { x: PW + 330, y: 1500 };
  // frame 0: the tip is already in frame, low right of the link, the hand coming in from the corner
  const from = { x: TOUCH.link.x + 420, y: TOUCH.link.y + 520 };
  const aside1 = { x: PW + 260, y: 1300 };
  const aside2 = { x: TOUCH.like.x + 300, y: TOUCH.like.y + 230 };
  const aside3 = { x: TOUCH.sub.x + 260, y: TOUCH.sub.y + 330 };
  // to the close: off the right until the camera has pulled back, up the right edge, then along the sheet's bar (never over the dialog)
  const topRight = { x: TOUCH.close.x + 660, y: TOUCH.close.y - 20 };
  const stops: Array<[number, { x: number; y: number }]> = [
    [0, from],
    [TAP - 2, TOUCH.link],
    [TAP + 2, TOUCH.link],
    [TAP + 12, aside1],
    [LIKE_TAP - 12, aside1],
    [LIKE_TAP - 2, TOUCH.like],
    [LIKE_TAP + 2, TOUCH.like],
    [LIKE_TAP + 10, aside2],
    [DISMISS - 2, TOUCH.miss],
    [DISMISS + 2, TOUCH.miss],
    [SUB_TAP - 2, TOUCH.sub],
    [SUB_TAP + 2, TOUCH.sub],
    [SUB_TAP + 12, aside3],
    [PULL.from + 2, aside3],
    [PULL.from + 8, topRight],
    [X_TAP - 3, TOUCH.close],
    [X_TAP + 2, TOUCH.close],
    [X_TAP + 16, off],
  ];
  const xy = (k: 'x' | 'y') => keys(f, stops.map(([at, p]) => [at, p[k]] as [number, number]), Easing.inOut(Easing.cubic));
  const hover = 80;
  const down = 6;
  const z = keys(
    f,
    [
      [0, 240],
      [TAP - 3, hover],
      [TAP, down],
      [TAP + 3, hover],
      [TAP + 12, 220],
      [LIKE_TAP - 12, 220],
      [LIKE_TAP - 3, hover],
      [LIKE_TAP, down],
      [LIKE_TAP + 3, hover],
      [LIKE_TAP + 10, 150],
      [DISMISS - 3, hover],
      [DISMISS, down],
      [DISMISS + 3, hover],
      [SUB_TAP - 3, hover],
      [SUB_TAP, down],
      [SUB_TAP + 3, hover],
      [SUB_TAP + 12, 170],
      [PULL.from + 2, 170],
      [PULL.from + 8, 110],
      [X_TAP - 3, hover],
      [X_TAP, down],
      [X_TAP + 3, hover],
      [X_TAP + 16, 320],
    ],
    Easing.inOut(Easing.sin),
  );
  return { x: xy('x'), y: xy('y'), z, on: f <= X_TAP + 16 };
};

/** The lost subscriber: the Subscribe button left where the sheet was, greying, then fading away. */
const Ghost: React.FC<{ label: string }> = ({ label }) => {
  const frame = useCurrentFrame();
  if (frame < DROP) return null;
  const grey = interpolate(frame, [GHOST_GREY[0], GHOST_GREY[1]], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const gone = interpolate(frame, [GHOST_FADE[0], GHOST_FADE[1]], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  if (gone >= 1) return null;
  const c = sheetPt(SUB.x + PAGE.subscribe.w / 2, SUB.y + PAGE.subscribe.h / 2);
  return (
    <div style={{ position: 'absolute', left: c.x, top: c.y, width: 0, height: 0, transform: 'translateZ(30px)' }}>
      <div
        style={{
          position: 'absolute',
          left: -PAGE.subscribe.w / 2,
          top: -PAGE.subscribe.h / 2,
          width: PAGE.subscribe.w,
          height: PAGE.subscribe.h,
          borderRadius: PAGE.subscribe.h / 2,
          background: mixColor(YT.ink, '#c7c7cc', grey),
          color: ms.white,
          fontFamily: SYS,
          fontSize: 34,
          fontWeight: 600,
          letterSpacing: '-0.01em',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          whiteSpace: 'nowrap',
          boxShadow: `0 ${18 - 10 * gone}px ${40 - 20 * gone}px rgba(0,0,0,${(0.22 * (1 - gone)).toFixed(3)})`,
          opacity: 1 - gone,
          translate: `0px ${(26 * gone).toFixed(2)}px`,
          scale: String((1 - 0.06 * gone).toFixed(4)),
        }}
      >
        {label}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------- world */

type WorldProps = ScreenProps & { lines1: string; lines2: string; size1: number; size2: number };

/**
 * The phone under the camera, drawn over the whole canvas (the phone may run into the platform's
 * zones; nothing readable does) and faded out under the headline while one is up. Reads the frame
 * itself so the Stage's motion blur sees the camera.
 */
const World: React.FC<WorldProps> = ({ lines1, lines2, size1, size2, ...screen }) => {
  const frame = useCurrentFrame();
  const cam = camAt(frame);
  const kick = kickAt(frame);
  const fg = fingerAt(frame);
  // the mask's edge under the headline (canvas px): none before headline 1, then headline 1's foot, then headline 2's
  const on = interpolate(frame, [HL1_AT, HL1_AT + 10], [0, 1], clamp);
  const swap = interpolate(frame, [HL1_OUT, HL2_AT + 10], [0, 1], clamp);
  const edge = BOX.top + mix(headlineHeight(lines1, size1), headlineHeight(lines2, size2), swap) + 20;
  const a = mix(-300, edge, on);
  const b = mix(-200, edge + 90, on);
  const mask = `linear-gradient(to bottom, transparent 0px, transparent ${a.toFixed(1)}px, #000 ${b.toFixed(1)}px, #000 100%)`;
  // the product is soft while headline 1 is the thing; focus racks onto the page as the camera leans in to act
  const soft = keys(frame, [
    [SHEET_LANDED + 2, 0],
    [SHEET_LANDED + 12, 2.2],
    [LEAN.from, 2.2],
    [LEAN.to - 4, 0],
  ]);
  return (
    <div style={{ position: 'absolute', left: -BOX.left, top: -BOX.top, width: CANVAS.width, height: CANVAS.height, WebkitMaskImage: mask, maskImage: mask }}>
      {/* the defocus sits on a 2D wrapper; the 3D is inside it (Hook.tsx) */}
      <div style={{ position: 'absolute', inset: 0, filter: soft > 0.05 ? `blur(${soft.toFixed(2)}px)` : undefined }}>
      <div style={{ position: 'absolute', inset: 0, perspective: 2200, perspectiveOrigin: `${PIVOT.x}px ${PIVOT.y}px` }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 0,
            height: 0,
            transformStyle: 'preserve-3d',
            transformOrigin: '0 0',
            transform: `translate3d(${(PIVOT.x + kick.x).toFixed(2)}px, ${(PIVOT.y + kick.y).toFixed(2)}px, 0) scale3d(${cam.s.toFixed(4)}, ${cam.s.toFixed(4)}, ${cam.s.toFixed(4)}) rotateX(${cam.rx.toFixed(3)}deg) rotateY(${cam.ry.toFixed(3)}deg) rotateZ(${cam.rz.toFixed(3)}deg) translate3d(${-cam.fx}px, ${-cam.fy}px, 0)`,
          }}
        >
          <Phone>
            <Screen {...screen} />
          </Phone>
          <Ghost label={screen.subscribe} />
          {fg.on ? (
            <>
              {/* its shadow on the glass: soft and offset while it hovers, tight when it presses */}
              <div style={{ position: 'absolute', left: fg.x + fg.z * 0.22, top: fg.y + fg.z * 0.42, width: 0, height: 0, transform: `translateZ(1px) rotate(${FINGER_TILT}deg)` }}>
                <div style={{ position: 'absolute', left: -52, top: -30, width: 104, height: 520, borderRadius: 52, background: `rgba(20,12,8,${interpolate(fg.z, [6, 300], [0.32, 0.1], clamp).toFixed(3)})`, filter: `blur(${(6 + fg.z * 0.1).toFixed(1)}px)` }} />
              </div>
              <div style={{ position: 'absolute', left: fg.x, top: fg.y, width: 0, height: 0, transform: `translateZ(${(fg.z + 4).toFixed(1)}px) rotate(${FINGER_TILT}deg)` }}>
                <div style={{ position: 'absolute', left: 0, top: 0, filter: 'blur(0.6px)' }}>
                  <Finger />
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------- scene */

type ProblemProps = {
  /** The two headlines (data.ts WORDS.problem1 / problem2; the timing is computed from these words). */
  line1?: string;
  line2?: string;
  /** His Instagram, and our video. */
  creator?: Creator;
  video?: Video;
  /** The platforms' own labels. */
  yt?: typeof UI.youtube;
  ig?: typeof UI.instagram;
  /** Instagram's second button on one's own profile (its own label, not in data.ts). */
  shareProfile?: string;
};

export const Problem: React.FC<ProblemProps> = ({ line1 = WORDS.problem1, line2 = WORDS.problem2, creator = CREATOR, video = VIDEO, yt = UI.youtube, ig = UI.instagram, shareProfile = 'Share profile' }) => {
  const frame = useCurrentFrame();
  const lines1 = twoLines(line1);
  const lines2 = twoLines(line2);
  const size1 = 76;
  const size2 = 76;
  // motion blur while the sheet slides up, the camera leans in and pulls back, and the sheet drops
  const moving =
    (frame >= SHEET - 1 && frame <= SHEET_LANDED + 3) || (frame >= LEAN.from + 2 && frame <= LEAN.to) || (frame >= PULL.from + 2 && frame <= PULL.to) || (frame >= DROP - 1 && frame <= BACK + 2);
  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={0} volume={0.14} />
      <Sfx src={asmr.tap(0)} at={TAP} volume={0.4} />
      {/* the sheet: a swish up, a tick as it lands, a pop as the page lands */}
      <Sfx src={asmr.swish} at={SHEET} volume={0.4} />
      <Sfx src={asmr.tick(0)} at={SHEET_LANDED} volume={0.24} />
      <Sfx src={asmr.pop(1)} at={PAGE_IN + 6} volume={0.22} />
      {/* the headlines: a tick on the first line, a pop as the last lands */}
      <Sfx src={asmr.tick(2)} at={HL1_AT + 7} volume={0.18} />
      <Sfx src={asmr.pop(4)} at={HL1_AT + LINE_GAP + 8} volume={0.22} />
      <Sfx src={asmr.tick(3)} at={HL2_AT + 7} volume={0.18} />
      <Sfx src={asmr.pop(4)} at={HL2_AT + LINE_GAP + 8} volume={0.22} />
      {/* Like: a tap, the dialog's dull thud */}
      <Sfx src={asmr.tap(1)} at={LIKE_TAP} volume={0.4} />
      <Sfx src={asmr.thump} at={D1_LAND} volume={0.34} />
      {/* outside the dialog: a tap, it drops */}
      <Sfx src={asmr.tap(2)} at={DISMISS} volume={0.3} />
      <Sfx src={asmr.swishSoft} at={DISMISS + 1} volume={0.16} />
      {/* Subscribe: a tap, the second thud */}
      <Sfx src={asmr.tap(3)} at={SUB_TAP} volume={0.4} />
      <Sfx src={asmr.thump} at={D2_LAND} volume={0.34} />
      {/* the close: a tap, a soft swish out; then the quiet beat */}
      <Sfx src={asmr.tap(0)} at={X_TAP} volume={0.36} />
      <Sfx src={asmr.swishSoft} at={DROP} volume={0.3} />
    </>
  );
  return (
    <Stage drift={false} blur={moving ? 5 : 0} sfx={sfx}>
      <World
        lines1={lines1}
        lines2={lines2}
        size1={size1}
        size2={size2}
        creator={creator}
        video={video}
        editProfile={ig.editProfile}
        shareProfile={shareProfile}
        followers={ig.followers}
        linkTouch={{ x: TOUCH.link.x - BZ, y: TOUCH.link.y - BZ }}
        signInToLike={yt.signInToLike}
        signInToSubscribe={yt.signInToSubscribe}
        signIn={yt.signIn}
        subscribe={yt.subscribe}
        share={yt.share}
      />
      <Line text={lines1} at={HL1_AT} size={size1} out={HL1_OUT} />
      <Line text={lines2} at={HL2_AT} size={size2} />
    </Stage>
  );
};
