import React from 'react';
import { Easing, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { PANEL, Panel, Ring, clamp } from '../Panel';
import { Composer } from '../../../scenes/ChatThread';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { LogoMark } from '../../../lib/Logo';
import { Sfx } from '../../../lib/Sfx';
import { asmr, typingFrames } from '../../../lib/asmr';
import { font, logoGradient, ms } from '../../../theme';
import { OutlierCard } from './common';
import { OUTLIERS, SAVE, SCRIPT, creator } from './data';
import { wall } from '../../../data/memory';
import { compact } from '../../../lib/format';

/**
 * "Ask Claude to turn it into your own script" (split, 93 frames; the film holds the first 16 back while
 * the camera pulls out of the `start` zoom, so this draws 77, from "to").
 *
 * Mustafa on cut 1: "when we ask it to save the idea it needs to show how Claude generated the idea and
 * then you can ask a follow-up question to Claude in the chat to save the idea". So script → voice → save
 * are ONE Claude conversation, drawn the way Claude's app draws a thread: the user's message in a grey
 * bubble on the right (its attachment above it), Claude's reply as plain text on the ground under Claude's
 * mark, Mysocial tool calls as compact rows (the connector, the tool's name, a spinner, then a tick), and
 * the composer docked at the bottom.
 *
 * This beat (two states):
 *   to … own   the approved composer (home base: Composer 940 wide, 2 rows, 46 px, panel top 186) flies in
 *              with the picked outlier pinned to its top edge (as in `ask`), and his words type in after the
 *              blue Mysocial mention: "Turn it into my own script". It sends on "into".
 *   own        the message lifts out of the composer into his bubble at the top of the thread (the post
 *              rides above it as the attachment), the composer drops and docks at the bottom of the panel;
 *              Claude's mark pops under it, thinking.
 *   script     the first Mysocial tool row slides in, running: search_content (it ticks on "experience",
 *              in Voice.tsx).
 *
 * This file also holds the thread they share (exported below): the layout, the camera, the composer's dock,
 * the rows, the bubbles and the streamed text. Voice.tsx and Save.tsx draw the same `Thread`, so the cuts
 * between the three beats are the same picture on both sides.
 *
 * Truth:
 * - The typed prompt is his line in the first person. Claude's words are only data.ts SCRIPT (intro, hook,
 *   lines, close) and SAVE (reply); the tool names are real Mysocial MCP tools (search_content,
 *   get_brand_identity, save_content_idea); "Mysocial" and "Ask anything" are product labels.
 * - ILLUSTRATIVE (staged, see data.ts): the exact prompt; which tools Claude calls and when (SCRIPT was
 *   written from his posts' voice and his audience's ask, so search_content and his voice are the honest
 *   picture, but the calls on screen are drawn, not a recording); the post riding the composer (in Claude it
 *   is named through Mysocial); the streaming. The outlier is OutlierCard's anonymous card (its real cover,
 *   views, 27×). The save is illustrative until he approves a real one.
 */

/* ================================================================== the shared thread */

export const W = PANEL.width; // 940
export const H = PANEL.height; // 670

/** The approved composer at rest (show / open / find / ask): 940 wide, 2 rows, 46 px, a 940 × 298 box at panel (0, 186). */
export const REST = { top: 186, rows: 2, fontSize: 46, h: 298 } as const;
/** Docked at the bottom of the panel once the thread exists: the same composer, scaled, centred. */
export const DOCK = { s: 0.74, top: 446, left: (W - W * 0.74) / 2 } as const;
/** The thread shows above the dock: panel y 0 … VIEW_B, faded at both ends. VIEW_CY is the camera's anchor line. */
export const VIEW_B = DOCK.top - 2;
export const VIEW_CY = 215;

/** Content box (world px; the camera maps world to panel). Claude's reply runs in a column right of its mark. */
export const X = { left: 24, right: 916, col: 92 } as const;
const COL_W = X.right - X.col; // 824

/** Every block of the thread, top to bottom (world y). Heights are fixed so the camera can aim at them. */
export const L = {
  att: { top: 0, w: 80, h: (80 * 16) / 9 },
  bub1: { top: 154, h: 96 },
  r1: { top: 282, h: 80 },
  strip: { top: 378, h: 92 },
  r2: { top: 490, h: 80 },
  voice: { top: 584, h: 76 },
  intro: { top: 690, h: 96 },
  hook: { top: 806, h: 189 },
  lines: [
    { top: 1019, h: 96 },
    { top: 1131, h: 96 },
    { top: 1243, h: 96 },
  ],
  close: { top: 1355, h: 96 },
  bub2: { top: 1483, h: 96 },
  r3: { top: 1611, h: 80 },
  reply2: { top: 1707, h: 52 },
} as const;

/** Type. Bubbles 40, rows 40, the hook 56 bold (the line that must read), the rest of the reply 38. */
const BUBBLE = { size: 40, line: 48, padY: 24, padX: 34, radius: 34, bg: '#e8e8ed' } as const;
const ROW = { h: 80, size: 40, logo: 40 } as const;
const BODY = { size: 38, line: 48 } as const;
const HOOK = { size: 56, line: 63, bar: 6, gap: 24 } as const;

/** The camera as Script.tsx ends (and Voice.tsx starts), and as Voice.tsx ends (and Save.tsx starts). */
export const SCRIPT_CAM = { fy: 200, z: 1 } as const;
export const VOICE_CAM = { fy: 806, z: 0.98 } as const;

/** The film frame his voice's waveform stops moving and is kept (Voice.tsx: get_brand_identity ticks, film 965 + 80, on "voice"). */
export const VOICE_FREEZE = 1045;

/**
 * His reels that come out of search_content (Voice.tsx): his three real TikToks (public/posts/tt-*.mp4,
 * 576×1024), playing muted. Mustafa on cut 2: "you're actually just showing quote images, not actual video
 * reels, which is contradicting because we're speaking about reels." `at` is the second each one is showing
 * when "experience" is said (a lively moment: a gesture to the camera); they play on from there in film time.
 * Only self-control carries a number: its views (data/memory.ts wall, read_post_brief).
 */
export const REELS = [
  { key: 'tt-loneliest', at: 13 },
  { key: 'tt-selfcontrol', at: 11, views: wall['tt-selfcontrol'].views },
  { key: 'tt-rightperson', at: 23 },
] as const;
/** The film frame of "experience" (take.json: 993): each reel shows its `at` second there. */
const REEL_ANCHOR = 993;
/** The reels as kept in the reply once search_content is done: a strip of 9:16 thumbnails under its row (world px, centre). */
export const STRIP = { w: 52, h: 92, gap: 12 } as const;
export const stripPose = (k: number) => ({ x: X.col + STRIP.w / 2 + k * (STRIP.w + STRIP.gap), y: L.strip.top + STRIP.h / 2 });

/* ------------------------------------------------------------------ his voice (real loudness) */

/**
 * His voice, frame by frame (film frames 930–1070): loudness of the take's audio per 1/30 s (ffmpeg, mono
 * 48 kHz, RMS per frame, dB over a 40 dB range; 0 = 40 dB under the loudest frame, 1 = the loudest). Real:
 * it moves with "and your voice" and goes flat when he stops. The bars' look is the drawing.
 */
const ENV_FROM = 930;
const ENV = [
  0.79, 0.88, 0.82, 0.68, 0.46, 0.25, 0.5, 0.75, 0.84, 0.85, 0.85, 0.87, 0.84, 0.78, 0.62, 0.67, 0.72, 0.73, 0.26, 0.35, 0.34, 0.75, 0.8, 0.75, 0.7, 0.7, 0.45, 0.14, 0.36, 0, 0, 0.15, 0.37, 0,
  0, 0, 0.59, 0.85, 0.95, 1, 0.95, 0.89, 0.78, 0.79, 0.78, 0.91, 0.93, 0.88, 0.86, 0.82, 0.77, 0.79, 0.85, 0.97, 1, 0.98, 0.96, 0.97, 0.98, 0.93, 0.71, 0.35, 0.57, 0.82, 0.59, 0.3, 0.73, 0.78,
  0.63, 0.01, 0.33, 0.73, 0.81, 0.8, 0.78, 0.74, 0.71, 0.75, 0.73, 0.69, 0.68, 0.61, 0.56, 0.55, 0.45, 0.44, 0.61, 0.64, 0.63, 0.58, 0.42, 0, 0, 0.13, 0.4, 0.76, 0.81, 0.81, 0.82, 0.77, 0.74, 0.73,
  0.7, 0.73, 0.86, 0.88, 0.85, 0.83, 0.83, 0.86, 0.84, 0.73, 0.67, 0.68, 0.69, 0.71, 0.76, 0.8, 0.76, 0.73, 0.64, 0.52, 0.48, 0.58, 0.69, 0.67, 0.62, 0.47, 0.15, 0, 0, 0, 0, 0, 0.34, 0.74, 0.8,
  0.78, 0.81, 0.79, 0.67,
];
/** Loudness at a film frame (linear between frames), shaped for bars: quiet → a floor, speech → tall. */
export const level = (filmFrame: number) => {
  const i = filmFrame - ENV_FROM;
  const a = ENV[Math.max(0, Math.min(ENV.length - 1, Math.floor(i)))];
  const b = ENV[Math.max(0, Math.min(ENV.length - 1, Math.ceil(i)))];
  const v = a + (b - a) * (i - Math.floor(i));
  return Math.pow(Math.max(0, (v - 0.3) / 0.7), 1.5);
};
const BARS = 30;

/* ------------------------------------------------------------------ helpers */

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Keyframes [frame, value] with easing between them (clamped at both ends). */
export const track = (frame: number, pts: Array<[number, number]>, easing: (t: number) => number = Easing.inOut(Easing.cubic)) => {
  const out: Array<[number, number]> = [];
  for (const p of pts) {
    if (out.length && p[0] <= out[out.length - 1][0]) out[out.length - 1] = [out[out.length - 1][0], p[1]];
    else out.push(p);
  }
  if (frame <= out[0][0]) return out[0][1];
  for (let i = 1; i < out.length; i++) {
    if (frame <= out[i][0]) {
      const t = (frame - out[i - 1][0]) / (out[i][0] - out[i - 1][0]);
      return lerp(out[i - 1][1], out[i][1], easing(t));
    }
  }
  return out[out.length - 1][1];
};
/** Even arrival frames for n words between two frames. */
export const sched = (from: number, to: number, n: number) => (i: number) => from + (n <= 1 ? 0 : (i * (to - from)) / (n - 1));
/** Already there (a block streamed in an earlier beat). */
export const DONE = () => -1000;

/** The rig's slow 3D drift, on the film's clock so it carries across script → voice → save without a jump. */
export const rigDrift = (g: number) => ({ rx: 1.1 * Math.sin(g / 53), ry: 1.5 * Math.sin(g / 67 + 0.7) });

/* ------------------------------------------------------------------ pieces */

/** Words arriving one by one (a reply streaming): each fades and rises in, blurred, the mark's blue at first. */
const Words: React.FC<{ text: string; at: (i: number) => number; frame: number; color?: string; style: React.CSSProperties }> = ({ text, at, frame, color = ms.ink, style }) => (
  <div style={style}>
    {text.split(' ').map((w, i) => {
      const a = at(i);
      const p = interpolate(frame, [a, a + 4], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
      const fresh = interpolate(frame, [a + 2, a + 9], [0, 1], clamp);
      return (
        <React.Fragment key={i}>
          {i > 0 ? ' ' : null}
          <span style={{ position: 'relative', top: `${(1 - p) * 0.18}em`, opacity: p, filter: p > 0 && p < 1 ? `blur(${(1 - p) * 5}px)` : undefined, color: fresh < 1 ? mix(ms.logo.c, color, fresh) : color }}>{w}</span>
        </React.Fragment>
      );
    })}
  </div>
);

/** A spinner: an arc going round, as Claude shows a tool call running. */
const Spinner: React.FC<{ size: number; frame: number }> = ({ size, frame }) => (
  <svg viewBox="0 0 24 24" style={{ width: size, height: size, transform: `rotate(${frame * 14}deg)` }}>
    <circle cx={12} cy={12} r={9} fill="none" stroke={ms.line} strokeWidth={2.6} />
    <path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke={ms.logo.c} strokeWidth={2.6} strokeLinecap="round" />
  </svg>
);

/** The tick on a finished tool call: the mark's gradient disc with a white check. */
const Tick: React.FC<{ size: number; p: number }> = ({ size, p }) => (
  <div style={{ width: size, height: size, borderRadius: '50%', background: logoGradient, display: 'grid', placeItems: 'center', transform: `scale(${p})`, boxShadow: `0 6px 16px rgba(37,110,255,${0.25 * p})` }}>
    <svg viewBox="0 0 24 24" style={{ width: size * 0.62, height: size * 0.62 }}>
      <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={24} strokeDashoffset={24 * (1 - Math.min(1, p))} />
    </svg>
  </div>
);

export type RowState = { in: number; done: number };

/**
 * A Mysocial tool call in Claude's reply: the connector's mark, "Mysocial", the tool's name, and the status
 * (a spinner while it runs, the name shimmering; a tick when it is done).
 */
export const ToolRow: React.FC<{ tool: string; s: RowState; frame: number; style?: React.CSSProperties }> = ({ tool, s, frame, style }) => {
  const running = s.done < 1;
  const tick = spring({ frame: Math.round(s.done * 14), fps: 30, config: { damping: 11, mass: 0.45, stiffness: 200 }, durationInFrames: 14 });
  const shimmer = ((frame * 4) % 300) - 100;
  return (
    <div
      style={{
        position: 'absolute',
        height: ROW.h,
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '0 22px 0 22px',
        boxSizing: 'border-box',
        borderRadius: 24,
        background: ms.white,
        border: `1.5px solid ${ms.line}`,
        boxShadow: '0 14px 34px rgba(29,29,31,0.07), 0 3px 8px rgba(29,29,31,0.04)',
        fontFamily: font.sans,
        fontSize: ROW.size,
        letterSpacing: '-0.02em',
        whiteSpace: 'nowrap',
        opacity: Math.min(1, s.in * 1.6),
        transform: `translateY(${(1 - s.in) * 18}px) scale(${0.94 + 0.06 * s.in})`,
        transformOrigin: '0% 50%',
        ...style,
      }}
    >
      <LogoMark size={ROW.logo} />
      <span style={{ fontWeight: 650, color: ms.ink }}>Mysocial</span>
      <span
        style={
          running
            ? { fontWeight: 500, color: 'transparent', backgroundImage: `linear-gradient(90deg, ${ms.ink2} 0%, ${ms.ink2} 35%, #d2d2d7 50%, ${ms.ink2} 65%, ${ms.ink2} 100%)`, backgroundSize: '300% 100%', backgroundPosition: `${-shimmer}% 0`, WebkitBackgroundClip: 'text', backgroundClip: 'text' }
            : { fontWeight: 500, color: ms.ink2 }
        }
      >
        {tool}
      </span>
      <div style={{ position: 'relative', width: 44, height: 44, marginLeft: 6 }}>
        {running ? (
          <div style={{ position: 'absolute', inset: 4, opacity: 1 - s.done }}>
            <Spinner size={36} frame={frame} />
          </div>
        ) : null}
        {s.done > 0 ? (
          <div style={{ position: 'absolute', inset: 0 }}>
            <Tick size={44} p={tick} />
            <Ring p={interpolate(s.done * 14, [0, 13], [0, 1], clamp)} radius={34} width={3} />
          </div>
        ) : null}
      </div>
    </div>
  );
};

/** His message: a grey bubble on the right of the thread. */
export const Bubble: React.FC<{ text: string; style?: React.CSSProperties }> = ({ text, style }) => (
  <div
    style={{
      position: 'absolute',
      right: W - X.right,
      padding: `${BUBBLE.padY}px ${BUBBLE.padX}px`,
      borderRadius: BUBBLE.radius,
      background: BUBBLE.bg,
      fontFamily: font.sans,
      fontSize: BUBBLE.size,
      lineHeight: `${BUBBLE.line}px`,
      fontWeight: 500,
      letterSpacing: '-0.02em',
      color: ms.ink,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {text}
  </div>
);

/** Claude's mark beside its reply; `work` (0–1) is the thinking glow while it writes. */
export const ClaudeMark: React.FC<{ p: number; work: number; frame: number; top: number; ring?: number }> = ({ p, work, frame, top, ring = 0 }) => {
  if (p <= 0) return null;
  const breathe = 1 + 0.07 * Math.sin(frame / 2.8) * work;
  const glow = work * (0.65 + 0.35 * Math.sin(frame / 2.8));
  return (
    <div style={{ position: 'absolute', left: X.left, top: top + (ROW.h - 52) / 2, width: 52, height: 52 }}>
      <div style={{ position: 'absolute', inset: -34, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(217,119,87,${0.32 * glow}) 0%, rgba(217,119,87,0) 100%)` }} />
      <div style={{ position: 'absolute', inset: 0, opacity: Math.min(1, p * 1.6), transform: `scale(${p * breathe}) rotate(${(1 - p) * -40 + work * Math.sin(frame / 9) * 6}deg)` }}>
        <BrandGlyph name="claude" size={52} uid={`zi-thread-${top}`} style={{ boxShadow: '0 12px 28px rgba(217,119,87,0.26), 0 3px 8px rgba(29,29,31,0.08)' }} />
      </div>
      <Ring p={ring} radius={36} color="#d97757" width={3} />
    </div>
  );
};

/**
 * One of his reels as a 9:16 video card, playing muted on the film's clock (the fan in Voice.tsx, the strip
 * after it): the TikTok mark and, on self-control, its views at the foot once the card is big enough to read.
 * `g` is the film frame and `frame` the scene's, so the video's trim is constant within a scene.
 */
export const ReelTile: React.FC<{ reel: (typeof REELS)[number]; w: number; h: number; g: number; frame: number; radius?: number; glow?: number }> = ({ reel, w, h, g, frame, radius = 14, glow = 0 }) => {
  const trimBefore = Math.max(0, Math.round(reel.at * 30 + (g - frame) - REEL_ANCHOR));
  const u = w / 200;
  const label = interpolate(w, [90, 150], [0, 1], clamp);
  const views = 'views' in reel ? reel.views : undefined;
  return (
    <div style={{ position: 'relative', width: w, height: h, borderRadius: radius, overflow: 'hidden', background: '#111', boxShadow: `0 18px 40px rgba(29,29,31,0.22), 0 4px 10px rgba(29,29,31,0.10), 0 0 ${30 * glow}px rgba(86,204,242,${0.8 * glow})` }}>
      <OffthreadVideo muted src={staticFile(`posts/${reel.key}.mp4`)} trimBefore={trimBefore} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      {label > 0 ? (
        <>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '34%', background: 'linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.7))', opacity: label }} />
          <div style={{ position: 'absolute', left: 14 * u, bottom: 14 * u, display: 'flex', alignItems: 'center', gap: 9 * u, opacity: label, fontFamily: font.sans, color: '#fff', fontWeight: 650, fontSize: 25 * u, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
            <BrandGlyph name="tiktok" size={40 * u} uid={`reel-${reel.key}`} />
            {views ? <span>{compact(views)} views</span> : null}
          </div>
        </>
      ) : null}
    </div>
  );
};

/** His avatar and the waveform of his voice (get_brand_identity's result in Voice.tsx). */
export const VoiceBlock: React.FC<{ p: number; g: number; freeze: number; pulse: number }> = ({ p, g, freeze, pulse }) => {
  if (p <= 0) return null;
  const AV = L.voice.h;
  const now = Math.min(g, freeze);
  const live = g < freeze;
  const loud = level(now);
  return (
    <div style={{ position: 'absolute', left: X.col, top: L.voice.top, height: AV, opacity: Math.min(1, p * 1.6) }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: AV, height: AV, transform: `scale(${0.5 + 0.5 * p})` }}>
        <div style={{ position: 'absolute', inset: -10 - 12 * loud * (live ? 1 : 0), borderRadius: '50%', background: `radial-gradient(closest-side, rgba(86,204,242,${live ? 0.5 * loud : 0}) 55%, rgba(37,110,255,0) 100%)` }} />
        <Img src={staticFile(creator.avatar)} style={{ position: 'absolute', inset: 0, width: AV, height: AV, borderRadius: '50%', objectFit: 'cover', border: `3px solid ${ms.white}`, boxSizing: 'border-box', boxShadow: '0 10px 24px rgba(29,29,31,0.16), 0 2px 6px rgba(29,29,31,0.08)' }} />
        <Ring p={pulse} radius={AV * 0.62} width={4} />
      </div>
      {/* one bar per frame of what he was saying, newest on the right; kept as it was when the call finished */}
      <div style={{ position: 'absolute', left: AV + 22, top: 0, height: AV, display: 'flex', alignItems: 'center', gap: 7 }}>
        {Array.from({ length: BARS }, (_, j) => {
          const v = level(now - (BARS - 1 - j));
          const reveal = interpolate(p * BARS - (BARS - 1 - j) * 0.45, [0, 1], [0, 1], clamp);
          return <div key={j} style={{ width: 9, height: Math.max(9, AV * 0.95 * v * reveal), borderRadius: 5, background: logoGradient, opacity: 0.35 + 0.65 * reveal }} />;
        })}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ the thread */

export type TextKey = 'intro' | 'hook' | 'l0' | 'l1' | 'l2' | 'close' | 'reply2';

export type ThreadState = {
  /** Camera: the world y on the view's anchor line (VIEW_CY), and the zoom about it. */
  fy: number;
  z: number;
  /** Film frame (the drift, the waveform). */
  g: number;
  att?: number;
  bub1?: number;
  mark1?: number;
  mark1Ring?: number;
  work1?: number;
  r1?: RowState;
  /** How many of his reels sit in the strip under search_content, counted from the right (Voice.tsx folds them in right to left; 3 = all). */
  strip?: number;
  r2?: RowState;
  voice?: number;
  voicePulse?: number;
  /** When each word of a reply block arrives; a block without an entry isn't drawn. */
  text?: Partial<Record<TextKey, (i: number) => number>>;
  /** The hook landing (0–1): a soft light behind it and the bar brightening, gone again at 1. */
  hookLand?: number;
  bub2?: number;
  mark2?: number;
  mark2Ring?: number;
  work2?: number;
  r3?: RowState;
  /** The whole thread receding (Save.tsx, as the idea lifts out of it). */
  dim?: number;
};

const STREAM_TEXT: Record<Exclude<TextKey, 'hook'>, { text: string; top: number; bold?: boolean; color?: string; size?: number }> = {
  intro: { text: SCRIPT.intro, top: L.intro.top, color: ms.ink2 },
  l0: { text: SCRIPT.lines[0], top: L.lines[0].top },
  l1: { text: SCRIPT.lines[1], top: L.lines[1].top },
  l2: { text: SCRIPT.lines[2], top: L.lines[2].top },
  close: { text: SCRIPT.close, top: L.close.top, bold: true },
  reply2: { text: SAVE.reply, top: L.reply2.top, size: 40 },
};

/**
 * The conversation: world px under a camera (fy, z) and a slow 3D drift, masked to the space above the dock.
 * `children` draw in world px too (the flying bubble in Script, the fan in Voice); `over` draws in panel px
 * above the thread and under the dock.
 */
export const Thread: React.FC<{ s: ThreadState; children?: React.ReactNode; dock?: React.ReactNode; over?: React.ReactNode }> = ({ s, children, dock, over }) => {
  const frame = useCurrentFrame();
  const d = rigDrift(s.g);
  const dim = s.dim ?? 0;
  const t = s.text ?? {};
  const fade = `linear-gradient(to bottom, transparent 0px, #000 24px, #000 ${VIEW_B - 46}px, transparent ${VIEW_B}px)`;
  return (
    <div style={{ position: 'absolute', inset: 0, perspective: 2400, perspectiveOrigin: `${W / 2}px ${H / 2}px` }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: `${W / 2}px ${H / 2}px`,
          transform: `rotateX(${d.rx + 6 * dim}deg) rotateY(${d.ry}deg) translateZ(${-260 * dim}px)`,
          opacity: 1 - dim,
          filter: dim > 0 ? `blur(${(dim * 9).toFixed(2)}px)` : undefined,
        }}
      >
        {/* the conversation */}
        <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: VIEW_B, WebkitMaskImage: fade, maskImage: fade }}>
          <div style={{ position: 'absolute', inset: 0, perspective: 2000, perspectiveOrigin: `${W / 2}px ${VIEW_CY}px` }}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: W,
                height: 0,
                transformStyle: 'preserve-3d',
                transformOrigin: '0 0',
                transform: `translate(${W / 2}px, ${VIEW_CY}px) scale(${s.z}) translate(${-W / 2}px, ${-s.fy}px)`,
              }}
            >
              {/* his first message: the picked post above the bubble */}
              {s.att ? (
                <div style={{ position: 'absolute', left: X.right - L.att.w, top: L.att.top, opacity: s.att }}>
                  <OutlierCard o={OUTLIERS[0]} width={L.att.w} lit={1} seed={0} style={{ boxShadow: '0 12px 28px rgba(29,29,31,0.18)' }} />
                </div>
              ) : null}
              {s.bub1 ? <Bubble text="Turn it into my own script" style={{ top: L.bub1.top, opacity: s.bub1 }} /> : null}

              {/* Claude's reply */}
              <ClaudeMark p={s.mark1 ?? 0} work={s.work1 ?? 0} ring={s.mark1Ring} frame={s.g} top={L.r1.top} />
              {s.r1 && s.r1.in > 0 ? <ToolRow tool="search_content" s={s.r1} frame={s.g} style={{ left: X.col, top: L.r1.top }} /> : null}
              {s.strip && L.strip.top + L.strip.h > s.fy - VIEW_CY / s.z - 40 // not drawn (or decoded) once scrolled away
                ? REELS.map((r, k) => {
                    if (k < REELS.length - (s.strip ?? 0)) return null;
                    const p = stripPose(k);
                    return (
                      <div key={r.key} style={{ position: 'absolute', left: p.x - STRIP.w / 2, top: p.y - STRIP.h / 2 }}>
                        <ReelTile reel={r} w={STRIP.w} h={STRIP.h} g={s.g} frame={frame} radius={10} />
                      </div>
                    );
                  })
                : null}
              {s.r2 && s.r2.in > 0 ? <ToolRow tool="get_brand_identity" s={s.r2} frame={s.g} style={{ left: X.col, top: L.r2.top }} /> : null}
              <VoiceBlock p={s.voice ?? 0} g={s.g} freeze={VOICE_FREEZE} pulse={s.voicePulse ?? 0} />

              {(['intro', 'l0', 'l1', 'l2', 'close'] as const).map((k) =>
                t[k] ? (
                  <Words
                    key={k}
                    text={STREAM_TEXT[k].text}
                    at={t[k]!}
                    frame={frame}
                    color={STREAM_TEXT[k].color}
                    style={{ position: 'absolute', left: X.col, top: STREAM_TEXT[k].top, width: COL_W, fontFamily: font.sans, fontSize: BODY.size, lineHeight: `${BODY.line}px`, fontWeight: STREAM_TEXT[k].bold ? 700 : 450, letterSpacing: '-0.02em' }}
                  />
                ) : null,
              )}
              {t.hook ? (
                <div style={{ position: 'absolute', left: X.col, top: L.hook.top, width: COL_W, height: L.hook.h }}>
                  {s.hookLand ? (
                    <div style={{ position: 'absolute', left: -120, right: -80, top: -90, bottom: -90, background: `radial-gradient(closest-side, rgba(86,204,242,${0.3 * Math.sin(Math.PI * s.hookLand)}) 0%, rgba(61,155,249,${0.12 * Math.sin(Math.PI * s.hookLand)}) 55%, rgba(37,110,255,0) 100%)` }} />
                  ) : null}
                  <div style={{ position: 'absolute', left: 0, top: 4, bottom: 4, width: HOOK.bar, borderRadius: HOOK.bar, background: `linear-gradient(180deg, ${ms.logo.a}, ${ms.logo.c})`, opacity: interpolate(frame, [t.hook(0), t.hook(0) + 5], [0, 1], clamp), boxShadow: `0 0 ${18 * Math.sin(Math.PI * (s.hookLand ?? 0))}px rgba(61,155,249,0.8)` }} />
                  <Words
                    text={SCRIPT.hook}
                    at={t.hook}
                    frame={frame}
                    style={{ position: 'absolute', left: HOOK.bar + HOOK.gap, top: 0, right: 0, fontFamily: font.sans, fontSize: HOOK.size, lineHeight: `${HOOK.line}px`, fontWeight: 700, letterSpacing: '-0.035em', color: ms.ink }}
                  />
                </div>
              ) : null}

              {/* the follow-up */}
              {s.bub2 ? <Bubble text={SAVE.ask} style={{ top: L.bub2.top, opacity: s.bub2 }} /> : null}
              <ClaudeMark p={s.mark2 ?? 0} work={s.work2 ?? 0} ring={s.mark2Ring} frame={s.g} top={L.r3.top} />
              {s.r3 && s.r3.in > 0 ? <ToolRow tool={SAVE.tool} s={s.r3} frame={s.g} style={{ left: X.col, top: L.r3.top }} /> : null}
              {t.reply2 ? (
                <Words text={SAVE.reply} at={t.reply2} frame={frame} style={{ position: 'absolute', left: X.col, top: L.reply2.top, width: COL_W, fontFamily: font.sans, fontSize: 40, lineHeight: '50px', fontWeight: 500, letterSpacing: '-0.02em' }} />
              ) : null}

              {children}
            </div>
          </div>
        </div>
        {dock}
        {over ? <div style={{ position: 'absolute', inset: 0, perspective: 1600, perspectiveOrigin: `${W / 2}px ${VIEW_CY}px` }}>{over}</div> : null}
      </div>
    </div>
  );
};

/** A world point (thread px) in panel px under the camera (fy, z), for things drawn over the thread. */
export const toPanel = (wx: number, wy: number, cam: { fy: number; z: number }) => ({ x: W / 2 + (wx - W / 2) * cam.z, y: VIEW_CY + (wy - cam.fy) * cam.z });

/**
 * The composer: at rest (p 0: panel top 186, full width, as show/open/find/ask leave it) or docked at the
 * bottom of the panel (p 1). Everything else is Composer's own props.
 */
export const Dock: React.FC<{ p: number; text: string; typed: number; draft: number; placeholder: number; ready: boolean; sent?: number; style?: React.CSSProperties }> = ({ p, text, typed, draft, placeholder, ready, sent = 0, style }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: 0,
      transformOrigin: '0 0',
      transform: `translate(${lerp(0, DOCK.left, p)}px, ${lerp(REST.top, DOCK.top, p)}px) scale(${lerp(1, DOCK.s, p)})`,
      ...style,
    }}
  >
    <Composer
      text={text}
      typed={typed}
      ready={ready}
      draft={draft}
      placeholder={placeholder}
      width={W}
      rows={REST.rows}
      fontSize={REST.fontSize}
      textStyle={{ translate: `0 ${-sent * 40}px` }}
      sendStyle={{ scale: String(1 + 0.25 * Math.sin(Math.min(1, sent) * Math.PI)) }}
    />
  </div>
);

/** Where the composer's typed text starts (panel px, at rest): border 2 + padding 56, after the mention (logo 48, gap 15, "Mysocial", margin 23). */
export const TEXT_AT_REST = { x: 349, y: REST.top + 2 + 44 } as const;

/* ================================================================== the beat */

const PROMPT = 'Turn it into my own script';
/** The picked post tucked onto the composer's top-left edge, as in `ask` (110 wide, tilted). */
const SLOT = { w: 110, x: 112, rz: -6 };
const SLOT_Y = REST.top + 22 - (SLOT.w * 16) / 9 / 2;
/** Its place in the thread, above his bubble. */
const ATT_X = X.right - L.att.w / 2;
const ATT_Y = L.att.top + L.att.h / 2;

export const Script: React.FC<GraphicProps> = ({ at, frames, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sp = (f: number, config: { damping: number; mass: number; stiffness?: number } = { damping: 200, mass: 0.6 }, d = 12) =>
    spring({ frame: frame - f, fps, config, durationInFrames: d });

  // His words: "to@8 turn@16 it@24 into@33 your@40 own@51 script@59" (held 16).
  const SEND = Math.max(28, Math.min(at('into') + 2, at('own') - 14)); // 35
  const TYPE_START = 3;
  const TYPE_END = SEND - 3;
  const MARK = at('own') - 2; // 49: Claude's mark pops under his bubble
  const ROW1 = Math.min(frames - 12, at('script') - 1); // 58: the first tool call, running

  /* the composer: in, typing, sent, docking */
  const enter = sp(-3, { damping: 200, mass: 0.6 }, 10); // already on its way in on the first visible frame, as in `ask`
  const typed = interpolate(frame, [TYPE_START, TYPE_END], [0, 1], clamp);
  const sent = sp(SEND, { damping: 200, mass: 0.6 }, 10);
  const dock = sp(SEND + 2, { damping: 200, mass: 0.75 }, 16);
  const keys = typingFrames(TYPE_START, TYPE_END, 2, 'zi-script');

  /* the attachment: pinned on the composer, then up into the thread above his bubble */
  const pin = sp(2, { damping: 15, mass: 0.6, stiffness: 190 }, 16);
  const attFly = sp(SEND, { damping: 200, mass: 0.7 }, 15);
  const attW = lerp(SLOT.w, L.att.w, attFly);
  const attX = lerp(SLOT.x, ATT_X, attFly);
  const attY = lerp(SLOT_Y + (SLOT.w * 16) / 9 / 2, ATT_Y, attFly);
  const attArc = Math.sin(Math.PI * attFly) * -40;

  /* his message: lifts out of the composer's text line into the bubble */
  const bubFly = sp(SEND + 1, { damping: 200, mass: 0.7 }, 15);
  const BUB_W_EST = 528; // the bubble's width (26 characters at 40 px + padding), measured on a still
  const fromX = TEXT_AT_REST.x - (X.right - BUB_W_EST + BUBBLE.padX);
  const fromY = TEXT_AT_REST.y - (L.bub1.top + BUBBLE.padY) - 4;
  const bubBg = interpolate(bubFly, [0.25, 0.8], [0, 1], clamp);

  /* Claude */
  const mark1 = sp(MARK, { damping: 12, mass: 0.5, stiffness: 210 }, 16);
  const r1In = sp(ROW1, { damping: 200, mass: 0.55 }, 10);

  const s: ThreadState = {
    fy: SCRIPT_CAM.fy,
    z: SCRIPT_CAM.z,
    g: start + frame,
    att: frame >= SEND + 15 ? 1 : 0,
    bub1: frame >= SEND + 16 ? 1 : 0,
    mark1,
    mark1Ring: interpolate(frame, [MARK + 3, MARK + 17], [0, 1], clamp),
    work1: interpolate(frame, [MARK + 2, MARK + 8], [0, 1], clamp),
    r1: { in: r1In, done: 0 },
  };

  return (
    <Panel
      drift={false}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.22} />
          <Sfx src={asmr.tick(0)} at={8} volume={0.24} />
          {keys.map((f, i) => (
            <Sfx key={i} src={asmr.key(i)} at={f} volume={0.2} />
          ))}
          <Sfx src={asmr.tap(1)} at={SEND} volume={0.32} />
          <Sfx src={asmr.swish} at={SEND + 1} volume={0.24} />
          <Sfx src={asmr.tap(3)} at={SEND + 13} volume={0.18} />
          <Sfx src={asmr.pop(2)} at={MARK + 3} volume={0.36} />
          <Sfx src={asmr.tick(2)} at={ROW1 + 3} volume={0.26} />
          <Sfx src={asmr.tick(1)} at={ROW1 + 9} volume={0.1} />
        </>
      }
    >
      <Thread
        s={s}
        dock={
          <Dock
            p={dock}
            text={PROMPT}
            typed={typed}
            ready={typed >= 1 && sent < 0.5}
            draft={1 - sent}
            placeholder={interpolate(frame, [SEND + 8, SEND + 16], [0, 1], clamp)}
            sent={sent}
            style={{ opacity: Math.min(enter * 1.4, 1), translate: `0 ${(1 - enter) * 40}px` }}
          />
        }
      >
        {/* the attachment in flight (the thread draws it once it has landed) */}
        {frame < SEND + 15 ? (
          <div
            style={{
              position: 'absolute',
              left: attX - attW / 2,
              top: attY - (attW * 16) / 9 / 2 + attArc,
              opacity: Math.min(1, pin * 1.5) * Math.min(enter * 1.4, 1),
              transform: `translateY(${(1 - pin) * -46}px) rotate(${SLOT.rz * (1 - attFly) + (1 - pin) * -10}deg) scale(${0.9 + 0.1 * pin})`,
            }}
          >
            <OutlierCard o={OUTLIERS[0]} width={attW} lit={1} seed={0} style={{ boxShadow: '0 16px 36px rgba(29,29,31,0.22)' }} />
          </div>
        ) : null}
        {/* his message in flight: out of the composer's line into the bubble */}
        {frame >= SEND && frame < SEND + 16 ? (
          <div style={{ position: 'absolute', left: 0, top: 0, width: W, transform: `translate(${(1 - bubFly) * fromX}px, ${(1 - bubFly) * fromY}px)` }}>
            <Bubble
              text={PROMPT}
              style={{
                top: L.bub1.top,
                background: `rgba(232,232,237,${bubBg})`,
                fontSize: lerp(REST.fontSize, BUBBLE.size, bubFly),
                opacity: interpolate(frame, [SEND, SEND + 2], [0, 1], clamp),
              }}
            />
          </div>
        ) : null}
      </Thread>
    </Panel>
  );
};
