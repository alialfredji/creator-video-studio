import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { readFrames } from '../../../lib/read';
import { Dot } from '../../../lib/Logo';
import { ms } from '../../../theme';
import { BOX, Bloom, LightSweep, Stage, clamp, keys, shake, springs } from '../../../kit/talk/mk/common';
import { CREATOR, UI, VIDEO, WORDS } from './data';

/**
 * Place: "Put it in your bio." then "And in your story."
 *
 * Two of Instagram's own screens on his real account, filmed close on an iPhone
 * in light 3D with a finger doing the work (zero/Store, mk/Dm):
 *
 * A. The bio (frames 0–59). Frame 0 is already tight on the "Add external link"
 *    form's URL field, empty, caret blinking. iOS's Paste bubble pops over it
 *    (the link was copied in Generator), the finger taps it and the smart link
 *    lands in the field with a pop and a sweep. The finger taps Done; the form
 *    slides off to the right the way iOS pops a screen while the camera pulls
 *    back onto his profile (his avatar, handle, 35K followers, name, the link
 *    row, Edit profile / Share profile, the tabs, his posts): the link under his
 *    name rolls from the YouTube URL to the smart link, the mark's blue flashing
 *    once on the row. The headline rises at the top from frame 0 and holds for
 *    its full reading budget.
 * B. The story (frames 60–119). Hard cut: the story composer with one of his
 *    real posts as the story and Instagram's tools over it; the sticker tray
 *    rises, the finger taps LINK, the tray drops and the link sticker pops onto
 *    the story with the smart link inside it; the finger drags it up onto the
 *    clear band of the post and lets go; one sweep over the sticker. The second
 *    headline holds the same way.
 *
 * Words: WORDS.place1 and WORDS.place2 (two lines each; the break is layout),
 * UI.shortLink, VIDEO.url (the link being replaced), CREATOR.name / handle /
 * followersText, UI.instagram.editProfile / followers / linkSticker. Instagram's
 * own labels beyond data.ts: "Add external link", "URL", "Title (optional)",
 * "Done", "Share profile", "Search", "LOCATION", "@MENTION", "#HASHTAG", "GIF",
 * "MUSIC", "QUESTIONS", "POLL", "QUIZ"; iOS's "Paste". Numbers: 35K only.
 * Media: his avatar, his nine post images in the grid, CREATOR.grid[1] as the
 * story.
 *
 * STAGED, so the change reads in four seconds: Instagram appends an added link
 * to its list and returns to the Links screen on Done; the scene shows the
 * profile straight after Done with the link row replacing the old YouTube URL.
 * The LINK tile puts the copied link straight onto the story; Instagram's
 * "Add link" URL step in between is skipped (it is the same paste as the bio's).
 * The counts row shows the one count data.ts has (followers); there is no bio
 * line because data.ts has none; the status bar has no clock; the finger is
 * drawn, nobody's. The sticker's text is set in caps the way Instagram sets it;
 * the profile grid uses Instagram's portrait tiles; the story fits his 3:4 post
 * on black the way Instagram fits a post that is not 9:16.
 *
 * Motion is computed inside components that read the frame themselves, so the
 * Stage's camera motion blur sees it; blur is on only for the pull-back and the
 * drag.
 */

/* ---------------------------------------------------------------- timeline */

/** A: iOS's Paste bubble pops over the empty URL field. */
const BUBBLE = 2;
/** The finger taps Paste … */
const PASTE = 12;
/** … and the smart link lands in the field. */
const PASTED = 14;
/** Done: the form pops off to the right and the camera pulls back onto the profile … */
const DONE = 24;
const PULL = DONE;
/** … arriving here. */
const WIDE = 36;
/** The link row under his name rolls to the smart link. */
const ROLL = 38;
/** B: hard cut to the story composer. */
const CUT = 60;
/** The sticker tray rises. */
const TRAY_IN = 66;
/** The finger taps LINK. */
const LINK_TAP = 80;
/** The tray drops … */
const TRAY_OUT = 82;
/** … and the link sticker pops onto the story. */
const STICKER = 88;
/** The finger takes the sticker and drags it up onto the clear band of the post. */
const GRAB = 93;
const RELEASE = 103;

export const LEN = 120;
/** Its moments, for fitting it to a voice-over later (lib/Warp). */
export const SYNC = { paste: PASTE, pasted: PASTED, done: DONE, profile: WIDE, roll: ROLL, cut: CUT, tray: TRAY_IN, link: LINK_TAP, sticker: STICKER, placed: RELEASE } as const;

/** The headlines: two lines rising T_GAP frames apart, each line's spring T_DUR frames; landed at `at + T_GAP + T_DUR`. */
const T_GAP = 3;
const T_DUR = 12;
const landedAt = (at: number) => at + T_GAP + T_DUR;
if (CUT - landedAt(0) < readFrames(WORDS.place1)) throw new Error(`Place: "${WORDS.place1}" needs ${readFrames(WORDS.place1)} frames after landing; the bio part leaves ${CUT - landedAt(0)}`);
if (LEN - landedAt(CUT) < readFrames(WORDS.place2)) throw new Error(`Place: "${WORDS.place2}" needs ${readFrames(WORDS.place2)} frames after landing; LEN ${LEN} leaves ${LEN - landedAt(CUT)}`);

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

/** The iPhone UI's own type: Instagram draws its chrome in the system font; the headline keeps BR Sonoma. */
const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, 'Helvetica Neue', Arial, sans-serif";
/** Instagram's palette: its action blue, the navy its bio links are set in, fills, hairlines, text greys. */
const IG = { blue: '#0095f6', link: '#00376b', fill: '#efefef', line: '#dbdbdb', grey: '#737373', ink: '#262626', red: '#ed4956' } as const;

/** The phone's top edge sits here in the box, under the two-line headline, in every shot. */
const PHONE_TOP = 316;
const CX = BOX.width / 2;

/** The "Add external link" form (screen px): the nav bar, the URL field, the title field, the Paste bubble over the caret. */
const FORM = { nav: 112, url: { y: 300, h: 100 }, title: { y: 420, h: 100 }, bubble: { x: 40, y: 212, w: 206, h: 66 } } as const;
const PASTE_AT = P(FORM.bubble.x + FORM.bubble.w / 2 + 6, FORM.bubble.y + FORM.bubble.h / 2 + 4);
const DONE_AT = P(SW - 40 - 46, FORM.nav + 34);

/** His profile (screen px). */
const PROF = { nav: 112, avatar: { x: 40, y: 212, d: 176 }, stat: { cx: 500, y: 254 }, name: 424, link: 476, buttons: { y: 544, h: 72 }, tabs: 650, grid: 722, gap: 4 } as const;
const TILE_W = (SW - 2 * PROF.gap) / 3;
const TILE_H = TILE_W * 1.25;
const LINK_ROW_H = 48;

/** The story composer (screen px): his 3:4 post fitted on black, the tray that rises to cover the lower part, its tiles. */
const STORY = { photoTop: 347, photoH: 1045, trayTop: 560, tile: { w: 232, h: 148, gap: 16, x0: 40, y0: 150 } } as const;
const tileAt = (col: number, row: number) => ({ x: STORY.tile.x0 + col * (STORY.tile.w + STORY.tile.gap), y: STORY.trayTop + STORY.tile.y0 + row * (STORY.tile.h + STORY.tile.gap) });
/** The sticker tray's tiles, three to a row, LINK in the first row. */
const TILES: Array<Array<{ label: string; icon?: 'pin' | 'chain' | 'note' }>> = [
  [{ label: 'LOCATION', icon: 'pin' }, { label: '@MENTION' }, { label: UI.instagram.linkSticker, icon: 'chain' }],
  [{ label: '#HASHTAG' }, { label: 'GIF' }, { label: 'MUSIC', icon: 'note' }],
  [{ label: 'QUESTIONS' }, { label: 'POLL' }, { label: 'QUIZ' }],
];
const LINK_TILE = tileAt(2, 0);
/** The finger presses the tile's lower right, so its chain and label stay in view. */
const LINK_AT = P(LINK_TILE.x + STORY.tile.w - 40, LINK_TILE.y + STORY.tile.h - 26);
/** The sticker lands at the screen's centre (where Instagram puts a new sticker) and is dragged to the clear band above his words. */
const STICKER_LAND = { x: SW / 2, y: 880 };
const STICKER_PLACED = { x: SW / 2, y: 520 };

/* ----------------------------------------------------------------- helpers */

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A press: down in 2 frames, back up over 5 (zero/Store). */
const press = (f: number, at: number) =>
  f < at - 2 || f > at + 5 ? 0 : f <= at ? interpolate(f, [at - 2, at], [0, 1], clamp) : interpolate(f, [at, at + 5], [1, 0], clamp);

/** The headline on two balanced lines (words verbatim; the break is layout only). */
const splitTwo = (text: string): string => {
  const words = text.split(' ');
  if (words.length < 2) return text;
  let best = text;
  let bestW = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const w = Math.max(a.length, b.length);
    if (w < bestW) {
      bestW = w;
      best = `${a}\n${b}`;
    }
  }
  return best;
};

/** The sticker's drag from where it landed to where he puts it: 0 → 1 over GRAB..RELEASE. */
const dragP = (f: number) => interpolate(f, [GRAB, RELEASE], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
/** The sticker's centre at frame f (screen px): a slight arc on the way up. */
const stickerAt = (f: number) => {
  const p = dragP(f);
  return { x: mix(STICKER_LAND.x, STICKER_PLACED.x, p) - 14 * Math.sin(Math.PI * p), y: mix(STICKER_LAND.y, STICKER_PLACED.y, p) };
};

/* ------------------------------------------------------------------ camera */

type Cam = { s: number; fx: number; fy: number; rx: number; ry: number; rz: number; cx: number; cy: number };

/**
 * A focus point on the phone (phone px) brought to the box point (cx, cy) at a
 * zoom, with a tilt; cy is derived so the phone's top edge stays pinned under the
 * headline in every shot. A: tight on the URL field with a creep, the pull-back
 * onto the profile (log-space zoom, the tilt opening), a creep to the cut. B:
 * a fresh angle on the composer, a creep, a small punch as the sticker lands.
 */
const camAt = (f: number): Cam => {
  const fx = PW / 2;
  let s: number;
  let fy: number;
  let rx: number;
  let ry: number;
  let rz: number;
  if (f < CUT) {
    const pull = interpolate(f, [PULL, WIDE], [0, 1], { ...clamp, easing: Easing.bezier(0.5, 0, 0.1, 1) });
    const a = interpolate(f, [0, PULL], [0, 1], clamp);
    const b = interpolate(f, [WIDE, CUT], [0, 1], clamp);
    const A = { s: 1.3 + 0.03 * a, fy: P(0, FORM.url.y + FORM.url.h / 2).y - 6 * a, rx: 6, ry: -8 + 1.5 * a, rz: 1.2 };
    const B = { s: 0.92 + 0.03 * b, fy: 484 + 6 * b, rx: 10, ry: -12 + 3 * b, rz: 2.2 };
    s = Math.exp(mix(Math.log(A.s), Math.log(B.s), pull));
    fy = mix(A.fy, B.fy, pull);
    rx = mix(A.rx, B.rx, pull);
    ry = mix(A.ry, B.ry, pull);
    rz = mix(A.rz, B.rz, pull);
  } else {
    const c = interpolate(f, [CUT, LEN], [0, 1], clamp);
    const punch = f < STICKER ? 1 : 1 + 0.03 * Math.exp(-(f - STICKER) / 3.5);
    s = (0.92 + 0.03 * c) * punch;
    fy = 484 - 8 * c;
    rx = 9;
    ry = 11 - 3 * c;
    rz = -1.8 + 0.4 * c;
  }
  // a small kick as the link row lands
  const k = shake(f, ROLL, 3, 8, 'al-place-roll');
  return { s, fx, fy, rx, ry, rz, cx: CX + k.x, cy: PHONE_TOP + s * fy + k.y };
};

const camTransform = (c: Cam) =>
  `translate3d(${c.cx.toFixed(2)}px, ${c.cy.toFixed(2)}px, 0) scale3d(${c.s.toFixed(4)}, ${c.s.toFixed(4)}, ${c.s.toFixed(4)}) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) rotateZ(${c.rz.toFixed(3)}deg) translate3d(${(-c.fx).toFixed(2)}px, ${(-c.fy).toFixed(2)}px, 0)`;

/** A phone point on the canvas (ignoring the small tilt): for the light in the Stage's back layer. */
const toCanvas = (px: number, py: number, c: Cam) => ({ x: BOX.left + c.cx + c.s * (px - c.fx), y: BOX.top + c.cy + c.s * (py - c.fy) });

/* ------------------------------------------------------------------ finger */

/** The finger over the glass in A (phone px, z above the glass): in from the right at the bubble's height, Paste, Done, out. */
const fingerA = (f: number) => {
  const off = { x: PW + 120, y: 520 };
  const away = { x: PW + 220, y: 420 };
  const on = f <= DONE + 12;
  const xs: Array<[number, number]> = [[0, off.x], [PASTE - 2, PASTE_AT.x], [PASTE + 3, PASTE_AT.x], [DONE - 2, DONE_AT.x], [DONE + 3, DONE_AT.x], [DONE + 12, away.x]];
  const ys: Array<[number, number]> = [[0, off.y], [PASTE - 2, PASTE_AT.y], [PASTE + 3, PASTE_AT.y], [DONE - 2, DONE_AT.y], [DONE + 3, DONE_AT.y], [DONE + 12, away.y]];
  const zs: Array<[number, number]> = [[0, 300], [PASTE - 2, 90], [PASTE, 6], [PASTE + 3, 70], [DONE - 2, 90], [DONE, 6], [DONE + 3, 80], [DONE + 12, 320]];
  return { on, x: keys(f, xs, Easing.out(Easing.quad)), y: keys(f, ys, Easing.out(Easing.quad)), z: keys(f, zs, Easing.inOut(Easing.sin)) };
};

/** The finger in B: in from the bottom right, LINK, then it takes the sticker where it lands, drags it up, lets go, out. */
const fingerB = (f: number) => {
  const off = { x: PW + 140, y: 1400 };
  const away = { x: PW + 240, y: 1500 };
  /** It takes the sticker by its lower edge, right of centre, so the link stays readable while it moves. */
  const grip = { x: 170, y: 58 };
  const land = P(STICKER_LAND.x + grip.x, STICKER_LAND.y + grip.y);
  const on = f >= CUT + 4 && f <= RELEASE + 12;
  let x: number;
  let y: number;
  if (f < GRAB) {
    const xs: Array<[number, number]> = [[CUT + 4, off.x], [LINK_TAP - 2, LINK_AT.x], [LINK_TAP + 3, LINK_AT.x], [GRAB - 2, land.x], [GRAB, land.x]];
    const ys: Array<[number, number]> = [[CUT + 4, off.y], [LINK_TAP - 2, LINK_AT.y], [LINK_TAP + 3, LINK_AT.y], [GRAB - 2, land.y], [GRAB, land.y]];
    x = keys(f, xs, Easing.out(Easing.quad));
    y = keys(f, ys, Easing.out(Easing.quad));
  } else if (f <= RELEASE) {
    const st = stickerAt(f);
    x = st.x + BZ + grip.x;
    y = st.y + BZ + grip.y;
  } else {
    const st = stickerAt(RELEASE);
    x = keys(f, [[RELEASE, st.x + BZ + grip.x], [RELEASE + 12, away.x]], Easing.in(Easing.quad));
    y = keys(f, [[RELEASE, st.y + BZ + grip.y], [RELEASE + 12, away.y]], Easing.in(Easing.quad));
  }
  const zs: Array<[number, number]> = [[CUT + 4, 320], [LINK_TAP - 2, 90], [LINK_TAP, 6], [LINK_TAP + 3, 80], [GRAB - 2, 90], [GRAB, 8], [RELEASE, 8], [RELEASE + 3, 80], [RELEASE + 12, 320]];
  return { on, x, y, z: keys(f, zs, Easing.inOut(Easing.sin)) };
};

/** A fingertip seen from above, pointing up; its contact point is the element's origin (zero/Store; nobody in particular). */
const Finger: React.FC = () => (
  <svg width={150} height={600} viewBox="0 0 150 600" style={{ position: 'absolute', left: -75, top: -40, overflow: 'visible' }}>
    <defs>
      <linearGradient id="al-place-skin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#a4654a" />
        <stop offset="0.24" stopColor="#d49c7e" />
        <stop offset="0.52" stopColor="#e7b497" />
        <stop offset="0.8" stopColor="#cf977a" />
        <stop offset="1" stopColor="#965a41" />
      </linearGradient>
      <linearGradient id="al-place-skin-v" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="0.25" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#3a1f12" stopOpacity="0.22" />
      </linearGradient>
      <linearGradient id="al-place-nail" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f8e6dd" />
        <stop offset="0.22" stopColor="#efc9b8" />
        <stop offset="1" stopColor="#dda28c" />
      </linearGradient>
    </defs>
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill="url(#al-place-skin)" />
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill="url(#al-place-skin-v)" />
    <path d="M 46 44 C 46 24 58 15 75 15 C 92 15 104 24 104 44 L 103 116 C 103 127 92 133 75 133 C 58 133 47 127 47 116 Z" fill="url(#al-place-nail)" stroke="#bf826b" strokeOpacity={0.45} strokeWidth={1.6} />
    <path d="M 51 36 C 55 24 64 19 75 19 C 86 19 95 24 99 36" stroke="#ffffff" strokeOpacity={0.75} strokeWidth={4} fill="none" strokeLinecap="round" />
    <path d="M 62 60 C 64 82 64 100 63 116" stroke="#ffffff" strokeOpacity={0.28} strokeWidth={6} fill="none" strokeLinecap="round" />
    <path d="M 43 128 C 56 146 94 146 107 128" stroke="#a96d53" strokeOpacity={0.45} strokeWidth={3} fill="none" strokeLinecap="round" />
    <path d="M 38 262 C 58 253 92 253 112 262" stroke="#8a5038" strokeOpacity={0.32} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    <path d="M 42 275 C 60 268 90 268 108 275" stroke="#8a5038" strokeOpacity={0.22} strokeWidth={2} fill="none" strokeLinecap="round" />
  </svg>
);

/** The hand comes from the bottom right, so the finger's body leans that way; a touch smaller than the kit's so it hides less of the labels it presses. */
const FINGER_TILT = -26;
const FINGER_SCALE = 0.9;

/** The finger and its shadow on the glass at phone px (x, y), z above the glass: soft and offset while it hovers, tight when it presses. */
const FingerAt: React.FC<{ x: number; y: number; z: number }> = ({ x, y, z }) => (
  <>
    <div style={{ position: 'absolute', left: x + z * 0.22, top: y + z * 0.42, width: 0, height: 0, transform: `translateZ(1px) rotate(${FINGER_TILT}deg) scale(${FINGER_SCALE})` }}>
      <div style={{ position: 'absolute', left: -52, top: -30, width: 104, height: 520, borderRadius: 52, background: `rgba(20,12,8,${interpolate(z, [6, 320], [0.32, 0.08], clamp).toFixed(3)})`, filter: `blur(${(6 + z * 0.1).toFixed(1)}px)` }} />
    </div>
    <div style={{ position: 'absolute', left: x, top: y, width: 0, height: 0, transform: `translateZ(${(z + 4).toFixed(1)}px) rotate(${FINGER_TILT}deg) scale(${FINGER_SCALE})` }}>
      <div style={{ position: 'absolute', left: 0, top: 0, filter: 'blur(0.6px)' }}>
        <Finger />
      </div>
    </div>
  </>
);

/* ------------------------------------------------------------------ pieces */

/** iOS status icons at the top right (no clock: no number that isn't in data.ts). White over the story. */
const StatusIcons: React.FC<{ light?: boolean }> = ({ light = false }) => {
  const c = light ? '#ffffff' : ms.ink;
  const soft = light ? 'rgba(255,255,255,0.45)' : 'rgba(29,29,31,0.4)';
  return (
    <div style={{ position: 'absolute', right: 62, top: 50, display: 'flex', alignItems: 'center', gap: 12 }}>
      <svg width={38} height={24} viewBox="0 0 19 12">
        {[0, 1, 2, 3].map((k) => (
          <rect key={k} x={k * 5} y={9 - k * 3} width={3.4} height={3 + k * 3} rx={1} fill={c} />
        ))}
      </svg>
      <svg width={34} height={24} viewBox="0 0 17 12" fill={c}>
        <path d="M8.5 2.4c2.3 0 4.4.9 6 2.4l1.2-1.2A10.2 10.2 0 0 0 8.5.7 10.2 10.2 0 0 0 1.3 3.6l1.2 1.2a8.5 8.5 0 0 1 6-2.4Z" />
        <path d="M8.5 5.8c1.4 0 2.6.5 3.6 1.4l1.2-1.2a6.8 6.8 0 0 0-4.8-2 6.8 6.8 0 0 0-4.8 2l1.2 1.2c1-.9 2.2-1.4 3.6-1.4Z" />
        <path d="M8.5 9.1c.5 0 .9.2 1.2.5L8.5 10.8 7.3 9.6c.3-.3.7-.5 1.2-.5Z" />
      </svg>
      <div style={{ position: 'relative', width: 52, height: 25, borderRadius: 8, border: `2.5px solid ${soft}`, boxSizing: 'border-box', padding: 2.5 }}>
        <div style={{ width: '100%', height: '100%', borderRadius: 4, background: c }} />
        <div style={{ position: 'absolute', right: -6, top: 7, width: 3, height: 8, borderRadius: 2, background: soft }} />
      </div>
    </div>
  );
};

/** Instagram's chain-link glyph: navy on the profile's link row; the link sticker's blue-to-violet on the tray tile and the sticker. */
const Chain: React.FC<{ size: number; stroke?: string; gradient?: string }> = ({ size, stroke = IG.link, gradient }) => {
  const paint = gradient ? `url(#${gradient})` : stroke;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, display: 'block' }}>
      {gradient ? (
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1aa0ff" />
            <stop offset="1" stopColor="#7b5cff" />
          </linearGradient>
        </defs>
      ) : null}
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" stroke={paint} strokeWidth={2.4} strokeLinecap="round" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke={paint} strokeWidth={2.4} strokeLinecap="round" />
    </svg>
  );
};

/** The headline: two lines rising in, the gradient full stop on the last (mk/common's Headline with the tighter stagger the budgets need). */
const Title: React.FC<{ text: string; at: number; size?: number; top?: number }> = ({ text, at, size: wanted = 118, top = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = text.split('\n');
  const longest = Math.max(...lines.map((l) => l.length));
  const size = Math.min(wanted, BOX.width / (longest * 0.54 + 0.5));
  const lh = size * 1.18;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top }}>
      {lines.map((line, i) => {
        const p = spring({ frame: frame - at - i * T_GAP, fps, config: { damping: 200, mass: 0.6, stiffness: 140 }, durationInFrames: T_DUR });
        const stop = i === lines.length - 1 && line.endsWith('.');
        return (
          <div key={i} style={{ height: lh, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', translate: `0 ${((1 - p) * lh).toFixed(1)}px`, fontSize: size, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.18, whiteSpace: 'pre', color: ms.ink }}>
              {stop ? line.slice(0, -1) : line}
              {stop ? <Dot size={size * 0.2} style={{ marginLeft: size * 0.06 }} /> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** The "Add external link" form: the URL field taking the paste, the Paste bubble, Done. */
const FormScreen: React.FC<{ f: number; fps: number; url: string }> = ({ f, fps, url }) => {
  const has = f >= PASTED;
  const land = has ? spring({ frame: f - PASTED, fps, config: springs.pop, durationInFrames: 14 }) : 0;
  const caretOn = has || Math.floor(f / 8) % 2 === 0;
  const bubble = f < BUBBLE || f > PASTE ? 0 : spring({ frame: f - BUBBLE, fps, config: springs.pop, durationInFrames: 12 });
  const pr = press(f, PASTE);
  const prDone = press(f, DONE);
  const sweep = interpolate(f, [PASTED + 1, PASTED + 16], [0, 1], clamp);
  const fieldStyle: React.CSSProperties = { position: 'absolute', left: 40, width: SW - 80, display: 'flex', alignItems: 'center', fontSize: 44, letterSpacing: '-0.005em', boxSizing: 'border-box', borderBottom: `1.5px solid ${IG.line}` };
  return (
    <div style={{ position: 'absolute', inset: 0, background: ms.white, fontFamily: SYS, color: IG.ink }}>
      <StatusIcons />
      {/* the nav bar: back, the title, Done */}
      <svg width={30} height={48} viewBox="0 0 15 24" fill="none" style={{ position: 'absolute', left: 40, top: FORM.nav + 10 }}>
        <path d="M12 2L3 12l9 10" stroke={IG.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: FORM.nav, height: 68, lineHeight: '68px', textAlign: 'center', fontSize: 36, fontWeight: 600, letterSpacing: '-0.01em' }}>Add external link</div>
      <div style={{ position: 'absolute', right: 40, top: FORM.nav, height: 68, lineHeight: '68px', fontSize: 36, fontWeight: 700, color: IG.blue, opacity: 1 - 0.45 * prDone, scale: String(1 - 0.05 * prDone) }}>Done</div>
      {/* the URL field: empty with its caret, then the pasted smart link */}
      <div style={{ ...fieldStyle, top: FORM.url.y, height: FORM.url.h, overflow: 'hidden' }}>
        {has ? null : <span style={{ position: 'absolute', left: 0, color: IG.grey }}>URL</span>}
        {has ? (
          <span style={{ position: 'relative', whiteSpace: 'nowrap', fontWeight: 500, opacity: Math.min(1, land * 2), scale: String(0.94 + 0.06 * Math.min(1, land)), transformOrigin: '0% 50%' }}>
            {url}
          </span>
        ) : null}
        {caretOn && (!has || land > 0.4) ? <span style={{ width: 4, height: 54, borderRadius: 2, background: IG.blue, marginLeft: has ? 6 : 0 }} /> : null}
        <LightSweep p={sweep} opacity={0.32} width={0.3} />
      </div>
      <div style={{ ...fieldStyle, top: FORM.title.y, height: FORM.title.h, color: IG.grey }}>Title (optional)</div>
      {/* iOS's Paste bubble over the caret */}
      {bubble > 0 ? (
        <div style={{ position: 'absolute', left: FORM.bubble.x, top: FORM.bubble.y, width: FORM.bubble.w, height: FORM.bubble.h, opacity: Math.min(1, bubble * 2), scale: String((0.8 + 0.2 * bubble) * (1 - 0.06 * pr)), transformOrigin: '20% 100%' }}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: 20, background: ms.white, boxShadow: '0 10px 30px rgba(0,0,0,0.18), 0 0 0 1px rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 600, letterSpacing: '-0.01em', color: ms.ink }}>
            Paste
          </div>
          <div style={{ position: 'absolute', left: 30, bottom: -9, width: 20, height: 20, background: ms.white, rotate: '45deg', borderRadius: 3, boxShadow: '3px 3px 6px rgba(0,0,0,0.06)' }} />
        </div>
      ) : null}
    </div>
  );
};

/** His profile, as Instagram draws it, with the link row rolling from the old URL to the smart link. */
const ProfileScreen: React.FC<{ f: number; fps: number; url: string; oldUrl: string }> = ({ f, fps, url, oldUrl }) => {
  const roll = f < ROLL ? 0 : spring({ frame: f - ROLL, fps, config: springs.settle, durationInFrames: 10 });
  const flash = interpolate(f, [ROLL, ROLL + 14], [1, 0], clamp);
  const sweep = interpolate(f, [ROLL + 2, ROLL + 20], [0, 1], clamp);
  const BW = (SW - 80 - 16 - 72) / 2;
  const btn: React.CSSProperties = { position: 'absolute', top: PROF.buttons.y, height: PROF.buttons.h, borderRadius: 16, background: IG.fill, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 600, letterSpacing: '-0.01em', whiteSpace: 'nowrap' };
  return (
    <div style={{ position: 'absolute', inset: 0, background: ms.white, fontFamily: SYS, color: IG.ink, overflow: 'hidden' }}>
      <StatusIcons />
      {/* the nav: his handle with its chevron; create and menu on the right */}
      <div style={{ position: 'absolute', left: 40, top: PROF.nav, height: 64, display: 'flex', alignItems: 'center', gap: 10, fontSize: 44, fontWeight: 700, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
        {CREATOR.handle}
        <svg width={26} height={26} viewBox="0 0 24 24" fill="none">
          <path d="M6 9l6 6 6-6" stroke={IG.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div style={{ position: 'absolute', right: 40, top: PROF.nav + 8, display: 'flex', gap: 34 }}>
        <svg width={48} height={48} viewBox="0 0 24 24" fill="none" stroke={IG.ink} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="4.5" />
          <path d="M12 8v8M8 12h8" />
        </svg>
        <svg width={48} height={48} viewBox="0 0 24 24" fill="none" stroke={IG.ink} strokeWidth={1.9} strokeLinecap="round">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </div>
      {/* the header: his avatar, the one count data.ts has, his name */}
      <Img src={staticFile(CREATOR.avatar)} style={{ position: 'absolute', left: PROF.avatar.x, top: PROF.avatar.y, width: PROF.avatar.d, height: PROF.avatar.d, borderRadius: '50%', objectFit: 'cover', display: 'block' }} />
      <div style={{ position: 'absolute', left: PROF.stat.cx - 120, top: PROF.stat.y, width: 240, textAlign: 'center' }}>
        <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.1 }}>{CREATOR.followersText}</div>
        <div style={{ marginTop: 6, fontSize: 30, lineHeight: 1.2 }}>{UI.instagram.followers}</div>
      </div>
      <div style={{ position: 'absolute', left: 40, top: PROF.name, fontSize: 40, fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.15, whiteSpace: 'nowrap' }}>{CREATOR.name}</div>
      {/* the link row: the chain, the old URL rolling up and out, the smart link rolling in; the mark's blue flashes once */}
      <div
        style={{
          position: 'absolute',
          left: 28,
          top: PROF.link - 10,
          width: SW - 56,
          height: LINK_ROW_H + 20,
          borderRadius: 16,
          background: `rgba(61,155,249,${(0.12 * flash).toFixed(3)})`,
          boxShadow: flash > 0.02 ? `0 0 0 ${(2.5 * flash).toFixed(1)}px rgba(61,155,249,${(0.55 * flash).toFixed(3)})` : undefined,
        }}
      />
      <div style={{ position: 'absolute', left: 40, top: PROF.link, height: LINK_ROW_H, width: SW - 80, display: 'flex', alignItems: 'center', gap: 12, color: IG.link, fontSize: 36, fontWeight: 700, letterSpacing: '-0.01em', overflow: 'hidden' }}>
        <Chain size={34} stroke={IG.link} />
        <div style={{ position: 'relative', height: LINK_ROW_H, flex: 1, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, height: LINK_ROW_H, lineHeight: `${LINK_ROW_H}px`, whiteSpace: 'nowrap', opacity: 1 - roll, translate: `0 ${(-roll * LINK_ROW_H).toFixed(1)}px` }}>{oldUrl}</div>
          <div style={{ position: 'absolute', left: 0, top: 0, height: LINK_ROW_H, lineHeight: `${LINK_ROW_H}px`, whiteSpace: 'nowrap', opacity: roll, translate: `0 ${((1 - roll) * LINK_ROW_H).toFixed(1)}px` }}>{url}</div>
        </div>
        <LightSweep p={sweep} opacity={0.4} width={0.3} />
      </div>
      {/* Edit profile, Share profile, the add-people square */}
      <div style={{ ...btn, left: 40, width: BW }}>{UI.instagram.editProfile}</div>
      <div style={{ ...btn, left: 40 + BW + 8, width: BW }}>Share profile</div>
      <div style={{ ...btn, left: 40 + 2 * (BW + 8), width: 72 }}>
        <svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke={IG.ink} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9.5" cy="8" r="3.6" />
          <path d="M2.8 19.5c.6-3.4 3.3-5.4 6.7-5.4s6.1 2 6.7 5.4M18.5 7.5v6M15.5 10.5h6" />
        </svg>
      </div>
      {/* the tabs: grid (active), reels, tagged */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: PROF.tabs, height: 68, borderBottom: `1.5px solid ${IG.line}` }}>
        {[0, 1, 2].map((k) => {
          const cx = (SW / 6) * (2 * k + 1);
          return (
            <div key={k} style={{ position: 'absolute', left: cx - 22, top: 12, width: 44, height: 44, opacity: k === 0 ? 1 : 0.38 }}>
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
        })}
        <div style={{ position: 'absolute', left: SW / 6 - 60, bottom: -1.5, width: 120, height: 3, background: IG.ink }} />
      </div>
      {/* his posts, in Instagram's portrait tiles */}
      {CREATOR.grid.map((src, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        return (
          <Img
            key={src}
            src={staticFile(src)}
            style={{ position: 'absolute', left: col * (TILE_W + PROF.gap), top: PROF.grid + row * (TILE_H + PROF.gap), width: TILE_W, height: TILE_H, objectFit: 'cover', display: 'block' }}
          />
        );
      })}
    </div>
  );
};

/** A sticker-tray tile: white, its icon and its label in caps, as Instagram's tray draws them. */
const Tile: React.FC<{ label: string; icon?: 'pin' | 'chain' | 'note'; x: number; y: number; pr?: number; uid: string }> = ({ label, icon, x, y, pr = 0, uid }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: STORY.tile.w,
      height: STORY.tile.h,
      borderRadius: 24,
      background: ms.white,
      boxShadow: '0 4px 16px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.04)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      scale: String(1 - 0.07 * pr),
      fontSize: 30,
      fontWeight: 800,
      letterSpacing: '0.02em',
      color: IG.ink,
    }}
  >
    {icon === 'pin' ? (
      <svg width={44} height={44} viewBox="0 0 24 24" fill={IG.red}>
        <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2Z" />
      </svg>
    ) : icon === 'chain' ? (
      <Chain size={46} gradient={`al-place-chain-${uid}`} />
    ) : icon === 'note' ? (
      <svg width={44} height={44} viewBox="0 0 24 24" fill={IG.ink}>
        <path d="M9 3v12.1A3.5 3.5 0 1 0 11 18V7.6l8-2V12a3.5 3.5 0 1 0 2 3V3L9 5.5V3Z" />
      </svg>
    ) : null}
    <span>{label}</span>
  </div>
);

/** Instagram's link sticker, the white style: the chain and the link in caps, the way the sticker sets it. */
const LinkSticker: React.FC<{ url: string }> = ({ url }) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 16,
      padding: '18px 26px',
      borderRadius: 22,
      background: ms.white,
      boxShadow: '0 8px 24px rgba(0,0,0,0.32), 0 0 0 1px rgba(0,0,0,0.05)',
      fontFamily: SYS,
      fontSize: 42,
      fontWeight: 700,
      letterSpacing: '0.01em',
      color: IG.ink,
      whiteSpace: 'nowrap',
      textTransform: 'uppercase',
    }}
  >
    <Chain size={46} gradient="al-place-chain-sticker" />
    {url}
  </div>
);

/** The story composer: his post as the story, Instagram's tools, the sticker tray rising and dropping, the link sticker landing and being placed. */
const StoryScreen: React.FC<{ f: number; fps: number; url: string; story: string }> = ({ f, fps, url, story }) => {
  const rise = f < TRAY_IN ? 0 : spring({ frame: f - TRAY_IN, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 10 });
  const drop = f < TRAY_OUT ? 0 : interpolate(f, [TRAY_OUT, TRAY_OUT + 6], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const up = f < TRAY_OUT ? rise : 1 - drop;
  const trayY = STORY.trayTop + (SH - STORY.trayTop) * (1 - up);
  const pr = press(f, LINK_TAP);
  const pop = f < STICKER ? 0 : spring({ frame: f - STICKER, fps, config: springs.pop, durationInFrames: 12 });
  const held = keys(f, [[GRAB - 1, 0], [GRAB + 2, 1], [RELEASE, 1], [RELEASE + 5, 0]]);
  const settle = f < RELEASE ? 0 : spring({ frame: f - RELEASE, fps, config: springs.pop, durationInFrames: 12 });
  const st = stickerAt(f);
  const ring = interpolate(f, [STICKER, STICKER + 16], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const sweep = interpolate(f, [RELEASE + 3, RELEASE + 17], [0, 1], clamp);
  const tilt = -4 * Math.sin(Math.PI * dragP(f)) + (f >= RELEASE ? 2 * (1 - settle) : 0);
  const tool: React.CSSProperties = { position: 'absolute', right: 34, width: 64, height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', filter: 'drop-shadow(0 1px 4px rgba(0,0,0,0.55))' };
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#000', fontFamily: SYS, color: '#fff', overflow: 'hidden' }}>
      <Img src={staticFile(story)} style={{ position: 'absolute', left: 0, top: STORY.photoTop, width: SW, height: STORY.photoH, objectFit: 'cover', display: 'block' }} />
      {/* the story dims under the tray */}
      <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: 0.4 * up, pointerEvents: 'none' }} />
      <StatusIcons light />
      {/* close, and the tools down the right: text, stickers, effects, music, more */}
      <svg width={52} height={52} viewBox="0 0 24 24" fill="none" style={{ position: 'absolute', left: 36, top: 128, filter: 'drop-shadow(0 1px 4px rgba(0,0,0,0.55))' }}>
        <path d="M5 5l14 14M19 5L5 19" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" />
      </svg>
      <div style={{ ...tool, top: 122, fontSize: 40, fontWeight: 700, letterSpacing: '-0.02em' }}>Aa</div>
      <div style={{ ...tool, top: 222 }}>
        <svg width={56} height={56} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 12.5V7a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h5.5" />
          <path d="M20 12.5c-4.5 0-7.5 3-7.5 7.5" />
          <path d="M8.6 9.2h.01M15.4 9.2h.01" strokeWidth={2.8} />
          <path d="M8.5 13.2c1 1.5 2.1 2.2 3.5 2.2" />
        </svg>
      </div>
      <div style={{ ...tool, top: 322 }}>
        <svg width={56} height={56} viewBox="0 0 24 24" fill="#fff">
          <path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6-5.6-1.9 5.6-1.9L12 2.5ZM19.5 15l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9.9-2.6Z" />
        </svg>
      </div>
      <div style={{ ...tool, top: 422 }}>
        <svg width={52} height={52} viewBox="0 0 24 24" fill="#fff">
          <path d="M9 3v12.1A3.5 3.5 0 1 0 11 18V7.6l8-2V12a3.5 3.5 0 1 0 2 3V3L9 5.5V3Z" />
        </svg>
      </div>
      <div style={{ ...tool, top: 522 }}>
        <svg width={52} height={52} viewBox="0 0 24 24" fill="#fff">
          <circle cx="5" cy="12" r="2.2" />
          <circle cx="12" cy="12" r="2.2" />
          <circle cx="19" cy="12" r="2.2" />
        </svg>
      </div>
      {/* the sticker tray: a sheet with its search field and the tiles */}
      {up > 0 ? (
        <div style={{ position: 'absolute', left: 0, top: trayY, width: SW, height: SH - STORY.trayTop + 200, borderRadius: '40px 40px 0 0', background: '#fafafa', boxShadow: '0 -12px 40px rgba(0,0,0,0.35)', color: IG.ink }}>
          <div style={{ position: 'absolute', left: SW / 2 - 40, top: 18, width: 80, height: 8, borderRadius: 4, background: '#c7c7cc' }} />
          <div style={{ position: 'absolute', left: 40, top: 48, width: SW - 80, height: 72, borderRadius: 20, background: IG.fill, display: 'flex', alignItems: 'center', gap: 14, padding: '0 22px', boxSizing: 'border-box', fontSize: 34, color: IG.grey }}>
            <svg width={32} height={32} viewBox="0 0 24 24" fill="none">
              <circle cx="10.5" cy="10.5" r="6.5" stroke={IG.grey} strokeWidth={2.4} />
              <path d="M15.5 15.5L20.5 20.5" stroke={IG.grey} strokeWidth={2.4} strokeLinecap="round" />
            </svg>
            Search
          </div>
          {TILES.map((row, r) =>
            row.map((t, c) => {
              const at = tileAt(c, r);
              return <Tile key={t.label} label={t.label} icon={t.icon} x={at.x} y={at.y - STORY.trayTop} pr={t.icon === 'chain' ? pr : 0} uid={`${r}${c}`} />;
            }),
          )}
        </div>
      ) : null}
      {/* the link sticker: pops in at the centre, is dragged up, settles; the ring on its landing, one sweep once placed */}
      {pop > 0 ? (
        <div style={{ position: 'absolute', left: st.x, top: st.y, width: 0, height: 0 }}>
          {ring > 0 && ring < 1 ? (
            <div style={{ position: 'absolute', left: -335, top: -66, width: 670, height: 132, borderRadius: 36, border: `4px solid rgba(255,255,255,${(0.85 * (1 - ring)).toFixed(3)})`, scale: String(1 + 0.14 * ring), opacity: 1 - ring }} />
          ) : null}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              translate: '-50% -50%',
              scale: String(Math.max(0.001, pop) * (1 + 0.06 * held)),
              rotate: `${tilt.toFixed(2)}deg`,
              transformOrigin: '50% 50%',
              opacity: Math.min(1, pop * 2),
            }}
          >
            <div style={{ position: 'relative', borderRadius: 22, overflow: 'hidden' }}>
              <LinkSticker url={url} />
              <LightSweep p={sweep} color="86,204,242" opacity={0.42} width={0.35} />
            </div>
          </div>
        </div>
      ) : null}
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
          <LightSweep p={gloss} color="255,255,255" opacity={0.4} width={0.35} />
        </div>
      </div>
    </div>
  </div>
);

/** The phone and the finger under the camera. Reads the frame itself so the Stage's motion blur sees the moves. */
const World: React.FC<{ url: string; oldUrl: string; story: string }> = ({ url, oldUrl, story }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cam = camAt(f);
  const inB = f >= CUT;
  // the glass catches the light as the camera pulls back, and once more on the cut into the story (a fresh screen arriving)
  const gloss = inB ? interpolate(f, [CUT + 2, CUT + 18], [0, 1], clamp) : interpolate(f, [PULL + 2, WIDE + 6], [0, 1], clamp);
  // Done: the form pops off to the right, the profile comes in from under it
  const popP = interpolate(f, [DONE + 1, DONE + 11], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const fg = inB ? fingerB(f) : fingerA(f);
  return (
    <div style={{ position: 'absolute', inset: 0, perspective: 2200, perspectiveOrigin: `${CX}px ${BOX.height / 2}px` }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformStyle: 'preserve-3d', transformOrigin: '0 0', transform: camTransform(cam) }}>
        <Phone gloss={gloss}>
          {inB ? (
            <StoryScreen f={f} fps={fps} url={url} story={story} />
          ) : (
            <>
              <div style={{ position: 'absolute', inset: 0, translate: `${(-0.28 * SW * (1 - popP)).toFixed(1)}px 0` }}>
                <ProfileScreen f={f} fps={fps} url={url} oldUrl={oldUrl} />
                {popP < 1 ? <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: 0.22 * (1 - popP), pointerEvents: 'none' }} /> : null}
              </div>
              {popP < 1 ? (
                <div style={{ position: 'absolute', inset: 0, translate: `${(SW * popP).toFixed(1)}px 0`, boxShadow: '-20px 0 50px rgba(0,0,0,0.18)' }}>
                  <FormScreen f={f} fps={fps} url={url} />
                </div>
              ) : null}
            </>
          )}
        </Phone>
        {fg.on ? <FingerAt x={fg.x} y={fg.y} z={fg.z} /> : null}
      </div>
    </div>
  );
};

/** The light behind the phone: a bloom in the mark's colours on the link row as it lands, then on the sticker as it lands and is placed. */
const Light: React.FC = () => {
  const f = useCurrentFrame();
  const cam = camAt(f);
  if (f < CUT) {
    const o = keys(f, [[ROLL - 1, 0], [ROLL + 6, 0.9], [ROLL + 20, 0.42], [CUT - 1, 0.36]]);
    if (o <= 0) return null;
    const p = toCanvas(P(SW / 2, PROF.link + LINK_ROW_H / 2).x, P(SW / 2, PROF.link + LINK_ROW_H / 2).y, cam);
    return <Bloom x={p.x} y={p.y} r={520 * cam.s} o={o} />;
  }
  const o = keys(f, [[STICKER - 1, 0], [STICKER + 6, 1], [RELEASE + 8, 0.5], [LEN - 1, 0.44]]);
  if (o <= 0) return null;
  const st = stickerAt(f);
  const p = toCanvas(st.x + BZ, st.y + BZ, cam);
  return <Bloom x={p.x} y={p.y} r={520 * cam.s} o={o} />;
};

/* ------------------------------------------------------------------- scene */

type PlaceProps = {
  /** The smart link that goes into the bio and the sticker. */
  url?: string;
  /** The link it replaces in the bio. */
  oldUrl?: string;
  /** One of his real post images, as the story (public/). */
  story?: string;
  headline1?: string;
  headline2?: string;
};

export const Place: React.FC<PlaceProps> = ({ url = UI.shortLink, oldUrl = VIDEO.url, story = CREATOR.grid[1], headline1 = WORDS.place1, headline2 = WORDS.place2 }) => {
  const f = useCurrentFrame();
  // motion blur only for the pull-back (5 samples) and, lighter, the drag (it multiplies render time)
  const blur = f >= PULL && f <= WIDE + 1 ? 5 : f >= GRAB + 1 && f <= RELEASE ? 3 : 0;
  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={0} volume={0.16} />
      <Sfx src={asmr.tick(2)} at={BUBBLE + 2} volume={0.22} />
      <Sfx src={asmr.tap(0)} at={PASTE} volume={0.38} />
      <Sfx src={asmr.pop(3)} at={PASTED} volume={0.32} />
      <Sfx src={asmr.key(2)} at={PASTED} volume={0.14} />
      <Sfx src={asmr.tap(1)} at={DONE} volume={0.36} />
      <Sfx src={asmr.swishLong} at={DONE} volume={0.26} />
      <Sfx src={asmr.pop(2)} at={ROLL + 1} volume={0.3} />
      <Sfx src={asmr.tick(0)} at={ROLL + 4} volume={0.24} />
      <Sfx src={asmr.swish} at={CUT} volume={0.3} />
      <Sfx src={asmr.swishSoft} at={TRAY_IN} volume={0.2} />
      <Sfx src={asmr.tap(2)} at={LINK_TAP} volume={0.38} />
      <Sfx src={asmr.swishSoft} at={TRAY_OUT} volume={0.18} />
      <Sfx src={asmr.pop(4)} at={STICKER + 1} volume={0.36} />
      <Sfx src={asmr.tap(3)} at={GRAB} volume={0.2} />
      <Sfx src={asmr.tick(1)} at={RELEASE} volume={0.26} />
    </>
  );
  return (
    <Stage drift={false} blur={blur} back={<Light />} sfx={sfx}>
      <World url={url} oldUrl={oldUrl} story={story} />
      {f < CUT ? <Title text={splitTwo(headline1)} at={0} /> : <Title text={splitTwo(headline2)} at={CUT} />}
    </Stage>
  );
};
