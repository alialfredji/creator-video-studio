import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { readFrames } from '../../../lib/read';
import { LogoMark } from '../../../lib/Logo';
import { ms } from '../../../theme';
import { BOX, Bloom, Headline, LightSweep, Stage, clamp, keys } from '../../../kit/talk/mk/common';
import { CREATOR, UI, VIDEO, WORDS } from './data';

/**
 * OpensApp: the answer. "A smart link opens the YouTube app."
 *
 * Frame 0 is already tight on his real Instagram profile (CREATOR), on the bio link: the
 * blue link Instagram draws, now a Smart Link (UI.shortLink with the Mysocial mark where
 * Instagram puts its link glyph), his name above it, Edit profile / Share profile, the
 * tabs and the grid of his own posts under it. A finger is coming down on the link.
 *
 *   8      the tap: Instagram's press highlight (the pill) under the link, a ring in the mark's blue
 *   10–19  the YouTube app opens OUT OF THE PILL (iOS's app open: the watch page grows from the
 *          link's rect to the whole screen) while the camera pulls back to the watch page
 *   21     the camera is on the watch page: our real video playing (VIDEO.thumb in the player, the
 *          thin red progress bar, the player's controls fading as playback runs), VIDEO.title,
 *          "1.7K views", the channel row (the mark as our channel's avatar, VIDEO.channel,
 *          "453 subscribers", Subscribe), the Like / Share row
 *   30     the finger taps Subscribe: it lights (a ring and a glow in the mark's blue, the bloom
 *          behind the phone, the choir sting) and becomes YouTube's "Subscribed" with the bell,
 *          which rings
 *   32     the headline rises as Subscribe lands; the camera eases back and down so the two lines
 *          own the top of the safe area and the phone sits under them
 *   64     the finger taps Like: the thumb fills with a bounce and a pop, then the hand leaves
 *   51–119 the headline holds for its full reading time (66 frames) over the playing video
 *
 * Words: WORDS.answer (the headline), UI.shortLink (the link), CREATOR's name and handle,
 * VIDEO's title, views, channel, subscribers and likes, YouTube's labels from UI.youtube
 * (Subscribe, Subscribed, Share) and Instagram's from UI.instagram (Edit profile, followers).
 * Real labels the file lacks, used as the apps draw them: Instagram's "Share profile";
 * YouTube's "...more", "Remix", "Download" (the rest of the action row) and "Comments" (the card
 * under it). The like count stays at VIDEO.likesText after the tap (the app would add one; no
 * figure outside data.ts). The profile header shows the one count data.ts has (35K followers);
 * the posts and following counts are absent, and the opening shot is framed below the header.
 *
 * ILLUSTRATIVE: the app chrome is drawn from the real apps in the system font, not screenshots;
 * the open animation, the ring, the glow, the bloom and the finger are the film's; the video
 * "plays" as a slow push on its thumbnail with the progress bar advancing; the comments card
 * shows its title only (no third party's words).
 *
 * Motion is computed inside components that read the frame themselves, so the Stage's camera
 * motion blur sees it; blur is on only for the pull-back as the app opens.
 */

/* ---------------------------------------------------------------- timeline */

/** The finger presses the link. */
const TAP = 8;
/** The app opens out of the pill … */
const OPEN = 10;
/** … over OPEN_LEN frames, while the camera pulls back to the watch page, arriving at PULLED. */
const OPEN_LEN = 9;
const PULLED = 21;
/** The finger taps Subscribe: the ring, the glow, the sting. */
const SUBSCRIBE = 30;
/** The headline rises, a line every LINE_GAP frames; each line's spring is 14 frames. */
const HEADLINE = 32;
const LINE_GAP = 5;
/** The camera starts back and down as Subscribe lands (fast out of the gate, so the phone's top clears the rising lines) and settles here. */
const WIDE = 52;
/** The finger taps Like. */
const LIKE = 64;
/** The hand has left the frame. */
const GONE = 84;

export const LEN = 120;

/** The headline over two lines (words verbatim; the break is layout only). */
const breakLines = (text: string, max: number): string => {
  const lines: string[] = [];
  let line = '';
  for (const w of text.split(' ')) {
    const next = line ? `${line} ${w}` : w;
    if (line && next.length > max) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines.join('\n');
};
const HEADLINE_LINES = breakLines(WORDS.answer, 20);
const LINES = HEADLINE_LINES.split('\n').length;
const LANDED = HEADLINE + (LINES - 1) * LINE_GAP + 14;

/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = { tap: TAP, open: OPEN, pulled: PULLED, subscribe: SUBSCRIBE, headline: HEADLINE, landed: LANDED, wide: WIDE, like: LIKE, gone: GONE } as const;

/** The headline is held for its full reading budget once it has landed (BRIEF.md). */
const HOLD_NEEDED = readFrames(WORDS.answer);
if (LEN - LANDED < HOLD_NEEDED) throw new Error(`OpensApp: the headline needs ${HOLD_NEEDED} frames after landing; LEN ${LEN} leaves ${LEN - LANDED}`);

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

/** The iPhone UI's own type (both apps' chrome is drawn in the system font; the headline keeps BR Sonoma). */
const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, 'Helvetica Neue', Arial, sans-serif";

/** Instagram's colours (iOS, light). */
const IG_INK = '#000000';
const IG_GREY = '#737373';
const IG_LINK = '#00376b';
const IG_FILL = '#efefef';
const IG_LINE = '#dbdbdb';

/** YouTube's colours (iOS, light). */
const YT_INK = '#0f0f0f';
const YT_GREY = '#606060';
const YT_FILL = '#f2f2f2';
const YT_RED = '#ff0033';

/** The safe box's centre: where the camera's focus point lands. */
const C = { x: BOX.width / 2, y: BOX.height / 2 };

/** The Instagram profile (screen px). */
const IG = {
  bar: { y: 112, h: 64, size: 38 },
  avatar: { x: 32, y: 206, d: 180 },
  stat: { cx: 482, y: 254, num: 38, label: 28 },
  name: { y: 450, size: 30 },
  link: { x: 20, y: 514, h: 64, mark: 44, size: 32, padL: 12, gap: 14, padR: 18, r: 24 },
  buttons: { y: 606, h: 64, r: 16, size: 28 },
  tabs: { y: 710, h: 60 },
  grid: { y: 786, gap: 4 },
};
/** UI.shortLink at 32 px, 500 weight, in the system font: about 0.5 em a character. */
const LINK_TEXT_W = Math.round(UI.shortLink.length * 0.5 * IG.link.size);
/** The link row's rect: Instagram's press highlight, and the rect the app grows out of. */
const LINK_RECT = { x: IG.link.x, y: IG.link.y, w: IG.link.padL + IG.link.mark + IG.link.gap + LINK_TEXT_W + IG.link.padR, h: IG.link.h, r: IG.link.r };
const LINK_C = { x: LINK_RECT.x + LINK_RECT.w / 2, y: LINK_RECT.y + LINK_RECT.h / 2 };
/** Where the finger lands on the link: its right end, so the mark and most of the link stay in view. */
const TOUCH_LINK = { x: LINK_RECT.x + LINK_RECT.w - 34, y: LINK_C.y + 6 };
const TILE_W = (SW - 2 * IG.grid.gap) / 3;
/** Instagram's grid tiles are 3:4 (2025). */
const TILE_H = (TILE_W * 4) / 3;

/** The YouTube app's watch page (screen px). */
const YT = {
  player: { y: 110, h: Math.round((SW * 9) / 16) },
  title: { x: 32, y: 578, size: 38, lh: 1.2 },
  meta: { y: 692, size: 26 },
  channel: { y: 746, h: 72, avatar: 72, nameX: 116, name: 28, subs: 24 },
  subscribe: { w: 166, wOn: 226, h: 72, size: 27, right: 32 },
  actions: { y: 856, h: 72, x: 32, gap: 16, size: 26, icon: 32 },
  comments: { y: 964, h: 116, r: 24, size: 28 },
};
const SUB_RECT = { x: SW - YT.subscribe.right - YT.subscribe.w, y: YT.channel.y, w: YT.subscribe.w, h: YT.subscribe.h };
const SUB_C = { x: SUB_RECT.x + SUB_RECT.w / 2, y: SUB_RECT.y + SUB_RECT.h / 2 };
/** Where the finger lands on Subscribe: low and right, so the label's start stays in view until it lifts. */
const TOUCH_SUB = { x: SUB_RECT.x + SUB_RECT.w * 0.74, y: SUB_RECT.y + 46 };
const LIKE_RECT = { x: YT.actions.x, y: YT.actions.y, w: 176, h: YT.actions.h };
/** Where the finger lands on Like: on the count, so the thumb stays in view. */
const TOUCH_LIKE = { x: LIKE_RECT.x + 150, y: LIKE_RECT.y + 46 };

/* ------------------------------------------------------------------ camera */

type Cam = { s: number; fx: number; fy: number; rx: number; ry: number; rz: number };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Frame 0: tight on the link, framed below the profile header (the link in the upper fifth, the grid under the finger). */
const linkP = P(300, 802);
/** The watch page: the player, the title and the channel row fill the box. */
const watchP = P(400, 500);
/** The hold: the headline owns the top of the box, the phone sits under it with the player, the channel row and the actions in view. */
const wideP = P(392, 350);

/**
 * The shots. (fx, fy) is the phone point at the centre of the safe box, s the
 * zoom (interpolated in log space so the pull-back feels even), r* the tilt.
 */
const SHOTS: Array<{ f: number; c: Cam; ease: (t: number) => number }> = [
  { f: 0, c: { s: 1.5, fx: linkP.x, fy: linkP.y - 6, rx: 5, ry: -7, rz: 1.2 }, ease: Easing.linear },
  // a creep onto the link as the finger lands
  { f: OPEN, c: { s: 1.54, fx: linkP.x, fy: linkP.y, rx: 6, ry: -8, rz: 1.4 }, ease: Easing.inOut(Easing.sin) },
  // the pull-back to the watch page, with the app opening
  { f: PULLED, c: { s: 1.08, fx: watchP.x, fy: watchP.y, rx: 9, ry: -12, rz: 2 }, ease: Easing.bezier(0.5, 0, 0.12, 1) },
  // a creep while the finger goes to Subscribe
  { f: SUBSCRIBE, c: { s: 1.09, fx: watchP.x + 2, fy: watchP.y + 4, rx: 9, ry: -12, rz: 2 }, ease: Easing.inOut(Easing.sin) },
  // back and down: the headline takes the top of the box, the phone sits under it
  { f: WIDE, c: { s: 0.95, fx: wideP.x, fy: wideP.y, rx: 10, ry: -11, rz: 2.2 }, ease: Easing.bezier(0.3, 0, 0.1, 1) },
  // the hold creeps in so no frame is still
  { f: LEN - 1, c: { s: 0.975, fx: wideP.x - 6, fy: wideP.y - 8, rx: 11, ry: -9, rz: 2.5 }, ease: Easing.inOut(Easing.sin) },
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
  // a small punch as Subscribe lands, a smaller one on Like
  const punch = (at: number, k: number) => (frame < at ? 0 : k * Math.exp(-(frame - at) / 3.5));
  return { ...cam, s: cam.s * (1 + punch(SUBSCRIBE, 0.03) + punch(LIKE, 0.012)) };
};

const camTransform = (c: Cam) =>
  `translate3d(${C.x}px, ${C.y}px, 0px) scale3d(${c.s.toFixed(4)}, ${c.s.toFixed(4)}, ${c.s.toFixed(4)}) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) rotateZ(${c.rz.toFixed(3)}deg) translate3d(${-c.fx}px, ${-c.fy}px, 0px)`;

/** A phone point on the canvas (ignoring the small tilt): for the light in the Stage's back layer. */
const toCanvas = (px: number, py: number, c: Cam) => ({ x: BOX.left + C.x + c.s * (px - c.fx), y: BOX.top + C.y + c.s * (py - c.fy) });

/* ------------------------------------------------------------------ timing */

/** The app opening out of the pill, 0 → 1. */
const openP = (frame: number) => interpolate(frame, [OPEN, OPEN + OPEN_LEN], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

/** A press: down in 2 frames, back up over 5. */
const press = (frame: number, at: number) =>
  frame < at - 2 || frame > at + 5 ? 0 : frame <= at ? interpolate(frame, [at - 2, at], [0, 1], clamp) : interpolate(frame, [at, at + 5], [1, 0], clamp);

/** keys() with a per-call easing (the finger decelerates into each stop). */
const track = (frame: number, pts: Array<[number, number]>, easing: (t: number) => number = Easing.out(Easing.quad)) => keys(frame, pts, easing);

const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mixColor = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${Math.round(mix(A[0], B[0], t))},${Math.round(mix(A[1], B[1], t))},${Math.round(mix(A[2], B[2], t))})`;
};

/* ------------------------------------------------------------------ glyphs */

/** iOS status icons at the top right (no clock: no number that isn't in data.ts). */
const StatusIcons: React.FC = () => (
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

const stroke = (color: string, w = 1.8) => ({ fill: 'none', stroke: color, strokeWidth: w, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const });

const ChevronDown: React.FC<{ size: number; color: string; w?: number }> = ({ size, color, w = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block' }}>
    <path d="M6 9.5l6 6 6-6" {...stroke(color, w)} />
  </svg>
);

/** YouTube's thumb (up, or down when turned); `fill` 1 fills it, as the app does once liked. */
const Thumb: React.FC<{ size: number; fill: number; down?: boolean; color?: string }> = ({ size, fill, down = false, color = YT_INK }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', transform: down ? 'rotate(180deg)' : undefined }}>
    <path d="M2.6 10.4h3.2v10.6H2.6z" fill={fill > 0.5 ? color : 'none'} stroke={color} strokeWidth={1.7} strokeLinejoin="round" />
    <path d="M8.3 11.1l3.7-7c.4-.8 1.3-1.1 2.1-.7.8.4 1.1 1.3.9 2.1L14.1 10h5.3c1.2 0 2.1 1.1 1.9 2.3l-1.4 7c-.2 1-1 1.7-2 1.7H8.3z" fill={fill > 0.5 ? color : 'none'} stroke={color} strokeWidth={1.7} strokeLinejoin="round" />
  </svg>
);

const ShareArrow: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block' }}>
    <path d="M13.6 5.4l7 6.6-7 6.6v-4.2c-5 0-8.1 1.8-10.2 5.1.6-6.1 4.2-10.1 10.2-10.6z" {...stroke(YT_INK, 1.7)} />
  </svg>
);

const RemixGlyph: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block' }}>
    <path d="M4 7.5h12.5l-3-3M20 16.5H7.5l3 3" {...stroke(YT_INK, 1.8)} />
  </svg>
);

const DownloadGlyph: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block' }}>
    <path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5M4.5 17v3h15v-3" {...stroke(YT_INK, 1.8)} />
  </svg>
);

const Bell: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block' }}>
    <path d="M12 2.8c-3.2 0-5.4 2.4-5.4 5.6v4.3L4.8 16h14.4l-1.8-3.3V8.4c0-3.2-2.2-5.6-5.4-5.6z" {...stroke(YT_INK, 1.8)} />
    <path d="M10 18.6a2 2 0 0 0 4 0" {...stroke(YT_INK, 1.8)} />
  </svg>
);

/** The player's controls while they show: minimise, cast, captions, settings, pause, fullscreen. */
const PlayerControls: React.FC<{ o: number }> = ({ o }) => {
  if (o <= 0.01) return null;
  const white = 'rgba(255,255,255,0.96)';
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: o }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.32)' }} />
      <div style={{ position: 'absolute', left: 22, top: 18 }}>
        <ChevronDown size={44} color={white} w={2.2} />
      </div>
      <div style={{ position: 'absolute', right: 24, top: 22, display: 'flex', gap: 30, alignItems: 'center' }}>
        <svg width={36} height={36} viewBox="0 0 24 24" style={{ display: 'block' }}>
          <path d="M2 16.5v3h3c0-1.66-1.34-3-3-3zm0-4v2c2.76 0 5 2.24 5 5h2c0-3.87-3.13-7-7-7zm18-9H4c-1.1 0-2 .9-2 2v3h2V5.5h16v13h-7v2h7c1.1 0 2-.9 2-2v-13c0-1.1-.9-2-2-2zM2 8.5v2c4.97 0 9 4.03 9 9h2c0-6.08-4.93-11-11-11z" fill={white} />
        </svg>
        <svg width={36} height={36} viewBox="0 0 24 24" style={{ display: 'block' }}>
          <rect x="3" y="5" width="18" height="14" rx="2.5" {...stroke(white, 1.9)} />
          <path d="M7 12h4M13 12h4M7 15.2h3M12 15.2h5" {...stroke(white, 1.9)} />
        </svg>
        <svg width={36} height={36} viewBox="0 0 24 24" style={{ display: 'block' }}>
          <circle cx="12" cy="12" r="3.2" {...stroke(white, 1.9)} />
          <path d="M12 3.2v2.4M12 18.4v2.4M3.2 12h2.4M18.4 12h2.4M5.8 5.8l1.7 1.7M16.5 16.5l1.7 1.7M5.8 18.2l1.7-1.7M16.5 7.5l1.7-1.7" {...stroke(white, 2.2)} />
        </svg>
      </div>
      <div style={{ position: 'absolute', left: '50%', top: '50%', width: 72, height: 72, translate: '-50% -50%', display: 'flex', gap: 14, justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ width: 16, height: 56, borderRadius: 4, background: white }} />
        <div style={{ width: 16, height: 56, borderRadius: 4, background: white }} />
      </div>
      <svg width={34} height={34} viewBox="0 0 24 24" style={{ position: 'absolute', right: 26, bottom: 26, display: 'block' }}>
        <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" {...stroke(white, 2.2)} />
      </svg>
    </div>
  );
};

/* ------------------------------------------------------------------ Instagram */

/** His real Instagram profile (CREATOR), as Instagram draws it, with the Smart Link as the bio link; the screen the app opens from. */
const ProfileScreen: React.FC<{ url: string }> = ({ url }) => {
  const frame = useCurrentFrame();
  const o = openP(frame);
  const pr = press(frame, TAP);
  const ring = interpolate(frame, [TAP, TAP + 12], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const highlight = frame < TAP - 2 ? 0 : Math.max(pr, interpolate(frame, [TAP, OPEN + 2], [1, 0.6], clamp));
  const btnW = (SW - 64 - 64 - 20) / 2;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: ms.white,
        fontFamily: SYS,
        color: IG_INK,
        transformOrigin: `${LINK_C.x}px ${LINK_C.y}px`,
        transform: `scale(${(1 + 0.14 * o).toFixed(4)})`,
        opacity: 1 - 0.7 * o,
        filter: o > 0.02 ? `blur(${(7 * o).toFixed(1)}px)` : undefined,
      }}
    >
      <StatusIcons />
      {/* top bar: the handle with its account chevron; create and menu on the right */}
      <div style={{ position: 'absolute', left: 32, top: IG.bar.y, height: IG.bar.h, display: 'flex', alignItems: 'center', gap: 8, fontSize: IG.bar.size, fontWeight: 600, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
        {CREATOR.handle}
        <ChevronDown size={30} color={IG_INK} w={2.4} />
      </div>
      <div style={{ position: 'absolute', right: 32, top: IG.bar.y + 12, display: 'flex', gap: 30, alignItems: 'center' }}>
        <svg width={40} height={40} viewBox="0 0 24 24" style={{ display: 'block' }}>
          <rect x="3" y="3" width="18" height="18" rx="4.5" {...stroke(IG_INK, 1.8)} />
          <path d="M12 7.5v9M7.5 12h9" {...stroke(IG_INK, 1.8)} />
        </svg>
        <svg width={40} height={40} viewBox="0 0 24 24" style={{ display: 'block' }}>
          <path d="M3 6h18M3 12h18M3 18h18" {...stroke(IG_INK, 2)} />
        </svg>
      </div>
      {/* header: his avatar, his followers */}
      <Img src={staticFile(CREATOR.avatar)} style={{ position: 'absolute', left: IG.avatar.x, top: IG.avatar.y, width: IG.avatar.d, height: IG.avatar.d, borderRadius: '50%', objectFit: 'cover', boxShadow: `0 0 0 1.5px ${IG_LINE}` }} />
      <div style={{ position: 'absolute', left: IG.stat.cx - 120, top: IG.stat.y, width: 240, textAlign: 'center' }}>
        <div style={{ fontSize: IG.stat.num, fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.01em' }}>{CREATOR.followersText}</div>
        <div style={{ fontSize: IG.stat.label, fontWeight: 400, lineHeight: 1.3, marginTop: 4 }}>{UI.instagram.followers}</div>
      </div>
      {/* his name */}
      <div style={{ position: 'absolute', left: 32, top: IG.name.y, fontSize: IG.name.size, fontWeight: 700, lineHeight: 1.2, whiteSpace: 'nowrap' }}>{CREATOR.name}</div>
      {/* the bio link: the mark where Instagram puts its link glyph, the link in Instagram's blue; the press highlight is the pill the app opens from */}
      <div style={{ position: 'absolute', left: LINK_RECT.x, top: LINK_RECT.y, width: LINK_RECT.w, height: LINK_RECT.h, borderRadius: LINK_RECT.r, background: `rgba(0,0,0,${(0.07 * highlight).toFixed(3)})` }} />
      <div style={{ position: 'absolute', left: LINK_RECT.x + IG.link.padL, top: LINK_RECT.y, height: LINK_RECT.h, display: 'flex', alignItems: 'center', gap: IG.link.gap, scale: String(1 - 0.03 * pr), transformOrigin: `${LINK_C.x - LINK_RECT.x - IG.link.padL}px 50%` }}>
        <LogoMark size={IG.link.mark} />
        <div style={{ fontSize: IG.link.size, fontWeight: 500, color: IG_LINK, letterSpacing: '-0.01em', whiteSpace: 'nowrap', lineHeight: 1 }}>{url}</div>
      </div>
      {/* the tap's ring, in the mark's blue, from the finger's contact point */}
      {ring > 0 && ring < 1 ? (
        <div style={{ position: 'absolute', left: TOUCH_LINK.x - 48, top: TOUCH_LINK.y - 48, width: 96, height: 96, borderRadius: '50%', border: `4px solid ${ms.logo.b}`, scale: String(0.5 + 1.4 * ring), opacity: 0.8 * (1 - ring) }} />
      ) : null}
      {/* Edit profile, Share profile, the suggestions button */}
      {[UI.instagram.editProfile, 'Share profile'].map((label, k) => (
        <div key={label} style={{ position: 'absolute', left: 32 + k * (btnW + 10), top: IG.buttons.y, width: btnW, height: IG.buttons.h, borderRadius: IG.buttons.r, background: IG_FILL, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: IG.buttons.size, fontWeight: 600, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
          {label}
        </div>
      ))}
      <div style={{ position: 'absolute', left: SW - 32 - 64, top: IG.buttons.y, width: 64, height: IG.buttons.h, borderRadius: IG.buttons.r, background: IG_FILL, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={36} height={36} viewBox="0 0 24 24" style={{ display: 'block' }}>
          <circle cx="10" cy="8" r="3.6" {...stroke(IG_INK, 1.8)} />
          <path d="M3.5 20c.8-3.6 3.3-5.4 6.5-5.4s5.7 1.8 6.5 5.4M18.5 7v6M15.5 10h6" {...stroke(IG_INK, 1.8)} />
        </svg>
      </div>
      {/* tabs: grid (active), reels, tagged */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: IG.tabs.y, height: IG.tabs.h, borderBottom: `1.5px solid ${IG_LINE}` }}>
        {[0, 1, 2].map((k) => {
          const cx = (SW / 6) * (2 * k + 1);
          return (
            <div key={k} style={{ position: 'absolute', left: cx - 20, top: 8, width: 40, height: 40, opacity: k === 0 ? 1 : 0.4 }}>
              {k === 0 ? (
                <svg width={40} height={40} viewBox="0 0 24 24" {...stroke(IG_INK, 1.8)}>
                  <rect x="3" y="3" width="18" height="18" rx="1.5" />
                  <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
                </svg>
              ) : k === 1 ? (
                <svg width={40} height={40} viewBox="0 0 24 24" {...stroke(IG_INK, 1.8)}>
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <path d="M3 8.5h18M8 3l3 5.5M13.5 3l3 5.5" />
                  <path d="M10 12.5v6l5-3z" fill={IG_INK} stroke="none" />
                </svg>
              ) : (
                <svg width={40} height={40} viewBox="0 0 24 24" {...stroke(IG_INK, 1.8)}>
                  <path d="M12 3L4 9v12h16V9z" />
                  <circle cx="12" cy="12" r="2.4" />
                  <path d="M7.5 19c.8-2.4 2.4-3.6 4.5-3.6s3.7 1.2 4.5 3.6" />
                </svg>
              )}
            </div>
          );
        })}
        <div style={{ position: 'absolute', left: SW / 6 - 60, bottom: -1.5, width: 120, height: 3, background: IG_INK }} />
      </div>
      {/* the grid: his own posts */}
      {CREATOR.grid.map((src, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        return <Img key={src} src={staticFile(src)} style={{ position: 'absolute', left: col * (TILE_W + IG.grid.gap), top: IG.grid.y + row * (TILE_H + IG.grid.gap), width: TILE_W, height: TILE_H, objectFit: 'cover', background: IG_FILL }} />;
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ YouTube */

/** A grey action pill of YouTube's watch page. */
const Pill: React.FC<{ width?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ width, children, style }) => (
  <div style={{ height: YT.actions.h, width, padding: width ? 0 : '0 20px', boxSizing: 'border-box', borderRadius: YT.actions.h / 2, background: YT_FILL, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontSize: YT.actions.size, fontWeight: 600, color: YT_INK, letterSpacing: '-0.01em', whiteSpace: 'nowrap', flexShrink: 0, ...style }}>
    {children}
  </div>
);

/** The YouTube app's watch page, logged in: our video playing, its title, the channel row, Subscribe (which lands), the Like / Share row. */
const WatchScreen: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // the video plays: a slow push on the picture, the progress bar advancing, the controls fading once playback runs
  const kb = interpolate(frame, [OPEN, LEN - 1], [1, 1.08], clamp);
  const progress = interpolate(frame, [OPEN, LEN - 1], [0, 0.06], clamp);
  const controls = interpolate(frame, [OPEN + 8, OPEN + 22], [1, 0], clamp);
  // Subscribe: pressed, then YouTube's Subscribed (the bell slides in and rings); it lights with a ring and a glow in the mark's blue
  const on = interpolate(frame, [SUBSCRIBE, SUBSCRIBE + 6], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const width = frame < SUBSCRIBE ? YT.subscribe.w : mix(YT.subscribe.w, YT.subscribe.wOn, spring({ frame: frame - SUBSCRIBE, fps, config: { damping: 16, mass: 0.6, stiffness: 170 }, durationInFrames: 18 }));
  const pulse = frame <= SUBSCRIBE ? 1 : 1 + 0.07 * Math.exp(-(frame - SUBSCRIBE) / 4) * Math.sin((Math.PI * (frame - SUBSCRIBE)) / 6);
  const prSub = press(frame, SUBSCRIBE);
  const ring = interpolate(frame, [SUBSCRIBE, SUBSCRIBE + 18], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const echo = interpolate(frame, [SUBSCRIBE + 4, SUBSCRIBE + 26], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const glow = keys(frame, [
    [SUBSCRIBE, 0],
    [SUBSCRIBE + 3, 1],
    [SUBSCRIBE + 34, 0],
  ]);
  const bellT = Math.max(0, frame - (SUBSCRIBE + 5));
  const bellRot = frame < SUBSCRIBE + 5 ? 0 : 22 * Math.exp(-bellT / 7) * Math.sin(bellT * 1.15);
  const bellIn = frame < SUBSCRIBE + 2 ? 0 : spring({ frame: frame - (SUBSCRIBE + 2), fps, config: { damping: 14, mass: 0.5, stiffness: 180 }, durationInFrames: 14 });
  // Like: the thumb fills with a bounce
  const liked = frame >= LIKE ? 1 : 0;
  const bounce = frame < LIKE ? 1 : 1 + 0.3 * Math.exp(-(frame - LIKE) / 4) * Math.sin((Math.PI * (frame - LIKE)) / 5);
  const prLike = press(frame, LIKE);
  const likeRing = interpolate(frame, [LIKE, LIKE + 14], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: 'absolute', inset: 0, background: ms.white, fontFamily: SYS, color: YT_INK }}>
      <StatusIcons />
      {/* the player: our real video, playing */}
      <div style={{ position: 'absolute', left: 0, top: YT.player.y, width: SW, height: YT.player.h, background: '#000', overflow: 'hidden' }}>
        <Img src={staticFile(VIDEO.thumb)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${kb.toFixed(4)})`, transformOrigin: '50% 45%' }} />
        <PlayerControls o={controls} />
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, background: 'rgba(255,255,255,0.28)' }} />
        <div style={{ position: 'absolute', left: 0, bottom: 0, height: 4, width: `${(progress * 100).toFixed(2)}%`, background: YT_RED }} />
        <div style={{ position: 'absolute', left: `calc(${(progress * 100).toFixed(2)}% - 10px)`, bottom: -8, width: 20, height: 20, borderRadius: '50%', background: YT_RED, opacity: controls }} />
      </div>
      {/* the title, two lines as the app clamps it */}
      <div style={{ position: 'absolute', left: YT.title.x, right: 32, top: YT.title.y, fontSize: YT.title.size, lineHeight: YT.title.lh, fontWeight: 600, letterSpacing: '-0.01em', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {VIDEO.title}
      </div>
      {/* views, and the app's "...more" */}
      <div style={{ position: 'absolute', left: YT.title.x, top: YT.meta.y, fontSize: YT.meta.size, lineHeight: 1.3, whiteSpace: 'nowrap' }}>
        <span style={{ color: YT_GREY }}>{VIDEO.viewsText}</span>
        <span style={{ marginLeft: 18, color: YT_INK, fontWeight: 600 }}>...more</span>
      </div>
      {/* the channel row: our mark as the channel's avatar, the channel, its subscribers, Subscribe */}
      <div style={{ position: 'absolute', left: 32, top: YT.channel.y, width: YT.channel.avatar, height: YT.channel.avatar, borderRadius: '50%', background: ms.white, boxShadow: `0 0 0 1.5px ${ms.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LogoMark size={40} />
      </div>
      <div style={{ position: 'absolute', left: YT.channel.nameX, top: YT.channel.y + 2, maxWidth: SUB_RECT.x + SUB_RECT.w - width - YT.channel.nameX - 14, fontSize: YT.channel.name, lineHeight: '36px', fontWeight: 600, letterSpacing: '-0.01em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {VIDEO.channel}
      </div>
      <div style={{ position: 'absolute', left: YT.channel.nameX, top: YT.channel.y + 38, fontSize: YT.channel.subs, lineHeight: '32px', color: YT_GREY, whiteSpace: 'nowrap' }}>
        {VIDEO.channelSubscribersText}
      </div>
      <div style={{ position: 'absolute', left: SUB_RECT.x + SUB_RECT.w - width, top: SUB_RECT.y, width, height: SUB_RECT.h }}>
        {ring > 0 && ring < 1 ? (
          <div style={{ position: 'absolute', inset: -(8 + 90 * ring), borderRadius: 999, border: `3px solid ${ms.logo.b}`, opacity: 0.75 * (1 - ring) }} />
        ) : null}
        {echo > 0 && echo < 1 ? (
          <div style={{ position: 'absolute', inset: -(6 + 120 * echo), borderRadius: 999, border: `2px solid ${ms.logo.b}`, opacity: 0.4 * (1 - echo) }} />
        ) : null}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 999,
            background: mixColor(YT_INK, YT_FILL, on),
            boxShadow: `0 0 0 ${(3 * glow).toFixed(1)}px rgba(61,155,249,${(0.55 * glow).toFixed(3)}), 0 ${(10 * glow).toFixed(1)}px ${(34 * glow).toFixed(1)}px rgba(61,155,249,${(0.45 * glow).toFixed(3)})`,
            scale: String((pulse * (1 - 0.05 * prSub)).toFixed(4)),
            overflow: 'hidden',
          }}
        >
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: YT.subscribe.size, fontWeight: 600, letterSpacing: '-0.01em', color: ms.white, opacity: 1 - on, whiteSpace: 'nowrap' }}>{UI.youtube.subscribe}</div>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: YT.subscribe.size, fontWeight: 600, letterSpacing: '-0.01em', color: YT_INK, opacity: on, whiteSpace: 'nowrap' }}>
            <div style={{ width: 26, height: 26, scale: String(0.4 + 0.6 * bellIn), rotate: `${bellRot.toFixed(2)}deg`, transformOrigin: '50% 12%' }}>
              <Bell size={26} />
            </div>
            {UI.youtube.subscribed}
            <ChevronDown size={20} color={YT_INK} w={2.2} />
          </div>
        </div>
      </div>
      {/* the action row: Like / Dislike, Share, and the row running off the edge */}
      <div style={{ position: 'absolute', left: YT.actions.x, top: YT.actions.y, display: 'flex', gap: YT.actions.gap, alignItems: 'center' }}>
        <Pill width={LIKE_RECT.w} style={{ position: 'relative', scale: String(1 - 0.04 * prLike) }}>
          {likeRing > 0 && likeRing < 1 ? (
            <div style={{ position: 'absolute', inset: -(6 + 50 * likeRing), borderRadius: 999, border: `2.5px solid ${ms.logo.b}`, opacity: 0.6 * (1 - likeRing) }} />
          ) : null}
          <div style={{ scale: String(bounce.toFixed(4)), transformOrigin: '40% 60%' }}>
            <Thumb size={YT.actions.icon} fill={liked} />
          </div>
          <span>{VIDEO.likesText}</span>
          <div style={{ width: 1.5, height: 40, background: '#d9d9d9', margin: '0 4px' }} />
          <Thumb size={YT.actions.icon} fill={0} down />
        </Pill>
        <Pill>
          <ShareArrow size={30} />
          {UI.youtube.share}
        </Pill>
        <Pill>
          <RemixGlyph size={30} />
          Remix
        </Pill>
        <Pill>
          <DownloadGlyph size={30} />
          Download
        </Pill>
      </div>
      {/* the comments card, its title only */}
      <div style={{ position: 'absolute', left: 32, right: 32, top: YT.comments.y, height: YT.comments.h, borderRadius: YT.comments.r, background: YT_FILL, boxSizing: 'border-box', padding: '26px 28px', fontSize: YT.comments.size, fontWeight: 600, letterSpacing: '-0.01em' }}>
        Comments
      </div>
    </div>
  );
};

/** What is on the glass: his profile with the link, then the YouTube app growing out of the link's pill (iOS's app open). */
const Screen: React.FC<{ url: string }> = ({ url }) => {
  const frame = useCurrentFrame();
  const o = openP(frame);
  // the pill's rect grows to the screen's
  const left = mix(LINK_RECT.x, 0, o);
  const right = mix(SW - (LINK_RECT.x + LINK_RECT.w), 0, o);
  const top = mix(LINK_RECT.y, 0, o);
  const bottom = mix(SH - (LINK_RECT.y + LINK_RECT.h), 0, o);
  const radius = mix(LINK_RECT.r, SR, o);
  const grow = mix(0.42, 1, o);
  return (
    <>
      {o < 1 ? <ProfileScreen url={url} /> : null}
      {o > 0 ? (
        <div style={{ position: 'absolute', inset: 0, clipPath: `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round ${radius.toFixed(1)}px)`, opacity: interpolate(o, [0, 0.3], [0, 1], clamp) }}>
          <div style={{ position: 'absolute', inset: 0, transformOrigin: `${LINK_C.x}px ${LINK_C.y}px`, transform: `scale(${grow.toFixed(4)})` }}>
            <WatchScreen />
          </div>
        </div>
      ) : null}
    </>
  );
};

/* ------------------------------------------------------------------ phone and finger */

/** The phone: titanium edge, black bezel, the screen, a little thickness behind it and its shadow on the ground (zero/Store). */
const Phone: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  // one gloss across the glass as the app opens (a fresh view arriving)
  const gloss = interpolate(frame, [OPEN + 2, OPEN + 18], [0, 1], clamp);
  return (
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
            <LightSweep p={gloss} color="255,255,255" opacity={0.4} width={0.35} />
          </div>
        </div>
      </div>
    </div>
  );
};

/** A fingertip seen from above, pointing up; its contact point is the element's origin (zero/Store, nobody in particular). */
const Finger: React.FC = () => (
  <svg width={150} height={600} viewBox="0 0 150 600" style={{ position: 'absolute', left: -75, top: -40, overflow: 'visible' }}>
    <defs>
      <linearGradient id="al-opens-skin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#a4654a" />
        <stop offset="0.24" stopColor="#d49c7e" />
        <stop offset="0.52" stopColor="#e7b497" />
        <stop offset="0.8" stopColor="#cf977a" />
        <stop offset="1" stopColor="#965a41" />
      </linearGradient>
      <linearGradient id="al-opens-skin-v" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="0.25" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#3a1f12" stopOpacity="0.22" />
      </linearGradient>
      <linearGradient id="al-opens-nail" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f8e6dd" />
        <stop offset="0.22" stopColor="#efc9b8" />
        <stop offset="1" stopColor="#dda28c" />
      </linearGradient>
    </defs>
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill="url(#al-opens-skin)" />
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill="url(#al-opens-skin-v)" />
    <path d="M 46 44 C 46 24 58 15 75 15 C 92 15 104 24 104 44 L 103 116 C 103 127 92 133 75 133 C 58 133 47 127 47 116 Z" fill="url(#al-opens-nail)" stroke="#bf826b" strokeOpacity={0.45} strokeWidth={1.6} />
    <path d="M 51 36 C 55 24 64 19 75 19 C 86 19 95 24 99 36" stroke="#ffffff" strokeOpacity={0.75} strokeWidth={4} fill="none" strokeLinecap="round" />
    <path d="M 62 60 C 64 82 64 100 63 116" stroke="#ffffff" strokeOpacity={0.28} strokeWidth={6} fill="none" strokeLinecap="round" />
    <path d="M 43 128 C 56 146 94 146 107 128" stroke="#a96d53" strokeOpacity={0.45} strokeWidth={3} fill="none" strokeLinecap="round" />
    <path d="M 38 262 C 58 253 92 253 112 262" stroke="#8a5038" strokeOpacity={0.32} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    <path d="M 42 275 C 60 268 90 268 108 275" stroke="#8a5038" strokeOpacity={0.22} strokeWidth={2} fill="none" strokeLinecap="round" />
  </svg>
);

const FINGER_TILT = -26;

/**
 * The finger over the glass (phone px, z above the glass): already in frame on frame 0, taps the
 * link, hovers while the app opens, taps Subscribe, parks low right, taps Like, leaves.
 */
const Touch: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame > GONE) return null;
  const g1 = P(TOUCH_LINK.x, TOUCH_LINK.y);
  const h1 = { x: g1.x + 50, y: g1.y + 80 };
  const g2 = P(TOUCH_SUB.x, TOUCH_SUB.y);
  const h2 = { x: g2.x + 70, y: g2.y + 150 };
  const g3 = P(TOUCH_LIKE.x, TOUCH_LIKE.y);
  // frame 0: the tip is already in frame, low right of the link, the hand coming in from the bottom-right corner
  const from = { x: g1.x + 150, y: g1.y + 230 };
  const away = { x: g3.x + 420, y: g3.y + 720 };
  const pts = (k: 'x' | 'y') =>
    [
      [0, from[k]],
      [TAP - 2, g1[k]],
      [TAP + 3, g1[k]],
      [TAP + 7, h1[k]],
      [20, h1[k]],
      [SUBSCRIBE - 2, g2[k]],
      [SUBSCRIBE + 3, g2[k]],
      [40, h2[k]],
      [54, h2[k]],
      [LIKE - 2, g3[k]],
      [LIKE + 3, g3[k]],
      [GONE, away[k]],
    ] as Array<[number, number]>;
  const x = track(frame, pts('x'));
  const y = track(frame, pts('y'));
  const z = track(
    frame,
    [
      [0, 240],
      [TAP - 2, 90],
      [TAP, 6],
      [TAP + 3, 80],
      [20, 120],
      [SUBSCRIBE - 2, 90],
      [SUBSCRIBE, 6],
      [SUBSCRIBE + 3, 90],
      [40, 130],
      [54, 120],
      [LIKE - 2, 90],
      [LIKE, 6],
      [LIKE + 3, 100],
      [GONE, 340],
    ],
    Easing.inOut(Easing.sin),
  );
  const o = interpolate(frame, [GONE - 4, GONE], [1, 0], clamp);
  return (
    <>
      {/* its shadow on the glass: soft and offset while it hovers, tight when it presses */}
      <div style={{ position: 'absolute', left: x + z * 0.22, top: y + z * 0.42, width: 0, height: 0, transform: `translateZ(1px) rotate(${FINGER_TILT}deg)`, opacity: o }}>
        <div style={{ position: 'absolute', left: -52, top: -30, width: 104, height: 520, borderRadius: 52, background: `rgba(20,12,8,${interpolate(z, [6, 300], [0.32, 0.1], clamp).toFixed(3)})`, filter: `blur(${(6 + z * 0.1).toFixed(1)}px)` }} />
      </div>
      <div style={{ position: 'absolute', left: x, top: y, width: 0, height: 0, transform: `translateZ(${(z + 4).toFixed(1)}px) rotate(${FINGER_TILT}deg)`, opacity: o }}>
        <div style={{ position: 'absolute', left: 0, top: 0, filter: 'blur(0.6px)' }}>
          <Finger />
        </div>
      </div>
    </>
  );
};

/** The phone under the camera. Reads the frame itself so the Stage's motion blur sees the camera. */
const World: React.FC<{ url: string }> = ({ url }) => {
  const frame = useCurrentFrame();
  const cam = camAt(frame);
  return (
    <div style={{ position: 'absolute', inset: 0, perspective: 2200, perspectiveOrigin: `${C.x}px ${C.y}px` }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformStyle: 'preserve-3d', transformOrigin: '0 0', transform: camTransform(cam) }}>
        <Phone>
          <Screen url={url} />
        </Phone>
        <Touch />
      </div>
    </div>
  );
};

/** The light behind the phone as Subscribe lights: a bloom in the mark's colours that settles to a soft halo, with a breath on Like. */
const Light: React.FC = () => {
  const frame = useCurrentFrame();
  const o = keys(frame, [
    [SUBSCRIBE - 1, 0],
    [SUBSCRIBE + 6, 1],
    [LIKE - 1, 0.5],
    [LIKE + 5, 0.64],
    [LIKE + 30, 0.44],
    [LEN - 1, 0.4],
  ]);
  if (o <= 0) return null;
  const cam = camAt(frame);
  const fp = P(SUB_C.x, SUB_C.y);
  const p = toCanvas(fp.x, fp.y, cam);
  return <Bloom x={p.x} y={p.y} r={560 * cam.s} o={o} />;
};

/* ------------------------------------------------------------------- scene */

const CHOIR = staticFile('sfx/reveal-choir.wav');
const ASTRAL = staticFile('sfx/reveal-astral.wav');
/** Frames from each file's start to its peak (lib/sting: choir 1.2 s, astral 0.42 s). */
const CHOIR_PEAK = Math.round(1.2 * 30);
const ASTRAL_PEAK = Math.round(0.42 * 30);

type OpensAppProps = {
  /** The Smart Link in his bio. */
  url?: string;
  /** The headline that rises as Subscribe lands. */
  headline?: string;
};

export const OpensApp: React.FC<OpensAppProps> = ({ url = UI.shortLink, headline = WORDS.answer }) => {
  const frame = useCurrentFrame();
  const lines = headline === WORDS.answer ? HEADLINE_LINES : breakLines(headline, 20);
  const n = lines.split('\n').length;
  // motion blur only while the camera pulls back with the app opening
  const moving = frame >= OPEN - 1 && frame <= PULLED + 1;
  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={0} volume={0.16} />
      <Sfx src={asmr.tap(0)} at={TAP} volume={0.4} />
      <Sfx src={asmr.swishLong} at={OPEN} volume={0.22} />
      {/* a pop as the app opens (the view has grown past most of the screen) */}
      <Sfx src={asmr.pop(2)} at={OPEN + 4} volume={0.34} />
      {/* the tap on Subscribe, and the choir-light sting on it: the choir's swell peaks on the landing, a shimmer and a tick with the ring */}
      <Sfx src={asmr.tap(1)} at={SUBSCRIBE} volume={0.36} />
      <Sfx src={CHOIR} at={SUBSCRIBE - CHOIR_PEAK} peak={CHOIR_PEAK} volume={0.38} />
      <Sfx src={ASTRAL} at={SUBSCRIBE - ASTRAL_PEAK} peak={ASTRAL_PEAK} volume={0.24} />
      <Sfx src={asmr.tick(1)} at={SUBSCRIBE} volume={0.3} />
      {Array.from({ length: n }, (_, i) =>
        i < n - 1 ? (
          <Sfx key={i} src={asmr.tick(i + 2)} at={HEADLINE + i * LINE_GAP + 7} volume={0.2} />
        ) : (
          <Sfx key={i} src={asmr.pop(4)} at={HEADLINE + i * LINE_GAP + 8} volume={0.26} />
        ),
      )}
      {/* the tap on Like, and a pop as the thumb fills */}
      <Sfx src={asmr.tap(2)} at={LIKE} volume={0.34} />
      <Sfx src={asmr.pop(3)} at={LIKE + 2} volume={0.28} />
    </>
  );
  return (
    <Stage drift={false} blur={moving ? 5 : 0} back={<Light />} sfx={sfx}>
      <World url={url} />
      <Headline text={lines} at={HEADLINE} size={104} top={6} />
    </Stage>
  );
};
