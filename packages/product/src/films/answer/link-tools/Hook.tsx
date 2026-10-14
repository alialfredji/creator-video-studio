import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { logoGradient, ms } from '../../../theme';
import { BOX, LightSweep, Stage, clamp, keys, springs } from '../../../kit/talk/mk/common';
import { CREATOR, QUESTION, QUESTION_ACCENT, UI, VIDEO } from './data';

/**
 * Hook: the search phrase is the title and the thumbnail.
 *
 * Frame 0 is already the title: QUESTION stacked lowercase, heavy and tight (the talking-head
 * title rules: BR Sonoma 900, −0.06em, line-height 0.86), set in ink with "deep link" in the
 * mark's gradient, balanced onto three lines by the measured typography of the generic Question
 * scene. It holds for the whole scene (its reading time is 69 frames) while the camera eases
 * forward 3%. Cut 2's title treatment, unchanged.
 *
 * Behind it, out of focus, a 3D phone (the kit's: titanium edge, black bezel) drifts in from
 * depth at the lower right and settles behind the title. On its screen is his real Instagram
 * profile, drawn as Instagram draws an own profile: the handle in the top bar, his avatar with
 * the add-to-story badge, "35K followers", his name, the bio link in Instagram's blue (the plain
 * YouTube link the story starts from), the Professional dashboard row, Edit profile / Share
 * profile, the tabs and the grid of his real post images as 4:5 tiles. The phone settles so the
 * header reads above the title, the title sits over the light button rows, and the grid shows
 * under its last line. Nothing on the screen is a placeholder: the only count Instagram would
 * show that data.ts has is followers, so the counts row carries that one (posts and following
 * have no sourced figure and are left out rather than invented).
 *
 *   0       the title, complete; the phone far, small and soft; one soft swish as the drift starts
 *   0–42    the drift: it comes forward, turns toward us, sharpens from 16 px to 6 px of blur
 *   36–54   the light sweeps the glass; a tick as it crosses the link
 *   71      the title at +3%, the profile behind it: header above, grid below, a slow sway
 *
 * Words and figures: QUESTION, CREATOR (name, handle, followersText, avatar, grid), VIDEO.url,
 * UI.instagram (Edit profile, followers). Instagram's own labels used beyond data.ts: "Share
 * profile", "Professional dashboard" (his account has audience insights in his media kit, which
 * only a professional account gets). The status bar has no clock (no number not in data.ts).
 * No motion blur: every move is slow and the defocus does the softening.
 */

export const LEN = 72;
/** The phone has arrived behind the title. */
const LAND = 42;
/** The sweep crosses the bio link: a tick. */
const LIGHT = 44;
/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = { land: LAND, light: LIGHT } as const;

/* ------------------------------------------------------------------ title */

/**
 * Measured on cut 1's stills (answer/scenes/stage.tsx CHAR.hook): BR Sonoma Black lowercase at
 * −0.06em runs about 0.46 em a character, with 0.1 em of extra room. 740 px wide at most, so the
 * title stays inside the phone's screen at rest (and left of the reels rail), centred in the box
 * a little above the safe area's middle.
 */
const TITLE = { max: 124, width: 740, charW: 0.46, lh: 0.86, extra: 0.1, maxLines: 4, cy: 540 } as const;

/** Split words into `n` lines so the longest line is as short as it can be; among ties, the most even split. */
const splitEven = (words: string[], n: number): string[] => {
  if (n <= 1) return [words.join(' ')];
  let best: string[] = [words.join(' ')];
  let bestLongest = Infinity;
  let bestRagged = Infinity;
  const rec = (start: number, left: number, acc: string[]) => {
    if (left === 1) {
      const lines = [...acc, words.slice(start).join(' ')];
      const longest = Math.max(...lines.map((l) => l.length));
      const ragged = lines.reduce((sum, l) => sum + (longest - l.length) ** 2, 0);
      if (longest < bestLongest || (longest === bestLongest && ragged < bestRagged)) {
        bestLongest = longest;
        bestRagged = ragged;
        best = lines;
      }
      return;
    }
    for (let end = start + 1; end <= words.length - (left - 1); end++) rec(end, left - 1, [...acc, words.slice(start, end).join(' ')]);
  };
  rec(0, n, []);
  return best;
};

/** The biggest type that fits the words in TITLE.width, 1 to 4 balanced lines (fewer lines win unless one more buys 8% bigger type). */
const fitTitle = (words: string[]): { lines: string[]; size: number } => {
  const maxLines = Math.max(1, Math.min(TITLE.maxLines, words.length));
  let best = { lines: [words.join(' ')], size: 0 };
  for (let n = 1; n <= maxLines; n++) {
    const lines = splitEven(words, n);
    const longest = Math.max(...lines.map((l) => l.length));
    const size = Math.min(TITLE.max, TITLE.width / (longest * TITLE.charW + TITLE.extra));
    if (size > best.size * 1.08) best = { lines, size };
  }
  return { lines: best.lines, size: Math.floor(best.size) };
};

/** Which words carry the accent: the phrase, found once in the title's words. */
const accentIndices = (words: string[], phrase: string): Set<number> => {
  const on = new Set<number>();
  const target = phrase.toLowerCase().split(/\s+/).filter(Boolean);
  for (let i = 0; i + target.length <= words.length; i++) {
    if (target.every((w, k) => words[i + k] === w)) {
      target.forEach((_, k) => on.add(i + k));
      break;
    }
  }
  return on;
};

/** A line's words grouped into runs of ink and runs of gradient, so the phrase is one gradient, not one per word. */
const segments = (lineWords: string[], start: number, on: Set<number>): Array<{ text: string; on: boolean }> => {
  const out: Array<{ text: string; on: boolean }> = [];
  lineWords.forEach((w, j) => {
    const lit = on.has(start + j);
    const text = w + (j < lineWords.length - 1 ? ' ' : '');
    const last = out[out.length - 1];
    if (last && last.on === lit) last.text += text;
    else out.push({ text, on: lit });
  });
  return out;
};

const GRADIENT_TEXT: React.CSSProperties = { background: logoGradient, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };

const Title: React.FC<{ text: string; accent: string }> = ({ text, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const { lines, size } = fitTitle(words);
  const on = accentIndices(words, accent);
  const lh = size * TITLE.lh;
  const top = TITLE.cy - (lines.length * lh) / 2;
  // frame 0 is already set (the thumbnail); a breath of settle so the first frames are alive
  const settle = spring({ frame, fps, config: springs.settle, durationInFrames: 10 });
  let index = 0;
  return (
    <div style={{ position: 'absolute', left: 0, width: BOX.width, top, display: 'flex', flexDirection: 'column', alignItems: 'center', transformOrigin: '50% 50%', scale: String(0.985 + 0.015 * settle) }}>
      {lines.map((line, i) => {
        const lineWords = line.split(' ');
        const start = index;
        index += lineWords.length;
        return (
          <div key={i} style={{ height: lh, display: 'flex', fontSize: size, fontWeight: 900, letterSpacing: '-0.06em', lineHeight: TITLE.lh, whiteSpace: 'pre', color: ms.ink }}>
            {segments(lineWords, start, on).map((s, j) => (
              <span key={j} style={s.on ? GRADIENT_TEXT : undefined}>
                {s.text}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ phone */

/** The phone, in its own px (an iPhone's 393 × 852 pt at about 2×), drawn as the kit draws it (zero/Store). */
const PW = 820;
const PH = 1776;
const BZ = 18;
const PR = 132;
const SW = PW - 2 * BZ;
const SH = PH - 2 * BZ;
const SR = PR - BZ;

/** The phone UI's own type: the system font on the Mac that renders (Instagram on iOS sets SF). */
const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, 'Helvetica Neue', Arial, sans-serif";

/** Instagram's light-mode palette: primary text, the link blue, the secondary button fill, the separator, the story-add blue. */
const IG = { ink: '#262626', link: '#00376B', fill: '#EFEFEF', line: '#DBDBDB', blue: '#0095F6' } as const;

/**
 * The profile's layout, screen px, Instagram's own-profile spacing at 2×: the title row under
 * the status bar, the avatar with the counts beside it, name, link, the Professional dashboard
 * row, Edit profile / Share profile, the tabs, the grid of 4:5 tiles.
 */
const L = {
  bar: { y: 118, h: 88 },
  avatar: { x: 32, y: 230, d: 172 },
  stats: { x: 236, w: 516, cy: 316 },
  name: { y: 428, size: 30 },
  link: { y: 474, size: 28 },
  pro: { y: 520, h: 64 },
  buttons: { y: 596, h: 64 },
  tabs: { y: 692, h: 88 },
  grid: { y: 782, gap: 3 },
} as const;
const TILE_W = (SW - 2 * L.grid.gap) / 3;
const TILE_H = TILE_W * 1.25;

/** The phone's pose in the box: where it starts (far, lower right, turned away) and where it rests (behind the title). */
type Pose = { x: number; y: number; s: number; rx: number; ry: number; rz: number; blur: number; haze: number };
const FROM = { x: 640, y: 1150, s: 0.58, rx: 14, ry: -32, rz: -10 } as const;
/**
 * At rest the screen's header (through the bio link) sits above the title and the grid starts
 * under its last line: at 1.25× the phone's top edge is just above the canvas, so the island
 * shows and the rows the title covers are the light-grey buttons and the tabs.
 */
const TO = { x: 470, y: 830, s: 1.25, rx: 3, ry: -5, rz: 1 } as const;
const eDrift = Easing.bezier(0.25, 0, 0.15, 1);
/**
 * The phone's top and its dark island pass behind the title's lines on the way in (frames ~2–12).
 * The phone stays far (soft and hazy) until they have cleared the title, then sharpens into the
 * landing, so the title never has a dark blob under it.
 */
const CLEAR = 12;
/** Out of focus at rest: soft enough that the title owns the frame, sharp enough that his face, the blue link and the photos read. */
const REST_BLUR = 6;

/** The drift, then a slow sway and a creep forward so the phone never sits still. */
const poseAt = (frame: number): Pose => {
  const t = interpolate(frame, [0, LAND], [0, 1], { ...clamp, easing: eDrift });
  const after = Math.max(0, frame - LAND);
  const a = Math.sin((2 * Math.PI * after) / 84);
  const b = Math.sin((2 * Math.PI * after) / 84 + 1.2);
  const mix = (k: keyof typeof FROM) => FROM[k] + (TO[k] - FROM[k]) * t;
  return {
    x: mix('x'),
    y: mix('y') + 3 * b,
    s: mix('s') + 0.01 * (after / (LEN - LAND)),
    rx: mix('rx') + 0.6 * b,
    ry: mix('ry') + 1.5 * a,
    rz: mix('rz') + 0.5 * b,
    blur: keys(frame, [
      [0, 16],
      [CLEAR, 15],
      [LAND, REST_BLUR],
    ]),
    haze: keys(frame, [
      [0, 0.5],
      [CLEAR, 0.52],
      [LAND, 1],
    ]),
  };
};

/* --------------------------------------------------- Instagram's glyphs */

const stroke = (color: string, w = 2) => ({ fill: 'none', stroke: color, strokeWidth: w, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const });

/** The status bar's right-hand glyphs (no clock: no number that isn't in data.ts). */
const StatusGlyphs: React.FC = () => (
  <div style={{ position: 'absolute', right: 62, top: 50, display: 'flex', alignItems: 'center', gap: 12 }}>
    <svg width={38} height={24} viewBox="0 0 19 12">
      {[0, 1, 2, 3].map((k) => (
        <rect key={k} x={k * 5} y={9 - k * 3} width={3.4} height={3 + k * 3} rx={1} fill={IG.ink} />
      ))}
    </svg>
    <svg width={34} height={24} viewBox="0 0 17 12" fill={IG.ink}>
      <path d="M8.5 2.4c2.3 0 4.4.9 6 2.4l1.2-1.2A10.2 10.2 0 0 0 8.5.7 10.2 10.2 0 0 0 1.3 3.6l1.2 1.2a8.5 8.5 0 0 1 6-2.4Z" />
      <path d="M8.5 5.8c1.4 0 2.6.5 3.6 1.4l1.2-1.2a6.8 6.8 0 0 0-4.8-2 6.8 6.8 0 0 0-4.8 2l1.2 1.2c1-.9 2.2-1.4 3.6-1.4Z" />
      <path d="M8.5 9.1c.5 0 .9.2 1.2.5L8.5 10.8 7.3 9.6c.3-.3.7-.5 1.2-.5Z" />
    </svg>
    <div style={{ position: 'relative', width: 52, height: 25, borderRadius: 8, border: `2.5px solid rgba(38,38,38,0.4)`, boxSizing: 'border-box', padding: 2.5 }}>
      <div style={{ width: '100%', height: '100%', borderRadius: 4, background: IG.ink }} />
      <div style={{ position: 'absolute', right: -6, top: 7, width: 3, height: 8, borderRadius: 2, background: 'rgba(38,38,38,0.4)' }} />
    </div>
  </div>
);

/** The account chevron after the handle in the title row. */
const Chevron: React.FC = () => (
  <svg width={22} height={22} viewBox="0 0 24 24" {...stroke(IG.ink, 2.6)}>
    <path d="M5 9l7 7 7-7" />
  </svg>
);

/** The title row's right-hand controls: create (a plus in a rounded square) and the menu. */
const BarControls: React.FC = () => (
  <div style={{ position: 'absolute', right: 32, top: L.bar.y + (L.bar.h - 48) / 2, display: 'flex', alignItems: 'center', gap: 40 }}>
    <svg width={48} height={48} viewBox="0 0 24 24" {...stroke(IG.ink, 1.9)}>
      <rect x="3" y="3" width="18" height="18" rx="4.5" />
      <path d="M12 8v8M8 12h8" />
    </svg>
    <svg width={48} height={48} viewBox="0 0 24 24" {...stroke(IG.ink, 1.9)}>
      <path d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  </div>
);

/** The link glyph before the bio link. */
const LinkGlyph: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...stroke(IG.link, 2.2)} style={{ flexShrink: 0 }}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </svg>
);

/** The suggestions button beside Share profile: a person with a plus. */
const AddPerson: React.FC = () => (
  <svg width={34} height={34} viewBox="0 0 24 24" {...stroke(IG.ink, 1.9)}>
    <circle cx="10" cy="8" r="4" />
    <path d="M3 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    <path d="M19 8v6M16 11h6" />
  </svg>
);

/** The profile tabs' icons: grid, reels, tagged. */
const TabIcon: React.FC<{ k: number }> = ({ k }) =>
  k === 0 ? (
    <svg width={48} height={48} viewBox="0 0 24 24" {...stroke(IG.ink, 1.8)}>
      <rect x="3" y="3" width="18" height="18" rx="1.5" />
      <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
    </svg>
  ) : k === 1 ? (
    <svg width={48} height={48} viewBox="0 0 24 24" {...stroke(IG.ink, 1.8)}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <path d="M3 8.5h18M8 3l3 5.5M13.5 3l3 5.5" />
      <path d="M10 12.5v6l5-3z" fill={IG.ink} stroke="none" />
    </svg>
  ) : (
    <svg width={48} height={48} viewBox="0 0 24 24" {...stroke(IG.ink, 1.8)}>
      <path d="M12 3L4 9v12h16V9z" />
      <circle cx="12" cy="12" r="2.4" />
      <path d="M7.5 19c.8-2.4 2.4-3.6 4.5-3.6s3.7 1.2 4.5 3.6" />
    </svg>
  );

/** A secondary button as Instagram draws it: the light fill, 8 pt corners, a semibold label. */
const IgButton: React.FC<{ x: number; y: number; w: number; h: number; children: React.ReactNode }> = ({ x, y, w, h, children }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 16, background: IG.fill, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 600, letterSpacing: '-0.01em', color: IG.ink, whiteSpace: 'nowrap' }}>
    {children}
  </div>
);

/* ------------------------------------------------------------ the profile */

type Creator = { name: string; handle: string; followersText: string; avatar: string; grid: readonly string[] };

/**
 * His Instagram profile, own view, drawn as Instagram draws it (screen px). Real content only:
 * his avatar, his handle, his name, his followers, his post images; the bio link is the plain
 * YouTube link the story starts from. Instagram's labels beyond data.ts: "Share profile",
 * "Professional dashboard".
 */
const ProfileScreen: React.FC<{ creator: Creator; url: string }> = ({ creator, url }) => (
  <div style={{ position: 'absolute', inset: 0, background: ms.white, fontFamily: SYS, color: IG.ink }}>
    <StatusGlyphs />
    {/* the title row: his handle with the account chevron; create and menu on the right */}
    <div style={{ position: 'absolute', left: 32, top: L.bar.y, height: L.bar.h, display: 'flex', alignItems: 'center', gap: 10, fontSize: 44, fontWeight: 700, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
      {creator.handle}
      <Chevron />
    </div>
    <BarControls />
    {/* the avatar, with the add-to-story badge */}
    <div style={{ position: 'absolute', left: L.avatar.x, top: L.avatar.y, width: L.avatar.d, height: L.avatar.d }}>
      <Img src={staticFile(creator.avatar)} style={{ width: L.avatar.d, height: L.avatar.d, borderRadius: '50%', objectFit: 'cover', display: 'block' }} />
      <div style={{ position: 'absolute', right: -2, bottom: -2, width: 52, height: 52, borderRadius: '50%', background: ms.white, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 44, height: 44, borderRadius: '50%', background: IG.blue, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width={24} height={24} viewBox="0 0 24 24" {...stroke(ms.white, 3)}>
            <path d="M12 5v14M5 12h14" />
          </svg>
        </div>
      </div>
    </div>
    {/* the counts beside the avatar: the one count data.ts has */}
    <div style={{ position: 'absolute', left: L.stats.x, top: L.stats.cy - 44, width: L.stats.w, height: 88, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ fontSize: 38, fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.1 }}>{creator.followersText}</div>
      <div style={{ fontSize: 27, fontWeight: 400, lineHeight: 1.2, marginTop: 4 }}>{UI.instagram.followers}</div>
    </div>
    {/* his name, then the bio link in Instagram's blue */}
    <div style={{ position: 'absolute', left: 32, top: L.name.y, fontSize: L.name.size, fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1.2, whiteSpace: 'nowrap' }}>{creator.name}</div>
    <div style={{ position: 'absolute', left: 32, top: L.link.y, display: 'flex', alignItems: 'center', gap: 10, fontSize: L.link.size, fontWeight: 400, color: IG.link, lineHeight: 1.2, whiteSpace: 'nowrap' }}>
      <LinkGlyph size={26} />
      {url}
    </div>
    {/* the professional account's dashboard row, then Edit profile / Share profile and the suggestions button */}
    <IgButton x={32} y={L.pro.y} w={SW - 64} h={L.pro.h}>
      Professional dashboard
    </IgButton>
    <IgButton x={32} y={L.buttons.y} w={316} h={L.buttons.h}>
      {UI.instagram.editProfile}
    </IgButton>
    <IgButton x={360} y={L.buttons.y} w={316} h={L.buttons.h}>
      Share profile
    </IgButton>
    <IgButton x={688} y={L.buttons.y} w={64} h={L.buttons.h}>
      <AddPerson />
    </IgButton>
    {/* the tabs: grid (active), reels, tagged */}
    <div style={{ position: 'absolute', left: 0, right: 0, top: L.tabs.y, height: L.tabs.h, borderBottom: `1.5px solid ${IG.line}` }}>
      {[0, 1, 2].map((k) => (
        <div key={k} style={{ position: 'absolute', left: (SW / 6) * (2 * k + 1) - 24, top: (L.tabs.h - 48) / 2, width: 48, height: 48, opacity: k === 0 ? 1 : 0.4 }}>
          <TabIcon k={k} />
        </div>
      ))}
      <div style={{ position: 'absolute', left: 0, bottom: -1.5, width: SW / 3, height: 3, background: IG.ink }} />
    </div>
    {/* the grid: his real post images as Instagram's 4:5 tiles */}
    {creator.grid.map((src, i) => (
      <div key={src} style={{ position: 'absolute', left: (i % 3) * (TILE_W + L.grid.gap), top: L.grid.y + Math.floor(i / 3) * (TILE_H + L.grid.gap), width: TILE_W, height: TILE_H, overflow: 'hidden', background: IG.fill }}>
        <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      </div>
    ))}
  </div>
);

/* ------------------------------------------------------------------ phone */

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
        {/* the light crossing the glass: tinted, since white on the white screen would not show (common.tsx) */}
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
          <LightSweep p={gloss} opacity={0.22} width={0.3} />
        </div>
      </div>
    </div>
  </div>
);

/** The phone under its own lens, out of focus: the defocus and the haze sit on a 2D wrapper, the 3D inside it. */
const PhoneLayer: React.FC<{ creator: Creator; url: string }> = ({ creator, url }) => {
  const frame = useCurrentFrame();
  const p = poseAt(frame);
  const sweep = interpolate(frame, [LIGHT - 8, LIGHT + 10], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  return (
    <div style={{ position: 'absolute', inset: 0, filter: `blur(${p.blur.toFixed(2)}px)`, opacity: p.haze }}>
      <div style={{ position: 'absolute', inset: 0, perspective: 2200, perspectiveOrigin: `${TO.x}px ${TO.y}px` }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 0,
            height: 0,
            transformStyle: 'preserve-3d',
            transformOrigin: '0 0',
            transform: `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) scale3d(${p.s.toFixed(4)}, ${p.s.toFixed(4)}, ${p.s.toFixed(4)}) rotateX(${p.rx.toFixed(3)}deg) rotateY(${p.ry.toFixed(3)}deg) rotateZ(${p.rz.toFixed(3)}deg) translate3d(${-PW / 2}px, ${-PH / 2}px, 0)`,
          }}
        >
          <Phone gloss={sweep}>
            <ProfileScreen creator={creator} url={url} />
          </Phone>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------- scene */

/** The camera: a steady 3% push over the scene, about the title. */
const Push: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const push = interpolate(frame, [0, LEN - 1], [1, 1.03], clamp);
  return (
    <div style={{ position: 'absolute', inset: 0, transformOrigin: `${BOX.width / 2}px ${TITLE.cy}px`, transform: `scale(${push.toFixed(4)})` }}>
      {children}
    </div>
  );
};

export const Hook: React.FC<{ question?: string; accent?: string; creator?: Creator; url?: string }> = ({ question = QUESTION, accent = QUESTION_ACCENT, creator = CREATOR, url = VIDEO.url }) => (
  <Stage
    drift={false}
    blur={0}
    sfx={
      <>
        {/* one soft swish as the phone starts its drift (frame 0, so the film doesn't open on silence) */}
        <Sfx src={asmr.swishSoft} at={0} volume={0.22} />
        {/* the light crosses the bio link */}
        <Sfx src={asmr.tick(1)} at={LIGHT} volume={0.3} />
      </>
    }
  >
    <Push>
      <PhoneLayer creator={creator} url={url} />
      <Title text={question} accent={accent} />
    </Push>
  </Stage>
);
