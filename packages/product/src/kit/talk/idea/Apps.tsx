import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { font, ms } from '../../../theme';
import { PANEL, Panel, Ring, clamp } from '../Panel';
import { LightSweep, keys } from '../mk/common';
import { IdeaCard } from './common';
import { creator } from './data';

/**
 * apps: "open your saved ideas directly from the mobile phone or the web app." (split, 141 frames; the film
 * holds the first 16 back while the camera pulls out of the full-frame `record`, so this draws 125).
 *
 * Three states about two seconds apart, each on his words:
 * 1. The Mysocial app icon (where `save` locked) flies in and is pressed; it opens the way iOS opens an
 *    app, the tile growing into the phone's screen on the app's own launch screen, and on "ideas" the
 *    Ideas tab is there: "Ideas", its Inbox / Planned / Posted lanes, his saved idea at the top, the tab
 *    bar with Ideas selected. The camera pushes in on the board; a sweep of light crosses his card on
 *    "directly".
 * 2. On "mobile phone" the camera pulls back to the whole phone turning in light 3D, light running over the
 *    glass on "phone".
 * 3. On "or the web app" the phone steps back to the right and a browser window at app.mysocial.io slides in
 *    from the left, the web app's Ideas board open on the same card; one sweep crosses both cards at once.
 *
 * Drawn the way the products draw it (read, not imported):
 * - Phone: services/connect-mobile/src/screens/IdeasScreen (IdeasScreen, IdeasFilters, IdeaCreateFab and
 *   their styles), features/ideas/idea-status.ts, app/(tabs)/_layout.tsx + config/app.ts (tab order, labels,
 *   the Phosphor tab glyphs, his avatar on Profile), theme/colors.ts (light), locales/en.ts (tabs.ideas
 *   "Ideas", ideas.statusInbox / statusPlanned / statusPosted). Layout at 2 px per point. The launch screen
 *   is app.json's expo-splash-screen: splash-icon.png (copied to public/talk/idea/apps/) on #0E0E12, which
 *   on a 512 tile is exactly APP.icon.
 * - Web: services/connect-web/app/pages/DashboardPage/components/IdeasPanel (IdeaList: "Ideas", "How it
 *   works", "New Idea"; its spacing), Sidebar.jsx (PRIMARY_NAV / CREATOR_NAV labels, order and Phosphor
 *   icons, the wordmark from packages/assets/brand/logo-wordmark-black.png), theme/index.js colours.
 *
 * ILLUSTRATIVE / staged:
 * - His card is IdeaCard (common.tsx), not the apps' own card component, and it spans the board's width
 *   (the phone board is a two-column masonry; the web board's columns are narrower) so it can be read. It is
 *   his real next idea (data.ts IDEA), shown as saved; the board holds only it, since his other saved ideas
 *   are not in data.ts. Its board position (first) is staged.
 * - Left out because they depend on data we don't have: the web header's "N saved ideas" count, the web
 *   filter chips and first-week checklist, the phone's next-step strip. The phone's lane pills are shown
 *   (the phone lists Inbox, Planned and Posted always).
 * - The pill and help glyphs (FontAwesome in the app) are simplified redraws. The status bar's 9:41 and
 *   full bars are a generic iPhone; the iOS 26 tab bar and the browser window are drawn chrome (no Apple or
 *   browser branding). The open animation is shortened; the phone and the browser side by side is staged.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670

/* ------------------------------------------------------------------ the phone (px; an iPhone's points at 2×) */

const PW = 820;
const PH = 1776;
const BZ = 18;
const PR = 132;
const SW = PW - 2 * BZ;
const SH = PH - 2 * BZ;
const SR = PR - BZ;

/** The iPhone UI's own type: the system font (connect-mobile theme/typography.ts uses 'System'). */
const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, 'Helvetica Neue', Arial, sans-serif";

/** connect-mobile theme/colors.ts, light. */
const M = {
  background: '#F2F2F7',
  surface: '#FFFFFF',
  text: '#1D1D1F',
  textMuted: '#5A5A60',
  textFaint: '#737379',
  primary: '#2772FF',
  glass: 'rgba(120, 120, 128, 0.16)',
};

/** Ideas screen layout (screen px): list top = safe area (59 pt) + compact bar / 2 (22 pt) + header padding (8 pt). */
const PAD_X = 40; // 20 pt screen margin
const TITLE_Y = 178;
const PILLS_Y = 266;
const PILL_H = 72;
const CARD_Y = 370;
const CARD_W = SW - 2 * PAD_X; // 704
/** IdeaCard's height at CARD_W (3 hook lines): 362 at 880 px, scaled. */
const CARD_H = Math.round((362 * CARD_W) / 880);
const TABBAR = { x: 28, w: SW - 56, h: 128, y: SH - 52 - 128 };
const FAB = { size: 112, x: SW - 40 - 112, y: SH - 188 - 112 };

/** The phone's launch screen: the splash artwork 160 pt wide on #0E0E12. */
const SPLASH = 'talk/idea/apps/splash-icon.png';
const SPLASH_BG = '#0E0E12';
const SPLASH_W = 320;

/* ------------------------------------------------------------------ the web app */

/** The browser window in the panel (px) and the page's zoom inside it. */
const WIN = { x: 14, y: 96, w: 700, h: 486, bar: 56 };
const PAGE_Z = 0.8;
const PAGE_W = WIN.w / PAGE_Z;
const PAGE_H = (WIN.h - WIN.bar) / PAGE_Z;
/** connect-web theme/index.js. */
const WEB = { ink: '#1D1D1F', textMuted: '#6E6E73', textFaint: '#86868B', primary: '#2772FF', canvas: '#FFFFFF', parchment: '#F5F5F7', hairline: '#E0E0E0' };
const SIDEBAR_W = 240;
const BOARD_X = SIDEBAR_W + 32; // Scroll's 32 px side padding
const WEB_CARD = { x: BOARD_X, y: 32 + 44 + 20, w: 520 }; // Tools: 32 top, the 44 px toolbar row, 20 bottom
const WORDMARK = 'talk/idea/apps/logo-wordmark-black.png';

/* ------------------------------------------------------------------ glyphs */

/** Phosphor (256 box), the artwork the web sidebar uses and the mobile tab bar rasterizes. */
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
  lineSegments: 'M238.64,33.36a32,32,0,0,0-45.26,0h0a32,32,0,0,0,0,45.26c.29.29.6.57.9.85l-26.63,49.46a32.19,32.19,0,0,0-23.9,3.5l-20.18-20.18a32,32,0,0,0-50.2-38.89h0a32,32,0,0,0,0,45.26c.29.29.59.57.89.85L47.63,168.94a32,32,0,0,0-30.27,8.44h0a32,32,0,1,0,45.26,0c-.29-.29-.6-.57-.9-.85l26.63-49.46A32.4,32.4,0,0,0,96,128a32,32,0,0,0,16.25-4.41l20.18,20.18a32,32,0,1,0,50.2-6.38c-.29-.29-.59-.57-.89-.85l26.63-49.46A32.33,32.33,0,0,0,216,88a32,32,0,0,0,22.63-54.62ZM51.3,211.33a16,16,0,0,1-22.63-22.64h0A16,16,0,1,1,51.3,211.33Zm33.38-104a16,16,0,0,1,0-22.63h0a16,16,0,1,1,0,22.63Zm86.64,64a16,16,0,0,1-22.63-22.63h0a16,16,0,0,1,22.63,22.63Zm56-104A16,16,0,1,1,204.7,44.67h0a16,16,0,0,1,22.63,22.64Z',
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
      <path fillRule="evenodd" fill={color} d="M5.2 3h13.6l3.2 9.6V19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6.4zM6.6 5.4 4.4 12h4.4l1.2 2.4h4l1.2-2.4h4.4l-2.2-6.6z" />
    ) : kind === 'planned' ? (
      <g fill={color}>
        <rect x="6.4" y="1.6" width="2.4" height="4.4" rx="1.2" />
        <rect x="15.2" y="1.6" width="2.4" height="4.4" rx="1.2" />
        <path d="M2 7a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v2H2zM2 10.6h20V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" />
      </g>
    ) : (
      <path fill={color} d="M22.4 1.6 1.8 10.4l6.6 2.8 1.2 7.2 3.6-4.4 5 4.2z" />
    )}
  </svg>
);

/* ------------------------------------------------------------------ helpers */

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** keys() that tolerates keyframes squeezed together by a fast read: a later duplicate replaces the earlier one. */
const track = (frame: number, pts: Array<[number, number]>, easing: (t: number) => number = Easing.inOut(Easing.cubic)) => {
  const out: Array<[number, number]> = [];
  for (const p of pts) {
    if (out.length && p[0] <= out[out.length - 1][0]) out[out.length - 1] = [out[out.length - 1][0], p[1]];
    else out.push(p);
  }
  return keys(frame, out, easing);
};

/* ------------------------------------------------------------------ phone pieces */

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

/** The launch screen: the splash artwork on #0E0E12. */
const Splash: React.FC<{ o: number; dots: number }> = ({ o, dots }) =>
  o <= 0 ? null : (
    <div style={{ position: 'absolute', inset: 0, background: SPLASH_BG, opacity: o }}>
      <Img src={staticFile(SPLASH)} style={{ position: 'absolute', left: SW / 2 - SPLASH_W / 2, top: SH / 2 - SPLASH_W / 2, width: SPLASH_W, height: SPLASH_W, transform: `scale(${dots})`, opacity: Math.min(1, dots * 1.4) }} />
    </div>
  );

/** The iOS 26 floating tab bar with the app's five tabs, Ideas selected. */
const TabBar: React.FC = () => {
  const tabs: Array<{ label: string; glyph?: React.ReactNode }> = [
    { label: 'Channels', glyph: <Pi d={PI.lineSegments} size={50} color={M.text} /> },
    { label: 'Ideas', glyph: <Pi d={PI.bookmarkFill} size={50} color={M.primary} /> },
    { label: 'Outliers', glyph: <Pi d={PI.fire} size={50} color={M.text} /> },
    { label: 'Partnerships', glyph: <Pi d={PI.handshake} size={50} color={M.text} /> },
    { label: 'Profile' },
  ];
  const cell = TABBAR.w / tabs.length;
  return (
    <div style={{ position: 'absolute', left: TABBAR.x, top: TABBAR.y, width: TABBAR.w, height: TABBAR.h, borderRadius: TABBAR.h / 2, background: 'rgba(255,255,255,0.86)', border: '1.5px solid rgba(255,255,255,0.9)', boxShadow: '0 16px 40px rgba(29,29,31,0.12), 0 2px 6px rgba(29,29,31,0.06)', fontFamily: SYS }}>
      {/* the selected tab's lozenge */}
      <div style={{ position: 'absolute', left: cell * 1 + 8, top: 10, width: cell - 16, height: TABBAR.h - 20, borderRadius: (TABBAR.h - 20) / 2, background: 'rgba(120,120,128,0.13)' }} />
      {tabs.map((t, i) => (
        <div key={t.label} style={{ position: 'absolute', left: cell * i, top: 0, width: cell, height: TABBAR.h, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          {t.glyph ?? (
            <div style={{ width: 50, height: 50, borderRadius: '50%', overflow: 'hidden' }}>
              <Img src={staticFile(creator.avatar)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
          )}
          <div style={{ fontSize: 20, fontWeight: 600, color: i === 1 ? M.primary : M.text, whiteSpace: 'nowrap' }}>{t.label}</div>
        </div>
      ))}
    </div>
  );
};

/** The Ideas tab: title, lanes, his card, the + and the tab bar. `inP` brings the parts in, staggered. */
const IdeasBoard: React.FC<{ frame: number; t0: number; cardSweep: number; syncSweep: number }> = ({ frame, t0, cardSweep, syncSweep }) => {
  const { fps } = useVideoConfig();
  const sp = (at: number, d = 10) => spring({ frame: frame - at, fps, config: { damping: 200, mass: 0.55 }, durationInFrames: d });
  const title = sp(t0);
  const pills = sp(t0 + 2);
  const card = spring({ frame: frame - (t0 + 3), fps, config: { damping: 15, mass: 0.6, stiffness: 170 }, durationInFrames: 16 });
  const bar = sp(t0 + 1, 12);
  const fab = spring({ frame: frame - (t0 + 6), fps, config: { damping: 13, mass: 0.6, stiffness: 190 }, durationInFrames: 16 });
  const lanes: Array<{ kind: 'inbox' | 'planned' | 'posted'; label: string }> = [
    { kind: 'inbox', label: 'Inbox' },
    { kind: 'planned', label: 'Planned' },
    { kind: 'posted', label: 'Posted' },
  ];
  return (
    <div style={{ position: 'absolute', inset: 0, background: M.background, fontFamily: SYS, color: M.text }}>
      <StatusBar />
      {/* title row: "Ideas" and the round help button (a full board) */}
      <div style={{ position: 'absolute', left: PAD_X, top: TITLE_Y, fontSize: 56, fontWeight: 700, lineHeight: '72px', opacity: title, translate: `0 ${(1 - title) * 20}px` }}>Ideas</div>
      <div style={{ position: 'absolute', left: SW - PAD_X - 68, top: TITLE_Y + 2, width: 68, height: 68, borderRadius: 34, background: M.glass, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: title }}>
        <div style={{ width: 30, height: 30, borderRadius: 15, background: M.textMuted, color: M.background, fontSize: 22, fontWeight: 800, lineHeight: '30px', textAlign: 'center' }}>?</div>
      </div>
      {/* the lanes */}
      <div style={{ position: 'absolute', left: PAD_X, top: PILLS_Y, display: 'flex', gap: 16, opacity: pills, translate: `0 ${(1 - pills) * 16}px` }}>
        {lanes.map((l) => (
          <div key={l.kind} style={{ height: PILL_H, padding: '0 24px', borderRadius: PILL_H / 2, background: M.glass, border: '1.5px solid rgba(255,255,255,0.7)', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 16 }}>
            <LaneGlyph kind={l.kind} size={24} color={M.textMuted} />
            <span style={{ fontSize: 28, fontWeight: 600, color: M.textMuted }}>{l.label}</span>
          </div>
        ))}
      </div>
      {/* his saved idea, first on the board */}
      {frame >= t0 + 3 ? (
        <div style={{ position: 'absolute', left: PAD_X, top: CARD_Y, width: CARD_W, opacity: interpolate(card, [0, 0.3], [0, 1], clamp), transform: `translateY(${(1 - card) * -46}px) scale(${0.94 + 0.06 * card})`, transformOrigin: '50% 0%' }}>
          <div style={{ position: 'relative' }}>
            <IdeaCard width={CARD_W} saved={1} />
            <div style={{ position: 'absolute', inset: 0, borderRadius: 30 * (CARD_W / 800), overflow: 'hidden' }}>
              <LightSweep p={cardSweep} opacity={0.28} width={0.4} />
              <LightSweep p={syncSweep} opacity={0.34} width={0.45} />
            </div>
          </div>
        </div>
      ) : null}
      {/* the + over the board */}
      <div style={{ position: 'absolute', left: FAB.x, top: FAB.y, width: FAB.size, height: FAB.size, borderRadius: FAB.size / 2, background: M.primary, boxShadow: '0 12px 24px rgba(0,0,0,0.2)', scale: String(fab), opacity: Math.min(1, fab * 2) }}>
        <svg width={FAB.size} height={FAB.size} viewBox="0 0 56 56">
          <path d="M28 18v20M18 28h20" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
        </svg>
      </div>
      <div style={{ position: 'absolute', inset: 0, opacity: bar, translate: `0 ${(1 - bar) * 40}px` }}>
        <TabBar />
      </div>
      <div style={{ position: 'absolute', left: SW / 2 - 135, top: SH - 26, width: 270, height: 10, borderRadius: 5, background: M.text }} />
    </div>
  );
};

/** The phone: titanium edge, black bezel, the screen, a little thickness behind it and its shadow. */
const Phone: React.FC<{ children: React.ReactNode; gloss: number }> = ({ children, gloss }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: PW, height: PH, transformStyle: 'preserve-3d' }}>
    <div style={{ position: 'absolute', left: 50, top: 70, width: PW, height: PH, borderRadius: PR, background: 'rgba(29,29,31,0.22)', filter: 'blur(46px)', transform: 'translateZ(-70px)' }} />
    {[1, 2, 3, 4, 5, 6, 7].map((k) => (
      <div key={k} style={{ position: 'absolute', inset: 0, borderRadius: PR, background: 'linear-gradient(135deg, #b9bbc0 0%, #77797e 45%, #a9abb0 70%, #6c6e73 100%)', transform: `translateZ(${-k * 2.6}px)` }} />
    ))}
    <div style={{ position: 'absolute', inset: 0, borderRadius: PR, background: 'linear-gradient(135deg, #e4e5e8 0%, #8d8f94 40%, #d0d1d5 62%, #7b7d82 100%)', padding: 4, boxSizing: 'border-box' }}>
      <div style={{ position: 'absolute', inset: 4, borderRadius: PR - 4, background: '#0b0b0c' }} />
      <div style={{ position: 'absolute', left: BZ, top: BZ, width: SW, height: SH, borderRadius: SR, overflow: 'hidden', background: M.background }}>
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

/* ------------------------------------------------------------------ the web app's Ideas board */

const NAV: Array<{ label: string; d: string; back?: string; active?: boolean }> = [
  { label: 'Home', d: PI.house, back: PI.houseBack },
  { label: 'Intelligence', d: PI.brain, back: PI.brainBack },
  { label: 'Ideas', d: PI.bookmarkFill, active: true },
  { label: 'Outliers', d: PI.fire, back: PI.fireBack },
  { label: 'Partnerships', d: PI.handshake, back: PI.handshakeBack },
  { label: 'Brand Studio', d: PI.palette, back: PI.paletteBack },
];
const CREATOR_NAV: Array<{ label: string; d: string; back: string }> = [
  { label: 'Media Kit', d: PI.layout, back: PI.layoutBack },
  { label: 'Smart Links', d: PI.link, back: PI.linkBack },
];

const NavRow: React.FC<{ label: string; d: string; back?: string; active?: boolean }> = ({ label, d, back, active }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', fontSize: 14, lineHeight: '21px', letterSpacing: '-0.022em', fontWeight: active ? 600 : 400, color: active ? WEB.ink : WEB.textMuted }}>
    <span style={{ width: 26, display: 'inline-flex' }}>
      <Pi d={d} back={back} size={21} color={active ? WEB.primary : WEB.textFaint} />
    </span>
    {label}
  </div>
);

const WebPage: React.FC<{ frame: number; t0: number; syncSweep: number }> = ({ frame, t0, syncSweep }) => {
  const { fps } = useVideoConfig();
  const card = spring({ frame: frame - t0, fps, config: { damping: 15, mass: 0.6, stiffness: 170 }, durationInFrames: 16 });
  const u = WEB_CARD.w / 800;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: PAGE_W, height: PAGE_H, transform: `scale(${PAGE_Z})`, transformOrigin: '0 0', fontFamily: font.sans, background: WEB.parchment }}>
      {/* the rail */}
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: SIDEBAR_W, boxSizing: 'border-box', padding: '16px 12px', background: WEB.canvas, borderRight: `1px solid ${WEB.hairline}`, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ padding: '4px 12px' }}>
          <Img src={staticFile(WORDMARK)} style={{ height: 22, display: 'block' }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {NAV.map((n) => (
            <NavRow key={n.label} {...n} />
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div style={{ padding: '0 8px 4px 12px', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: WEB.textFaint }}>CREATOR TOOLS</div>
          {CREATOR_NAV.map((n) => (
            <NavRow key={n.label} {...n} />
          ))}
        </div>
      </div>
      {/* the board's header */}
      <div style={{ position: 'absolute', left: BOARD_X, top: 32, fontSize: 40, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.005em', color: WEB.ink }}>Ideas</div>
      <div style={{ position: 'absolute', right: 32, top: 32, display: 'flex', gap: 12 }}>
        <div style={{ height: 44, padding: '0 16px', borderRadius: 22, border: `1px solid ${WEB.hairline}`, background: WEB.canvas, color: WEB.textMuted, fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, boxSizing: 'border-box' }}>
          <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={WEB.textMuted} strokeWidth={2} strokeLinecap="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" />
          </svg>
          How it works
        </div>
        <div style={{ height: 44, padding: '0 16px', borderRadius: 22, background: WEB.primary, color: '#fff', fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          New Idea
        </div>
      </div>
      {/* his saved idea, first on the board */}
      <div style={{ position: 'absolute', left: WEB_CARD.x, top: WEB_CARD.y, width: WEB_CARD.w, opacity: interpolate(card, [0, 0.3], [0, 1], clamp), transform: `translateY(${(1 - card) * -24}px) scale(${0.95 + 0.05 * card})`, transformOrigin: '50% 0%' }}>
        <div style={{ position: 'relative' }}>
          <IdeaCard width={WEB_CARD.w} saved={1} />
          <div style={{ position: 'absolute', inset: 0, borderRadius: 30 * u, overflow: 'hidden' }}>
            <LightSweep p={syncSweep} opacity={0.34} width={0.45} />
          </div>
        </div>
      </div>
    </div>
  );
};

/** A plain desktop browser window (drawn chrome, no browser's branding) at app.mysocial.io. */
const Browser: React.FC<{ children: React.ReactNode; urlGlint: number }> = ({ children, urlGlint }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: WIN.w, height: WIN.h, borderRadius: 18, overflow: 'hidden', background: WEB.parchment, boxShadow: '0 40px 90px rgba(29,29,31,0.20), 0 8px 22px rgba(29,29,31,0.10), 0 0 0 1px rgba(29,29,31,0.08)' }}>
    <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: WIN.bar, background: '#ECECEF', borderBottom: '1px solid #D6D6DB' }}>
      {['#FF5F57', '#FEBC2E', '#28C840'].map((c, i) => (
        <div key={c} style={{ position: 'absolute', left: 20 + i * 22, top: WIN.bar / 2 - 7, width: 14, height: 14, borderRadius: 7, background: c }} />
      ))}
      <svg width={48} height={20} viewBox="0 0 48 20" style={{ position: 'absolute', left: 98, top: WIN.bar / 2 - 10 }} fill="none" stroke="#8E8E93" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 4 6 10l6 6M36 4l6 6-6 6" />
      </svg>
      <div style={{ position: 'absolute', left: 170, right: 64, top: 9, height: WIN.bar - 18, borderRadius: 10, background: '#FFFFFF', boxShadow: '0 0 0 1px rgba(29,29,31,0.07)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, overflow: 'hidden' }}>
        <svg width={16} height={20} viewBox="0 0 16 20" fill="#6E6E73">
          <path d="M3 8V5.5a5 5 0 0 1 10 0V8h.5A1.5 1.5 0 0 1 15 9.5v8A1.5 1.5 0 0 1 13.5 19h-11A1.5 1.5 0 0 1 1 17.5v-8A1.5 1.5 0 0 1 2.5 8zm2 0h6V5.5a3 3 0 0 0-6 0z" />
        </svg>
        <span style={{ fontFamily: SYS, fontSize: 25, fontWeight: 500, color: '#3A3A3F', letterSpacing: '-0.01em' }}>app.mysocial.io</span>
        <LightSweep p={urlGlint} opacity={0.5} width={0.3} />
      </div>
    </div>
    <div style={{ position: 'absolute', left: 0, top: WIN.bar, width: WIN.w, height: WIN.h - WIN.bar, overflow: 'hidden' }}>{children}</div>
  </div>
);

/* ------------------------------------------------------------------- scene */

export const Apps: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // His words (frame 0 is the first frame after the camera move; `at` already counts from there).
  const tIdeas = at('ideas');
  const tDirect = at('directly');
  const tMobile = at('mobile');
  const tPhone = at('phone');
  const tWeb = at('web');
  const tOpen = Math.max(6, tIdeas - 13); // the icon is pressed
  const tMorph: [number, number] = [tOpen + 1, tOpen + 11]; // it opens into the phone's screen
  const tBoard = tIdeas; // the Ideas tab is there
  const tPush: [number, number] = [tIdeas + 4, tIdeas + 22]; // the camera pushes in on the board
  const tSwap: [number, number] = [tWeb - 11, tWeb + 1]; // the phone steps aside, the web app slides in
  const tSync = tWeb + 3;
  const end = Math.max(tSync + 12, frames);

  /* 1. the icon flies in, is pressed, opens */
  const iconIn = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 9 });
  const pressK = frame < tOpen - 2 ? 0 : interpolate(frame, [tOpen - 2, tOpen, tOpen + 3], [0, 1, 0], clamp);
  const morph = interpolate(frame, tMorph, [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const phoneIn = interpolate(frame, [tMorph[0] + 2, tMorph[1]], [0, 1], clamp);
  const inPhone = frame >= tMorph[1];
  const splashO = interpolate(frame, [tBoard - 1, tBoard + 1], [1, 0], clamp);
  const splashDots = interpolate(frame, [tBoard - 3, tBoard + 3], [1, 0.55], { ...clamp, easing: Easing.in(Easing.cubic) });

  /* the phone's framing: phone px focus (fx, fy) brought to panel point (px, py) at scale s, with the tilt.
     A: the whole phone, flat, as the icon opens into it. B: pushed in on the board (title, lanes, his card).
     B2 ("mobile phone"): pulled back to the whole phone, turning in light 3D. C ("web app"): stepped back to
     the right, turned toward the browser. */
  const S_A = 0.355;
  const drift = interpolate(frame, [0, end], [1, -1], clamp);
  const times = [tPush[0], tPush[1], tMobile - 2, tPhone + 6, tSwap[0], tSwap[1], end + 1];
  const K = (vals: number[]) => track(frame, times.map((t, i) => [t, vals[i]] as [number, number]));
  const cam = {
    s: Math.exp(K([S_A, 1.04, 1.07, 0.35, 0.345, 0.29, 0.29].map(Math.log))),
    fx: K([PW / 2, PW / 2 - 6, PW / 2 - 6, PW / 2, PW / 2, PW / 2, PW / 2]),
    fy: K([PH / 2, BZ + 434, BZ + 434, PH / 2, PH / 2, PH / 2, PH / 2]),
    px: K([W / 2, W / 2, W / 2, W / 2, W / 2, 822, 822]),
    py: K([H / 2, H / 2, H / 2, H / 2 + 4, H / 2 + 4, 338, 338]),
    rx: K([0, 8, 8, 10, 10, 5, 5]),
    ry: K([0, -11, -13, 17, 14, -15, -14]) + drift,
    rz: K([0, 1.5, 1.5, -2, -2, 0, 0]),
  };

  /* light */
  const cardSweep = interpolate(frame, [tDirect, tDirect + 18], [0, 1], clamp);
  const gloss = interpolate(frame, [tPhone - 2, tPhone + 16], [0, 1], clamp);
  const syncSweep = interpolate(frame, [tSync, tSync + 16], [0, 1], clamp);
  const urlGlint = interpolate(frame, [tSwap[1] - 2, tSwap[1] + 12], [0, 1], clamp);

  /* 3. the browser */
  const winIn = interpolate(frame, tSwap, [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const winTilt = 9 + drift * 1.5;

  /* the morph overlay: the icon tile growing into the phone's screen (panel px, flat) */
  const iconSize = 170;
  const scr = { w: SW * S_A, h: SH * S_A, r: SR * S_A };
  const ov = {
    w: lerp(iconSize, scr.w, morph),
    h: lerp(iconSize, scr.h, morph),
    r: lerp(iconSize * 0.2237, scr.r, morph),
    img: lerp(iconSize, SPLASH_W * S_A, morph),
  };

  const mask = 'linear-gradient(to bottom, transparent 0px, #000 30px, #000 632px, transparent 670px)';
  const maskX = 'linear-gradient(to right, transparent 0px, #000 20px, #000 920px, transparent 940px)';

  return (
    <Panel
      drift={false}
      sfx={
        <>
          {/* 1. the icon arrives, is pressed, the app opens, the board lands */}
          <Sfx src={asmr.swishSoft} at={0} volume={0.18} />
          <Sfx src={asmr.tap(1)} at={tOpen} volume={0.34} />
          <Sfx src={asmr.swish} at={tMorph[0]} volume={0.2} />
          <Sfx src={asmr.pop(2)} at={tBoard + 4} volume={0.32} />
          <Sfx src={asmr.tick(1)} at={tBoard + 8} volume={0.22} />
          {/* 2. the turn round the phone, light on the glass */}
          <Sfx src={asmr.swishSoft} at={tMobile} volume={0.16} />
          <Sfx src={asmr.tick(2)} at={tPhone + 2} volume={0.18} />
          {/* 3. the web app slides in; one sweep over both */}
          <Sfx src={whoosh.air.src} at={Math.max(0, tSwap[0] + 6 - Math.round(whoosh.air.peak * fps))} volume={0.22} />
          <Sfx src={asmr.pop(4)} at={tSwap[1] + 2} volume={0.36} />
          <Sfx src={asmr.tick(3)} at={tSync + 4} volume={0.24} />
        </>
      }
    >
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, overflow: 'hidden', WebkitMaskImage: `${mask}, ${maskX}`, WebkitMaskComposite: 'source-in', maskImage: `${mask}, ${maskX}`, maskComposite: 'intersect' }}>
        <div style={{ position: 'absolute', inset: 0, perspective: 2200, perspectiveOrigin: `${W / 2}px ${H / 2}px` }}>
          {/* 3. the browser, behind the phone */}
          {frame >= tSwap[0] ? (
            <div
              style={{
                position: 'absolute',
                left: WIN.x,
                top: WIN.y,
                width: WIN.w,
                height: WIN.h,
                opacity: interpolate(winIn, [0, 0.25], [0, 1], clamp),
                transform: `translateX(${(1 - winIn) * -560}px) translateZ(${(1 - winIn) * -500}px) rotateY(${lerp(40, winTilt, winIn)}deg) rotateX(${lerp(8, 3, winIn)}deg)`,
              }}
            >
              <Browser urlGlint={urlGlint}>
                <WebPage frame={frame} t0={tSwap[1] - 3} syncSweep={syncSweep} />
              </Browser>
            </div>
          ) : null}

          {/* 1–3. the phone */}
          {frame >= tMorph[0] + 2 ? (
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: 0,
                height: 0,
                transformStyle: 'preserve-3d',
                transformOrigin: '0 0',
                opacity: phoneIn < 1 ? phoneIn : undefined,
                transform: `translate3d(${cam.px}px, ${cam.py}px, 0) scale3d(${cam.s}, ${cam.s}, ${cam.s}) rotateX(${cam.rx}deg) rotateY(${cam.ry}deg) rotateZ(${cam.rz}deg) translate3d(${-cam.fx}px, ${-cam.fy}px, 0)`,
              }}
            >
              <Phone gloss={gloss}>
                {frame >= tBoard - 2 ? <IdeasBoard frame={frame} t0={tBoard} cardSweep={cardSweep} syncSweep={syncSweep} /> : null}
                <Splash o={splashO} dots={splashDots} />
              </Phone>
            </div>
          ) : null}
        </div>

        {/* 1. the icon, then the tile opening into the screen (flat, over the phone until it is the screen) */}
        {!inPhone ? (
          <div
            style={{
              position: 'absolute',
              left: W / 2 - ov.w / 2,
              top: H / 2 - ov.h / 2,
              width: ov.w,
              height: ov.h,
              borderRadius: ov.r,
              overflow: 'hidden',
              background: SPLASH_BG,
              boxShadow: `0 ${26 * (1 - morph)}px ${60 * (1 - morph)}px rgba(14,14,18,${0.28 * (1 - morph)})`,
              opacity: interpolate(iconIn, [0, 0.4], [0, 1], clamp),
              transform: `scale(${(0.55 + 0.45 * iconIn) * (1 - 0.08 * pressK)})`,
              filter: iconIn < 0.97 ? `blur(${((1 - iconIn) * 8).toFixed(2)}px)` : undefined,
            }}
          >
            <Img src={staticFile(SPLASH)} style={{ position: 'absolute', left: ov.w / 2 - ov.img / 2, top: ov.h / 2 - ov.img / 2, width: ov.img, height: ov.img }} />
          </div>
        ) : null}
        <div style={{ position: 'absolute', left: W / 2, top: H / 2, width: 0, height: 0 }}>
          <Ring p={interpolate(frame, [tOpen, tOpen + 12], [0, 1], clamp)} radius={150} width={4} />
        </div>
      </div>
    </Panel>
  );
};
