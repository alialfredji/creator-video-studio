import React from 'react';
import { Easing, Img, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import serifUrl from '../../../../assets/fonts/source-serif-4/source-serif-4-latin-500.woff2';
import { GraphicProps } from '../../../films/talk/lib';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { LogoMark } from '../../../lib/Logo';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { font } from '../../../theme';
import { PANEL, Panel, clamp } from '../Panel';
import { LightSweep } from '../mk/common';
import { COMMENTS, NICHE, TOOL, TRANSCRIPT, VIDEO } from './data';
import { Video, VideoCard } from './common';

/*
 * give → breakdown → transcript → comments: ONE Claude conversation (Mustafa on cut 1: "when we give it
 * to Claude, we need to show that we're sending an input to the chat context, and then Claude responds
 * back … after a couple of tool calls, like getting the transcript, then show the transcript written out,
 * and then getting the comments").
 *
 * This file holds the scene `give` and the conversation the four beats share (exported below): Claude's
 * surface, its input box, the link tile, his message, the Mysocial tool row, Claude's reply and the camera.
 * Each beat draws the same `Thread`, so every cut between them is the same picture on both sides.
 *
 * Drawn the way Claude.ai draws a chat, simplified and enlarged for a phone: the warm off-white surface,
 * Claude's own input box (white, "+" and tools, the clay send button), his message in a warm grey bubble
 * on the right with its attachment above it, Claude's reply as plain text on the surface in a serif (Claude
 * sets its replies in a serif; Source Serif 4 from the website's fonts stands in), a connector's tool call as
 * a bordered row (the connector, the tool, a spinner, then a check), and Claude's mark at the foot of the
 * reply, turning while it works. Every word that is meant to be read is 48 px or more on the canvas (the
 * camera never goes below 1×): his message 58, the link 58/50, the tool row 54/60, the transcript and the
 * comments 58 (61–63 with the camera's push), the likes 52; the input box's placeholder is 50.
 *
 * The mark is BrandGlyph "claude" exactly (its six strokes), shown the way Claude.ai shows it: the orange
 * mark on the surface, without the app tile.
 */

/* ================================================================== the shared conversation */

export const W = PANEL.width; // 940
export const H = PANEL.height; // 670
/** Margin inside Claude's surface; the column is 860 wide. */
export const M = 40;
const COL = W - 2 * M;
const SURFACE_R = 44;

/** Claude.ai's light palette (warm off-white, warm greys, the clay accent of its send button). */
export const CL = {
  bg: '#FAF9F5',
  bubble: '#F0EEE6',
  ink: '#141413',
  ink2: '#3D3D3A',
  grey: '#73726C',
  faint: '#A9A69C',
  line: 'rgba(31,30,29,0.14)',
  hair: 'rgba(31,30,29,0.08)',
  clay: '#C96442',
  orange: '#D97757',
  bar: '#DCD8CC',
  white: '#FFFFFF',
} as const;

/** Claude's reply type: Source Serif 4 (variable; loaded below), at a text optical size so it stays sturdy on a phone. */
export const SERIF = "'Source Serif 4', Georgia, 'Times New Roman', serif";
const SERIF_TEXT: React.CSSProperties = { fontFamily: SERIF, fontVariationSettings: "'opsz' 20" };

let serifLoading = false;
const loadSerif = () => {
  if (serifLoading || typeof document === 'undefined') return;
  serifLoading = true;
  const handle = delayRender("Loading Source Serif 4 (Claude's reply)");
  const face = new FontFace('Source Serif 4', `url(${serifUrl}) format('woff2')`, { weight: '200 900' });
  face
    .load()
    .then((loaded) => {
      document.fonts.add(loaded);
      continueRender(handle);
    })
    .catch((err) => {
      continueRender(handle);
      throw new Error(`Source Serif 4 failed to load from services/website/public/fonts: ${String(err)}`);
    });
};
loadSerif();

/* ------------------------------------------------------------------ helpers */

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const inOut = Easing.inOut(Easing.cubic);

/** Keyframes that tolerate a faster read squeezing them together (a later key at or before an earlier one replaces it). */
export const kf = (frame: number, pts: Array<[number, number]>, easing: (t: number) => number = inOut) => {
  const out: Array<[number, number]> = [];
  for (const p of pts) {
    if (out.length && p[0] <= out[out.length - 1][0]) out[out.length - 1] = [out[out.length - 1][0], p[1]];
    else out.push(p);
  }
  if (out.length === 1) return out[0][1];
  return interpolate(frame, out.map((p) => p[0]), out.map((p) => p[1]), { ...clamp, easing });
};

/** The video as the chat shows it: VIDEO without its multiple (the 51× is `performance`'s reveal). */
export const HERO: Video = { platform: VIDEO.platform, views: VIDEO.views, viewsLabel: VIDEO.viewsLabel, thumb: VIDEO.thumb, handle: VIDEO.handle };

/* ------------------------------------------------------------------ the thread's layout (world px; the camera maps it to the panel) */

/** The link tile (his attachment): the video's cover and its link. */
export const TILE = { w: 506, h: 231, pad: 16, coverW: 112, coverH: 199, coverR: 18, r: 30, handle: 58, link: 50 } as const;
/** His message bubble: "Break it down" at 58 px (383 px of text). */
export const BUBBLE = { w: 459, h: 126, padX: 38, r: 36, size: 58 } as const;
/** The Mysocial tool row. */
export const TOOL_BOX = { w: COL, h: 188, r: 32 } as const;
/** Claude's reply type and spacing. */
const REPLY = { head: 58, headH: 66, body: 58, line: 72, bar: 6, indent: 36 } as const;
/** A comment card: padding, its like row. */
const CARD = { padY: 26, padX: 30, likes: 56, gap: 10, r: 30 } as const;

/** The transcript as Claude writes it out: her first two sentences, verbatim (TRANSCRIPT), broken by hand into lines that fit 824 px at 58 px. */
export const QUOTE = ["I've been getting one to two", 'paid brand deals a month', 'consistently as a super, super,', 'super small content creator.', "And I didn't even realize that", 'this was possible. …'];
/** Her two top comments by likes, verbatim (COMMENTS), broken by hand into lines that fit 796 px at 58 px. */
export const C1 = { lines: [COMMENTS[0].text], likes: COMMENTS[0].likes };
export const C2 = { lines: ['I wish there was a way to do', 'the hidden SEOs without the', 'black bar showing up at the', 'top of the video!! 😫😫'], likes: COMMENTS[1].likes };
// The lines must be the data's words, in order: a typo here would put words in her mouth.
const joined = (ls: string[]) => ls.join(' ');
if (!TRANSCRIPT.startsWith(joined(QUOTE).replace(/ …$/, ''))) throw new Error('QUOTE is not the start of TRANSCRIPT');
if (joined(C1.lines) !== COMMENTS[0].text || joined(C2.lines) !== COMMENTS[1].text) throw new Error('C1/C2 are not COMMENTS[0]/[1]');

const cardH = (lines: number) => CARD.padY + lines * REPLY.line + CARD.gap + CARD.likes + CARD.padY;

/** Every block of the thread, top to bottom (world y). Heights are fixed so the camera can aim at them. */
export const Y = (() => {
  const tile = 0;
  const bubble = tile + TILE.h + 16; // 247
  const tool = bubble + BUBBLE.h + 46; // 419
  const trHead = tool + TOOL_BOX.h + 42; // 649
  const quote = trHead + REPLY.headH + 14; // 729
  const quoteEnd = quote + QUOTE.length * REPLY.line; // 1161
  const cmHead = quoteEnd + 50; // 1211
  const c1 = cmHead + REPLY.headH + 16; // 1293
  const c2 = c1 + cardH(C1.lines.length) + 22; // 1505
  const c2End = c2 + cardH(C2.lines.length);
  return { tile, bubble, tool, trHead, quote, quoteEnd, cmHead, c1, c2, c2End };
})();
/** x of the right-aligned tile and bubble. */
export const X = { tile: W - M - TILE.w, bubble: W - M - BUBBLE.w } as const;

/** The camera: world y at the panel's centre and a scale (never below 1, so type never drops under its size). */
export type Cam = { y: number; s: number };
export const toPanel = (cam: Cam, wx: number, wy: number) => ({ x: (wx - W / 2) * cam.s + W / 2, y: (wy - cam.y) * cam.s + H / 2 });

/**
 * The camera's resting shots, shared so each cut matches: a beat ends on the shot the next one starts on.
 *   sent   breakdown on "break": his message near the top
 *   bdEnd  breakdown's last frame / transcript's first: the tool row running, pushed in
 *   tr     transcript on "transcript,": the heading and the first lines; trEnd its last frame / comments' first
 *   cm     comments on "comments,": the heading, the top comment, the next one starting
 */
const camFor = (worldY: number, panelY: number, s: number): Cam => ({ y: worldY + (H / 2 - panelY) / s, s });
export const CAM = {
  /** the tile's top 40 px under the surface's top */
  sent: camFor(Y.tile, 40, 1),
  /** the tool row low in the panel: his message (and the tile's foot) above it, Claude's mark under it */
  tool: camFor(Y.tool + TOOL_BOX.h / 2, 420, 1),
  bdEnd: camFor(Y.tool + TOOL_BOX.h / 2, 400, 1.06),
  /** the "Transcript" heading at the top, the finished tool call gone above it: her six lines fill the panel */
  tr: camFor(Y.trHead, 64, 1.06),
  trEnd: camFor(Y.trHead, 50, 1.08),
  /** the top comment a little low on "comments," (the transcript's end and the heading above it), then the camera keeps following down as the next one streams in */
  cm: camFor(Y.c1 + cardH(C1.lines.length) / 2, 392, 1),
  cmEnd: camFor(Y.c1 + cardH(C1.lines.length) / 2, 300, 1.03),
} as const;

/* ------------------------------------------------------------------ the pieces */

/** Claude's mark as Claude.ai shows it: the orange mark on the surface (BrandGlyph "claude", its tile colour moved onto the strokes). `size` is the glyph's box; the mark is 62% of it. */
export const ClaudeSpark: React.FC<{ size: number; spin?: number; uid: string; style?: React.CSSProperties }> = ({ size, spin = 0, uid, style }) => (
  <div style={{ width: size, height: size, transform: `rotate(${spin.toFixed(2)}deg)`, ...style }}>
    <BrandGlyph name="claude" size={size} uid={uid} style={{ background: 'transparent', color: CL.orange }} />
  </div>
);

const Plus: React.FC = () => (
  <svg width={30} height={30} viewBox="0 0 24 24" fill="none">
    <path d="M12 4.5v15M4.5 12h15" stroke={CL.ink2} strokeWidth={2} strokeLinecap="round" />
  </svg>
);
const Sliders: React.FC = () => (
  <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke={CL.ink2} strokeWidth={1.9} strokeLinecap="round">
    <path d="M4 8h9M18 8h2M4 16h2M11 16h9" />
    <circle cx={15.5} cy={8} r={2.4} />
    <circle cx={8.5} cy={16} r={2.4} />
  </svg>
);
const Arrow: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M12 19V5.5M6 11.5l6-6 6 6" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The input box: padding, line, toolbar; it grows upward by the tile's row when the video is attached. */
export const COMPOSER = { x: M, w: COL, padT: 28, padX: 28, line: 72, gap: 14, bar: 74, padB: 24, r: 42, border: 2, bottom: 610 } as const;
export const composerH = (tileOpen: number) => COMPOSER.padT + tileOpen * (TILE.h + 18) + COMPOSER.line + COMPOSER.gap + COMPOSER.bar + COMPOSER.padB + 2 * COMPOSER.border;
/** Top-left of the tile's slot in a composer whose top is `top` (panel px). */
export const tileSlot = (top: number) => ({ x: COMPOSER.x + COMPOSER.border + COMPOSER.padX, y: top + COMPOSER.border + COMPOSER.padT });
/** The vertical centre of the composer's text line. */
export const lineCentre = (top: number, tileOpen: number) => top + COMPOSER.border + COMPOSER.padT + tileOpen * (TILE.h + 18) + COMPOSER.line / 2;
/** Where the typed text starts (panel x). */
export const TEXT_X = COMPOSER.x + COMPOSER.border + COMPOSER.padX;

/**
 * Claude's input box (Claude.ai: white, a hairline, "+" and the tools button on the left, the clay send
 * button on the right). The tile in its top row is drawn by the scene, so it can fly in and out.
 *   typed        the text in the box (his words only); caret 0/1; placeholder 0–1 ("How can I help you today?")
 *   sendOn 0–1   the send button lights; press 0–1 a press bump
 */
export const ClaudeComposer: React.FC<{ top: number; tileOpen: number; typed: string; caret: boolean; placeholder: number; sendOn: number; press?: number; style?: React.CSSProperties }> = ({ top, tileOpen, typed, caret, placeholder, sendOn, press = 0, style }) => {
  const h = composerH(tileOpen);
  const textTop = COMPOSER.padT + tileOpen * (TILE.h + 18);
  const barTop = textTop + COMPOSER.line + COMPOSER.gap;
  const btn: React.CSSProperties = { width: 68, height: 68, borderRadius: 20, border: `2px solid ${CL.line}`, boxSizing: 'border-box', display: 'grid', placeItems: 'center', background: CL.white };
  return (
    <div style={{ position: 'absolute', left: COMPOSER.x, top, width: COMPOSER.w, height: h, boxSizing: 'border-box', borderRadius: COMPOSER.r, background: CL.white, border: `${COMPOSER.border}px solid ${CL.line}`, boxShadow: '0 26px 60px rgba(31,30,29,0.09), 0 4px 14px rgba(31,30,29,0.05)', fontFamily: font.sans, ...style }}>
      {placeholder > 0.01 ? (
        <div style={{ position: 'absolute', left: COMPOSER.padX + 14, top: textTop, height: COMPOSER.line, display: 'flex', alignItems: 'center', fontSize: 50, fontWeight: 400, letterSpacing: '-0.01em', color: CL.faint, opacity: placeholder, whiteSpace: 'nowrap' }}>How can I help you today?</div>
      ) : null}
      <div style={{ position: 'absolute', left: COMPOSER.padX, top: textTop, height: COMPOSER.line, display: 'flex', alignItems: 'center', fontSize: BUBBLE.size, fontWeight: 500, letterSpacing: '-0.015em', color: CL.ink, whiteSpace: 'nowrap' }}>
        {typed}
        <span style={{ width: 4, height: 64, marginLeft: typed ? 4 : 0, borderRadius: 2, background: CL.ink, opacity: caret ? 1 : 0 }} />
      </div>
      <div style={{ position: 'absolute', left: COMPOSER.padX - 6, right: COMPOSER.padX - 6, top: barTop, height: COMPOSER.bar, display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={btn}><Plus /></div>
        <div style={btn}><Sliders /></div>
        <div style={{ marginLeft: 'auto', width: 74, height: 74, borderRadius: 22, background: CL.clay, opacity: 0.32 + 0.68 * sendOn, display: 'grid', placeItems: 'center', scale: String(1 - 0.12 * press), boxShadow: sendOn > 0.5 ? `0 8px 18px rgba(201,100,66,${(0.28 * sendOn).toFixed(3)})` : undefined }}>
          <Arrow size={38} />
        </div>
      </div>
    </div>
  );
};

/** The video's cover, as the link's thumbnail. */
const Cover: React.FC<{ w: number; h: number; r: number; style?: React.CSSProperties }> = ({ w, h, r, style }) => (
  <div style={{ position: 'absolute', width: w, height: h, borderRadius: r, overflow: 'hidden', background: '#1d1d1f', ...style }}>
    <Img src={staticFile(VIDEO.thumb)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
  </div>
);

/**
 * His attachment: the video's link as a tile (its cover, the handle, tiktok.com). ILLUSTRATIVE: Claude.ai
 * shows a pasted link as text; the film draws the link as a tile with its cover so the video reads as the
 * input. `frame` 0–1 the tile's card, `cover` 0–1 its cover (0 while the flying card is still on its way),
 * `text` 0–1 the handle and the link, `sweep` 0–1 a light across it.
 */
export const LinkTile: React.FC<{ frame?: number; cover?: number; text?: number; sweep?: number; style?: React.CSSProperties }> = ({ frame = 1, cover = 1, text = 1, sweep = 0, style }) => (
  <div style={{ position: 'absolute', width: TILE.w, height: TILE.h, ...style }}>
    <div style={{ position: 'absolute', inset: 0, borderRadius: TILE.r, background: CL.white, border: `2px solid ${CL.line}`, boxSizing: 'border-box', boxShadow: '0 16px 36px rgba(31,30,29,0.08)', opacity: frame, scale: String(0.94 + 0.06 * frame) }} />
    <Cover w={TILE.coverW} h={TILE.coverH} r={TILE.coverR} style={{ left: TILE.pad, top: TILE.pad, opacity: cover }} />
    <div style={{ position: 'absolute', left: TILE.pad + TILE.coverW + 26, top: 0, height: TILE.h, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8, fontFamily: font.sans, opacity: text, translate: `${(-16 * (1 - text)).toFixed(1)}px 0` }}>
      <div style={{ fontSize: TILE.handle, fontWeight: 700, letterSpacing: '-0.02em', color: CL.ink, lineHeight: 1.1 }}>{VIDEO.handle}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: TILE.link, fontWeight: 500, letterSpacing: '-0.015em', color: CL.grey, lineHeight: 1.1 }}>
        <BrandGlyph name="tiktok" size={48} uid="tile-tt" />
        tiktok.com
      </div>
    </div>
    {/* light sweep removed: Mustafa on cut 3, "the amount of times you do the sweep … scanning all the time"; kept only where something is scanned or arrives */}
  </div>
);

/** His message: a warm grey bubble, his words only. `bg` 0–1 the bubble behind the text (0 while it is still the composer's line). */
export const Bubble: React.FC<{ bg?: number; style?: React.CSSProperties }> = ({ bg = 1, style }) => (
  <div style={{ position: 'absolute', width: BUBBLE.w, height: BUBBLE.h, ...style }}>
    <div style={{ position: 'absolute', inset: 0, borderRadius: BUBBLE.r, background: CL.bubble, opacity: bg }} />
    <div style={{ position: 'absolute', left: BUBBLE.padX, top: 0, height: BUBBLE.h, display: 'flex', alignItems: 'center', fontFamily: font.sans, fontSize: BUBBLE.size, fontWeight: 500, letterSpacing: '-0.015em', color: CL.ink, whiteSpace: 'nowrap' }}>Break it down</div>
  </div>
);

/** A spinner (running) that turns into a check (done). */
const Status: React.FC<{ spin: number; done: number; size: number }> = ({ spin, done, size }) => {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 48 48" style={{ position: 'absolute', inset: 0, opacity: 1 - done }}>
        <circle cx={24} cy={24} r={r} fill="none" stroke="#E8E5DB" strokeWidth={4.5} />
        <circle cx={24} cy={24} r={r} fill="none" stroke={CL.grey} strokeWidth={4.5} strokeLinecap="round" strokeDasharray={`${c * 0.28} ${c}`} transform={`rotate(${spin.toFixed(1)} 24 24)`} />
      </svg>
      <svg width={size} height={size} viewBox="0 0 48 48" style={{ position: 'absolute', inset: 0, opacity: Math.min(1, done * 2), scale: String(0.7 + 0.3 * Math.min(1, done * 1.4)) }}>
        <circle cx={24} cy={24} r={22} fill={CL.ink2} />
        <path d="M14.5 24.5l6.5 6.5 12.5-13" fill="none" stroke="#fff" strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={30} strokeDashoffset={30 * (1 - interpolate(done, [0.25, 1], [0, 1], clamp))} />
      </svg>
    </div>
  );
};

/**
 * A connector's tool call, as Claude.ai shows one in a reply: a bordered row with the connector (the
 * Mysocial mark and its name) over the tool's name, a spinner while it runs, a check when it is done.
 * While it runs a light passes along the tool's name (Claude.ai shimmers text that is in progress).
 */
export const ToolRow: React.FC<{ film: number; done: number; sweep?: number }> = ({ film, done, sweep = 0 }) => {
  const shimmer = 1 - done;
  const phase = ((film * 0.032) % 1.5) - 0.25;
  const nameStyle: React.CSSProperties =
    shimmer > 0.02
      ? {
          backgroundImage: `linear-gradient(100deg, ${CL.ink} 0%, ${CL.ink} ${((phase - 0.14) * 100).toFixed(1)}%, #C7C3B8 ${(phase * 100).toFixed(1)}%, ${CL.ink} ${((phase + 0.14) * 100).toFixed(1)}%, ${CL.ink} 100%)`,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
        }
      : { color: CL.ink };
  return (
    <div style={{ position: 'absolute', width: TOOL_BOX.w, height: TOOL_BOX.h, boxSizing: 'border-box', borderRadius: TOOL_BOX.r, background: CL.white, border: `2px solid ${CL.line}`, boxShadow: '0 14px 34px rgba(31,30,29,0.06)', fontFamily: font.sans, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 28, top: 24, height: 62, display: 'flex', alignItems: 'center', gap: 16 }}>
        <LogoMark size={50} />
        <span style={{ fontSize: 54, fontWeight: 600, letterSpacing: '-0.02em', color: CL.grey }}>{TOOL.connector}</span>
      </div>
      <div style={{ position: 'absolute', left: 28, top: 90, height: 70, display: 'flex', alignItems: 'center', fontSize: 60, fontWeight: 600, letterSpacing: '-0.015em', whiteSpace: 'nowrap', ...nameStyle }}>{TOOL.name}</div>
      <div style={{ position: 'absolute', right: 30, top: (TOOL_BOX.h - 4 - 64) / 2 }}>
        <Status spin={film * 13} done={done} size={64} />
      </div>
      {sweep > 0 && sweep < 1 ? <LightSweep p={sweep} opacity={0.3} width={0.4} /> : null}
    </div>
  );
};

/** A heading in Claude's reply. */
const Heading: React.FC<{ text: string; o: number; style?: React.CSSProperties }> = ({ text, o, style }) => (
  <div style={{ position: 'absolute', height: REPLY.headH, display: 'flex', alignItems: 'center', ...SERIF_TEXT, fontSize: REPLY.head, fontWeight: 650, letterSpacing: '-0.01em', color: CL.ink, opacity: o, translate: `0 ${(14 * (1 - o)).toFixed(1)}px`, whiteSpace: 'nowrap', ...style }}>{text}</div>
);

/** Characters before each line (lines joined by one space), for streaming. */
const offsets = (lines: string[]) => {
  const out: number[] = [];
  let n = 0;
  for (const l of lines) {
    out.push(n);
    n += l.length + 1;
  }
  return { starts: out, total: n - 1 };
};
export const QUOTE_LEN = offsets(QUOTE).total;
export const C1_LEN = offsets(C1.lines).total;
export const C2_LEN = offsets(C2.lines).total;

/** Lines of text streaming in word by word (`chars` revealed so far); the layout never moves, unrevealed words are only transparent. */
const Stream: React.FC<{ lines: string[]; chars: number; size: number; lineH: number; color?: string }> = ({ lines, chars, size, lineH, color = CL.ink }) => {
  const { starts } = offsets(lines);
  return (
    <>
      {lines.map((line, li) => {
        let at = starts[li];
        const words = line.split(' ');
        return (
          <div key={li} style={{ height: lineH, display: 'flex', alignItems: 'center', ...SERIF_TEXT, fontSize: size, fontWeight: 400, letterSpacing: '-0.005em', color, whiteSpace: 'pre' }}>
            {words.map((w, wi) => {
              const from = at;
              at += w.length + 1;
              const o = interpolate(chars, [from, from + Math.max(2, w.length)], [0, 1], clamp);
              return (
                <span key={wi} style={{ opacity: o }}>
                  {w}
                  {wi < words.length - 1 ? ' ' : ''}
                </span>
              );
            })}
          </div>
        );
      })}
    </>
  );
};

/** The share of lines revealed (fractional), to grow the quote's bar. */
const linesShown = (lines: string[], chars: number) => {
  const { starts } = offsets(lines);
  let shown = 0;
  lines.forEach((l, i) => {
    shown += interpolate(chars, [starts[i], starts[i] + l.length], [0, 1], clamp);
  });
  return shown;
};

/**
 * Where Claude's mark sits, in lines: under the line being written. It moves down to the next (still empty) line
 * in the last 15% of the current one, so it is never on a word as a new line starts.
 */
const linesStarted = (lines: string[], chars: number) => {
  const shown = linesShown(lines, chars);
  if (shown <= 0) return 0;
  const x = shown + 0.15;
  const base = Math.floor(x);
  const t = Math.min(1, (x - base) / 0.15);
  return Math.min(lines.length, base + Easing.inOut(Easing.quad)(t));
};

const Heart: React.FC<{ size: number; fill: number }> = ({ size, fill }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M12 20.3S3.6 15.2 3.6 9.2C3.6 6.6 5.6 4.6 8.1 4.6c1.6 0 3 .8 3.9 2.1.9-1.3 2.3-2.1 3.9-2.1 2.5 0 4.5 2 4.5 4.6 0 6-8.4 11.1-8.4 11.1Z" fill={CL.grey} fillOpacity={fill} stroke={CL.grey} strokeWidth={2} strokeLinejoin="round" />
  </svg>
);

/** A comment in Claude's reply: her commenter's words (no name, no avatar) and its likes. */
const CommentCard: React.FC<{ lines: string[]; likes: number; chars: number; o: number; pop: number; style?: React.CSSProperties }> = ({ lines, likes, chars, o, pop, style }) => (
  <div style={{ position: 'absolute', width: COL, height: cardH(lines.length), opacity: o, translate: `0 ${(18 * (1 - o)).toFixed(1)}px`, ...style }}>
    <div style={{ position: 'absolute', inset: 0, borderRadius: CARD.r, background: CL.white, border: `2px solid ${CL.hair}`, boxSizing: 'border-box', boxShadow: `0 ${(14 + 10 * pop).toFixed(1)}px ${(34 + 16 * pop).toFixed(1)}px rgba(31,30,29,${(0.05 + 0.03 * pop).toFixed(3)})` }} />
    <div style={{ position: 'absolute', left: CARD.padX, top: CARD.padY }}>
      <Stream lines={lines} chars={chars} size={REPLY.body} lineH={REPLY.line} />
    </div>
    <div style={{ position: 'absolute', left: CARD.padX - 2, top: CARD.padY + lines.length * REPLY.line + CARD.gap, height: CARD.likes, display: 'flex', alignItems: 'center', gap: 12, fontFamily: font.sans, fontSize: 52, fontWeight: 600, letterSpacing: '-0.02em', color: CL.grey, opacity: Math.min(1, pop * 1.6), transformOrigin: 'left center', scale: String(0.7 + 0.3 * Math.min(1.08, pop)) }}>
      <Heart size={50} fill={Math.min(1, pop)} />
      {likes}
    </div>
  </div>
);

/* ------------------------------------------------------------------ the thread */

export type ThreadState = {
  /** Film frame (start + frame): drives the motions that run across cuts (the spinner, the shimmer, the mark turning, the drift). */
  film: number;
  cam: Cam;
  /** His message drawn in the thread (false while `breakdown` flies it there itself). */
  user: boolean;
  spark: { in: number; y: number };
  tool: { in: number; done: number; sweep?: number };
  trHead: number;
  trChars: number;
  cmHead: number;
  c1: { in: number; chars: number; pop: number };
  c2: { in: number; chars: number; pop: number };
  /** Vertical motion blur (px) while the camera scrolls fast. */
  vblur?: number;
};

/** Claude's mark below the latest line of the reply (world y), turning while Claude works. */
export const sparkBelow = (s: Pick<ThreadState, 'tool' | 'trHead' | 'trChars' | 'cmHead' | 'c1' | 'c2'>) => {
  // It wakes where it will sit under the tool call (which arrives two frames later), so it never crosses it.
  let y = Y.tool + TOOL_BOX.h + 22;
  // Each new block: the mark moves ahead of it quickly (3× its entrance), so it is in place before any words arrive.
  if (s.trHead > 0) y = lerp(y, Y.trHead + REPLY.headH + 18, Math.min(1, s.trHead * 3));
  if (s.trChars > 0) y = Math.max(y, Y.quote + linesStarted(QUOTE, s.trChars) * REPLY.line + 18);
  if (s.cmHead > 0) y = lerp(y, Y.cmHead + REPLY.headH + 18, Math.min(1, s.cmHead * 3));
  if (s.c1.in > 0) y = lerp(y, Y.c1 + cardH(C1.lines.length) + 20, Math.min(1, s.c1.in * 3));
  if (s.c2.in > 0) y = lerp(y, Y.c2 + CARD.padY + Math.max(1, linesStarted(C2.lines, s.c2.chars)) * REPLY.line + 26, Math.min(1, s.c2.in * 3));
  return y;
};

/** Everything after his message is sent, in world px, through the camera; with the soft fade at the surface's top and bottom edges. */
export const Thread: React.FC<{ s: ThreadState; uid: string; children?: React.ReactNode }> = ({ s, uid, children }) => {
  const { cam } = s;
  const shown = linesShown(QUOTE, s.trChars);
  const vb = s.vblur ?? 0;
  // Lines scrolling off the surface fade out over a band rather than being sliced by its edge.
  const edge = 'linear-gradient(to bottom, transparent 0px, #000 64px, #000 626px, transparent 670px)';
  return (
    <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: edge, maskImage: edge }}>
      {vb > 0.35 ? (
        <svg width={0} height={0} style={{ position: 'absolute' }}>
          <defs>
            <filter id={`vb-${uid}`} x="-0.02" y="-0.1" width="1.04" height="1.2">
              <feGaussianBlur stdDeviation={`0 ${vb.toFixed(2)}`} />
            </filter>
          </defs>
        </svg>
      ) : null}
      <div style={{ position: 'absolute', inset: 0, filter: vb > 0.35 ? `url(#vb-${uid})` : undefined }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformOrigin: '0 0', transform: `translate(${W / 2}px, ${H / 2}px) scale(${cam.s.toFixed(5)}) translate(${-W / 2}px, ${(-cam.y).toFixed(3)}px)` }}>
          {s.user ? (
            <>
              <LinkTile style={{ left: X.tile, top: Y.tile }} />
              <Bubble style={{ left: X.bubble, top: Y.bubble }} />
            </>
          ) : null}

          {/* Claude's reply: the Mysocial tool call */}
          {s.tool.in > 0.001 ? (
            <div style={{ position: 'absolute', left: M, top: Y.tool, opacity: Math.min(1, s.tool.in * 1.4), translate: `${(-26 * (1 - s.tool.in)).toFixed(1)}px 0`, scale: String(0.96 + 0.04 * s.tool.in), transformOrigin: 'left center' }}>
              <ToolRow film={s.film} done={s.tool.done} sweep={s.tool.sweep} />
            </div>
          ) : null}

          {/* the transcript */}
          {s.trHead > 0.001 ? <Heading text="Transcript" o={s.trHead} style={{ left: M, top: Y.trHead }} /> : null}
          {s.trChars > 0 ? (
            <>
              <div style={{ position: 'absolute', left: M, top: Y.quote + 6, width: REPLY.bar, height: Math.max(0, shown * REPLY.line - 12), borderRadius: 3, background: CL.bar }} />
              <div style={{ position: 'absolute', left: M + REPLY.indent, top: Y.quote }}>
                <Stream lines={QUOTE} chars={s.trChars} size={REPLY.body} lineH={REPLY.line} />
              </div>
            </>
          ) : null}

          {/* the comments */}
          {s.cmHead > 0.001 ? <Heading text="Comments" o={s.cmHead} style={{ left: M, top: Y.cmHead }} /> : null}
          {s.c1.in > 0.001 ? <CommentCard lines={C1.lines} likes={C1.likes} chars={s.c1.chars} o={Math.min(1, s.c1.in)} pop={s.c1.pop} style={{ left: M, top: Y.c1 }} /> : null}
          {s.c2.in > 0.001 ? <CommentCard lines={C2.lines} likes={C2.likes} chars={s.c2.chars} o={Math.min(1, s.c2.in)} pop={s.c2.pop} style={{ left: M, top: Y.c2 }} /> : null}

          {/* Claude's mark at the foot of the reply, turning while it works */}
          {s.spark.in > 0.001 ? <ClaudeSpark size={112} spin={s.film * 3.2} uid={`sp-${uid}`} style={{ position: 'absolute', left: M - 21, top: s.spark.y - 21, opacity: Math.min(1, s.spark.in * 1.5), scale: String(0.4 + 0.6 * s.spark.in) }} /> : null}
        </div>
        {children}
      </div>
    </div>
  );
};

/**
 * Claude's surface on the film's ground: a warm window filling the panel (or rising into it from `top`),
 * drifting a little in 3D (from film time, so the drift runs on across the cuts). `back` draws behind the
 * surface (give's feed), the children on it.
 */
export const ClaudeStage: React.FC<{ film: number; top?: number; back?: React.ReactNode; children: React.ReactNode }> = ({ film, top = 0, back, children }) => {
  const rx = 1.1 * Math.sin(film / 52);
  const ry = 1.4 * Math.sin(film / 71 + 0.8);
  const ty = 3 * Math.sin(film / 43);
  const sheetTop = Math.max(0, top);
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `translateY(${ty.toFixed(2)}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)` }}>
      {/* the window's shadow, under the part of the panel it covers */}
      {sheetTop < H ? <div style={{ position: 'absolute', left: 0, top: sheetTop, width: W, height: H - sheetTop, borderRadius: SURFACE_R, boxShadow: '0 40px 90px rgba(31,30,29,0.13), 0 10px 26px rgba(31,30,29,0.06)' }} /> : null}
      <div style={{ position: 'absolute', inset: 0, borderRadius: SURFACE_R, overflow: 'hidden' }}>
        {back}
        {sheetTop < H ? <div style={{ position: 'absolute', left: 0, top: sheetTop, width: W, height: H + SURFACE_R, borderRadius: SURFACE_R, background: `linear-gradient(180deg, #FBFAF7 0%, ${CL.bg} 40%, #F7F5EF 100%)`, boxShadow: `inset 0 0 0 2px ${CL.hair}` }} /> : null}
        {children}
      </div>
    </div>
  );
};

/* ================================================================== give */

/*
 * give: "Now give Claude a video from your niche" (split, 71 frames).
 *
 * Concepts weighed (2026-10-12, cut 2):
 *   A. (built) A drum of real videos from his niche turning; Claude rises under it on "Claude" (its mark
 *      spinning in, its input box); the drum stops on her brand-deals video on "video", which comes forward
 *      out of it, big and lit, over Claude's box while Claude's surface fills the panel behind it; from "from"
 *      it drops into the box and lands as the attachment on "niche". The input, being given, in one throw.
 *   B. A phone's vertical feed swiping up to her video, Share → Copy link, paste into Claude. (Four steps in
 *      2.4 s, and a share sheet is small UI.)
 *   C. A wall of covers with a focus bracket hunting for the one. ("No idea what to post" picks its post with
 *      a bracket over a wall; avoided.)
 *
 * What lands where (frames from the beat's start; his words: Now 0, give 5, Claude 18, a 27, video 29,
 * from 41, your 50, niche 59):
 *   0          the drum of his niche turning, big (real covers, handles, views), the camera easing in on "give"
 *   "Claude"   Claude's surface rises under it: its mark spins in beside its name, the input box below; the drum
 *              draws back into the top of the panel
 *   "video"    the drum stops on her video; it comes forward, big, lit (the gradient edge, a light), over
 *              Claude's box; the drum dims and goes, Claude's surface fills the panel, the box opens a row
 *   "from"     it drops into that row, shrinking, its labels giving way to the plain cover
 *   "niche"    it lands as the attachment (click): its cover, @leland.d, tiktok.com; the send button lights;
 *              the caret blinks in the box (breakdown types there)
 *
 * Truth: the feed is NICHE and the video is VIDEO (real TikToks in the creator niche: covers, handles and
 * views as TikTok shows them; data.ts). @bran__flakezz's cover is left out: it carries a reply sticker with a
 * commenter's handle. The greeting's mark and name, the input box, its placeholder ("How can I help you
 * today?") and the send button are Claude.ai's. ILLUSTRATIVE: the drum and its order (her video fourth, so it
 * stops on "video"), the throw into the box, and the link drawn as a tile with its cover (Claude.ai shows a
 * pasted link as text).
 */

/** The drum: VideoCards on the outside of a turning cylinder; her video is fourth. */
const DRUM = [
  { v: NICHE[0], seed: 1 },
  { v: NICHE[1], seed: 2 },
  { v: NICHE[3], seed: 3 },
  { v: HERO, seed: 0 },
  { v: NICHE[4], seed: 4 },
  { v: NICHE[5], seed: 5 },
  { v: NICHE[6], seed: 6 },
  { v: NICHE[7], seed: 7 },
] as const;
const PICK = 3;
const CW = 300;
const CH = (CW * 16) / 9;
/** Degrees between cards and the drum's radius (px): neighbours turn away visibly. */
const DA = 26;
const DR = 800;
/** Where the drum's front starts (a card index); it stops on PICK on "video". */
const K0 = 0.35;
/** The drum's centre and scale: big alone, drawn back into the top band once Claude has risen. */
const DRUM_BIG = { cy: 335, s: 1 };
const DRUM_SMALL = { cy: 136, s: 0.48 };
/** Her video brought forward on "video": over Claude's box, big, right of the header so it never crosses Claude's name. */
const LIFT = { x: 505, y: 362, w: 330 };

/** Claude's header (its mark and its name, top left) sits this far above the input box. */
export const GREET_GAP = 96;
const GREET_H = 84;

/**
 * Claude's header, as Claude.ai heads its app: the mark and the name, top left (x 40–330, clear of the
 * video brought forward on "video").
 */
export const ClaudeGreeting: React.FC<{ top: number; spin?: number; pop?: number; text?: number; o?: number }> = ({ top, spin = 0, pop = 1, text = 1, o = 1 }) => (
  <div style={{ position: 'absolute', left: M - 20, top, height: GREET_H, display: 'flex', alignItems: 'center', gap: 0, opacity: o }}>
    {/* the glyph's box has 20 px of air each side: the mark itself starts at the margin */}
    <ClaudeSpark size={104} spin={spin} uid="greet" style={{ scale: String(pop) }} />
    <span style={{ ...SERIF_TEXT, fontVariationSettings: "'opsz' 40", fontSize: 68, fontWeight: 560, letterSpacing: '-0.02em', color: CL.ink, opacity: text }}>Claude</span>
  </div>
);

/** The input box's top once the video is attached (give's last frame, breakdown's first). */
export const COMPOSER_TOP_WITH_TILE = COMPOSER.bottom - composerH(1);

export const Give: React.FC<GraphicProps> = ({ at, start }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const film = start + f;

  // His words (beat frames in his take: give 5, Claude 18, video 29, from 41, niche 59).
  const tGive = at('give Claude');
  const tClaude = at('Claude a video');
  const tVideo = Math.max(tClaude + 6, at('video from'));
  const tFrom = Math.max(tVideo + 6, at('from your niche'));
  const tNiche = Math.max(tFrom + 10, at('niche'));

  /* ---- the drum turns, slowing, and stops with her video in front on "video" */
  const kAt = (fr: number) =>
    fr < tVideo ? PICK - (PICK - K0) * (1 - Easing.out(Easing.cubic)(Math.max(0, fr) / tVideo)) : PICK + 0.035 * Math.exp(-(fr - tVideo) / 4) * Math.sin((fr - tVideo) * 0.9);
  const k = kAt(f);
  // A slow push in on the drum through "Now give", then it draws back into the top band for Claude.
  const push = kf(f, [[0, 0], [tGive + 10, 1]], Easing.out(Easing.cubic));
  const shrink = spring({ frame: f - tClaude, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 14 });
  const drumCY = lerp(DRUM_BIG.cy, DRUM_SMALL.cy, shrink);
  const drumS = lerp(lerp(0.92, DRUM_BIG.s, push), DRUM_SMALL.s, shrink);
  const dim = interpolate(f, [tVideo, tVideo + 8], [0, 1], clamp);
  const drumExit = kf(f, [[tVideo + 2, 0], [tVideo + 12, 1]], Easing.in(Easing.cubic));

  /* ---- Claude rises on "Claude" (greeting + empty box); from "video" its surface fills the panel and the box opens a row */
  const rise = spring({ frame: f - tClaude, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 13 });
  const fill = kf(f, [[tVideo, 0], [tFrom + 2, 1]]);
  const tileOpen = kf(f, [[tVideo + 2, 0], [tFrom + 4, 1]]);
  const sheetRest = COMPOSER.bottom - composerH(0) - GREET_GAP - 22;
  const below = (1 - rise) * (H + 40 - sheetRest); // everything on the surface rides up with it
  const sheetTop = f < tClaude ? H + 40 : lerp(sheetRest + below, 0, fill);
  const cTop = COMPOSER.bottom - composerH(tileOpen) + below;
  const spinIn = spring({ frame: f - tClaude - 1, fps, config: { damping: 12, mass: 0.5, stiffness: 150 }, durationInFrames: 22 });
  const nameIn = interpolate(f, [tClaude + 3, tClaude + 9], [0, 1], clamp);

  /* ---- her video: brought forward on "video", thrown into the box from "from", landed on "niche" */
  const pick = spring({ frame: f - tVideo, fps, config: { damping: 200, mass: 0.65 }, durationInFrames: 13 });
  // The throw: it shrinks first (in place), then swoops down and into the slot, so it never reaches Claude's name.
  const q = interpolate(f, [tFrom, tNiche - 2], [0, 1], clamp);
  const sizeQ = Easing.out(Easing.cubic)(q);
  const moveQ = Easing.inOut(Easing.cubic)(interpolate(q, [0.1, 1], [0, 1], clamp));
  const landed = f >= tNiche - 2;
  const held = { x: lerp(W / 2, LIFT.x, pick), y: lerp(drumCY, LIFT.y, pick), w: lerp(CW * drumS, LIFT.w, pick) * (1 + 0.012 * Math.sin((f - tVideo) / 5) * pick) };
  const slot = tileSlot(cTop);
  const coverC = { x: slot.x + TILE.pad + TILE.coverW / 2, y: slot.y + TILE.pad + TILE.coverH / 2 };
  const flyW = lerp(held.w, TILE.coverW, sizeQ);
  const flyH = (flyW * 16) / 9;
  const flyC = { x: lerp(held.x, coverC.x, moveQ), y: lerp(held.y, coverC.y, moveQ) + 60 * Math.sin(Math.PI * moveQ) };
  const plain = interpolate(q, [0.45, 0.8], [0, 1], clamp); // the card's labels give way to the plain cover as it shrinks
  const tileIn = spring({ frame: f - (tNiche - 2), fps, config: { damping: 15, mass: 0.55, stiffness: 190 }, durationInFrames: 14 });
  const tileText = spring({ frame: f - tNiche, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });
  const caret = landed && Math.floor(film / 9) % 2 === 0;

  /* ---- sound: ticks as cards pass the front, Claude rising, the pick, the throw, the click */
  const passes: number[] = [];
  for (let fr = 1; fr < tVideo; fr++) if (Math.floor(kAt(fr) + 0.5) !== Math.floor(kAt(fr - 1) + 0.5)) passes.push(fr);
  const sfx = (
    <>
      <Sfx src={asmr.swishLong} at={0} volume={0.12} />
      {passes.map((p, i) => <Sfx key={`p${i}`} src={asmr.tick(i)} at={p} volume={0.09 + 0.02 * i} />)}
      <Sfx src={asmr.swishSoft} at={tClaude} volume={0.2} />
      <Sfx src={asmr.pop(2)} at={tClaude + 5} volume={0.2} />
      <Sfx src={asmr.tap(1)} at={tVideo} volume={0.28} />
      <Sfx src={asmr.swishSoft} at={tVideo + 1} volume={0.16} />
      <Sfx src={asmr.swish} at={tFrom + 1} volume={0.22} />
      <Sfx src={asmr.tick(3)} at={tNiche - 2} volume={0.34} />
      <Sfx src={asmr.tap(2)} at={tNiche} volume={0.2} />
    </>
  );

  /* ---- the drum, on the film's ground, behind Claude's surface */
  const sides = 'linear-gradient(to right, transparent 0px, #000 70px, #000 870px, transparent 940px)';
  const drum = drumExit < 1 ? (
    <div style={{ position: 'absolute', inset: 0, perspective: 1500, perspectiveOrigin: `${W / 2}px ${drumCY}px`, opacity: 1 - drumExit, WebkitMaskImage: sides, maskImage: sides }}>
      <div style={{ position: 'absolute', left: W / 2, top: drumCY - 120 * drumExit, width: 0, height: 0, transformStyle: 'preserve-3d', transform: `scale(${drumS.toFixed(4)})` }}>
        {Array.from({ length: 11 }, (_, n) => n - 3).map((i) => {
          const theta = (i - k) * DA;
          if (Math.abs(theta) > 72) return null;
          const item = DRUM[((i % DRUM.length) + DRUM.length) % DRUM.length];
          if (i === PICK && f >= tVideo) return null; // the card brought forward takes over
          const rad = (theta * Math.PI) / 180;
          const edgeFade = interpolate(Math.abs(theta), [52, 72], [1, 0], clamp);
          return (
            <div
              key={i}
              style={{
                position: 'absolute', left: -CW / 2, top: -CH / 2,
                transform: `translateX(${(DR * Math.sin(rad)).toFixed(2)}px) translateZ(${(DR * Math.cos(rad) - DR).toFixed(2)}px) rotateY(${theta.toFixed(3)}deg)`,
                opacity: edgeFade * (1 - 0.55 * dim),
                filter: dim > 0.02 ? `blur(${(2.4 * dim).toFixed(2)}px)` : undefined,
              }}
            >
              <VideoCard v={item.v} width={CW} seed={item.seed} />
            </div>
          );
        })}
      </div>
    </div>
  ) : null;

  return (
    <Panel drift={false} sfx={sfx}>
      <ClaudeStage film={film} top={sheetTop} back={drum}>
        {f >= tClaude ? (
          <>
            <ClaudeGreeting top={cTop - GREET_GAP} spin={-170 * (1 - spinIn)} pop={0.3 + 0.7 * spinIn} text={nameIn} />
            <ClaudeComposer top={cTop} tileOpen={tileOpen} typed="" caret={caret} placeholder={1} sendOn={tileIn} />
            {/* the attachment's tile, filling in around the cover as it lands */}
            <LinkTile frame={landed ? tileIn : 0} cover={landed ? 1 : 0} text={tileText} sweep={interpolate(f, [tNiche, tNiche + 10], [0, 1], clamp)} style={{ left: slot.x, top: slot.y }} />
          </>
        ) : null}
        {/* her video, brought forward on "video" and thrown into the box (until then it is drawn in the drum) */}
        {f >= tVideo && !landed ? (
          <div style={{ position: 'absolute', left: flyC.x - flyW / 2, top: flyC.y - flyH / 2, width: flyW, height: flyH, transform: `perspective(1200px) rotateY(${(16 * Math.sin(Math.PI * moveQ)).toFixed(2)}deg) rotateZ(${(-7 * Math.sin(Math.PI * moveQ)).toFixed(2)}deg)` }}>
            <VideoCard v={HERO} width={flyW} lit={pick * (1 - plain)} seed={0} style={{ boxShadow: `0 ${(30 + 24 * pick * (1 - sizeQ)).toFixed(1)}px ${(70 + 40 * pick * (1 - sizeQ)).toFixed(1)}px rgba(29,29,31,${(0.22 + 0.12 * pick * (1 - sizeQ)).toFixed(3)})` }} />
            {plain > 0 ? <Cover w={flyW} h={flyH} r={Math.max(TILE.coverR, (26 * flyW) / 300)} style={{ left: 0, top: 0, opacity: plain }} /> : null}
            {/* light sweep removed: Mustafa on cut 3, "the amount of times you do the sweep … scanning all the time"; kept only where something is scanned or arrives */}
          </div>
        ) : null}
      </ClaudeStage>
    </Panel>
  );
};
