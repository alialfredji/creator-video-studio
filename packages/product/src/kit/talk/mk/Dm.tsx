import React from 'react';
import { Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { SendButton } from '../../../lib/icons';
import { ms } from '../../../theme';
import { cover, kit } from '../../../films/talk/media-kit/data';
import { BOX, Bloom, LightSweep, LinkPill, Stage, avatarStyle, clamp, keys, shake, springs } from './common';

/**
 * The DM: "Can you send your media kit?", shot as a cinematic close-up of a chat.
 *
 * 1. Frame 0 is already tight on a brand's typing dots. The bubble swells into
 *    the question, which lands with a notification tick (and a small buzz of
 *    the frame) and holds big (about 90 px on screen) for its reading time
 *    while the camera creeps in.
 * 2. The camera pulls back and tilts down to the whole thread; focus racks from
 *    the question to the composer. His link pill is pasted in, and the message
 *    unfurls: a preview of his kit hinges up out of the pill (his avatar, his
 *    name, "Media kit", 61K total audience, 11.37% engagement rate, from the
 *    kit's cover card in data.ts).
 * 3. Send: the reply swooshes up into the thread and turns blue (the scene's one
 *    accent), the camera follows and pushes in, "Delivered" flips to "Seen".
 * 4. Exit (default): the camera accelerates into his numbers, into the cut to
 *    "Your numbers back you up."
 *
 * ILLUSTRATIVE: the brand is nobody (a grey "B" avatar, no name or logo), the
 * conversation, "Delivered" and "Seen" are a staged exchange, and the preview
 * card is drawn the way messaging apps unfurl a link. Every figure, the name,
 * the URL and the photo are his kit's (data.ts).
 *
 * Motion is computed inside components that read the frame themselves, so the
 * Stage's camera motion blur sees it; blur is switched on only during the big
 * moves (it multiplies render time).
 */

/* ---------------------------------------------------------------- timeline */

const T = {
  /** The typing bubble starts to swell into the question. */
  morph: 9,
  /** It lands: the notification tick. */
  land: 14,
  /** The camera starts to pull back: the question is sharp from ~19 to here and readable into the move (~58). */
  leave: 53,
  /** Focus racks off the question. */
  rack: 58,
  /** The camera arrives on the composer. */
  wide: 66,
  /** His link pill is pasted into the composer (the camera is 95% there). */
  paste: 62,
  /** The preview hinges up out of the pill. */
  unfurl: 67,
  /** Tap send: the reply swooshes up. */
  send: 86,
  /** It lands in the thread. */
  landed: 98,
  delivered: 97,
  seen: 103,
  /** The exit push into his numbers starts. */
  exit: 118,
} as const;

/** The whole exchange, typing dots to "Seen". */
const FULL = 128;

/**
 * The DM opens the film (Mustafa, 2026-10-11: "the best hook is the brand chat
 * bubble… can you send your media kit?"), so by default the scene starts
 * HOOK_START frames in: on frame 0 the question has landed and the camera is on
 * it, readable as the thumbnail. The typing dots are only seen with `start={0}`.
 */
export const HOOK_START = 18;
export const LEN = FULL - HOOK_START;

/** Its moments in the frames of the default (trimmed) scene, for fitting it to a voice-over (lib/Warp). */
export const SYNC = { leave: T.leave - HOOK_START, paste: T.paste - HOOK_START, unfurl: T.unfurl - HOOK_START, send: T.send - HOOK_START, landed: T.landed - HOOK_START, seen: T.seen - HOOK_START, exit: T.exit - HOOK_START } as const;

/* ---------------------------------------------------------------- geometry */
/*
 * The chat is laid out in "world" px (what the thread measures at camera scale 1)
 * and filmed by a camera that maps the world into the safe box. World x 0..W
 * is the thread's width: incoming on the left, outgoing right-aligned.
 */

/** The safe box's centre: where the camera's focus point lands. */
const C = { x: BOX.width / 2, y: BOX.height / 2 };

/** The thread's width: the question hangs on the left, the reply is right-aligned at W. */
const W = 820;

/** The brand's avatar and the question bubble. */
const AV = 60;
const QX = AV + 14;
const Q_SIZE = 60;
const Q_LH = 70;
const Q_PAD_X = 40;
const Q_PAD_Y = 30;
/** The question bubble's bottom edge (two lines tall); the typing bubble grows from its bottom-left. */
const Q_BOTTOM = 2 * Q_LH + 2 * Q_PAD_Y;
const TYPING = { w: 196, h: 116, dot: 22 };

/** The reply: a blue bubble holding the unfurled preview card above his link pill. */
const MW = 744;
const M_PAD = 12;
const CARD_H = 404;
const CARD_PAD = 40;
const PILL_ROW = 92;
const PILL_SIZE = 38;
const MH = 3 * M_PAD + CARD_H + PILL_ROW;
/** Where it lands in the thread: right-aligned, under the question. */
const M_X = W - MW;
const M_Y = Q_BOTTOM + 44;
/** "Delivered" / "Seen", right-aligned under it. */
const STATUS_Y = M_Y + MH + 16;
const STATUS_H = 54;

/** The composer: a white field under the thread; the reply is composed in it, TRAVEL below where it lands. */
const TRAVEL = 240;
const FIELD = { x: M_X - 2 * M_PAD - 12, w: MW + 2 * 12, pad: 12 };
const FIELD_BOTTOM = M_Y + TRAVEL + MH + FIELD.pad;
const FIELD_BASE_H = 2 * M_PAD + PILL_ROW + 2 * FIELD.pad;
/** The pill row's centre line in the composer (placeholder and send button sit on it). */
const ROW_CY = FIELD_BOTTOM - FIELD.pad - M_PAD - PILL_ROW / 2;
const SEND = 84;

/** The preview card's first stat, where the exit push lands ("61K"). */
const STAT = { x: M_X + M_PAD + CARD_PAD + 70, y: M_Y + M_PAD + CARD_PAD + 120 + 62 + 44 };

/* ------------------------------------------------------------ measurement */

/**
 * BR Sonoma SemiBold advance widths (units per 1000) for ASCII 32–126, read
 * from the font file with fontTools, so the question bubble fits any copy
 * without measuring the DOM. Kerning is ignored, so widths run a hair wide.
 */
const ADV_600 = [
  228, 296, 408, 716, 545, 852, 650, 218, 362, 363, 491, 610, 271, 404, 271, 514, 629, 396, 558, 573, 593, 570, 589, 516, 585, 589, 271, 271, 610, 610, 610, 485, 949,
  705, 662, 758, 701, 603, 589, 775, 724, 283, 627, 684, 553, 915, 740, 786, 639, 786, 666, 619, 586, 700, 680, 1010, 662, 631, 606, 362, 514, 363, 559, 431, 600,
  587, 644, 601, 645, 607, 392, 644, 617, 257, 257, 585, 257, 936, 617, 614, 644, 645, 410, 516, 403, 611, 567, 855, 556, 562, 515, 362, 305, 363, 610,
];
const Q_TRACK = -0.02;
const textW = (s: string, size = Q_SIZE) =>
  [...s].reduce((w, ch) => {
    const c = ch.charCodeAt(0);
    return w + (c >= 32 && c <= 126 ? ADV_600[c - 32] : ch === '’' ? 270 : ch === '…' ? 784 : 640);
  }, 0) *
    (size / 1000) +
  s.length * Q_TRACK * size;

/** The question on two balanced lines (a chat bubble's width), or on the lines given with "\n". */
const splitAsk = (text: string): string[] => {
  if (text.includes('\n')) return text.split('\n');
  const words = text.split(' ');
  if (words.length < 3) return [text];
  let best: string[] = [text];
  let bestW = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const w = Math.max(textW(a), textW(b));
    if (w < bestW) {
      bestW = w;
      best = [a, b];
    }
  }
  return best;
};

const bubbleW = (lines: string[]) => Math.ceil(Math.max(...lines.map((l) => textW(l))) + 2 * Q_PAD_X + 8);
const bubbleH = (lines: string[]) => lines.length * Q_LH + 2 * Q_PAD_Y;

/* ------------------------------------------------------------------ camera */

type Cam = { x: number; y: number; s: number; rx: number; ry: number; rz: number };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The shots. (x, y) is the world point at the centre of the frame, s the zoom
 * (interpolated in log space so a pull-back feels even), r* the camera's tilt.
 */
const shots = (qw: number, qh: number, push: boolean): Array<{ f: number; c: Cam; ease: (t: number) => number }> => {
  const group = QX + qw;
  const qs = Math.min(1.6, 880 / group);
  const typing: Cam = { x: (QX + TYPING.w) / 2, y: Q_BOTTOM - TYPING.h / 2, s: 3.0, rx: 5, ry: -10, rz: -2 };
  const question: Cam = { x: group / 2, y: Q_BOTTOM - qh / 2, s: qs, rx: 3, ry: -5, rz: -0.8 };
  /** The whole thread: the question soft at the top, the landing spot, the composer at the foot. */
  const compose: Cam = { x: W / 2, y: 514, s: 1.12, rx: 4, ry: 3, rz: 0.5 };
  /** The whole exchange: the question soft at the top, the reply, "Seen". */
  const final: Cam = { x: M_X + MW / 2, y: 440, s: 1.14, rx: 2, ry: -2, rz: -0.3 };
  return [
    { f: 0, c: typing, ease: Easing.linear },
    { f: T.morph, c: { ...typing, s: 3.1, ry: -9, rz: -1.8 }, ease: Easing.inOut(Easing.sin) },
    { f: T.morph + 12, c: question, ease: Easing.out(Easing.cubic) },
    { f: T.leave, c: { ...question, s: qs * 1.02, rx: 2, ry: -3, rz: -0.4 }, ease: Easing.inOut(Easing.sin) },
    { f: T.wide, c: compose, ease: Easing.bezier(0.5, 0, 0.1, 1) },
    { f: T.send, c: { ...compose, y: 510, s: 1.13, rx: 3, ry: 2, rz: 0.3 }, ease: Easing.inOut(Easing.sin) },
    // The camera tilts up with the reply as it flies (it rises on screen, then settles a touch).
    { f: T.send + 16, c: final, ease: Easing.inOut(Easing.cubic) },
    { f: T.exit, c: { ...final, y: 442, s: 1.17, rx: 1.5, ry: -1.5, rz: -0.2 }, ease: Easing.inOut(Easing.sin) },
    // The exit's last key sits past the end, so the final frames are still accelerating into the cut.
    push
      ? { f: FULL + 1, c: { x: STAT.x, y: STAT.y, s: 4, rx: 0, ry: 0, rz: 0 }, ease: Easing.in(Easing.cubic) }
      : { f: FULL - 1, c: { ...final, y: 444, s: 1.19, rx: 1.2, ry: -1.2, rz: -0.1 }, ease: Easing.inOut(Easing.sin) },
  ];
};

const camAt = (frame: number, qw: number, qh: number, push: boolean): Cam => {
  const list = shots(qw, qh, push);
  if (frame <= list[0].f) return list[0].c;
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1];
    const b = list[i];
    if (frame <= b.f) {
      const t = b.ease(interpolate(frame, [a.f, b.f], [0, 1], clamp));
      const cam: Cam = {
        x: mix(a.c.x, b.c.x, t),
        y: mix(a.c.y, b.c.y, t),
        s: Math.exp(mix(Math.log(a.c.s), Math.log(b.c.s), t)),
        rx: mix(a.c.rx, b.c.rx, t),
        ry: mix(a.c.ry, b.c.ry, t),
        rz: mix(a.c.rz, b.c.rz, t),
      };
      // The pull-back cranes: the thread tips away mid-move and settles.
      if (b.f === T.wide) cam.rx += 6 * Math.sin(Math.PI * interpolate(frame, [a.f, b.f], [0, 1], clamp));
      return cam;
    }
  }
  return list[list.length - 1].c;
};

/** The notification's buzz: a small decaying shake of the frame (screen px) as the question lands. */
const buzz = (frame: number) => shake(frame, T.land - 1, 4, 9, 'dm-buzz');

const camTransform = (c: Cam, frame: number) => {
  const b = buzz(frame);
  return `translate(${C.x + b.x}px, ${C.y + b.y}px) rotateX(${c.rx}deg) rotateY(${c.ry}deg) rotateZ(${c.rz}deg) scale(${c.s}) translate(${-c.x}px, ${-c.y}px)`;
};

/** A world point on the canvas (ignoring the camera's small tilt): for lights in the Stage's back layer. */
const toCanvas = (wx: number, wy: number, c: Cam) => ({ x: BOX.left + C.x + c.s * (wx - c.x), y: BOX.top + C.y + c.s * (wy - c.y) });

/* ------------------------------------------------------------ shared state */

/** Everything the reply, the composer and the light agree on at a frame. */
const replyState = (frame: number, fps: number) => {
  const paste = frame < T.paste ? 0 : spring({ frame: frame - T.paste, fps, config: springs.pop, durationInFrames: 16 });
  const u = frame < T.unfurl ? 0 : spring({ frame: frame - T.unfurl, fps, config: { damping: 13, mass: 0.7, stiffness: 150 }, durationInFrames: 20 });
  /** The preview's hinge: 90° lying back, 0° standing (a touch past on the overshoot). */
  const theta = 90 * (1 - u);
  const slot = CARD_H * Math.max(0, Math.cos((theta * Math.PI) / 180));
  const mh = 2 * M_PAD + slot + M_PAD * Math.min(1, u) + PILL_ROW;
  const fly = frame < T.send ? 0 : spring({ frame: frame - T.send, fps, config: { damping: 200, mass: 0.55 }, durationInFrames: 12 });
  const composeY = FIELD_BOTTOM - FIELD.pad - mh;
  const composeX = FIELD.x + FIELD.pad;
  return {
    paste,
    u,
    theta,
    slot,
    mh,
    fly,
    x: mix(composeX, M_X, Math.pow(fly, 1.7)),
    y: mix(composeY, M_Y, fly),
    lift: Math.sin(Math.PI * Math.min(1, fly)),
    composeY,
  };
};

/* --------------------------------------------------------------- the world */

type WorldProps = {
  lines: string[];
  qw: number;
  qh: number;
  push: boolean;
  url: string;
  name: string;
  label: string;
  avatar: string;
  brand: string;
  stats: ReadonlyArray<{ readonly label: string; readonly text: string }>;
};

/** The brand's incoming message: typing dots that swell into the question. */
const Question: React.FC<{ frame: number; fps: number; lines: string[]; qw: number; qh: number; brand: string }> = ({ frame, fps, lines, qw, qh, brand }) => {
  const m = spring({ frame: frame - T.morph, fps, config: { damping: 15, mass: 0.6, stiffness: 190 }, durationInFrames: 14 });
  const w = mix(TYPING.w, qw, m);
  const h = mix(TYPING.h, qh, m);
  const r = mix(TYPING.h / 2, 42, Math.min(1, m));
  const dots = interpolate(frame, [T.morph, T.morph + 4], [1, 0], clamp);
  const blur = keys(frame, [
    [T.rack, 0],
    [T.wide + 2, 4.5],
  ]);
  const dim = keys(frame, [
    [T.rack, 1],
    [T.wide + 2, 0.7],
  ]);
  const glint = interpolate(frame, [T.land + 2, T.land + 20], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined, opacity: dim }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: Q_BOTTOM - AV,
          width: AV,
          height: AV,
          borderRadius: '50%',
          background: 'linear-gradient(160deg, #e5e5ea, #c7c7cc)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: ms.white,
          fontSize: 28,
          fontWeight: 700,
        }}
      >
        {brand}
      </div>
      <div
        style={{
          position: 'absolute',
          left: QX,
          top: Q_BOTTOM - h,
          width: w,
          height: h,
          boxSizing: 'border-box',
          borderRadius: `${r}px ${r}px ${r}px 12px`,
          background: ms.white,
          border: `1.5px solid ${ms.line}`,
          boxShadow: '0 26px 60px rgba(29,29,31,0.10), 0 6px 16px rgba(29,29,31,0.06)',
          overflow: 'hidden',
        }}
      >
        {dots > 0 ? (
          <div style={{ position: 'absolute', left: 0, bottom: 0, width: TYPING.w, height: TYPING.h, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 15, opacity: dots, scale: String(0.8 + 0.2 * dots) }}>
            {[0, 1, 2].map((i) => {
              const b = Math.max(0, Math.sin(((frame + 3) / 12) * Math.PI * 2 - i * 0.95));
              return <div key={i} style={{ width: TYPING.dot, height: TYPING.dot, borderRadius: '50%', background: ms.grey, opacity: 0.4 + 0.6 * b, translate: `0px ${-9 * b}px` }} />;
            })}
          </div>
        ) : null}
        <div style={{ position: 'absolute', left: Q_PAD_X, bottom: Q_PAD_Y }}>
          {lines.map((line, i) => {
            const p = spring({ frame: frame - (T.morph + 2 + i * 3), fps, config: { damping: 200, mass: 0.5, stiffness: 180 }, durationInFrames: 10 });
            return (
              <div
                key={i}
                style={{
                  height: Q_LH,
                  lineHeight: `${Q_LH}px`,
                  fontSize: Q_SIZE,
                  fontWeight: 600,
                  letterSpacing: `${Q_TRACK}em`,
                  whiteSpace: 'pre',
                  color: ms.ink,
                  opacity: Math.min(1, p * 1.6),
                  translate: `0px ${(1 - p) * 40}px`,
                }}
              >
                {line}
              </div>
            );
          })}
        </div>
        <LightSweep p={glint} opacity={0.12} width={0.35} />
      </div>
    </div>
  );
};

/** The composer the reply is written in: the field, its placeholder and the send button. */
const Composer: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const st = replyState(frame, fps);
  const fh = mix(st.mh + 2 * FIELD.pad, FIELD_BASE_H, st.fly);
  const live = frame >= T.paste + 2 && frame < T.send + 4;
  const press = frame >= T.send && frame < T.send + 6 ? 1 - 0.14 * Math.sin((Math.PI * (frame - T.send)) / 6) : 1;
  const focus = keys(frame, [
    [T.leave, 7],
    [T.wide - 2, 0],
    [T.send + 2, 0],
    [T.landed, 5],
  ]);
  const o = keys(frame, [
    [T.send + 2, 1],
    [T.landed + 2, 0],
  ]);
  if (o <= 0) return null;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, opacity: o, filter: focus > 0.05 ? `blur(${focus.toFixed(2)}px)` : undefined }}>
      <div
        style={{
          position: 'absolute',
          left: FIELD.x,
          top: FIELD_BOTTOM - fh,
          width: FIELD.w,
          height: fh,
          boxSizing: 'border-box',
          borderRadius: 48,
          background: ms.white,
          border: `1.5px solid ${ms.line}`,
          boxShadow: '0 30px 70px rgba(29,29,31,0.10), 0 6px 16px rgba(29,29,31,0.05)',
        }}
      />
      <div style={{ position: 'absolute', left: FIELD.x + FIELD.pad + M_PAD + 16, top: ROW_CY - 28, height: 56, lineHeight: '56px', fontSize: 40, fontWeight: 500, color: ms.grey, opacity: 1 - Math.min(1, st.paste * 2.5) }}>Message…</div>
      <SendButton
        size={SEND}
        style={{
          position: 'absolute',
          left: FIELD.x + FIELD.w - FIELD.pad - M_PAD - SEND,
          top: ROW_CY - SEND / 2,
          background: live ? `linear-gradient(135deg, ${ms.logo.a} 0%, ${ms.logo.b} 50%, ${ms.logo.c} 100%)` : '#d1d1d6',
          scale: String(press),
          boxShadow: live ? '0 12px 30px rgba(37,110,255,0.30)' : 'none',
        }}
      />
    </div>
  );
};

/** The reply: his pill, the preview that unfurls above it, and the blue bubble it becomes when sent. */
const Reply: React.FC<{ frame: number; fps: number } & Pick<WorldProps, 'url' | 'name' | 'label' | 'avatar' | 'stats'>> = ({ frame, fps, url, name, label, avatar, stats }) => {
  if (frame < T.paste) return null;
  const st = replyState(frame, fps);
  const blue = interpolate(st.fly, [0.05, 0.5], [0, 1], clamp);
  const pill = st.paste;
  const face = spring({ frame: frame - (T.unfurl + 2), fps, config: springs.pop, durationInFrames: 16 });
  const words = spring({ frame: frame - (T.unfurl + 3), fps, config: springs.settle, durationInFrames: 12 });
  const sweep = interpolate(frame, [T.unfurl + 10, T.unfurl + 28], [0, 1], clamp);
  const glint = interpolate(frame, [T.landed - 3, T.landed + 13], [0, 1], clamp);
  return (
    <div
      style={{
        position: 'absolute',
        left: st.x,
        top: st.y,
        width: MW,
        height: st.mh,
        transformOrigin: '70% 40%',
        transform: `rotate(${(-1.8 * st.lift).toFixed(3)}deg) scale(${1 + 0.05 * st.lift})`,
      }}
    >
      {blue > 0 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '42px 42px 14px 42px',
            background: `linear-gradient(135deg, ${ms.logo.a} 0%, ${ms.logo.b} 48%, ${ms.logo.c} 100%)`,
            opacity: blue,
            boxShadow: `0 ${30 + 30 * st.lift}px ${70 + 50 * st.lift}px rgba(37,110,255,0.30), 0 8px 20px rgba(37,110,255,0.16)`,
            overflow: 'hidden',
          }}
        >
          <LightSweep p={glint} color="255,255,255" opacity={0.32} width={0.4} />
        </div>
      ) : null}
      <div style={{ position: 'absolute', left: M_PAD, right: M_PAD, top: M_PAD, height: st.slot, perspective: 1300, perspectiveOrigin: '50% 100%' }}>
        {st.slot > 0.5 ? (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: CARD_H,
              boxSizing: 'border-box',
              padding: CARD_PAD,
              borderRadius: 32,
              background: ms.white,
              border: `1.5px solid ${ms.line}`,
              boxShadow: blue > 0 ? 'none' : '0 10px 30px rgba(29,29,31,0.06)',
              overflow: 'hidden',
              opacity: interpolate(st.theta, [72, 88], [1, 0], clamp),
              transformOrigin: '50% 100%',
              transform: `rotateX(${st.theta.toFixed(3)}deg)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 26, height: 120 }}>
              <Img src={staticFile(avatar)} style={{ ...avatarStyle(120), scale: String(0.4 + 0.6 * face), opacity: Math.min(1, face * 2) }} />
              <div style={{ opacity: words, translate: `0px ${(1 - words) * 22}px` }}>
                <div style={{ fontSize: 52, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.15, whiteSpace: 'nowrap' }}>{name}</div>
                <div style={{ marginTop: 2, fontSize: 38, fontWeight: 500, color: ms.ink2, lineHeight: 1.2 }}>{label}</div>
              </div>
            </div>
            <div style={{ height: 2, background: ms.line, margin: '30px 0' }} />
            <div style={{ display: 'flex' }}>
              {stats.map((s, i) => (
                <div key={s.label} style={{ width: i === 0 ? 290 : 350 }}>
                  <div style={{ height: 88, fontSize: 88, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1, color: ms.ink, fontVariantNumeric: 'tabular-nums' }}>
                    {s.text}
                  </div>
                  <div style={{ marginTop: 8, fontSize: 38, fontWeight: 500, color: ms.ink2, lineHeight: 1.2, whiteSpace: 'nowrap' }}>{s.label}</div>
                </div>
              ))}
            </div>
            <LightSweep p={sweep} opacity={0.3} />
          </div>
        ) : null}
      </div>
      <div style={{ position: 'absolute', left: M_PAD, bottom: M_PAD, height: PILL_ROW, display: 'flex', alignItems: 'center' }}>
        <div style={{ opacity: Math.min(1, pill * 2), scale: String(0.7 + 0.3 * pill), translate: `0px ${(1 - pill) * -28}px`, transformOrigin: '0% 50%' }}>
          <LinkPill url={url} size={PILL_SIZE} style={blue > 0 ? { border: 'none', boxShadow: `0 6px 16px rgba(29,29,31,${(0.1 * blue).toFixed(3)})` } : undefined} />
        </div>
      </div>
    </div>
  );
};

/** "Delivered", then "Seen", under the reply. */
const Status: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  if (frame < T.delivered) return null;
  const d = spring({ frame: frame - T.delivered, fps, config: springs.settle, durationInFrames: 10 });
  const s = frame < T.seen ? 0 : spring({ frame: frame - T.seen, fps, config: springs.settle, durationInFrames: 10 });
  const row: React.CSSProperties = { position: 'absolute', right: 0, top: 0, height: STATUS_H, lineHeight: `${STATUS_H}px`, fontSize: 42, whiteSpace: 'nowrap' };
  return (
    <div style={{ position: 'absolute', left: M_X, top: STATUS_Y, width: MW - 12, height: STATUS_H, overflow: 'hidden' }}>
      <div style={{ ...row, fontWeight: 500, color: ms.grey, opacity: d * (1 - s), translate: `0px ${((1 - d) - s) * STATUS_H}px` }}>Delivered</div>
      <div style={{ ...row, fontWeight: 600, color: ms.ink, opacity: s, translate: `0px ${(1 - s) * STATUS_H}px` }}>Seen</div>
    </div>
  );
};

/** The thread under the camera. Reads the frame itself so the Stage's motion blur sees the motion. */
const World: React.FC<WorldProps> = ({ lines, qw, qh, push, url, name, label, avatar, brand, stats }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cam = camAt(frame, qw, qh, push);
  return (
    <div style={{ position: 'absolute', inset: 0, perspective: 2200, perspectiveOrigin: `${C.x}px ${C.y}px` }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformOrigin: '0px 0px', transform: camTransform(cam, frame) }}>
        <Composer frame={frame} fps={fps} />
        <Question frame={frame} fps={fps} lines={lines} qw={qw} qh={qh} brand={brand} />
        <Reply frame={frame} fps={fps} url={url} name={name} label={label} avatar={avatar} stats={stats} />
        <Status frame={frame} fps={fps} />
      </div>
    </div>
  );
};

/** The accent's light: a soft bloom that follows the reply as it lands. */
const BackLight: React.FC<{ qw: number; qh: number; push: boolean }> = ({ qw, qh, push }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const o = keys(frame, [
    [T.send + 4, 0],
    [T.landed + 2, 1],
    [T.landed + 18, 0.6],
  ]);
  if (o <= 0) return null;
  const cam = camAt(frame, qw, qh, push);
  const st = replyState(frame, fps);
  const p = toCanvas(st.x + MW / 2, st.y + st.mh / 2, cam);
  return <Bloom x={p.x} y={p.y} r={560 * cam.s} o={o} />;
};

/* ------------------------------------------------------------------- scene */

/** The two cover stats the preview shows, picked by label from the kit's cover card (data.ts). */
const PREVIEW_STATS = cover.filter((c) => c.label === 'Total audience' || c.label === 'Engagement rate');

type DmProps = {
  /** The brand's message ("\n" sets the line break; otherwise two balanced lines). */
  ask?: string;
  /** His kit's link, pasted as the reply. */
  url?: string;
  /** The preview card: his name, photo, a label and two of the kit's cover stats. */
  name?: string;
  avatar?: string;
  label?: string;
  stats?: ReadonlyArray<{ readonly label: string; readonly text: string }>;
  /** The anonymous brand's avatar letter. */
  brand?: string;
  /** 'hold' (default, now that "One link" follows): end settled on "Seen". 'push': the last frames rush into his numbers, with a whoosh into the cut. */
  exit?: 'push' | 'hold';
};

const DmScene: React.FC<DmProps & { start: number }> = ({ ask = 'Can you send your media kit?', url = kit.url, name = kit.name, avatar = kit.avatar, label = 'Media kit', stats = PREVIEW_STATS, brand = 'B', exit = 'hold', start }) => {
  const frame = useCurrentFrame();
  const lines = splitAsk(ask);
  const qw = bubbleW(lines);
  const qh = bubbleH(lines);
  const push = exit === 'push';
  // Motion blur only while the camera or the reply moves fast.
  const moving =
    (frame >= T.morph - 1 && frame <= T.morph + 13) || (frame >= T.leave + 1 && frame <= T.wide + 2) || (frame >= T.send && frame <= T.landed + 6) || (push && frame >= T.exit + 3);
  const sfx = (
    <>
      <Sfx src={asmr.pop(2)} at={T.land - 1} volume={0.3} />
      <Sfx src={asmr.tick(1)} at={T.land} volume={0.42} />
      <Sfx src={asmr.swishLong} at={T.leave - 2} volume={0.22} />
      <Sfx src={asmr.tap(1)} at={T.paste} volume={0.32} />
      <Sfx src={asmr.pop(3)} at={T.paste + 3} volume={0.34} />
      <Sfx src={asmr.swishSoft} at={T.unfurl} volume={0.24} />
      <Sfx src={asmr.pop(4)} at={T.unfurl + 8} volume={0.26} />
      <Sfx src={asmr.tap(2)} at={T.send} volume={0.4} />
      <Sfx src={asmr.swish} at={T.send - 1} volume={0.42} />
      <Sfx src={asmr.tick(0)} at={T.landed} volume={0.3} />
      <Sfx src={asmr.tick(2)} at={T.delivered + 3} volume={0.22} />
      <Sfx src={asmr.chimeLow} at={T.seen - 2} volume={0.22} />
      {push ? <Sfx src={whoosh.fast.src} at={FULL - 1 - Math.round(whoosh.fast.peak * 30)} peak={Math.round(whoosh.fast.peak * 30)} volume={0.34} /> : null}
      {/* Opening mid-exchange, the landing's tick fell before frame 0: give the hook its notification sound on its first frame. */}
      {start > T.land ? <Sfx src={asmr.tick(1)} at={start} volume={0.42} /> : null}
      {start > T.land ? <Sfx src={asmr.pop(2)} at={start + 1} volume={0.26} /> : null}
    </>
  );
  return (
    <Stage drift={false} blur={moving ? 5 : 0} back={<BackLight qw={qw} qh={qh} push={push} />} sfx={sfx}>
      <World lines={lines} qw={qw} qh={qh} push={push} url={url} name={name} label={label} avatar={avatar} brand={brand} stats={stats} />
    </Stage>
  );
};

/**
 * The scene as the film plays it: the exchange shifted `start` frames in (a
 * Sequence that began in the past, so every child reads frame + start and the
 * motion blur still sees the motion). LEN matches the default start.
 */
export const Dm: React.FC<DmProps & { start?: number }> = ({ start = HOOK_START, ...props }) => (
  <Sequence from={-start} name="Dm">
    <DmScene {...props} start={start} />
  </Sequence>
);
