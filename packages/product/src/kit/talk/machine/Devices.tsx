import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { ms } from '../../../theme';
import { PANEL, Panel, clamp } from '../Panel';
import { LightSweep, keys } from '../mk/common';
import { IdeaCard } from './common';
import { creator } from './data';

/**
 * devices: "Available both on your phone and on your desktop," (split, 114 frames, 3.8 s).
 *
 * The machine's output reaches his hands. A product shot in light 3D, one camera, two devices:
 *   "Available"  an iPhone swinging in, the Mysocial app's Ideas board on its screen; his idea card (the one
 *                `save` stored) hovers in front of the glass near the lens, a laptop soft behind it.
 *   "both"       the laptop's screen brightens at the edge of frame (the second device, out of focus).
 *   "phone"      the card drops onto the board as the camera pushes in with it, and locks into the first slot
 *                (press, its edge lights, a sweep): close enough that the hook reads at about 50 px on the canvas.
 *   "and on"     the camera pulls back: both devices, the laptop beside the phone, their screens facing the middle
 *                (a passing beat). The phone's card lights and a comet of light leaves it along a rail that arcs
 *                over to the laptop; the camera rides along it, over the arc and down onto the laptop's screen.
 *   "desktop,"   the light lands in the web app's Ideas board and the same card scans in there (lit edge, sweep),
 *                close and nearly face on: the address bar, "Ideas", and his card with its hook at about 50 px on
 *                the canvas, as on the phone. It holds there to the cut.
 *
 * Drawn the way the products draw it (read, not imported):
 * - Phone: services/connect-mobile/src/screens/IdeasScreen (IdeasScreen + styles: the in-body "Ideas"
 *   title at 28 pt bold with the help button in its row, the list's top inset; IdeasFilters: the Inbox /
 *   Planned / Posted glass pills, always listed; IdeaCreateFab: the 56 pt primary glass +), features/ideas
 *   idea-status.ts (lane glyphs), app/(tabs)/_layout.tsx + config/app.ts (tab order, labels, the Phosphor
 *   tab glyphs, his photo on Profile), components/FloatingTabBar (the capsule and its lens), theme/colors.ts
 *   (light) and spacing/typography (2 px per point). Labels from locales/en.ts.
 * - Laptop: services/connect-web/app/pages/DashboardPage/components/IdeasPanel/components/IdeaList (the
 *   toolbar: "Ideas" 40 px bold, "How it works", "New Idea"; its paddings), Sidebar.jsx + Sidebar.styles.js
 *   (rail width, rows, labels, order and Phosphor icons, "Creator tools", AI connections, Invite friends,
 *   his avatar and name), the wordmark (packages/assets/brand/logo-wordmark-black.png, copied to
 *   public/talk/machine/devices/), theme/index.js colours. The web app lives at app.mysocial.io.
 *
 * ILLUSTRATIVE / staged (Truth):
 * - The sync is staged: the card lands on the phone, then a light travels to the laptop and the card scans
 *   in. In the products both apps simply load the same library; the rail and comet are the film's machine
 *   motif, not UI. Until it lands, each board shows an empty first slot.
 * - His card is the film's IdeaCard (common.tsx: his real next idea, data.ts IDEA, shown as saved), not the
 *   apps' own card component, and it is drawn wider than a board column (both columns on the phone, about
 *   a column and a half on the web) so it reads. The boards hold only it: his other ideas are not in data.ts.
 * - Left out because they depend on data we don't have: the web header's "N saved ideas" and analysis
 *   allowance line, the first-week checklist, the phone's next-step strip; the web board shows no filter
 *   chips (it hides them while a single lane is in use).
 * - Lane glyphs (FontAwesome in the app), the help glyph and the browser and device chrome are simplified
 *   redraws: a generic iPhone (9:41, full bars) and a generic laptop and browser window (no Apple or browser
 *   branding). The phone floating beside the laptop is a product shot, not a claim.
 */

/* ------------------------------------------------------------------ geometry */

const W = PANEL.width; // 940
const H = PANEL.height; // 670
const PERSP = 2200;

/** The phone, in its own px (an iPhone's 393 × 852 pt at about 2×), and its size in the world. */
const PW = 820;
const PH = 1776;
const BZ = 18;
const PR = 132;
const SW = PW - 2 * BZ; // 784
const SH = PH - 2 * BZ; // 1740
const SR = PR - BZ;
const PS = 0.62;
const PHONE_AT = { x: -950, y: -570, z: 600 };
/** The phone's turn: nearly square to the camera while its card is read, then toward the laptop for the two-shot. */
const PHONE_RY_READ = 8;
const PHONE_RY = 18;

/** The phone's Ideas board (screen px): list top = safe area 59 pt + compact bar 44 / 2 + header padding 8 pt. */
const PAD = 40; // 20 pt screen margin
const TITLE_Y = 178;
const PILLS_Y = 266;
const PILL_H = 72;
/** First board slot: the header stack ends at 386 (filters 266 + 72 + 32 margin + 16 padding). */
const SLOT = { x: PAD, y: 386, w: SW - 2 * PAD }; // 704 wide
/** IdeaCard's height at width w: the hook (data.ts IDEA, 86 characters) sets in three lines at any width (measured on a
 * still, 2026-10-12): 329 per 800 + the border. */
const cardH = (w: number) => Math.round((329 * w) / 800) + 2;
const SLOT_H = cardH(SLOT.w);
const TABBAR = { x: 24, w: SW - 48, h: 124, y: SH - 46 - 124 };
const FAB = { size: 112, x: SW - 40 - 112, y: SH - 188 - 112 };

/** The laptop, in its own px (a 13-inch at about 5 px a millimetre), and its size in the world. */
const LW = 1520; // lid
const LH = 990;
const DW = 1560; // deck
const DD = 1060;
const TH = 34; // deck thickness
const LS = 1.3;
const LAPTOP_AT = { x: 420, y: 0, z: -480 };
const LAPTOP_RY = -20;
const LID_TILT = 18;
/** The glass inside the lid's aluminium rim, and the page in it: laid out 1440 px wide, a browser toolbar on top. */
const SCR = { x: 30, y: 34, w: LW - 60, h: LH - 34 - 46 }; // 1460 × 910
const ZOOM = SCR.w / 1440;
const BAR = 52;
const PAGE_H = Math.round(SCR.h / ZOOM - BAR);
const SIDEBAR = 240;
/** The web board's first card: Scroll's 32 px side padding; Tools 32 top + the 44 px toolbar row + 20 bottom. */
const WEB_CARD = { x: SIDEBAR + 32, y: 32 + 44 + 20, w: 560 };
const WEB_CARD_H = cardH(WEB_CARD.w);
/** The floor the laptop stands on (world y): the deck's underside. */
const GROUND = TH * LS + 1;

/* ------------------------------------------------------------------ 3D: the same matrices drive CSS and the projected rail */

type M4 = number[];
type V3 = [number, number, number];
const mul = (...ms: M4[]): M4 =>
  ms.reduce((a, b) => {
    const r = new Array<number>(16).fill(0);
    for (let c = 0; c < 4; c++) for (let q = 0; q < 4; q++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + q] * b[c * 4 + k];
      r[c * 4 + q] = s;
    }
    return r;
  });
const T = (x = 0, y = 0, z = 0): M4 => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const S = (s: number): M4 => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1];
const rad = (d: number) => (d * Math.PI) / 180;
const RX = (d: number): M4 => {
  const c = Math.cos(rad(d));
  const s = Math.sin(rad(d));
  return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
};
const RY = (d: number): M4 => {
  const c = Math.cos(rad(d));
  const s = Math.sin(rad(d));
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
};
const RZ = (d: number): M4 => {
  const c = Math.cos(rad(d));
  const s = Math.sin(rad(d));
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
};
const css = (m: M4) => `matrix3d(${m.map((v) => (Math.abs(v) < 1e-9 ? 0 : +v.toFixed(6))).join(',')})`;
const apply = (m: M4, p: V3): V3 => [
  m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
  m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
  m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
];
/** Panel px of a point already in camera space, through the container's perspective (origin at the panel centre). */
const project = (p: V3): [number, number] => {
  const k = PERSP / (PERSP - p[2]);
  return [W / 2 + (p[0] - W / 2) * k, H / 2 + (p[1] - H / 2) * k];
};
/** A plane: its own px box, placed by a matrix relative to the world. */
const Plane: React.FC<{ m: M4; w: number; h: number; blur?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ m, w, h, blur = 0, style, children }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, transformOrigin: '0 0', transform: css(m), filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined, ...style }}>{children}</div>
);
/** A horizontal plane on the floor centred at world (cx, cz). */
const floorAt = (cx: number, cz: number, w: number, d: number) => mul(T(cx, GROUND, cz), RX(90), T(-w / 2, -d / 2, 0));

/** The camera: a focus point (world) brought to the panel centre at scale s, with a tilt. */
type Cam = { s: number; rx: number; ry: number; fx: number; fy: number; fz: number };
const camMatrix = (c: Cam) => mul(T(W / 2, H / 2, 0), S(c.s), RX(c.rx), RY(c.ry), T(-c.fx, -c.fy, -c.fz));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpCam = (a: Cam, b: Cam, t: number): Cam => ({
  s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), t)),
  rx: lerp(a.rx, b.rx, t),
  ry: lerp(a.ry, b.ry, t),
  fx: lerp(a.fx, b.fx, t),
  fy: lerp(a.fy, b.fy, t),
  fz: lerp(a.fz, b.fz, t),
});
/**
 * The phone whole (its top edge, the board, the card hovering), then close on the board so the hook reads at about
 * 50 px on the canvas (Mustafa on cut 1: at least 48). The two-shot and the laptop's screen follow below.
 */
const MID: Cam = { s: 1.22, rx: -4, ry: 2, fx: -950, fy: -854, fz: 600 };
const CLOSE: Cam = { s: 1.85, rx: -3, ry: -2, fx: -950, fy: -842, fz: 600 };
/** Both devices: a passing beat on the way from the phone to the laptop. */
const TWO: Cam = { s: 0.29, rx: -10, ry: 0, fx: 40, fy: -480, fz: 0 };

/* The laptop stands still, so its parts' matrices are fixed. */
const LAPTOP = mul(T(LAPTOP_AT.x, LAPTOP_AT.y, LAPTOP_AT.z), RY(LAPTOP_RY), S(LS));
const LID = mul(LAPTOP, T(-LW / 2, 0, 0), RX(LID_TILT), T(0, -LH, 0));
const DECK = mul(LAPTOP, T(-DW / 2, 0, 0), RX(90));
const DECK_FRONT = mul(LAPTOP, T(-DW / 2, 0, DD));
const DECK_SIDE = mul(LAPTOP, T(DW / 2, 0, DD), RY(90));
/** A point on the web page (page px, y from under the browser toolbar), in the lid's px. */
const onPage = (x: number, y: number, z = 0): V3 => [SCR.x + x * ZOOM, SCR.y + (BAR + y) * ZOOM, z];
/**
 * Close on the laptop's screen, turned nearly face on (the lid leans back 18° and the laptop turns 20°): the address
 * bar on top, the board's "Ideas" at about 55 px, his card across the panel with its hook at about 50 px (Mustafa on
 * cut 1: at least 48). Mirrors the phone's close-up.
 */
const SCREEN_AT = apply(LID, onPage(WEB_CARD.x + WEB_CARD.w / 2, 160));
const SCREEN: Cam = { s: 1.07, rx: -15, ry: 15, fx: SCREEN_AT[0], fy: SCREEN_AT[1], fz: SCREEN_AT[2] };
/** How far the camera rises (world px) riding over the rail's arc between the two devices. */
const RIDE_LIFT = 260;

/* ------------------------------------------------------------------ timing */

const useTimes = (at: GraphicProps['at'], frames: number) => {
  const tBoth = at('both on');
  const tPhone = at('phone');
  const tDesk = at('desktop');
  const tAnd = at('and on your desktop');
  const tDrop = tPhone - 13; // the card starts to fall onto the phone
  const tPull0 = tPhone + 6; // the camera pulls back once the card has locked
  const tTwo = Math.max(tPull0 + 10, tAnd + 3); // both devices: a passing beat
  const tRail0 = tPhone + 10; // the light leaves the phone's card during the pull-back
  const tArrive = tDesk - 2; // and lands on the web board
  const tScreen = tDesk - 2; // the camera, riding along the rail, settles close on the laptop's screen
  return { tBoth, tPhone, tDesk, tDrop, tPull0, tTwo, tRail0, tArrive, tScreen, end: frames };
};
type Times = ReturnType<typeof useTimes>;

/* ------------------------------------------------------------------ glyphs */

/** Phosphor (256 box): the web sidebar's artwork, which the mobile tab bar rasterizes. */
const PI = {
  houseBack: 'M216,120v96H152V152H104v64H40V120a8,8,0,0,1,2.34-5.66l80-80a8,8,0,0,1,11.32,0l80,80A8,8,0,0,1,216,120Z',
  house: 'M219.31,108.68l-80-80a16,16,0,0,0-22.62,0l-80,80A15.87,15.87,0,0,0,32,120v96a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V160h32v56a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V120A15.87,15.87,0,0,0,219.31,108.68ZM208,208H160V152a8,8,0,0,0-8-8H104a8,8,0,0,0-8,8v56H48V120l80-80,80,80Z',
  brainBack: 'M240,124a48,48,0,0,1-32,45.27h0V176a40,40,0,0,1-80,0,40,40,0,0,1-80,0v-6.73h0a48,48,0,0,1,0-90.54V72a40,40,0,0,1,80,0,40,40,0,0,1,80,0v6.73A48,48,0,0,1,240,124Z',
  brain: 'M248,124a56.11,56.11,0,0,0-32-50.61V72a48,48,0,0,0-88-26.49A48,48,0,0,0,40,72v1.39a56,56,0,0,0,0,101.2V176a48,48,0,0,0,88,26.49A48,48,0,0,0,216,176v-1.41A56.09,56.09,0,0,0,248,124ZM88,208a32,32,0,0,1-31.81-28.56A55.87,55.87,0,0,0,64,180h8a8,8,0,0,0,0-16H64A40,40,0,0,1,50.67,86.27,8,8,0,0,0,56,78.73V72a32,32,0,0,1,64,0v68.26A47.8,47.8,0,0,0,88,128a8,8,0,0,0,0,16,32,32,0,0,1,0,64Zm104-44h-8a8,8,0,0,0,0,16h8a55.87,55.87,0,0,0,7.81-.56A32,32,0,1,1,168,144a8,8,0,0,0,0-16,47.8,47.8,0,0,0-32,12.26V72a32,32,0,0,1,64,0v6.73a8,8,0,0,0,5.33,7.54A40,40,0,0,1,192,164Zm16-52a8,8,0,0,1-8,8h-4a36,36,0,0,1-36-36V80a8,8,0,0,1,16,0v4a20,20,0,0,0,20,20h4A8,8,0,0,1,208,112ZM60,120H56a8,8,0,0,1,0-16h4A20,20,0,0,0,80,84V80a8,8,0,0,1,16,0v4A36,36,0,0,1,60,120Z',
  bookmarkFill: 'M184,32H72A16,16,0,0,0,56,48V224a8,8,0,0,0,12.24,6.78L128,193.43l59.77,37.35A8,8,0,0,0,200,224V48A16,16,0,0,0,184,32Z',
  fireBack: 'M208,144a80,80,0,0,1-160,0c0-30.57,14.42-58.26,31-80l33,32,26.27-72C159.86,41.92,208,88.15,208,144Z',
  fire: 'M183.89,153.34a57.6,57.6,0,0,1-46.56,46.55A8.75,8.75,0,0,1,136,200a8,8,0,0,1-1.32-15.89c16.57-2.79,30.63-16.85,33.44-33.45a8,8,0,0,1,15.78,2.68ZM216,144a88,88,0,0,1-176,0c0-27.92,11-56.47,32.66-84.85a8,8,0,0,1,11.93-.89l24.12,23.41,22-60.41a8,8,0,0,1,12.63-3.41C165.21,36,216,84.55,216,144Zm-16,0c0-46.09-35.79-85.92-58.21-106.33L119.52,98.74a8,8,0,0,1-13.09,3L80.06,76.16C64.09,99.21,56,122,56,144a72,72,0,0,0,144,0Z',
  handshakeBack: 'M200,152l-40,40L96,176,40,136,72.68,70.63,128,56l55.32,14.63L183.6,72H144L98.34,116.29a8,8,0,0,0,1.38,12.42C117.23,139.9,141,139.13,160,120Z',
  handshake: 'M254.3,107.91,228.78,56.85a16,16,0,0,0-21.47-7.15L182.44,62.13,130.05,48.27a8.14,8.14,0,0,0-4.1,0L73.56,62.13,48.69,49.7a16,16,0,0,0-21.47,7.15L1.7,107.9a16,16,0,0,0,7.15,21.47l27,13.51,55.49,39.63a8.06,8.06,0,0,0,2.71,1.25l64,16a8,8,0,0,0,7.6-2.1l55.07-55.08,26.42-13.21a16,16,0,0,0,7.15-21.46Zm-54.89,33.37L165,113.72a8,8,0,0,0-10.68.61C136.51,132.27,116.66,130,104,122L147.24,80h31.81l27.21,54.41ZM41.53,64,62,74.22,36.43,125.27,16,115.06Zm116,119.13L99.42,168.61l-49.2-35.14,28-56L128,64.28l9.8,2.59-45,43.68-.08.09a16,16,0,0,0,2.72,24.81c20.56,13.13,45.37,11,64.91-5L188,152.66Zm62-57.87-25.52-51L214.47,64,240,115.06Zm-87.75,92.67a8,8,0,0,1-7.75,6.06,8.13,8.13,0,0,1-1.95-.24L80.41,213.33a7.89,7.89,0,0,1-2.71-1.25L51.35,193.26a8,8,0,0,1,9.3-13l25.11,17.94L126,208.24A8,8,0,0,1,131.82,217.94Z',
  paletteBack: 'M224,127.17a96.48,96.48,0,0,1-2.39,22.18A24,24,0,0,1,198.21,168H152a24,24,0,0,0-24,24,24,24,0,0,1-32,22.61C58.73,201.44,32,169.81,32,128a96,96,0,0,1,95-96C179.84,31.47,223.55,74.35,224,127.17Z',
  palette: 'M200.77,53.89A103.27,103.27,0,0,0,128,24h-1.07A104,104,0,0,0,24,128c0,43,26.58,79.06,69.36,94.17A32,32,0,0,0,136,192a16,16,0,0,1,16-16h46.21a31.81,31.81,0,0,0,31.2-24.88,104.43,104.43,0,0,0,2.59-24A103.28,103.28,0,0,0,200.77,53.89Zm13,93.71A15.89,15.89,0,0,1,198.21,160H152a32,32,0,0,0-32,32,16,16,0,0,1-21.31,15.07C62.49,194.3,40,164,40,128a88,88,0,0,1,87.09-88h.9a88.35,88.35,0,0,1,88,87.25A88.86,88.86,0,0,1,213.81,147.6ZM140,76a12,12,0,1,1-12-12A12,12,0,0,1,140,76ZM96,100A12,12,0,1,1,84,88,12,12,0,0,1,96,100Zm0,56a12,12,0,1,1-12-12A12,12,0,0,1,96,156Zm88-56a12,12,0,1,1-12-12A12,12,0,0,1,184,100Z',
  layoutBack: 'M104,104V208H40a8,8,0,0,1-8-8V104Z',
  layout: 'M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40Zm0,16V96H40V56ZM40,112H96v88H40Zm176,88H112V112H216v88Z',
  linkBack: 'M209.94,113.94l-96,96a48,48,0,0,1-67.88-67.88l96-96a48,48,0,0,1,67.88,67.88Z',
  link: 'M165.66,90.34a8,8,0,0,1,0,11.32l-64,64a8,8,0,0,1-11.32-11.32l64-64A8,8,0,0,1,165.66,90.34ZM215.6,40.4a56,56,0,0,0-79.2,0L106.34,70.45a8,8,0,0,0,11.32,11.32l30.06-30a40,40,0,0,1,56.57,56.56l-30.07,30.06a8,8,0,0,0,11.31,11.32L215.6,119.6a56,56,0,0,0,0-79.2ZM138.34,174.22l-30.06,30.06a40,40,0,1,1-56.56-56.57l30.05-30.05a8,8,0,0,0-11.32-11.32L40.4,136.4a56,56,0,0,0,79.2,79.2l30.06-30.07a8,8,0,0,0-11.32-11.31Z',
  giftBack: 'M208,128v72a8,8,0,0,1-8,8H56a8,8,0,0,1-8-8V128Z',
  gift: 'M216,72H180.92c.39-.33.79-.65,1.17-1A29.53,29.53,0,0,0,192,49.57,32.62,32.62,0,0,0,158.44,16,29.53,29.53,0,0,0,137,25.91a54.94,54.94,0,0,0-9,14.48,54.94,54.94,0,0,0-9-14.48A29.53,29.53,0,0,0,97.56,16,32.62,32.62,0,0,0,64,49.57,29.53,29.53,0,0,0,73.91,71c.38.33.78.65,1.17,1H40A16,16,0,0,0,24,88v32a16,16,0,0,0,16,16v64a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V136a16,16,0,0,0,16-16V88A16,16,0,0,0,216,72ZM149,36.51a13.69,13.69,0,0,1,10-4.5h.49A16.62,16.62,0,0,1,176,49.08a13.69,13.69,0,0,1-4.5,10c-9.49,8.4-25.24,11.36-35,12.4C137.7,60.89,141,45.5,149,36.51Zm-64.09.36A16.63,16.63,0,0,1,96.59,32h.49a13.69,13.69,0,0,1,10,4.5c8.39,9.48,11.35,25.2,12.39,34.92-9.72-1-25.44-4-34.92-12.39a13.69,13.69,0,0,1-4.5-10A16.6,16.6,0,0,1,84.87,36.87ZM40,88h80v32H40Zm16,48h64v64H56Zm144,64H136V136h64Zm16-80H136V88h80v32Z',
  lineSegments: 'M238.64,33.36a32,32,0,0,0-45.26,0h0a32,32,0,0,0,0,45.26c.29.29.6.57.9.85l-26.63,49.46a32.19,32.19,0,0,0-23.9,3.5l-20.18-20.18a32,32,0,0,0-50.2-38.89h0a32,32,0,0,0,0,45.26c.29.29.59.57.89.85L47.63,168.94a32,32,0,0,0-30.27,8.44h0a32,32,0,1,0,45.26,0c-.29-.29-.6-.57-.9-.85l26.63-49.46A32.4,32.4,0,0,0,96,128a32,32,0,0,0,16.25-4.41l20.18,20.18a32,32,0,1,0,50.2-6.38c-.29-.29-.59-.57-.89-.85l26.63-49.46A32.33,32.33,0,0,0,216,88a32,32,0,0,0,22.63-54.62ZM51.3,211.33a16,16,0,0,1-22.63-22.64h0A16,16,0,1,1,51.3,211.33Zm33.38-104a16,16,0,0,1,0-22.63h0a16,16,0,1,1,0,22.63Zm86.64,64a16,16,0,0,1-22.63-22.63h0a16,16,0,0,1,22.63,22.63Zm56-104A16,16,0,1,1,204.7,44.67h0a16,16,0,0,1,22.63,22.64Z',
  flame: 'M173.79,51.48a221.25,221.25,0,0,0-41.67-34.34,8,8,0,0,0-8.24,0A221.25,221.25,0,0,0,82.21,51.48C54.59,80.48,40,112.47,40,144a88,88,0,0,0,176,0C216,112.47,201.41,80.48,173.79,51.48ZM96,184c0-27.67,22.53-47.28,32-54.3,9.48,7,32,26.63,32,54.3a32,32,0,0,1-64,0Zm77.27,15.93A47.8,47.8,0,0,0,176,184c0-44-42.09-69.79-43.88-70.86a8,8,0,0,0-8.24,0C122.09,114.21,80,140,80,184a47.8,47.8,0,0,0,2.73,15.93A71.88,71.88,0,0,1,56,144c0-34.41,20.4-63.15,37.52-81.19A216.21,216.21,0,0,1,128,33.54a215.77,215.77,0,0,1,34.48,29.27C193.49,95.5,200,125,200,144A71.88,71.88,0,0,1,173.27,199.93Z',
} as const;

const Pi: React.FC<{ d: string; back?: string; size: number; color: string }> = ({ d, back, size, color }) => (
  <svg width={size} height={size} viewBox="0 0 256 256" fill={color} style={{ display: 'block', flexShrink: 0 }}>
    {back ? <path d={back} opacity={0.2} /> : null}
    <path d={d} />
  </svg>
);

/** Simplified redraws of the app's FontAwesome lane glyphs (inbox, calendar, paper-plane), 24 box. */
const LaneGlyph: React.FC<{ kind: 'inbox' | 'planned' | 'posted'; size: number; color: string }> = ({ kind, size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }}>
    {kind === 'inbox' ? (
      <>
        <path d="M3.4 13.2 5.9 5.9A2 2 0 0 1 7.8 4.6h8.4a2 2 0 0 1 1.9 1.3l2.5 7.3V18a2.2 2.2 0 0 1-2.2 2.2H5.6A2.2 2.2 0 0 1 3.4 18v-4.8Z" fill={color} />
        <path d="M5.6 12.9h3.5l1.2 2.3h3.4l1.2-2.3h3.5" fill="none" stroke="#ececf0" strokeWidth={1.6} strokeLinejoin="round" />
      </>
    ) : kind === 'planned' ? (
      <>
        <rect x={3.5} y={5} width={17} height={15.5} rx={2.6} fill={color} />
        <path d="M7.6 3v3.6M16.4 3v3.6" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
        <path d="M3.5 9.6h17" stroke="#ececf0" strokeWidth={1.5} />
      </>
    ) : (
      <path d="M21.6 2.6 2.9 10.4c-.8.3-.8 1.5.1 1.8l5 1.7 1.8 5.5c.3.8 1.3 1 1.9.4l2.8-3 4.8 3.5c.7.5 1.6.1 1.8-.7l2.7-15.9c.2-.8-.6-1.5-1.4-1.2Z" fill={color} />
    )}
  </svg>
);

/* ------------------------------------------------------------------ the phone's screen: the Mysocial app's Ideas board */

const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, 'Helvetica Neue', Arial, sans-serif";
/** connect-mobile theme/colors.ts, light. */
const M = { background: '#F2F2F7', surface: '#FFFFFF', text: '#1D1D1F', textMuted: '#5A5A60', primary: '#2772FF', glass: 'rgba(120, 120, 128, 0.16)' };

const StatusBar: React.FC = () => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 120, fontFamily: SYS, color: M.text }}>
    <div style={{ position: 'absolute', left: 96, top: 44, fontSize: 36, fontWeight: 600, letterSpacing: '-0.01em' }}>9:41</div>
    <div style={{ position: 'absolute', right: 62, top: 50, display: 'flex', alignItems: 'center', gap: 12 }}>
      <svg width={38} height={24} viewBox="0 0 19 12">
        {[0, 1, 2, 3].map((k) => (
          <rect key={k} x={k * 5} y={9 - k * 3} width={3.4} height={3 + k * 3} rx={1} fill={M.text} />
        ))}
      </svg>
      <svg width={34} height={24} viewBox="0 0 17 12" fill={M.text}>
        <path d="M8.5 2.4c2.3 0 4.4.9 6 2.4l1.2-1.2A10.2 10.2 0 0 0 8.5.7 10.2 10.2 0 0 0 1.3 3.6l1.2 1.2a8.5 8.5 0 0 1 6-2.4Z" />
        <path d="M8.5 5.8c1.4 0 2.6.5 3.6 1.4l1.2-1.2a6.8 6.8 0 0 0-4.8-2 6.8 6.8 0 0 0-4.8 2l1.2 1.2c1-.9 2.2-1.4 3.6-1.4Z" />
        <path d="M8.5 9.1c.5 0 .9.2 1.2.5L8.5 10.8 7.3 9.6c.3-.3.7-.5 1.2-.5Z" />
      </svg>
      <div style={{ position: 'relative', width: 52, height: 25, borderRadius: 8, border: '2.5px solid rgba(29,29,31,0.4)', boxSizing: 'border-box', padding: 2.5 }}>
        <div style={{ width: '100%', height: '100%', borderRadius: 4, background: M.text }} />
        <div style={{ position: 'absolute', right: -6, top: 7, width: 3, height: 8, borderRadius: 2, background: 'rgba(29,29,31,0.4)' }} />
      </div>
    </div>
  </div>
);

const TABS: Array<{ label: string; d?: string; photo?: boolean; on?: boolean }> = [
  { label: 'Channels', d: PI.lineSegments },
  { label: 'Ideas', d: PI.bookmarkFill, on: true },
  { label: 'Outliers', d: PI.flame },
  { label: 'Partnerships', d: PI.handshake },
  { label: 'Profile', photo: true },
];

/** The board before and after his card lands; `glow` (0–1) is the empty first slot waiting for it. */
const PhoneBoard: React.FC<{ glow: number }> = ({ glow }) => (
  <div style={{ position: 'absolute', inset: 0, background: M.background, fontFamily: SYS, color: M.text, overflow: 'hidden' }}>
    <StatusBar />
    <div style={{ position: 'absolute', left: PAD, right: PAD, top: TITLE_Y, height: 72, display: 'flex', alignItems: 'center' }}>
      <span style={{ flex: 1, fontSize: 56, fontWeight: 700, lineHeight: '72px' }}>Ideas</span>
      {/* IdeasHelpButton: a 34 pt glass circle with the question glyph */}
      <div style={{ width: 68, height: 68, borderRadius: 34, background: M.glass, display: 'grid', placeItems: 'center' }}>
        <svg width={30} height={30} viewBox="0 0 24 24">
          <circle cx={12} cy={12} r={10.5} fill={M.textMuted} />
          <path d="M9.4 9.3a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.2-2.6 3.9" fill="none" stroke="#ececf0" strokeWidth={2} strokeLinecap="round" />
          <circle cx={12} cy={17.3} r={1.25} fill="#ececf0" />
        </svg>
      </div>
    </div>
    {/* IdeasFilters: a glass pill per lane, always listed */}
    <div style={{ position: 'absolute', left: PAD, top: PILLS_Y, height: PILL_H, display: 'flex', gap: 16 }}>
      {(
        [
          ['inbox', 'Inbox'],
          ['planned', 'Planned'],
          ['posted', 'Posted'],
        ] as const
      ).map(([kind, label]) => (
        <div key={kind} style={{ height: PILL_H, padding: '0 24px', borderRadius: PILL_H / 2, background: M.glass, display: 'flex', alignItems: 'center', gap: 16, boxSizing: 'border-box' }}>
          <LaneGlyph kind={kind} size={24} color={M.textMuted} />
          <span style={{ fontSize: 28, fontWeight: 600, color: M.textMuted }}>{label}</span>
        </div>
      ))}
    </div>
    {/* the empty first slot, lit while his card is on its way (illustrative) */}
    {glow > 0.01 ? (
      <div style={{ position: 'absolute', left: SLOT.x - 30, top: SLOT.y - 30, width: SLOT.w + 60, height: SLOT_H + 60, borderRadius: 66, background: `radial-gradient(closest-side, rgba(61,155,249,${0.18 * glow}), rgba(61,155,249,0))` }} />
    ) : null}
    {/* IdeaCreateFab: the primary glass + */}
    <div style={{ position: 'absolute', left: FAB.x, top: FAB.y, width: FAB.size, height: FAB.size, borderRadius: FAB.size / 2, background: 'linear-gradient(180deg, #3b80ff, #2468f0)', boxShadow: '0 12px 24px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.35)', display: 'grid', placeItems: 'center' }}>
      <svg width={40} height={40} viewBox="0 0 24 24">
        <path d="M12 4.5v15M4.5 12h15" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" />
      </svg>
    </div>
    {/* the iOS 26 tab bar: a glass capsule, Ideas selected (its lens behind it), his photo on Profile */}
    <div style={{ position: 'absolute', left: TABBAR.x, top: TABBAR.y, width: TABBAR.w, height: TABBAR.h, borderRadius: TABBAR.h / 2, background: 'rgba(250,250,252,0.9)', border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 10px 28px rgba(16,24,40,0.16)', display: 'flex', alignItems: 'center', padding: '0 8px', boxSizing: 'border-box' }}>
      {TABS.map((tab) => {
        const color = tab.on ? M.primary : M.text;
        return (
          <div key={tab.label} style={{ position: 'relative', flex: 1, height: TABBAR.h - 16, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            {tab.on ? <div style={{ position: 'absolute', inset: 0, borderRadius: 60, background: 'rgba(39,114,255,0.10)' }} /> : null}
            {tab.photo ? (
              <Img src={staticFile(creator.avatar)} style={{ position: 'relative', width: 48, height: 48, borderRadius: 24, objectFit: 'cover' }} />
            ) : (
              <div style={{ position: 'relative' }}>
                <Pi d={tab.d!} size={48} color={color} />
              </div>
            )}
            <span style={{ position: 'relative', fontSize: 21, fontWeight: 600, color, whiteSpace: 'nowrap' }}>{tab.label}</span>
          </div>
        );
      })}
    </div>
  </div>
);

/* ------------------------------------------------------------------ the laptop's screen: the web app in a browser */

/** connect-web theme/index.js. */
const WEB = { ink: '#1D1D1F', textMuted: '#6E6E73', textFaint: '#86868B', primary: '#2772FF', canvas: '#FFFFFF', parchment: '#F5F5F7', hairline: '#E0E0E0', divider: '#F0F0F0' };
const WORDMARK = 'talk/machine/devices/logo-wordmark-black.png';

const NAV: Array<{ label: string; d: string; back?: string; on?: boolean }> = [
  { label: 'Home', d: PI.house, back: PI.houseBack },
  { label: 'Intelligence', d: PI.brain, back: PI.brainBack },
  { label: 'Ideas', d: PI.bookmarkFill, on: true },
  { label: 'Outliers', d: PI.fire, back: PI.fireBack },
  { label: 'Partnerships', d: PI.handshake, back: PI.handshakeBack },
  { label: 'Brand Studio', d: PI.palette, back: PI.paletteBack },
];
const CREATOR_NAV: Array<{ label: string; d: string; back: string }> = [
  { label: 'Media Kit', d: PI.layout, back: PI.layoutBack },
  { label: 'Smart Links', d: PI.link, back: PI.linkBack },
];

const NavRow: React.FC<{ label: string; lead: React.ReactNode; on?: boolean }> = ({ label, lead, on }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', fontSize: 14, letterSpacing: '-0.022em', fontWeight: on ? 600 : 400, color: on ? WEB.ink : WEB.textMuted, height: 37, boxSizing: 'border-box' }}>
    <div style={{ width: 26, display: 'flex', alignItems: 'center' }}>{lead}</div>
    <span style={{ whiteSpace: 'nowrap' }}>{label}</span>
  </div>
);

const Sidebar: React.FC = () => (
  <div style={{ position: 'relative', width: SIDEBAR, height: PAGE_H, flexShrink: 0, boxSizing: 'border-box', padding: '16px 12px', background: WEB.canvas, borderRight: `1px solid ${WEB.hairline}`, display: 'flex', flexDirection: 'column', gap: 20 }}>
    <div style={{ padding: '4px 12px' }}>
      <Img src={staticFile(WORDMARK)} style={{ height: 22, display: 'block' }} />
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {NAV.map((n) => (
        <NavRow key={n.label} label={n.label} on={n.on} lead={<Pi d={n.d} back={n.back} size={21} color={n.on ? WEB.primary : WEB.textFaint} />} />
      ))}
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div style={{ padding: '0 8px 4px 12px', minHeight: 22, display: 'flex', alignItems: 'center', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: WEB.textFaint }}>CREATOR TOOLS</div>
      {CREATOR_NAV.map((n) => (
        <NavRow key={n.label} label={n.label} lead={<Pi d={n.d} back={n.back} size={21} color={WEB.textFaint} />} />
      ))}
    </div>
    <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: `1px solid ${WEB.divider}`, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <NavRow
        label="AI connections"
        lead={
          <div style={{ position: 'relative', width: 26, height: 18 }}>
            {(['openai', 'claude'] as const).map((g, i) => (
              <div key={g} style={{ position: 'absolute', left: i * 9, top: 0, width: 17, height: 17, borderRadius: '50%', background: WEB.canvas, boxShadow: `0 0 0 1.5px ${WEB.canvas}, inset 0 0 0 1px ${WEB.hairline}`, display: 'grid', placeItems: 'center' }}>
                <BrandGlyph name={g} size={12} uid={`dv-ai-${g}`} style={{ borderRadius: '50%' }} />
              </div>
            ))}
          </div>
        }
      />
      <NavRow label="Invite friends" lead={<Pi d={PI.gift} back={PI.giftBack} size={21} color={WEB.textFaint} />} />
      <NavRow label={creator.name} lead={<Img src={staticFile(creator.avatar)} style={{ width: 26, height: 26, borderRadius: 13, objectFit: 'cover' }} />} />
    </div>
  </div>
);

/** The web Ideas board; `reveal` (0–1) scans his card in from the top, `glow` lights its empty slot first. */
const WebBoard: React.FC<{ reveal: number; glow: number; lit: number; sweep: number }> = ({ reveal, glow, lit, sweep }) => (
  <div style={{ position: 'relative', flex: 1, height: PAGE_H, background: WEB.parchment, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 32, right: 32, top: 32, height: 44, display: 'flex', alignItems: 'flex-start', gap: 12 }}>
      <span style={{ fontSize: 40, fontWeight: 700, letterSpacing: '-0.005em', lineHeight: 1, color: WEB.ink }}>Ideas</span>
      <div style={{ flex: 1 }} />
      <div style={{ height: 44, padding: '0 16px', borderRadius: 22, border: `1px solid ${WEB.hairline}`, background: WEB.canvas, color: WEB.textMuted, display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600, letterSpacing: '-0.022em', boxSizing: 'border-box' }}>
        <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={WEB.textMuted} strokeWidth={2} strokeLinecap="round">
          <circle cx={12} cy={12} r={10} />
          <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" />
          <path d="M12 17h.01" />
        </svg>
        How it works
      </div>
      <div style={{ height: 44, padding: '0 16px', borderRadius: 22, background: WEB.primary, color: '#fff', display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600, letterSpacing: '-0.022em', boxSizing: 'border-box' }}>
        <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
        New Idea
      </div>
    </div>
    {glow > 0.01 ? (
      <div style={{ position: 'absolute', left: WEB_CARD.x - SIDEBAR - 40, top: WEB_CARD.y - 40, width: WEB_CARD.w + 80, height: WEB_CARD_H + 80, background: `radial-gradient(closest-side, rgba(61,155,249,${0.22 * glow}), rgba(61,155,249,0))` }} />
    ) : null}
    {reveal > 0 ? (
      <div style={{ position: 'absolute', left: WEB_CARD.x - SIDEBAR, top: WEB_CARD.y, width: WEB_CARD.w }}>
        <div style={{ clipPath: `inset(0 0 ${((1 - reveal) * 100).toFixed(2)}% 0 round 21px)` }}>
          <IdeaCard width={WEB_CARD.w} saved={1} />
        </div>
        {/* its lit edge as the light arrives, the scan line at the reveal's front, a sweep across it */}
        <div style={{ position: 'absolute', inset: 0, borderRadius: 21, padding: 3, background: 'linear-gradient(135deg, #56CCF2, #3D9BF9, #256EFF)', opacity: lit, WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude' }} />
        {/* light sweep removed: Mustafa on cut 3, "the amount of times you do the sweep … scanning all the time"; kept only where something is scanned or arrives */}
      </div>
    ) : null}
  </div>
);

const WebPage: React.FC<{ reveal: number; glow: number; lit: number; sweep: number }> = (p) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: BAR + PAGE_H, transform: `scale(${ZOOM})`, transformOrigin: '0 0', fontFamily: SYS, color: WEB.ink, background: WEB.parchment }}>
    {/* a generic browser window's toolbar: window controls and the address */}
    <div style={{ position: 'relative', height: BAR, background: '#ebebee', borderBottom: '1px solid #d7d7db' }}>
      {['#FF5F57', '#FEBC2E', '#28C840'].map((c, i) => (
        <div key={c} style={{ position: 'absolute', left: 22 + i * 22, top: BAR / 2 - 7, width: 14, height: 14, borderRadius: 7, background: c }} />
      ))}
      <div style={{ position: 'absolute', left: 720 - 230, top: 10, width: 460, height: 32, borderRadius: 9, background: 'rgba(255,255,255,0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 14, color: '#3a3a3c' }}>
        <svg width={11} height={13} viewBox="0 0 11 13" fill="#8e8e93">
          <path d="M2 5.5V4a3.5 3.5 0 0 1 7 0v1.5h.5a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1H2Zm1.5 0h4V4a2 2 0 0 0-4 0v1.5Z" />
        </svg>
        app.mysocial.io
      </div>
    </div>
    <div style={{ display: 'flex', height: PAGE_H }}>
      <Sidebar />
      <WebBoard {...p} />
    </div>
  </div>
);

/* ------------------------------------------------------------------ the devices' bodies */

const TITANIUM_EDGE = 'linear-gradient(135deg, #b9bbc0 0%, #77797e 45%, #a9abb0 70%, #6c6e73 100%)';
const TITANIUM = 'linear-gradient(135deg, #e4e5e8 0%, #8d8f94 40%, #d0d1d5 62%, #7b7d82 100%)';
const ALU = 'linear-gradient(180deg, #e2e3e6 0%, #cfd1d5 55%, #c3c5ca 100%)';

/** One row of the deck's keyboard: key widths as weights. */
const KEY_ROWS: Array<{ h: number; keys: number[] }> = [
  { h: 40, keys: Array(14).fill(1) },
  { h: 78, keys: [...Array(13).fill(1), 1.5] },
  { h: 78, keys: [1.5, ...Array(13).fill(1)] },
  { h: 78, keys: [1.8, ...Array(11).fill(1), 1.8] },
  { h: 78, keys: [2.35, ...Array(10).fill(1), 2.35] },
  { h: 78, keys: [1, 1, 1, 1.25, 5.3, 1.25, 1, 1, 1, 1] },
];

const Deck: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, borderRadius: '10px 10px 34px 34px', background: ALU, overflow: 'hidden' }}>
    {/* the keyboard well and its keys */}
    <div style={{ position: 'absolute', left: 150, top: 56, width: DW - 300, padding: 12, boxSizing: 'border-box', borderRadius: 18, background: '#babcc1', display: 'flex', flexDirection: 'column', gap: 9 }}>
      {KEY_ROWS.map((row, r) => (
        <div key={r} style={{ display: 'flex', gap: 9, height: row.h }}>
          {row.keys.map((k, i) => (
            <div key={i} style={{ flex: k, borderRadius: 10, background: 'linear-gradient(180deg, #34353a, #26272b)', boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,0.07)' }} />
          ))}
        </div>
      ))}
    </div>
    {/* the trackpad */}
    <div style={{ position: 'absolute', left: (DW - 640) / 2, top: 610, width: 640, height: 390, borderRadius: 24, background: 'linear-gradient(180deg, #d5d7db, #c8cacf)', boxShadow: 'inset 0 0 0 1.5px rgba(0,0,0,0.07)' }} />
  </div>
);

/* ------------------------------------------------------------------ the rail of light (panel px) */

const RailGlow: React.FC<{ pts: Array<[number, number]>; t: number; fade: number; id: string }> = ({ pts, t, fade, id }) => {
  if (t <= 0 || fade <= 0) return null;
  const n = pts.length - 1;
  const upto = Math.max(1, Math.min(n, Math.round(t * n)));
  const d = pts.slice(0, upto + 1).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const head = pts[upto];
  const tail = Array.from({ length: 8 }, (_, k) => pts[Math.max(0, upto - (k + 1) * 2)]);
  const travelling = t < 1;
  return (
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' }}>
      <defs>
        <linearGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" x1={pts[0][0]} y1={pts[0][1]} x2={pts[n][0]} y2={pts[n][1]}>
          <stop offset="0" stopColor={ms.logo.a} />
          <stop offset="1" stopColor={ms.logo.c} />
        </linearGradient>
        <filter id={`${id}-blur`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <path d={d} fill="none" stroke={`url(#${id}-g)`} strokeWidth={12} strokeOpacity={0.3 * fade} strokeLinecap="round" filter={`url(#${id}-blur)`} />
      <path d={d} fill="none" stroke={`url(#${id}-g)`} strokeWidth={3.5} strokeOpacity={0.85 * fade} strokeLinecap="round" />
      {travelling ? (
        <g>
          {tail.map((p, k) => (
            <circle key={k} cx={p[0]} cy={p[1]} r={7 * (1 - k / 9)} fill={ms.logo.a} opacity={0.5 * (1 - k / 8)} />
          ))}
          <circle cx={head[0]} cy={head[1]} r={22} fill={ms.logo.a} opacity={0.25} />
          <circle cx={head[0]} cy={head[1]} r={9} fill={ms.logo.c} />
          <circle cx={head[0] - 2} cy={head[1] - 2} r={4} fill="#fff" opacity={0.9} />
        </g>
      ) : null}
    </svg>
  );
};

/* ------------------------------------------------------------------- scene */

export const Devices: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t: Times = useTimes(at, frames);

  /* camera: the phone whole while the card hovers → pushing in with the card as it drops, so its hook reads → holding
     on it → pulling back to both devices (passing) → riding along the rail, over its arc and down onto the laptop's
     screen, so the web card's hook reads → holding there to the cut */
  const midNow: Cam = { ...MID, s: MID.s * interpolate(frame, [0, t.tDrop], [0.97, 1], clamp) };
  const dropIn = interpolate(frame, [t.tDrop, t.tPhone], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const closeNow: Cam = lerpCam(midNow, { ...CLOSE, s: CLOSE.s * interpolate(frame, [t.tPhone, t.tPull0], [1, 1.015], clamp) }, dropIn);
  const pull = interpolate(frame, [t.tPull0, t.tTwo], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const travel = interpolate(frame, [t.tTwo, t.tScreen], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const hold = interpolate(frame, [t.tScreen, t.end], [0, 1], clamp);
  const ride = lerpCam(TWO, SCREEN, travel);
  const riding: Cam = { ...ride, fy: ride.fy - RIDE_LIFT * Math.sin(Math.PI * travel), s: ride.s * (1 + 0.03 * hold) };
  const cam = frame < t.tTwo ? lerpCam(closeNow, TWO, pull) : riding;
  const CAM = camMatrix(cam);

  /* the phone swings in (the laptop stands: its matrices are fixed above) */
  const arrive = spring({ frame, fps, config: { damping: 200, mass: 0.8 }, durationInFrames: 20 });
  // A short swing in (wider, and the hovering card left the panel at the right on the first frames).
  const phoneRy = lerp(PHONE_RY_READ, PHONE_RY, pull) + 12 * (1 - arrive);
  const PHONE = mul(T(PHONE_AT.x - 20 * (1 - arrive), PHONE_AT.y + 50 * (1 - arrive), PHONE_AT.z), RY(phoneRy), S(PS), T(-PW / 2, -PH / 2, 0));

  /* his card: hovering in front of the glass, then dropping into the first slot on "phone" */
  const bob = frame < t.tDrop ? Math.sin(frame / 8) : Math.sin(t.tDrop / 8);
  // Never at or under the glass (z ≤ 0): the screen plane would hide it. The press is a dip to 1 px.
  // It hovers near the lens (big: its hook about 42 px), then drops as the camera pushes in, landing at about 50 px.
  const dz = keys(frame, [[t.tDrop, 720 + 8 * bob], [t.tPhone - 1, 7], [t.tPhone + 1, 1], [t.tPhone + 5, 3]]);
  const dy = keys(frame, [[t.tDrop, -120 + 5 * bob], [t.tPhone - 1, 0]]);
  const dx = keys(frame, [[t.tDrop, -24], [t.tPhone - 1, 0]]);
  const crx = keys(frame, [[t.tDrop, 7], [t.tPhone - 2, 0]]);
  const crz = keys(frame, [[t.tDrop, -2.5], [t.tPhone - 2, 0]]);
  const CARD = mul(PHONE, T(BZ + SLOT.x + SLOT.w / 2 + dx, BZ + SLOT.y + SLOT_H / 2 + dy, dz), RX(crx), RZ(crz), T(-SLOT.w / 2, -SLOT_H / 2, 0));
  const landed = frame >= t.tPhone;

  /* light: the phone's glass, the card's lock, the slot waiting, the card lighting up as the rail leaves */
  const gloss = interpolate(frame, [t.tBoth - 4, t.tBoth + 16], [0, 1], clamp);
  const lockSweep = interpolate(frame, [t.tPhone, t.tPhone + 16], [0, 1], clamp);
  const slotGlow = interpolate(frame, [t.tDrop - 10, t.tDrop, t.tPhone, t.tPhone + 8], [0, 0.6, 1, 0], clamp);
  // its edge flashes as it locks on "phone", and lights again as the rail leaves it
  const lockLit = interpolate(frame, [t.tPhone - 1, t.tPhone + 2, t.tPhone + 16], [0, 1, 0], clamp);
  const railLit = interpolate(frame, [t.tRail0 - 6, t.tRail0, t.tRail0 + 14], [0, 1, 0.25], clamp) * (frame > t.tDesk + 10 ? interpolate(frame, [t.tDesk + 10, t.tDesk + 22], [1, 0], clamp) : 1);
  const cardLit = Math.max(lockLit, railLit);

  /* the laptop: dimmed until "both" (soft at the edge of the close-up), its board's slot glowing as the light approaches, the card scanning in */
  const screenOn = interpolate(frame, [t.tBoth, t.tBoth + 8], [0.82, 1], clamp);
  const webGlow = interpolate(frame, [t.tArrive - 10, t.tArrive, t.tDesk + 10], [0, 1, 0], clamp);
  const reveal = interpolate(frame, [t.tArrive - 1, t.tArrive + 6], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const webLit = interpolate(frame, [t.tArrive - 2, t.tArrive + 2, t.tDesk + 18], [0, 1, 0], clamp);
  const webSweep = interpolate(frame, [t.tDesk + 1, t.tDesk + 17], [0, 1], clamp);
  const screenSweep = interpolate(frame, [t.tDesk, t.tDesk + 20], [0, 1], clamp);

  /* depth of field: the laptop soft while the camera is on the phone; the phone softens as the camera leaves it */
  const laptopBlur = interpolate(frame, [t.tPull0, t.tTwo - 2], [5, 0], clamp);
  const phoneBlur = interpolate(frame, [t.tTwo, t.tTwo + 14], [0, 2], clamp);

  /* the rail: from the top right of his card on the phone, arcing over, into the web board's slot (a 3D curve, projected) */
  const toCam = (m: M4, p: V3) => apply(mul(CAM, m), p);
  const wStart = apply(PHONE, [BZ + SLOT.x + SLOT.w - 90, BZ + SLOT.y + 40, 2]);
  const wEnd = apply(LID, onPage(WEB_CARD.x + 70, WEB_CARD.y + 40, 2));
  const c1: V3 = [wStart[0] + 160, wStart[1] - 760, wStart[2] - 120];
  const c2: V3 = [wEnd[0] - 420, wEnd[1] - 640, wEnd[2] + 80];
  const railPts: Array<[number, number]> = [];
  for (let i = 0; i <= 48; i++) {
    const u = i / 48;
    const a = (1 - u) ** 3;
    const b = 3 * (1 - u) ** 2 * u;
    const c = 3 * (1 - u) * u * u;
    const d = u ** 3;
    const wp: V3 = [a * wStart[0] + b * c1[0] + c * c2[0] + d * wEnd[0], a * wStart[1] + b * c1[1] + c * c2[1] + d * wEnd[1], a * wStart[2] + b * c1[2] + c * c2[2] + d * wEnd[2]];
    railPts.push(project(apply(CAM, wp)));
  }
  const railT = interpolate(frame, [t.tRail0, t.tArrive], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  // gone once the light has landed: up close, the line would cross the board
  const railFade = interpolate(frame, [t.tArrive, t.tArrive + 8], [1, 0], clamp);

  /* where the web card sits in the panel (for its bloom) */
  const webCardC = project(toCam(LID, onPage(WEB_CARD.x + WEB_CARD.w / 2, WEB_CARD.y + WEB_CARD_H / 2)));

  const mask = 'linear-gradient(to bottom, transparent 0px, #000 30px, #000 632px, transparent 670px)';
  const maskX = 'linear-gradient(to right, transparent 0px, #000 22px, #000 918px, transparent 940px)';

  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={0} volume={0.16} />
      <Sfx src={asmr.tick(0)} at={t.tBoth + 3} volume={0.12} />
      <Sfx src={asmr.swishSoft} at={t.tDrop} volume={0.13} />
      <Sfx src={asmr.tap(1)} at={t.tPhone} volume={0.34} />
      <Sfx src={asmr.pop(2)} at={t.tPhone + 1} volume={0.22} />
      <Sfx src={asmr.swish} at={t.tPull0 + 2} volume={0.1} />
      <Sfx src={asmr.beam} at={t.tRail0} volume={0.14} />
      <Sfx src={asmr.swishSoft} at={t.tTwo + 2} volume={0.12} />
      <Sfx src={asmr.pop(4)} at={t.tDesk} volume={0.28} />
      <Sfx src={asmr.tick(2)} at={t.tDesk + 3} volume={0.2} />
    </>
  );

  return (
    <Panel drift={false} sfx={sfx}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, overflow: 'hidden', WebkitMaskImage: `${mask}, ${maskX}`, WebkitMaskComposite: 'source-in', maskImage: `${mask}, ${maskX}`, maskComposite: 'intersect' }}>
        {/* the laptop's light on the ground behind everything once its card lands */}
        <div style={{ position: 'absolute', left: webCardC[0] - 360, top: webCardC[1] - 300, width: 720, height: 600, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(86,204,242,${0.16 * webLit}), rgba(61,155,249,${0.06 * webLit}) 55%, rgba(37,110,255,0))` }} />
        <div style={{ position: 'absolute', inset: 0, perspective: PERSP, perspectiveOrigin: `${W / 2}px ${H / 2}px` }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformStyle: 'preserve-3d', transformOrigin: '0 0', transform: css(CAM) }}>
            {/* shadows on the floor */}
            <Plane m={mul(LAPTOP, T(0, TH + 1, DD / 2), RX(90), T(-(DW + 420) / 2, -(DD + 420) / 2, 0))} w={DW + 420} h={DD + 420} style={{ background: 'radial-gradient(closest-side, rgba(29,29,31,0.20), rgba(29,29,31,0.08) 62%, rgba(29,29,31,0))' }} />
            <Plane m={floorAt(PHONE_AT.x + 40, PHONE_AT.z + 40, 700, 300)} w={700} h={300} style={{ background: `radial-gradient(closest-side, rgba(29,29,31,${0.16 * arrive}), rgba(29,29,31,0))` }} />

            {/* the laptop: deck, its two visible edges, the lid with the web app */}
            <Plane m={DECK} w={DW} h={DD} blur={laptopBlur}>
              <Deck />
            </Plane>
            <Plane m={DECK_FRONT} w={DW} h={TH} blur={laptopBlur} style={{ borderRadius: '0 0 30px 30px', background: 'linear-gradient(180deg, #c4c6cb, #8f9196)' }} />
            <Plane m={DECK_SIDE} w={DD} h={TH} blur={laptopBlur} style={{ borderRadius: '0 0 12px 12px', background: 'linear-gradient(180deg, #bfc1c6, #898b90)' }} />
            <Plane m={LID} w={LW} h={LH} blur={laptopBlur} style={{ borderRadius: '42px 42px 14px 14px', background: 'linear-gradient(180deg, #d9dbdf, #b9bbc0)' }}>
              <div style={{ position: 'absolute', inset: 6, borderRadius: '37px 37px 10px 10px', background: '#0b0b0d' }} />
              <div style={{ position: 'absolute', left: LW / 2 - 5, top: 14, width: 10, height: 10, borderRadius: 5, background: '#1c1c20', boxShadow: 'inset 0 0 0 2px #2a2a30' }} />
              <div style={{ position: 'absolute', left: SCR.x, top: SCR.y, width: SCR.w, height: SCR.h, borderRadius: '14px 14px 2px 2px', overflow: 'hidden', background: '#0e0e10' }}>
                <div style={{ position: 'absolute', inset: 0, opacity: screenOn }}>
                  <WebPage reveal={reveal} glow={webGlow} lit={webLit} sweep={webSweep} />
                </div>
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(118deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 36%)', pointerEvents: 'none' }} />
                {/* light sweep removed: Mustafa on cut 3, "the amount of times you do the sweep … scanning all the time"; kept only where something is scanned or arrives */}
              </div>
            </Plane>

            {/* the phone: titanium edge (a little thickness behind), bezel and screen, his card */}
            {[1, 2, 3, 4, 5, 6, 7].map((k) => (
              <Plane key={k} m={mul(PHONE, T(0, 0, -k * 2.6))} w={PW} h={PH} blur={phoneBlur} style={{ borderRadius: PR, background: TITANIUM_EDGE }} />
            ))}
            <Plane m={PHONE} w={PW} h={PH} blur={phoneBlur} style={{ borderRadius: PR, background: TITANIUM }}>
              <div style={{ position: 'absolute', inset: 4, borderRadius: PR - 4, background: '#0b0b0c' }} />
              <div style={{ position: 'absolute', left: BZ, top: BZ, width: SW, height: SH, borderRadius: SR, overflow: 'hidden', background: M.background }}>
                <PhoneBoard glow={slotGlow} />
                {/* his card's shadow on the glass: soft while it hovers, tight when it lands */}
                <div style={{ position: 'absolute', left: SLOT.x + dx + dz * 0.06, top: SLOT.y + dy + dz * 0.16 + 8, width: SLOT.w, height: SLOT_H, borderRadius: 30, background: `rgba(29,29,31,${interpolate(dz, [0, 720], [0.16, 0.05], clamp)})`, filter: `blur(${(8 + dz * 0.05).toFixed(1)}px)` }} />
                <div style={{ position: 'absolute', left: SW / 2 - 124, top: 24, width: 248, height: 72, borderRadius: 36, background: '#000' }} />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(125deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 40%)', pointerEvents: 'none' }} />
                {/* light sweep removed: Mustafa on cut 3, "the amount of times you do the sweep … scanning all the time"; kept only where something is scanned or arrives */}
              </div>
            </Plane>
            <Plane m={CARD} w={SLOT.w} h={SLOT_H} blur={phoneBlur}>
              <IdeaCard width={SLOT.w} saved={1} />
              <div style={{ position: 'absolute', inset: 0, borderRadius: 26, padding: 4, background: 'linear-gradient(135deg, #56CCF2, #3D9BF9, #256EFF)', opacity: cardLit, WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude' }} />
              <div style={{ position: 'absolute', inset: 0, borderRadius: 26, overflow: 'hidden' }}>
                {/* soft: the hook is being read here */}
                <LightSweep p={landed ? lockSweep : 0} opacity={0.26} width={0.34} />
              </div>
            </Plane>
          </div>
        </div>

        {/* the rail of light, phone → laptop */}
        <RailGlow pts={railPts} t={railT} fade={railFade} id="dv-rail" />

      </div>
    </Panel>
  );
};
