import React from 'react';
import { Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { font, logoGradient, ms } from '../../../theme';
import { Panel, clamp } from '../Panel';
import {
  CARD,
  CARD_FROM_ASK,
  Embers,
  H,
  HeatStrip,
  PALETTE,
  PEAK_H,
  PEAK_T,
  PUSH_END,
  PUSH_ORIGIN,
  PickedCard,
  ReactionBubble,
  Reaction,
  Ripple,
  W,
  arcPos,
  breathe,
  bubbleBlur,
  bubbleH,
  driftStyle,
  streak,
  streamAround,
} from './Responding';

/*
 * "and what questions are they still asking?" (No idea what to post, beat `questions`, split, 92 frames).
 *
 * Frame 0 is `responding`'s last frame, continued: the same card, timeline, hot peak and
 * stream of comments (the shared pieces are imported from Responding.tsx, my own sibling
 * scene, and run on the film's clock so the cut doesn't show).
 *
 *   flow      frame 0 → "questions"   (the comments keep pouring into the moment)
 *   flip      "questions"             (the flow freezes; a share of the bubbles flip over and
 *                                      become "?"; the rest, the timeline and the hearts fall away)
 *   gather    → ~"are"                (the "?" fly into one stack beside the card, the camera
 *                                      eases back out and the card settles to the centre line)
 *   waiting   "still"                 (some go quiet and grey; the rest lift and pulse, waiting)
 *   more      "asking?"               (new "?" keep arriving from the card on top of the stack,
 *                                      and the stack pulses again)
 *
 * No count anywhere: there is no measured number of questions for this post, so none is shown.
 * No comment text: commenters are third parties, a "?" stands for each question.
 *
 * ILLUSTRATIVE (drawn for the film, not data): how many bubbles flip and how many "?" there
 * are, which ones go quiet and which keep asking, the late arrivals, every colour and path.
 */

/* ------------------------------------------------------------- the stack */

const N_ASK = 13;
const N_LATE = 3;
/** A question in the stack: a gradient speech bubble with a white "?". */
const QH = 80;
const QW = QH * 1.3;
const SX = 120;
const SY = 94;
/** Centred in the room right of the card (x 270–940), so the 5-wide row keeps ~30 px from the panel's edge even when the camera leans in. */
const STACK = { cx: 610, cy: 340 } as const;
/** Rows of 4, 5, 4 (the first wave), then a row of 3 on top for the late ones. */
const SLOTS: Array<{ x: number; y: number; row: number }> = (() => {
  const rows = [
    { n: 4, dy: -1 },
    { n: 5, dy: 0 },
    { n: 4, dy: 1 },
  ];
  const out: Array<{ x: number; y: number; row: number }> = [];
  rows.forEach((r, ri) => {
    for (let c = 0; c < r.n; c++) out.push({ x: STACK.cx + (c - (r.n - 1) / 2) * SX, y: STACK.cy + r.dy * SY, row: ri });
  });
  for (let c = 0; c < N_LATE; c++) out.push({ x: STACK.cx + (c - (N_LATE - 1) / 2) * SX, y: STACK.cy - 2 * SY, row: 3 });
  return out;
})();
/** Which slots go quiet on "still" (ILLUSTRATIVE): the rest keep asking. */
const QUIET = new Set([1, 4, 6, 8, 11]);
/** Where the card settles once the timeline has gone: back on the panel's centre line, where `ask` had it. */
const CARD_SETTLE = CARD_FROM_ASK;

type Ask = { i: number; spawn: number; dur: number; ox: number; oy: number; t: number; lift: number; d: number; pal: number; react: Reaction; tilt: number };

/** The bubbles that will flip: in flight, mid-panel, when the flow stops on "questions". */
const makeAsks = (Q: number): Ask[] =>
  Array.from({ length: N_ASK }, (_, i) => {
    const r = (s: string) => random(`qst-${i}-${s}`);
    const dur = 26 + r('u') * 6;
    const x = r('r');
    return {
      i,
      dur,
      spawn: Q - dur * (0.36 + 0.5 * ((i + r('s')) / N_ASK)),
      ox: CARD.left + CARD.w * (0.82 + 0.18 * r('x')),
      oy: CARD.top + CARD.h * (0.3 + 0.5 * r('y')),
      t: 0.34 + 0.62 * ((i + r('t')) / N_ASK),
      lift: 90 + r('l') * 170,
      d: 0.35 + 0.6 * r('d'),
      pal: Math.floor(r('c') * PALETTE.length),
      react: x < 0.5 ? 'heart' : x < 0.78 ? 'smile' : 'dots',
      tilt: (r('w') - 0.5) * 12,
    };
  });

/** A question: lit (gradient, white "?") or quiet (white, grey "?"). */
const QuestionBubble: React.FC<{ h: number; quiet?: number; glow?: number }> = ({ h, quiet = 0, glow = 0 }) => {
  const w = h * 1.3;
  const tail = (bg: string, border?: string) => (
    <div
      style={{
        position: 'absolute',
        left: h * 0.3,
        bottom: -h * 0.12,
        width: h * 0.32,
        height: h * 0.32,
        background: bg,
        borderRight: border,
        borderBottom: border,
        transform: 'rotate(45deg)',
        borderBottomRightRadius: 4,
      }}
    />
  );
  const mark = (color: string) => (
    <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: font.sans, fontSize: h * 0.66, fontWeight: 800, lineHeight: 1, color, letterSpacing: '-0.02em', paddingTop: h * 0.02 }}>?</div>
  );
  return (
    <div style={{ position: 'relative', width: w, height: h }}>
      {/* lit */}
      <div style={{ position: 'absolute', inset: 0, opacity: 1 - quiet }}>
        {tail(ms.logo.c)}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: h / 2,
            background: logoGradient,
            boxShadow: `0 12px 26px rgba(37,110,255,0.28), 0 0 ${10 + 30 * glow}px rgba(86,204,242,${0.25 + 0.5 * glow})`,
          }}
        />
        {mark(ms.white)}
      </div>
      {/* quiet */}
      {quiet > 0 ? (
        <div style={{ position: 'absolute', inset: 0, opacity: quiet }}>
          {tail('#e6e6eb', '1.5px solid #d8d8de')}
          <div style={{ position: 'absolute', inset: 0, borderRadius: h / 2, background: '#e6e6eb', border: '1.5px solid #d8d8de', boxShadow: '0 6px 14px rgba(29,29,31,0.06)' }} />
          {mark('#a1a1a8')}
        </div>
      ) : null}
    </div>
  );
};

/* --------------------------------------------------------------- scene */

export const Questions: React.FC<GraphicProps> = ({ at, start, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = start + frame;

  // His words → frames, kept in order.
  const Q = at('questions');
  const S = Math.max(at('still'), Q + 26);
  const K = Math.max(at('asking'), S + 6);

  /* the freeze on "questions": the flow's clock glides to a stop */
  const FREEZE = 4;
  const tauL = (f: number) => (f <= Q ? f : Q + FREEZE * (1 - Math.exp(-(f - Q) / FREEZE)));
  const tauG = start + tauL(frame);

  /* what responding left: the timeline at its peak, then falling away */
  const peakH = PEAK_H + breathe(g);
  const fall = interpolate(frame, [Q + 2, Q + 14], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const noiseDim = interpolate(frame, [Q, Q + 4], [0, 1], clamp);
  const noiseOut = interpolate(frame, [Q + 3, Q + 11], [1, 0], clamp);

  /* camera: from the lean-in responding ended on, back out as the stack forms; in again on "still" */
  const pullBack = interpolate(frame, [Q + 2, Q + 24], [1, 0], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const lean = interpolate(frame, [S, frames], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const settle = interpolate(frame, [Q + 4, Q + 24], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const cardDy = CARD_SETTLE * settle;

  /* the stream, frozen on "questions", greying and falling away */
  const ripples: Ripple[] = [];
  const trails: Array<{ d: string; fill: string; o: number; top?: boolean }> = [];
  const streamEls: React.ReactNode[] = [];
  for (const b of streamAround(tauG).sort((a, z) => a.d - z.d)) {
    const age = tauG - b.launch;
    const s = Math.min(1, Math.max(0, age / b.dur));
    if (age >= b.dur) {
      const since = age - b.dur;
      if (since <= 12) ripples.push({ t: b.free ? b.t : b.tp, a: 9 * (1 - since / 12) });
      continue;
    }
    const te = b.free ? b.t : b.tp;
    const pos = arcPos(b, s, te, 1, peakH);
    const h = bubbleH(b.d);
    const scaleIn = interpolate(age, [0, 6], [0.3, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) });
    const scaleOut = interpolate(s, [0.84, 1], [1, 0.2], clamp);
    const o = Math.min(1, age / 2.5) * interpolate(s, [0.86, 1], [1, 0], clamp) * (1 - 0.5 * noiseDim) * noiseOut;
    if (o < 0.01) continue;
    if (noiseDim < 0.5) {
      const back = arcPos(b, Math.max(0, (tauG - 4 - b.launch) / b.dur), te, 1, peakH);
      const tr = streak(back, pos, h * 0.62);
      if (tr) trails.push({ d: tr, fill: PALETTE[b.pal][0], o: 0.28 * o * (1 - noiseDim) });
    }
    const blur = bubbleBlur(b.d) + noiseDim * 3;
    streamEls.push(
      <div key={b.k} style={{ position: 'absolute', left: pos.x - (h * 1.62) / 2, top: pos.y - h / 2, opacity: o, transform: `translateY(${fall * 30}px) scale(${scaleIn * scaleOut * (1 - 0.15 * noiseDim)}) rotate(${b.tilt}deg)`, filter: blur > 0 ? `blur(${blur.toFixed(2)}px)` : undefined }}>
        <ReactionBubble h={h} pal={b.pal} react={b.react} grey={noiseDim} />
      </div>,
    );
  }

  /* the askers: in flight at "questions", flip to "?", gather into the stack (left to right) */
  const asks = makeAsks(Q);
  const frozenAt = (a: Ask, f: number) => arcPos(a, Math.min(1, Math.max(0, (tauL(f) - a.spawn) / a.dur)), a.t, 1, PEAK_H);
  const frozen = asks.map((a) => ({ a, p: frozenAt(a, Q + 12) })).sort((u, v) => u.p.x - v.p.x);
  // first wave fills the 13 slots by column, so paths don't cross much
  const firstSlots = SLOTS.slice(0, N_ASK)
    .map((s, idx) => ({ s, idx }))
    .sort((u, v) => u.s.x - v.s.x || u.s.y - v.s.y);
  const slotOf = new Map<number, number>(frozen.map((f, j) => [f.a.i, firstSlots[j].idx]));
  const rankOf = new Map<number, number>(frozen.map((f, j) => [f.a.i, j]));
  const flipAt = (j: number) => Q + Math.round((j / (N_ASK - 1)) * 5);
  const pullAt = (j: number) => Q + 9 + Math.round((j / (N_ASK - 1)) * 6);
  const ARRIVE = 14;

  /** The waiting pulse of a lit slot: a wave across the stack every 24 frames from "still", again from "asking?". */
  const pulseOf = (slot: { x: number }, f: number) => {
    const delay = ((slot.x - (STACK.cx - 2 * SX)) / (4 * SX)) * 7;
    let best = 0;
    for (const t0 of [S + 2, S + 26, K + 14, K + 38]) {
      const age = f - t0 - delay;
      if (age >= 0 && age <= 20) best = Math.max(best, 1 - age / 20);
    }
    return best;
  };
  const quietP = interpolate(frame, [S, S + 8], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const liftP = spring({ frame: frame - S, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });

  const flyEls: React.ReactNode[] = [];
  const slotEls: React.ReactNode[] = [];
  const rings: React.ReactNode[] = [];

  const placeInSlot = (key: string, slotIdx: number, f: number, landAt: number, pe: number) => {
    const slot = SLOTS[slotIdx];
    const quiet = QUIET.has(slotIdx) ? quietP : 0;
    const live = QUIET.has(slotIdx) ? 0 : liftP;
    const pulse = QUIET.has(slotIdx) ? 0 : pulseOf(slot, f);
    const land = spring({ frame: f - pe, fps, config: { damping: 12, mass: 0.45, stiffness: 210 }, durationInFrames: 12 });
    const landScale = f < pe ? 1 : 1.18 - 0.18 * land;
    const s = landScale * (1 - 0.14 * quiet) * (1 + 0.07 * live) * (1 + 0.13 * Math.sin(Math.PI * Math.min(1, pulse)) * (pulse > 0 ? 1 : 0));
    const dy = -6 * live + 4 * quiet;
    slotEls.push(
      <div key={key} style={{ position: 'absolute', left: slot.x - QW / 2, top: slot.y - QH / 2 + dy, transform: `scale(${s.toFixed(4)})`, opacity: 1 - 0.15 * quiet, zIndex: QUIET.has(slotIdx) ? 1 : 2 }}>
        <QuestionBubble h={QH} quiet={quiet} glow={live * 0.6 + pulse * 0.4} />
      </div>,
    );
    if (pulse > 0 && pulse < 1) {
      const p = 1 - pulse;
      rings.push(
        <div
          key={`r-${key}-${Math.floor((f - landAt) / 24)}`}
          style={{
            position: 'absolute',
            left: slot.x - QW / 2,
            top: slot.y - QH / 2 + dy,
            width: QW,
            height: QH,
            borderRadius: QH / 2,
            border: `4px solid ${ms.logo.b}`,
            opacity: (1 - p) * 0.85,
            transform: `scale(${1 + p * 0.6})`,
          }}
        />,
      );
    }
  };

  for (const a of asks) {
    const j = rankOf.get(a.i)!;
    const slotIdx = slotOf.get(a.i)!;
    const fs = flipAt(j);
    const ps = pullAt(j);
    const pe = ps + ARRIVE;
    const spawnAge = tauL(frame) - a.spawn;
    if (spawnAge < 0) continue;
    const h0 = bubbleH(a.d);
    if (frame >= pe) {
      placeInSlot(`a${a.i}`, slotIdx, frame, ps, pe);
      continue;
    }
    // where it is: on its arc (frozen after "questions"), then pulled along a curl into its slot
    const p0 = frozenAt(a, Math.min(frame, ps));
    let pos = p0;
    let hNow = h0;
    if (frame >= ps) {
      const slot = SLOTS[slotIdx];
      const t = interpolate(frame, [ps, pe], [0, 1], clamp);
      const e = Easing.inOut(Easing.cubic)(t);
      const start0 = frozenAt(a, ps);
      const dist = Math.hypot(slot.x - start0.x, slot.y - start0.y) || 1;
      const cx = (start0.x + slot.x) / 2 + (-(slot.y - start0.y) / dist) * dist * 0.28;
      const cy = (start0.y + slot.y) / 2 + ((slot.x - start0.x) / dist) * dist * 0.28;
      const q = 1 - e;
      pos = { x: q * q * start0.x + 2 * q * e * cx + e * e * slot.x, y: q * q * start0.y + 2 * q * e * cy + e * e * slot.y };
      hNow = interpolate(e, [0, 1], [h0, QH]);
      const tailT = interpolate(frame - 3, [ps, pe], [0, 1], clamp);
      const te2 = Easing.inOut(Easing.cubic)(tailT);
      const q2 = 1 - te2;
      const tail = { x: q2 * q2 * start0.x + 2 * q2 * te2 * cx + te2 * te2 * slot.x, y: q2 * q2 * start0.y + 2 * q2 * te2 * cy + te2 * te2 * slot.y };
      const tr = streak(tail, pos, hNow * 0.55);
      if (tr) trails.push({ d: tr, fill: ms.logo.a, o: 0.32, top: true });
    } else if (frame < Q) {
      const back = frozenAt(a, frame - 4);
      const tr = streak(back, pos, h0 * 0.62);
      if (tr) trails.push({ d: tr, fill: PALETTE[a.pal][0], o: 0.28 });
    }
    const fp = interpolate(frame, [fs, fs + 8], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
    const scaleX = Math.abs(Math.cos(Math.PI * fp));
    const bump = 1 + 0.22 * Math.sin(Math.PI * fp);
    const scaleIn = interpolate(spawnAge, [0, 6], [0.3, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) });
    const asQuestion = fp >= 0.5;
    const w = asQuestion ? hNow * 1.3 : hNow * 1.62;
    flyEls.push(
      <div
        key={`a${a.i}`}
        style={{
          position: 'absolute',
          left: pos.x - w / 2,
          top: pos.y - hNow / 2,
          transform: `scale(${(scaleIn * bump).toFixed(4)}, ${(scaleIn * bump).toFixed(4)}) scaleX(${Math.max(0.02, scaleX).toFixed(4)}) rotate(${(a.tilt * (1 - fp)).toFixed(2)}deg)`,
          opacity: Math.min(1, spawnAge / 2.5),
          zIndex: 3,
        }}
      >
        {asQuestion ? <QuestionBubble h={hNow} glow={0.8} /> : <ReactionBubble h={hNow} pal={a.pal} react={a.react} />}
      </div>,
    );
  }

  /* the late ones on "asking?": new questions still arriving from the card, onto the top of the stack */
  const lateEls: React.ReactNode[] = [];
  for (let k = 0; k < N_LATE; k++) {
    const slotIdx = N_ASK + k;
    const slot = SLOTS[slotIdx];
    const ls = K + k * 4;
    const le = ls + 15;
    if (frame < ls) continue;
    if (frame >= le) {
      placeInSlot(`l${k}`, slotIdx, frame, ls, le);
      continue;
    }
    // out of the card's right edge
    const o0 = { x: CARD.left + CARD.w * 0.92, y: CARD.top + cardDy + CARD.h * (0.32 + 0.1 * k) };
    const t = interpolate(frame, [ls, le], [0, 1], clamp);
    const e = Easing.out(Easing.cubic)(t);
    const cx = (o0.x + slot.x) / 2;
    const cy = Math.min(o0.y, slot.y) - 90;
    const posAt = (u: number) => {
      const q = 1 - u;
      return { x: q * q * o0.x + 2 * q * u * cx + u * u * slot.x, y: q * q * o0.y + 2 * q * u * cy + u * u * slot.y };
    };
    const pos = posAt(e);
    const tail = posAt(Easing.out(Easing.cubic)(interpolate(frame - 3, [ls, le], [0, 1], clamp)));
    const tr = streak(tail, pos, QH * 0.5);
    if (tr) trails.push({ d: tr, fill: ms.logo.a, o: 0.32, top: true });
    const sc = interpolate(t, [0, 0.35], [0.3, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
    lateEls.push(
      <div key={`l${k}`} style={{ position: 'absolute', left: pos.x - QW / 2, top: pos.y - QH / 2, transform: `scale(${sc.toFixed(4)})`, zIndex: 3 }}>
        <QuestionBubble h={QH} glow={0.8} />
      </div>,
    );
  }

  /* sound: the last landings, the flip, the pull, the stack filling, the quieting, the waiting pulses, the late ones */
  const arrivals = [0, Math.floor(N_ASK / 2), N_ASK - 1].map((j) => pullAt(j) + ARRIVE);
  const sfx = (
    <>
      <Sfx src={asmr.tick(0)} at={4} volume={0.11} />
      <Sfx src={asmr.tick(1)} at={11} volume={0.11} />
      <Sfx src={asmr.pop(2)} at={Q} volume={0.42} />
      <Sfx src={asmr.tick(2)} at={Q + 3} volume={0.18} />
      <Sfx src={asmr.tick(3)} at={Q + 6} volume={0.16} />
      <Sfx src={asmr.swishLong} at={Q + 9} volume={0.26} />
      {arrivals.map((t, k) => (
        <Sfx key={`a${k}`} src={asmr.tick(k + 1)} at={t} volume={0.2} />
      ))}
      <Sfx src={asmr.tap(2)} at={S} volume={0.3} />
      <Sfx src={asmr.pop(5)} at={S + 3} volume={0.3} />
      <Sfx src={asmr.pop(4)} at={S + 27} volume={0.2} />
      <Sfx src={asmr.swishSoft} at={K} volume={0.2} />
      {[0, 1, 2].map((k) => (
        <Sfx key={`l${k}`} src={asmr.pop(3 + (k % 2))} at={K + k * 4 + 15} volume={0.24} />
      ))}
    </>
  );

  const camScale = (1 + PUSH_END * pullBack) * (1 + 0.035 * lean);
  const ox = PUSH_ORIGIN.x + (STACK.cx - PUSH_ORIGIN.x) * (1 - pullBack);
  const oy = PUSH_ORIGIN.y + (STACK.cy - PUSH_ORIGIN.y) * (1 - pullBack);
  return (
    <Panel sfx={sfx} drift={false}>
      <div style={{ position: 'absolute', inset: 0, ...driftStyle(g) }}>
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${camScale.toFixed(4)})`, transformOrigin: `${ox}px ${oy}px` }}>
          {/* the timeline, falling away on "questions" */}
          {fall < 1 ? (
            <div style={{ position: 'absolute', inset: 0, opacity: 1 - fall, transform: `translateY(${fall * 34}px)`, filter: fall > 0 ? `blur(${(fall * 5).toFixed(2)}px) grayscale(${fall})` : undefined }}>
              <HeatStrip uid="qst" grow={1} peakH={peakH * (1 - 0.35 * fall)} heat={1} play={PEAK_T} snap={1} ripples={ripples} />
            </div>
          ) : null}
          <PickedCard g={g} play={PEAK_T} dy={cardDy} />
          <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
            {trails
              .filter((t) => !t.top)
              .map((t, i) => (
                <path key={i} d={t.d} fill={t.fill} opacity={t.o} />
              ))}
          </svg>
          {streamEls}
          <Embers g={g} since={-Infinity} until={start + Q} peakH={peakH} opacity={noiseOut} />
          {rings}
          {slotEls}
          <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', zIndex: 3 }}>
            {trails
              .filter((t) => t.top)
              .map((t, i) => (
                <path key={i} d={t.d} fill={t.fill} opacity={t.o} />
              ))}
          </svg>
          {flyEls}
          {lateEls}
        </div>
      </div>
    </Panel>
  );
};
