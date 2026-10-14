import React from 'react';
import { Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr, typingFrames } from '../../../lib/asmr';
import { revealFrames } from '../../../lib/read';
import { full } from '../../../lib/format';
import { Composer } from '../../../scenes/ChatThread';
import { font, ms } from '../../../theme';
import { Odometer } from '../mk/common';
import { PANEL, Panel, Ring, clamp } from '../Panel';
import { OutlierCard } from './common';
import { OUTLIERS, PICKED } from './data';

/*
 * "and then ask, read the transcript and the comments," (No idea what to post, beat `ask`,
 * split, 108 frames).
 *
 *   and / then   the picked post (where `pick` left it, in the middle) tucks itself onto the
 *                approved composer as it rises, and his words type in after the blue Mysocial
 *                mention: "Read the transcript and the comments"
 *   ask,         it sends (the text lifts, the composer falls back into depth) and the post
 *                comes forward to the left of the panel
 *   transcript   Mysocial does the first step: the post's 1:46 of audio unrolls out of it as four
 *                lines of waveform, and the app's scan beam runs down the lines, lighting them
 *   comments,    the second step: the lines wind back into the post, comment bubbles stream out
 *                of it and the count rolls to 1,997
 *
 * Last frame (for `responding`): the post at panel x 40–270, y 131–540 (OutlierCard 230 wide,
 * lit, untilted, with a soft blue glow); the white pill "1,997 comments" centred at panel
 * (610, 110), about 530 × 115; about 30 comment bubbles in flight to the right of the card (x
 * 260–920, mostly y 180–560), streaming out of its right edge rightwards and a little up, still
 * moving. The transcript lines are gone by then.
 *
 * Truth (data.ts PICKED, get_universe_post): 1:46 is durationSeconds 106; 1,997 is its comment
 * count. The prompt is his words. Third-party post: no caption, transcript line or comment text
 * anywhere; the card is OutlierCard's anonymous card.
 * ILLUSTRATIVE (staged for the film): the post riding on the composer (in Claude the post is
 * named through Mysocial, not attached); the waveform's shape (its length is real, its peaks are
 * drawn, not the post's audio); the lines of light standing in for the transcript; the bubbles
 * (how many, their colours, reactions and paths: no commenter, no words).
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670
const CX = W / 2;
const CY = H / 2;

const PROMPT = 'Read the transcript and the comments';

/* ------------------------------------------------------------------ layout */

/** The film's composer at rest (same props and place as `open`/`find`/`outliers`: 940 wide, 2 rows, 46 px, top 186). */
const COMP = { top: 186, fontSize: 46, rows: 2 };
/** The card is drawn at its analysis size and scaled for the other two poses. */
const CARD_W = 230;
const CARD_H = (CARD_W * 16) / 9;
type Pose = { x: number; y: number; s: number; rz: number };
/** Where `pick` left it: centred, 150 wide, in the Venn's overlap. */
const P_START: Pose = { x: CX, y: CY, s: 150 / CARD_W, rz: 0 };
/** Tucked onto the composer's top-left edge, 110 wide, clear of the text line (it starts 44 px into the box). */
const SLOT_W = 110;
const P_SLOT: Pose = { x: 112, y: COMP.top + 22 - (SLOT_W * 16) / 9 / 2, s: SLOT_W / CARD_W, rz: -6 };
/** Analysis: the left of the panel. */
const P_WORK: Pose = { x: 40 + CARD_W / 2, y: CY, s: 1, rz: 0 };
const CARD_RIGHT = P_WORK.x + CARD_W / 2; // 270

/** The transcript: four lines of waveform to the right of the card. */
const ROWS = 4;
const ROW_H = 80;
const ROW_GAP = 30;
const ROW_X = 330;
const ROW_W = 560;
const BAR_W = 7;
const BAR_PITCH = 11;
const BARS = Math.floor(ROW_W / BAR_PITCH);
const PILL_H = 60;
const BLOCK_H = PILL_H + 24 + ROWS * ROW_H + (ROWS - 1) * ROW_GAP;
const BLOCK_TOP = CY - BLOCK_H / 2;
const ROWS_TOP = BLOCK_TOP + PILL_H + 24;
const rowTop = (k: number) => ROWS_TOP + k * (ROW_H + ROW_GAP);
const ROWS_H = ROWS * ROW_H + (ROWS - 1) * ROW_GAP;

/** 106 → "1:46". */
const DURATION = `${Math.floor(PICKED.durationSeconds / 60)}:${String(PICKED.durationSeconds % 60).padStart(2, '0')}`;

/** Speech-shaped peaks: syllables under a phrase envelope, with short pauses. Drawn, not the post's audio. */
const PEAKS: number[][] = Array.from({ length: ROWS }, (_, k) =>
  Array.from({ length: BARS }, (_, i) => {
    const n = k * BARS + i;
    const phrase = 0.55 + 0.45 * Math.sin(n * 0.11 + random(`ask-ph-${Math.floor(n / 23)}`) * 6);
    const syll = Math.abs(Math.sin(n * 0.63 + random(`ask-sy-${k}`) * 3));
    const pause = random(`ask-pa-${Math.floor(n / 9)}`) < 0.12 ? 0.18 : 1;
    const jitter = 0.65 + 0.35 * random(`ask-j-${n}`);
    return Math.max(0.1, Math.min(1, phrase * syll * jitter * pause + 0.08));
  }),
);

/* ------------------------------------------------------------------ comments */

const PALETTE: Array<[string, string]> = [
  ['#FF9A8B', '#FF5E8A'],
  ['#FFC46B', '#FF8A4C'],
  ['#7EE8B5', '#22B59B'],
  ['#B39CFF', '#6E6BFF'],
  ['#FFE07A', '#F5A623'],
  ['#F7A1D0', '#C46BF5'],
  ['#8FD8F7', '#4C8DFF'],
  ['#BDE57E', '#4FBF6A'],
];
type Reaction = 'heart' | 'dots' | 'smile';
const BADGE: Record<Reaction, string> = { heart: '#FF3B5C', dots: ms.ink, smile: '#FFAA1F' };

type Bubble = { id: number; u: number; oy: number; ang: number; v0: number; k: number; d: number; pal: number; react: Reaction; ph: number; swirl: number; tilt: number };
const N_BUBBLES = 34;
const BUBBLES: Bubble[] = Array.from({ length: N_BUBBLES }, (_, id) => {
  const r = (s: string) => random(`ask-b-${id}-${s}`);
  const x = r('r');
  return {
    id,
    u: r('u'),
    oy: r('o'),
    ang: ((-10 + (r('a') - 0.5) * 2 * 17) * Math.PI) / 180,
    v0: 36 + r('v') * 20,
    k: 0.06 + r('k') * 0.025,
    d: r('d'),
    pal: Math.floor(r('c') * PALETTE.length),
    react: (x < 0.45 ? 'heart' : x < 0.75 ? 'dots' : 'smile') as Reaction,
    ph: r('f') * Math.PI * 2,
    swirl: 8 + r('s') * 14,
    tilt: (r('t') - 0.5) * 14,
  };
}).sort((a, b) => a.d - b.d);
const bubbleH = (b: Bubble) => 44 + 24 * b.d;

const bubblePos = (b: Bubble, age: number) => {
  const ox = CARD_RIGHT - 24;
  const oy = CY - 75 + b.oy * 245;
  const travel = (b.v0 / b.k) * (1 - Math.exp(-b.k * age));
  const ramp = Math.min(1, age / 12);
  return {
    x: ox + Math.cos(b.ang) * travel + 0.8 * age + Math.sin(age * 0.13 + b.ph) * b.swirl * 0.5 * ramp,
    y: oy + Math.sin(b.ang) * travel - 0.7 * age + Math.cos(age * 0.1 + b.ph) * b.swirl * ramp,
  };
};

const Glyph: React.FC<{ react: Reaction; size: number }> = ({ react, size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block' }}>
    {react === 'heart' ? <path d="M12 20.6 4.6 13.4A4.7 4.7 0 0 1 11.2 6.7l.8.8.8-.8a4.7 4.7 0 0 1 6.6 6.7Z" fill="#fff" /> : null}
    {react === 'dots' ? [6.2, 12, 17.8].map((cx) => <circle key={cx} cx={cx} cy={12.5} r={2.3} fill="#fff" />) : null}
    {react === 'smile' ? (
      <>
        <circle cx={8.4} cy={9.4} r={1.9} fill="#fff" />
        <circle cx={15.6} cy={9.4} r={1.9} fill="#fff" />
        <path d="M6.6 13.4c1.3 2.6 3.2 3.9 5.4 3.9s4.1-1.3 5.4-3.9" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" fill="none" />
      </>
    ) : null}
  </svg>
);

/** A comment, abstracted (as in "Stay consistent"): a white bubble holding a person (a coloured dot) and a reaction. Never words. */
const CommentBubble: React.FC<{ b: Bubble }> = ({ b }) => {
  const h = bubbleH(b);
  const w = h * 1.62;
  const badge = h * 0.52;
  return (
    <div style={{ position: 'relative', width: w, height: h }}>
      <div style={{ position: 'absolute', left: h * 0.34, bottom: -h * 0.11, width: h * 0.3, height: h * 0.3, background: ms.white, borderRight: `1.5px solid ${ms.line}`, borderBottom: `1.5px solid ${ms.line}`, transform: 'rotate(45deg)', borderBottomRightRadius: 3 }} />
      <div style={{ position: 'absolute', inset: 0, borderRadius: h / 2, background: ms.white, border: `1.5px solid ${ms.line}`, boxShadow: '0 10px 24px rgba(29,29,31,0.10)' }} />
      <div style={{ position: 'absolute', left: h * 0.14, top: h * 0.14, width: h * 0.72, height: h * 0.72, borderRadius: '50%', background: `linear-gradient(135deg, ${PALETTE[b.pal][0]} 0%, ${PALETTE[b.pal][1]} 100%)`, boxShadow: 'inset 0 -3px 6px rgba(0,0,0,0.10), inset 0 3px 6px rgba(255,255,255,0.35)' }} />
      <div style={{ position: 'absolute', right: h * 0.16, top: (h - badge) / 2, width: badge, height: badge, borderRadius: '50%', background: BADGE[b.react], display: 'grid', placeItems: 'center' }}>
        <Glyph react={b.react} size={badge * 0.72} />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ scene */

export const Ask: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // His words → frames, kept in order.
  const transcript = Math.max(30, at('transcript'));
  const comments = Math.max(transcript + 24, at('comments'));

  /* ---- the prompt: types from "and", sends before "transcript" */
  const tStart = 4;
  const typeLen = Math.max(22, Math.min(Math.ceil(revealFrames(PROMPT, fps) / 1.6), transcript - 18 - tStart));
  const typed = interpolate(frame, [tStart, tStart + typeLen], [0, 1], clamp);
  const send = tStart + typeLen + 3;
  const sent = spring({ frame: frame - send, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 10 });
  const compIn = spring({ frame: frame + 3, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  // out of the way before the transcript lines take its place
  const compOut = interpolate(frame, [send + 3, send + 10], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const keyFrames = typingFrames(tStart, tStart + typeLen, 2, 'ask');

  /* ---- the card: start → slot (rides the composer) → work (left of the panel) */
  const toSlot = spring({ frame: frame - 1, fps, config: { damping: 15, mass: 0.6, stiffness: 160 }, durationInFrames: 14 });
  const toWork = spring({ frame: frame - (send + 3), fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 14 });
  const mix = (a: Pose, b: Pose, p: number): Pose => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p, s: a.s + (b.s - a.s) * p, rz: a.rz + (b.rz - a.rz) * p });
  const pose = mix(mix(P_START, P_SLOT, toSlot), P_WORK, toWork);
  const cardArc = Math.sin(Math.PI * toWork) * 80;
  const settled = interpolate(frame, [send + 16, frames], [0, 1], clamp);
  const bob = Math.sin(frame / 14) * 3 * settled;

  /* ---- step 1: the transcript */
  const U0 = Math.max(send + 6, transcript - 4);
  const unrollOf = (k: number) => interpolate(frame, [U0 + k * 3, U0 + k * 3 + 9], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const pillIn = spring({ frame: frame - U0, fps, config: { damping: 14, mass: 0.5, stiffness: 190 }, durationInFrames: 10 });
  const SC0 = U0 + 7;
  const SC_LEN = 20;
  const scan = interpolate(frame, [SC0, SC0 + SC_LEN], [0, 1], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const BEAM = 150;
  /** The beam's core line, in panel y. */
  const coreY = ROWS_TOP - BEAM * 0.1 + scan * (ROWS_H + BEAM * 0.2);
  const beamO = interpolate(scan, [0, 0.06, 0.9, 1], [0, 1, 1, 0]);
  /* ---- step 2: the comments */
  const C0 = comments - 6;
  const retractOf = (k: number) => interpolate(frame, [C0 + (ROWS - 1 - k) * 1.5, C0 + (ROWS - 1 - k) * 1.5 + 7], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const counterIn = spring({ frame: frame - (comments - 4), fps, config: { damping: 14, mass: 0.5, stiffness: 190 }, durationInFrames: 10 });
  const roll = interpolate(frame, [comments - 3, comments + 13], [0, 1], clamp);
  const spawnOf = (b: Bubble) => comments - 6 + Math.pow(b.u, 1.15) * Math.max(8, frames - comments + 4);
  const cardPulse = interpolate(frame, [comments - 3, comments + 14], [0, 1], clamp);
  const workGlow = interpolate(frame, [SC0, SC0 + 6], [0, 1], clamp) * (0.85 + 0.15 * Math.sin(frame / 6));

  const rollTicks = Array.from({ length: 6 }, (_, k) => Math.round(comments - 3 + 14 * Math.pow(k / 5, 1.5)));
  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={0} volume={0.22} />
      <Sfx src={asmr.tap(2)} at={9} volume={0.28} />
      {keyFrames.map((f, i) => (
        <Sfx key={`k${i}`} src={asmr.key(i)} at={f} volume={0.17} />
      ))}
      <Sfx src={asmr.tap(1)} at={send} volume={0.32} />
      <Sfx src={asmr.swish} at={send + 1} volume={0.26} />
      {Array.from({ length: ROWS }, (_, k) => (
        <Sfx key={`u${k}`} src={asmr.tick(k)} at={U0 + k * 3 + 2} volume={0.13} />
      ))}
      <Sfx src={asmr.pop(1)} at={U0 + 1} volume={0.24} />
      <Sfx src={asmr.beam} at={SC0} volume={0.3} />
      <Sfx src={asmr.tick(2)} at={SC0 + SC_LEN - 2} volume={0.2} />
      <Sfx src={asmr.swishSoft} at={C0} volume={0.18} />
      <Sfx src={asmr.pop(3)} at={comments - 3} volume={0.32} />
      {rollTicks.map((f, k) => (
        <Sfx key={`r${k}`} src={asmr.tick(k)} at={f} volume={0.13 + 0.015 * k} />
      ))}
      <Sfx src={asmr.pop(4)} at={comments + 5} volume={0.2} />
    </>
  );

  /* ---- render helpers */
  const fadeR = 'linear-gradient(to right, transparent 0px, #000 30px, #000 calc(100% - 50px), transparent 100%)';
  const fadeB = 'linear-gradient(to bottom, transparent 0px, #000 40px, #000 calc(100% - 30px), transparent 100%)';

  const bubbleEls: React.ReactNode[] = [];
  for (const b of BUBBLES) {
    const age = frame - spawnOf(b);
    if (age < 0) continue;
    const p = bubblePos(b, age);
    const h = bubbleH(b);
    const w = h * 1.62;
    const inP = interpolate(age, [0, 6], [0.25, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) });
    const blur = b.d < 0.15 ? (0.15 - b.d) * 10 : 0;
    bubbleEls.push(
      <div
        key={b.id}
        style={{
          position: 'absolute',
          left: p.x - w / 2,
          top: p.y - h / 2,
          opacity: Math.min(1, age / 3) * (b.d < 0.15 ? 0.8 : 1),
          transform: `scale(${inP}) rotate(${b.tilt}deg)`,
          filter: blur > 0 ? `blur(${blur.toFixed(2)}px)` : undefined,
        }}
      >
        <CommentBubble b={b} />
      </div>,
    );
  }

  return (
    <Panel sfx={sfx}>
      {/* the composer: his words, then it falls back into depth */}
      {compOut < 1 ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: COMP.top,
            opacity: compIn * (1 - compOut),
            transform: `translateY(${(1 - compIn) * 50 - compOut * 30}px) translateZ(${-compOut * 420}px)`,
          }}
        >
          <Composer
            text={PROMPT}
            typed={typed}
            ready={typed >= 1}
            draft={1 - sent}
            placeholder={sent}
            width={W}
            rows={COMP.rows}
            fontSize={COMP.fontSize}
            textStyle={{ translate: `0 ${-sent * 40}px` }}
            sendStyle={{ scale: String(1 + 0.25 * Math.sin(Math.min(1, sent) * Math.PI)) }}
          />
        </div>
      ) : null}

      {/* light behind the post while Mysocial works on it */}
      {workGlow > 0 ? (
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle 300px at ${P_WORK.x}px ${CY}px, rgba(86,204,242,${0.22 * workGlow}) 0%, rgba(61,155,249,${0.1 * workGlow}) 45%, rgba(37,110,255,0) 75%)` }} />
      ) : null}

      {/* step 1: the transcript, four lines of the post's audio, lit by the scan */}
      {frame >= U0 - 1 && frame < C0 + 14 ? (
        <>
          <div
            style={{
              position: 'absolute',
              left: ROW_X,
              top: BLOCK_TOP,
              height: PILL_H,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '0 28px 0 22px',
              borderRadius: 999,
              background: ms.white,
              border: `1.5px solid ${ms.line}`,
              boxShadow: '0 18px 40px rgba(29,29,31,0.10), 0 4px 10px rgba(29,29,31,0.05)',
              fontFamily: font.sans,
              fontSize: 40,
              fontWeight: 650,
              letterSpacing: '-0.02em',
              color: ms.ink,
              opacity: Math.min(1, pillIn * 1.5) * (1 - retractOf(0)),
              transform: `scale(${0.7 + 0.3 * pillIn})`,
              transformOrigin: '0% 50%',
            }}
          >
            <svg viewBox="0 0 24 24" style={{ width: 30, height: 30 }}>
              <path d="M7 4.5 L19.5 12 L7 19.5 Z" fill={ms.logo.c} />
            </svg>
            {DURATION}
          </div>
          <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
            <defs>
              <linearGradient id="ask-lit" gradientUnits="userSpaceOnUse" x1={ROW_X} x2={ROW_X + ROW_W} y1={0} y2={0}>
                <stop offset="0%" stopColor={ms.logo.a} />
                <stop offset="55%" stopColor={ms.logo.b} />
                <stop offset="100%" stopColor={ms.logo.c} />
              </linearGradient>
              <clipPath id="ask-done">
                <rect x={0} y={0} width={W} height={Math.max(0, coreY)} />
              </clipPath>
              <filter id="ask-glow" x="-20%" y="-50%" width="140%" height="200%">
                <feGaussianBlur stdDeviation="5" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {PEAKS.map((row, k) => {
              const u = unrollOf(k) * (1 - retractOf(k));
              if (u <= 0) return null;
              const shown = Math.floor(u * BARS);
              const top = rowTop(k);
              const mid = top + ROW_H / 2;
              // once lit, a light runs along each line, left to right: it's being read
              const hx = ROW_X + ((frame - SC0 - 6 - k * 4) * 26) % (ROW_W + 160) - 80;
              const bars = (fill: string, run = false) =>
                row.slice(0, shown).map((v, i) => {
                  const grow = Math.min(1, (u * BARS - i) / 4);
                  const near = run && frame > SC0 + 6 + k * 4 ? Math.max(0, 1 - Math.abs(ROW_X + i * BAR_PITCH - hx) / 60) : 0;
                  const h = Math.max(6, Math.min(ROW_H, v * ROW_H * grow * (1 + 0.35 * near)));
                  return <rect key={i} x={ROW_X + i * BAR_PITCH} y={mid - h / 2} width={BAR_W} height={h} rx={BAR_W / 2} fill={fill} />;
                });
              const head = ROW_X + u * BARS * BAR_PITCH;
              return (
                <g key={k} opacity={1 - retractOf(k) * 0.6}>
                  <g>{bars('#c7c7cc')}</g>
                  <g clipPath="url(#ask-done)" filter="url(#ask-glow)">{bars('url(#ask-lit)', true)}</g>
                  {u < 1 ? <circle cx={head} cy={mid} r={7} fill={ms.logo.b} style={{ filter: `drop-shadow(0 0 8px ${ms.logo.a})` }} /> : null}
                </g>
              );
            })}
          </svg>
          {/* the app's scan beam, without its scrim (it runs over the ground, not a photo) */}
          {beamO > 0 ? (
            <div style={{ position: 'absolute', left: ROW_X - 30, width: ROW_W + 60, top: coreY - BEAM * 0.91, height: BEAM, opacity: beamO, pointerEvents: 'none' }}>
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,192,230,0) 0%, rgba(8,192,230,0.16) 55%, rgba(41,104,255,0.30) 90%, rgba(41,104,255,0) 100%)', borderRadius: 12 }} />
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: BEAM * 0.09, height: 4, borderRadius: 2, background: '#7FE7FF', boxShadow: '0 0 24px 4px rgba(8,192,230,0.9)' }} />
            </div>
          ) : null}
        </>
      ) : null}

      {/* step 2: the comments stream out of the post */}
      {frame >= comments - 4 ? (
        <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, WebkitMaskImage: fadeB, maskImage: fadeB }}>
          <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: fadeR, maskImage: fadeR }}>{bubbleEls}</div>
        </div>
      ) : null}

      {/* the post */}
      <div
        style={{
          position: 'absolute',
          left: pose.x - CARD_W / 2,
          top: pose.y - CARD_H / 2,
          width: CARD_W,
          height: CARD_H,
          transform: `translateY(${bob}px) translateZ(${cardArc}px) rotate(${pose.rz}deg) scale(${pose.s})`,
        }}
      >
        <OutlierCard o={OUTLIERS[0]} width={CARD_W} lit={1} seed={0} style={{ boxShadow: `0 30px 70px rgba(29,29,31,0.28), 0 0 ${60 * workGlow}px rgba(86,204,242,${0.4 * workGlow})` }} />
        <div style={{ position: 'absolute', inset: 0 }}>
          <Ring p={cardPulse} radius={CARD_H * 0.45} width={5} />
        </div>
      </div>

      {/* the count: 1,997 comments */}
      {counterIn > 0 ? (
        <div style={{ position: 'absolute', left: ROW_X - 25, width: ROW_W + 50, top: 112, display: 'flex', justifyContent: 'center', transform: `translateY(-50%) scale(${0.85 + 0.15 * counterIn})`, opacity: Math.min(1, counterIn * 1.5) }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, padding: '12px 36px 14px', borderRadius: 999, background: ms.white, border: `1.5px solid ${ms.line}`, boxShadow: '0 24px 60px rgba(29,29,31,0.12), 0 4px 12px rgba(29,29,31,0.06)', whiteSpace: 'nowrap', fontFamily: font.sans }}>
            <Odometer text={full(PICKED.comments)} p={roll} style={{ fontSize: 84, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1, color: ms.ink }} />
            <span style={{ fontSize: 42, fontWeight: 600, letterSpacing: '-0.02em', color: ms.ink2 }}>comments</span>
          </div>
        </div>
      ) : null}
    </Panel>
  );
};
