import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr, typingFrames } from '../../../lib/asmr';
import { readFrames, revealFrames } from '../../../lib/read';
import { Check } from '../../../lib/icons';
import { Dot } from '../../../lib/Logo';
import { ms } from '../../../theme';
import { BOX, Bloom, Headline, LightSweep, Stage, clamp, keys, springs } from '../../../kit/talk/mk/common';
import { UI, VIDEO, WORDS } from './data';

/**
 * Generator (cut 3): the website's own Smart Link generator, being used on our YouTube video.
 * "Three steps." is the headline; the three steps (paste, make, copy) sit under the card and
 * each ticks on the moment it happens.
 *
 * The generator is drawn the way mysocial.io/smartlink draws it on a phone
 * (features/smart-links/components/SmartLinkGenerator.astro, stacked layout): one white
 * pill holding the input with its placeholder and, under it, the dark "Make it open the
 * app" button; on submit the form gives way to the result card in its place ("Your smart
 * link", the short link, the blue "Copy link" button, which turns green and says "Copied").
 * Copy from data.ts → UI.generator; every label is the product's. The pasted link is
 * VIDEO.url, our own video; the result is UI.shortLink.
 *
 *   0–8     the card flies in from depth under the headline; the three steps slide in grey
 *   8       the cursor clicks into the input: the focus ring
 *   10–57   the paste arrives as typed text at 20 characters a second (the house ceiling)
 *   58      step 1 ticks ("Paste the YouTube link")
 *   61      the cursor clicks "Make it open the app": the press, the mark's dots busy in the
 *           button, one light sweep runs the card (the scan: the link being made)
 *   67–75   the form rolls up and out, the result rolls in: label, the short link, Copy link
 *   77      step 2 ticks ("Make it open the app")
 *   86–88   the cursor clicks Copy link → "Copied" (green), a ring, a pop
 *   90      step 3 ticks ("Copy your smart link"); the card holds with a slow push
 *
 * The short link lands on 75 and holds for its full reading budget (45 frames) to 120.
 *
 * STAGED (not a product claim): the paste shown as typing (a real paste is instant; the
 * reveal rule caps text at 20 cps), the cursor, the sweep, the roll between form and result
 * (the page hides one and shows the other), and the three-dot busy state's length. Left out
 * on purpose: the result card's note line and its two text links (under 40 px on this
 * canvas). The short link's key is data.ts's placeholder.
 *
 * Motion is computed in components that read the frame themselves. No motion blur: the
 * moves are slow and the type is small.
 */

/* ---------------------------------------------------------------- timeline */

/** The card has landed. */
const LAND = 6;
/** The cursor clicks into the input. */
const FOCUS = 8;
/** The first character arrives (the paste, typed at READ_CPS). */
const TYPE = 10;
/** The whole URL is in. */
const TYPED = TYPE + revealFrames(VIDEO.url);
/** Step 1 ticks: the link is pasted. */
const STEP1 = TYPED + 1;
/** The cursor clicks "Make it open the app". */
const CLICK = TYPED + 4;
/** The form rolls out, the result rolls in. */
const MORPH = CLICK + 6;
/** The short link has landed. */
const RESULT = MORPH + 8;
/** Step 2 ticks: the link is made. */
const STEP2 = RESULT + 2;
/** The cursor clicks "Copy link". */
const COPY = 86;
/** "Copied". */
const COPIED = 88;
/** Step 3 ticks: the link is copied. */
const DONE = COPIED + 2;

export const LEN = 120;
/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = { land: LAND, focus: FOCUS, typed: TYPED, step1: STEP1, click: CLICK, morph: MORPH, result: RESULT, step2: STEP2, copy: COPY, copied: COPIED, done: DONE } as const;

if (TYPED + 4 > CLICK) throw new Error(`Generator: the paste ends on ${TYPED}; the click at ${CLICK} is too early`);
if (RESULT + 8 > COPY) throw new Error(`Generator: the result lands on ${RESULT}; the copy click at ${COPY} is too early`);
{
  const needed = readFrames(UI.shortLink);
  if (LEN - RESULT < needed) throw new Error(`Generator: the short link needs ${needed} frames after landing; LEN ${LEN} leaves ${LEN - RESULT}`);
}

/* ---------------------------------------------------------------- geometry (world px = box px at camera scale 1) */

/** The generator card: the page's one pill, 880 wide in the 940 box. */
const CARD = { x: 30, y: 170, w: 880, r: 44 } as const;
/** The form inside it (the stacked phone layout): padding, the input row, the button. */
const FORM = { pad: 16, row: 100, gap: 12 } as const;
const FORM_H = 2 * FORM.pad + 2 * FORM.row + FORM.gap;
const INPUT = { x: FORM.pad, y: FORM.pad, w: CARD.w - 2 * FORM.pad, h: FORM.row, padX: 26, size: 42 } as const;
const BUTTON = { x: FORM.pad, y: FORM.pad + FORM.row + FORM.gap, w: CARD.w - 2 * FORM.pad, h: FORM.row, r: 28, size: 44 } as const;
/** The result card that takes the form's place: label, the link, the Copy button. */
const RES = { padY: 36, label: 40, gap1: 14, url: 72, gap2: 24, btnW: 360, btnH: 100, btnR: 28, size: 44 } as const;
const RESULT_H = 2 * RES.padY + RES.label + RES.gap1 + RES.url + RES.gap2 + RES.btnH;
const RES_LABEL_Y = RES.padY;
const RES_URL_Y = RES_LABEL_Y + RES.label + RES.gap1;
const RES_BTN = { x: (CARD.w - RES.btnW) / 2, y: RES_URL_Y + RES.url + RES.gap2, w: RES.btnW, h: RES.btnH } as const;
/** The step list under the card. */
const STEPS = { x: CARD.x + 40, gap: 40, row: 88, circle: 56, size: 52 } as const;

/** The safe box's centre: where the camera's focus point lands. */
const C = { x: BOX.width / 2, y: BOX.height / 2 };

/** The card's height at a frame: the form's, easing to the result's over the roll. */
const morphP = (frame: number, fps: number) => (frame < MORPH ? 0 : spring({ frame: frame - MORPH, fps, config: springs.settle, durationInFrames: 10 }));
const cardH = (u: number) => FORM_H + (RESULT_H - FORM_H) * u;

/* ------------------------------------------------------------------ camera */

type Cam = { s: number; fx: number; fy: number; rx: number; ry: number; rz: number };
const eSin = Easing.inOut(Easing.sin);

/**
 * One slow move: tight enough on the card that its type reads on a phone, a creep through
 * the typing, a push and a reframe as the result arrives (the card grows), a punch on Copied.
 */
const camAt = (frame: number): Cam => {
  const s = keys(frame, [
    [0, 1.1],
    [LAND, 1.12],
    [MORPH - 2, 1.125],
    [RESULT + 6, 1.14],
    [LEN - 1, 1.15],
  ]);
  const fy = keys(frame, [
    [0, 314],
    [MORPH - 2, 316],
    [RESULT + 6, 354],
    [LEN - 1, 358],
  ]);
  const fx = keys(frame, [[0, 470], [LEN - 1, 467]], eSin);
  const rx = keys(frame, [[0, 4.5], [LEN - 1, 2.5]], eSin);
  const ry = keys(frame, [[0, -4.5], [LEN - 1, -2]], eSin);
  const rz = keys(frame, [[0, 0.5], [LEN - 1, -0.4]], eSin);
  const punch = frame < COPIED ? 1 : 1 + 0.022 * Math.exp(-(frame - COPIED) / 3.5);
  return { s: s * punch, fx, fy, rx, ry, rz };
};

const camTransform = (c: Cam) =>
  `translate3d(${C.x}px, ${C.y}px, 0px) scale3d(${c.s.toFixed(4)}, ${c.s.toFixed(4)}, ${c.s.toFixed(4)}) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) rotateZ(${c.rz.toFixed(3)}deg) translate3d(${-c.fx}px, ${-c.fy}px, 0px)`;

/** A world point on the canvas (the small tilt ignored): for the light in the Stage's back layer. */
const toCanvas = (wx: number, wy: number, c: Cam) => ({ x: BOX.left + C.x + c.s * (wx - c.fx), y: BOX.top + C.y + c.s * (wy - c.fy) });

/* ------------------------------------------------------------------ helpers */

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mixColor = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${Math.round(mix(A[0], B[0], t))},${Math.round(mix(A[1], B[1], t))},${Math.round(mix(A[2], B[2], t))})`;
};

/** A press: scale dips over 2 frames and comes back over 5. */
const press = (frame: number, at: number) =>
  frame < at - 2 || frame > at + 5 ? 0 : frame <= at ? interpolate(frame, [at - 2, at], [0, 1], clamp) : interpolate(frame, [at, at + 5], [1, 0], clamp);

/** How many characters of the paste are in at a frame: one every fps / READ_CPS frames, none before TYPE. */
const charsIn = (frame: number, text: string) => {
  const per = revealFrames(text) / text.length;
  return frame < TYPE ? 0 : Math.min(text.length, Math.floor((frame - TYPE) / per));
};

/** The product's own blue for its Copy button, and the house green once copied. */
const COPY_BLUE = ms.logo.c;
const COPIED_GREEN = ms.green;
/** The focus ring's blue (the page lights its field on focus). */
const RING = '61,155,249';

/* ------------------------------------------------------------------ the card */

/** The form: the input with the placeholder or the pasted URL and its caret, the dark button with its busy dots. */
const Form: React.FC<{ url: string; placeholder: string; button: string; u: number }> = ({ url, placeholder, button, u }) => {
  const frame = useCurrentFrame();
  const n = charsIn(frame, url);
  const typing = frame >= TYPE && n < url.length;
  const focused = frame >= FOCUS && frame < CLICK + 2;
  const caret = focused && (typing || Math.floor(frame / 8) % 2 === 0);
  const ph = interpolate(frame, [FOCUS, FOCUS + 3], [1, 0], clamp);
  const pr = press(frame, CLICK);
  const busy = interpolate(frame, [CLICK + 1, CLICK + 4], [0, 1], clamp);
  // the roll out: up and away, gone by u 0.55
  const o = 1 - interpolate(u, [0, 0.55], [0, 1], clamp);
  if (o <= 0) return null;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: CARD.w, height: FORM_H, opacity: o, translate: `0px ${(-150 * u).toFixed(1)}px` }}>
      {/* the input */}
      <div style={{ position: 'absolute', left: INPUT.x, top: INPUT.y, width: INPUT.w, height: INPUT.h, display: 'flex', alignItems: 'center', padding: `0 ${INPUT.padX}px`, boxSizing: 'border-box', overflow: 'hidden' }}>
        <span style={{ position: 'absolute', left: INPUT.padX, top: 0, height: INPUT.h, lineHeight: `${INPUT.h}px`, fontSize: INPUT.size, fontWeight: 500, letterSpacing: '-0.01em', color: ms.grey, whiteSpace: 'nowrap', opacity: ph }}>
          {placeholder}
        </span>
        <span style={{ fontSize: INPUT.size, fontWeight: 500, letterSpacing: '-0.01em', color: ms.ink, whiteSpace: 'pre' }}>{url.slice(0, n)}</span>
        {caret ? <span style={{ width: 3, height: INPUT.size * 1.15, borderRadius: 1.5, background: ms.ink, marginLeft: 3, flexShrink: 0 }} /> : null}
      </div>
      {/* the button: the page's dark submit, its label hidden and the mark's dots busy once pressed */}
      <div
        style={{
          position: 'absolute',
          left: BUTTON.x,
          top: BUTTON.y,
          width: BUTTON.w,
          height: BUTTON.h,
          borderRadius: BUTTON.r,
          background: ms.ink,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          scale: String(1 - 0.03 * pr),
          boxShadow: `0 ${10 - 6 * pr}px ${24 - 10 * pr}px rgba(29,29,31,${(0.18 - 0.08 * pr).toFixed(3)})`,
        }}
      >
        <span style={{ fontSize: BUTTON.size, fontWeight: 700, letterSpacing: '-0.02em', color: ms.white, whiteSpace: 'nowrap', opacity: 1 - busy }}>{button}</span>
        {busy > 0 ? (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, opacity: busy }}>
            {[0, 1, 2].map((i) => {
              const b = Math.max(0, Math.sin(((frame - CLICK) / 11) * Math.PI * 2 - i * 0.95));
              return <Dot key={i} size={22} style={{ translate: `0px ${(-9 * b).toFixed(1)}px`, opacity: 0.55 + 0.45 * b, scale: String(0.85 + 0.15 * b) }} />;
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/** The result: the label, the short link and the Copy button, rolling in one after another; Copy link → Copied. */
const Result: React.FC<{ label: string; link: string; copy: string; copied: string; u: number }> = ({ label, link, copy, copied, u }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (u <= 0) return null;
  const rise = (at: number) => spring({ frame: frame - at, fps, config: springs.settle, durationInFrames: 9 });
  const pLabel = rise(MORPH + 1);
  const pUrl = rise(MORPH + 2);
  const pBtn = rise(MORPH + 4);
  const pr = press(frame, COPY);
  const done = frame < COPIED ? 0 : spring({ frame: frame - COPIED, fps, config: springs.settle, durationInFrames: 10 });
  const ring = interpolate(frame, [COPIED, COPIED + 16], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const row = (p: number, top: number, h: number): React.CSSProperties => ({
    position: 'absolute',
    left: 0,
    right: 0,
    top,
    height: h,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: interpolate(p, [0, 0.5], [0, 1], clamp),
    translate: `0px ${((1 - p) * 70).toFixed(1)}px`,
  });
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: CARD.w, height: RESULT_H, translate: `0px ${((1 - u) * 60).toFixed(1)}px` }}>
      <div style={{ ...row(pLabel, RES_LABEL_Y, RES.label), fontSize: 40, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: ms.ink2, whiteSpace: 'nowrap' }}>{label}</div>
      <div style={{ ...row(pUrl, RES_URL_Y, RES.url), fontSize: 68, fontWeight: 700, letterSpacing: '-0.02em', color: ms.ink, whiteSpace: 'nowrap' }}>{link}</div>
      <div style={row(pBtn, RES_BTN.y, RES_BTN.h)}>
        <div style={{ position: 'relative', width: RES_BTN.w, height: RES_BTN.h, scale: String(1 - 0.03 * pr) }}>
          {ring > 0 && ring < 1 ? (
            <div style={{ position: 'absolute', inset: -(6 + 70 * ring), borderRadius: RES.btnR + 6 + 70 * ring, border: `3px solid ${COPIED_GREEN}`, opacity: 0.7 * (1 - ring) }} />
          ) : null}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: RES.btnR,
              background: mixColor(COPY_BLUE, COPIED_GREEN, Math.min(1, done)),
              boxShadow: `0 ${12 - 6 * pr}px ${30 - 12 * pr}px rgba(37,110,255,${((0.26 - 0.1 * pr) * (1 - done)).toFixed(3)}), 0 12px 30px rgba(52,199,89,${(0.26 * done).toFixed(3)})`,
              overflow: 'hidden',
            }}
          >
            {/* the label rolls: "Copy link" up and out, "Copied" up and in */}
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: RES.size, fontWeight: 700, letterSpacing: '-0.02em', color: ms.white, whiteSpace: 'nowrap', opacity: 1 - interpolate(done, [0, 0.6], [0, 1], clamp), translate: `0px ${(-done * RES_BTN.h * 0.7).toFixed(1)}px` }}>
              {copy}
            </div>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: RES.size, fontWeight: 700, letterSpacing: '-0.02em', color: ms.white, whiteSpace: 'nowrap', opacity: interpolate(done, [0.3, 1], [0, 1], clamp), translate: `0px ${((1 - done) * RES_BTN.h * 0.7).toFixed(1)}px` }}>
              {copied}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/** The white card itself: flies in from depth, lights its focus ring, is swept once on the click (the scan), grows into the result. */
const Card: React.FC<{ url: string; placeholder: string; button: string; label: string; link: string; copy: string; copied: string }> = ({ url, placeholder, button, label, link, copy, copied }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = morphP(frame, fps);
  const h = cardH(u);
  const fly = spring({ frame: frame + 4, fps, config: springs.settle, durationInFrames: 12 });
  const focus = keys(frame, [
    [FOCUS, 0],
    [FOCUS + 5, 1],
    [CLICK + 1, 1],
    [CLICK + 6, 0],
  ]);
  const sweep = interpolate(frame, [CLICK + 1, CLICK + 16], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  return (
    <div
      style={{
        position: 'absolute',
        left: CARD.x,
        top: CARD.y,
        width: CARD.w,
        height: h,
        boxSizing: 'border-box',
        borderRadius: CARD.r,
        background: ms.white,
        border: `2px solid ${mixColor('#e5e5ea', '#3D9BF9', focus)}`,
        boxShadow: `0 30px 70px rgba(29,29,31,0.10), 0 6px 16px rgba(29,29,31,0.05), 0 0 0 ${(8 * focus).toFixed(1)}px rgba(${RING},${(0.14 * focus).toFixed(3)})`,
        overflow: 'hidden',
        opacity: interpolate(fly, [0, 0.35], [0, 1], clamp),
        transformOrigin: '50% 30%',
        transform: `translateZ(${((1 - fly) * -520).toFixed(1)}px) rotateX(${((1 - fly) * 16).toFixed(2)}deg)`,
      }}
    >
      <Form url={url} placeholder={placeholder} button={button} u={u} />
      <Result label={label} link={link} copy={copy} copied={copied} u={u} />
      <LightSweep p={sweep} opacity={0.3} width={0.36} />
    </div>
  );
};

/* ------------------------------------------------------------------ the steps */

/** The frame each step ticks on: paste → the link is in; make → the result has landed; copy → Copied. */
const TICK = [STEP1, STEP2, DONE] as const;

/** The three steps under the card: each row slides in grey early, then ticks its check and goes ink as the thing happens. */
const Steps: React.FC<{ rows: ReadonlyArray<string> }> = ({ rows }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = morphP(frame, fps);
  const top = CARD.y + cardH(u) + STEPS.gap;
  return (
    <div style={{ position: 'absolute', left: STEPS.x, top, width: CARD.w - 80 }}>
      {rows.map((text, i) => {
        const at = TICK[i] ?? Infinity;
        const p = spring({ frame: frame - (4 + 3 * i), fps, config: springs.settle, durationInFrames: 12 });
        const check = frame < at ? 0 : spring({ frame: frame - at, fps, config: { damping: 12, mass: 0.5, stiffness: 220 }, durationInFrames: 16 });
        const on = Math.min(1, check * 1.4);
        // the row lifts a touch as it ticks, so the tick reads as an event
        const lift = frame < at ? 0 : Math.sin(Math.PI * interpolate(frame, [at, at + 10], [0, 1], clamp));
        return (
          <div key={i} style={{ height: STEPS.row, display: 'flex', alignItems: 'center', gap: 24, opacity: p, translate: `${((1 - p) * -40).toFixed(1)}px 0px`, scale: String(1 + 0.03 * lift), transformOrigin: '0 50%' }}>
            <div style={{ position: 'relative', width: STEPS.circle, height: STEPS.circle, borderRadius: '50%', border: `3px solid ${ms.line}`, boxSizing: 'border-box', flexShrink: 0 }}>
              {check > 0 ? (
                <div style={{ position: 'absolute', inset: -3, scale: String(Math.min(1.08, check)), opacity: interpolate(check, [0, 0.2], [0, 1], clamp) }}>
                  <Check size={STEPS.circle} />
                </div>
              ) : null}
            </div>
            <div style={{ fontSize: STEPS.size, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.1, color: mixColor('#86868b', '#1d1d1f', on), whiteSpace: 'nowrap' }}>{text}</div>
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ the cursor */

/** A pointer, drawn (the desktop's arrow), tip at its origin. STAGED: the clicks are not a recording. */
const Pointer: React.FC<{ down: number }> = ({ down }) => (
  <svg width={52} height={76} viewBox="0 0 22 32" style={{ position: 'absolute', left: -3.5, top: -3.5, overflow: 'visible', scale: String(1 - 0.14 * down), transformOrigin: '3.5px 3.5px', filter: 'drop-shadow(0 8px 12px rgba(29,29,31,0.28))' }}>
    <path d="M1.5 1.5 L1.5 24.6 L7.3 19.4 L11 28.3 L14.7 26.8 L11 18.1 L18.5 18.1 Z" fill={ms.ink} stroke={ms.white} strokeWidth={1.7} strokeLinejoin="round" />
  </svg>
);

type Pt = { x: number; y: number };
/** The pointer's stops (world px of its tip): it clicks low and right of each label, so its tip never sits on a word. */
const STOP = {
  enter: { x: 900, y: 680 },
  input: { x: CARD.x + INPUT.x + INPUT.w - 36, y: CARD.y + INPUT.y + 66 },
  typingA: { x: 862, y: 296 },
  typingB: { x: 846, y: 318 },
  button: { x: CARD.x + BUTTON.x + BUTTON.w * 0.86, y: CARD.y + BUTTON.y + 64 },
  busyA: { x: 790, y: 402 },
  busyB: { x: 806, y: 414 },
  copy: { x: CARD.x + RES_BTN.x + RES_BTN.w * 0.94, y: CARD.y + RES_BTN.y + 72 },
  away: { x: 870, y: 660 },
} as const;

const eOut = Easing.out(Easing.cubic);
/** A glide from a to b over [f0, f1], decelerating into the stop, bowed sideways by `arc` px at its middle. */
const glide = (frame: number, a: Pt, b: Pt, f0: number, f1: number, arc = 0): Pt => {
  const t = eOut(interpolate(frame, [f0, f1], [0, 1], clamp));
  const bow = Math.sin(Math.PI * t) * arc;
  return { x: mix(a.x, b.x, t) + bow * 0.4, y: mix(a.y, b.y, t) - bow };
};

/** Where the tip is, and how far it hovers above the card (z, world px). */
const cursorAt = (frame: number): Pt & { z: number; o: number } => {
  let p: Pt;
  if (frame <= FOCUS) p = glide(frame, STOP.enter, STOP.input, 0, FOCUS, 36);
  else if (frame <= FOCUS + 3) p = STOP.input;
  else if (frame <= TYPED - 2) p = glide(frame, STOP.typingA, STOP.typingB, FOCUS + 3, TYPED - 2);
  else if (frame <= CLICK) p = glide(frame, STOP.typingB, STOP.button, TYPED - 2, CLICK, -16);
  else if (frame <= CLICK + 3) p = STOP.button;
  else if (frame <= MORPH + 6) p = glide(frame, STOP.busyA, STOP.busyB, CLICK + 3, MORPH + 6);
  else if (frame <= COPY) p = glide(frame, STOP.busyB, STOP.copy, MORPH + 6, COPY, 30);
  else if (frame <= COPY + 6) p = STOP.copy;
  else p = glide(frame, STOP.copy, STOP.away, COPY + 6, COPY + 22, -20);
  const pressing = Math.max(press(frame, FOCUS), press(frame, CLICK), press(frame, COPY));
  const z = mix(34, 4, pressing);
  const o = Math.min(interpolate(frame, [0, 3], [0.6, 1], clamp), interpolate(frame, [COPY + 14, COPY + 22], [1, 0], clamp));
  return { ...p, z, o };
};

/** The tap's ring, leaving the tip in the mark's blue. */
const ClickRing: React.FC<{ at: Pt; frame: number; from: number }> = ({ at, frame, from }) => {
  const a = interpolate(frame, [from, from + 14], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  if (a <= 0 || a >= 1) return null;
  const r = 22 + 60 * a;
  return <div style={{ position: 'absolute', left: at.x - r, top: at.y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: `3px solid ${ms.logo.b}`, opacity: 0.75 * (1 - a), transform: 'translateZ(2px)' }} />;
};

/** The cursor over the card: its shadow on the surface, the pointer above it, a ring on each click. */
const Cursor: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame > COPY + 22) return null;
  const c = cursorAt(frame);
  const down = Math.max(press(frame, FOCUS), press(frame, CLICK), press(frame, COPY));
  return (
    <>
      <ClickRing at={STOP.input} frame={frame} from={FOCUS} />
      <ClickRing at={STOP.button} frame={frame} from={CLICK} />
      <ClickRing at={STOP.copy} frame={frame} from={COPY} />
      {/* its shadow: soft and offset while it hovers, tight when it presses */}
      <div style={{ position: 'absolute', left: c.x + c.z * 0.3, top: c.y + c.z * 0.5, width: 0, height: 0, transform: 'translateZ(1px)', opacity: c.o }}>
        <div style={{ position: 'absolute', left: -6, top: -4, width: 34, height: 52, borderRadius: 17, background: `rgba(29,29,31,${interpolate(c.z, [4, 34], [0.26, 0.12], clamp).toFixed(3)})`, filter: `blur(${(4 + c.z * 0.18).toFixed(1)}px)`, transform: 'rotate(-28deg)', transformOrigin: '0 0' }} />
      </div>
      <div style={{ position: 'absolute', left: c.x, top: c.y, width: 0, height: 0, transform: `translateZ(${(c.z + 4).toFixed(1)}px)`, opacity: c.o }}>
        <Pointer down={down} />
      </div>
    </>
  );
};

/* ------------------------------------------------------------------ the world and its light */

type WorldProps = { url: string; placeholder: string; button: string; label: string; link: string; copy: string; copied: string; steps: ReadonlyArray<string> };

/** The page under the camera. Reads the frame itself so the camera is computed per frame. */
const World: React.FC<WorldProps> = ({ url, placeholder, button, label, link, copy, copied, steps }) => {
  const frame = useCurrentFrame();
  const cam = camAt(frame);
  return (
    <div style={{ position: 'absolute', inset: 0, perspective: 2200, perspectiveOrigin: `${C.x}px ${C.y}px` }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformStyle: 'preserve-3d', transformOrigin: '0 0', transform: camTransform(cam) }}>
        <Card url={url} placeholder={placeholder} button={button} label={label} link={link} copy={copy} copied={copied} />
        <Steps rows={steps} />
        <Cursor />
      </div>
    </div>
  );
};

/** The accent's light behind the card: blooms as the link lands, flares on Copied, settles to a halo. */
const Light: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const o = keys(frame, [
    [MORPH + 2, 0],
    [RESULT + 2, 0.7],
    [COPIED - 2, 0.45],
    [COPIED + 4, 0.85],
    [COPIED + 30, 0.5],
    [LEN - 1, 0.45],
  ]);
  if (o <= 0) return null;
  const cam = camAt(frame);
  const u = morphP(frame, fps);
  const p = toCanvas(CARD.x + CARD.w / 2, CARD.y + cardH(u) * 0.55, cam);
  return <Bloom x={p.x} y={p.y} r={440 * cam.s} o={o} />;
};

/* ------------------------------------------------------------------- scene */

type GeneratorProps = {
  /** The headline. */
  title?: string;
  /** The three steps that tick here (the list's words): paste, make, copy. */
  steps?: ReadonlyArray<string>;
  /** What is pasted into the input (our YouTube video). */
  url?: string;
  /** The short link the generator returns. */
  link?: string;
  /** The generator's own labels (data.ts → UI.generator). */
  ui?: Pick<typeof UI.generator, 'placeholder' | 'button' | 'resultLabel' | 'copy' | 'copied'>;
};

export const Generator: React.FC<GeneratorProps> = ({ title = WORDS.stepsTitle, steps = WORDS.steps, url = VIDEO.url, link = UI.shortLink, ui = UI.generator }) => {
  const keyFrames = typingFrames(TYPE + 1, TYPE + revealFrames(url), revealFrames(url) / url.length, 'al-generator');
  const sfx = (
    <>
      {/* the card flies in and lands */}
      <Sfx src={asmr.swishSoft} at={0} volume={0.22} />
      <Sfx src={asmr.tap(0)} at={LAND} volume={0.28} />
      {/* the click into the input, then the paste's keys; step 1 ticks */}
      <Sfx src={asmr.tap(1)} at={FOCUS} volume={0.3} />
      {keyFrames.map((f, i) => (
        <Sfx key={i} src={asmr.key(i)} at={f} volume={0.17} />
      ))}
      <Sfx src={asmr.tick(0)} at={STEP1 + 1} volume={0.3} />
      {/* "Make it open the app": the click, the scan under the sweep */}
      <Sfx src={asmr.tap(2)} at={CLICK} volume={0.38} />
      <Sfx src={asmr.beam} at={CLICK + 1} volume={0.3} />
      {/* the result rolls in; the link lands; step 2 ticks */}
      <Sfx src={asmr.swishSoft} at={MORPH} volume={0.22} />
      <Sfx src={asmr.pop(3)} at={RESULT} volume={0.34} />
      <Sfx src={asmr.tick(1)} at={STEP2 + 1} volume={0.3} />
      {/* Copy link → Copied; step 3 ticks */}
      <Sfx src={asmr.tap(3)} at={COPY} volume={0.36} />
      <Sfx src={asmr.pop(4)} at={COPIED + 1} volume={0.36} />
      <Sfx src={asmr.tick(2)} at={DONE + 1} volume={0.3} />
    </>
  );
  return (
    <Stage drift={false} blur={0} back={<Light />} sfx={sfx}>
      <World url={url} placeholder={ui.placeholder} button={ui.button} label={ui.resultLabel} link={link} copy={ui.copy} copied={ui.copied} steps={steps} />
      <Headline text={title} at={-10} size={100} top={64} />
    </Stage>
  );
};
