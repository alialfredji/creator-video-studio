import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FRAMING_MOVE, GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { Composer } from '../../../scenes/ChatThread';
import { LightSweep } from '../mk/common';
import { ms } from '../../../theme';
import { PANEL, Panel, clamp } from '../Panel';

/**
 * ask: "Then ask, what can I learn from this" (zoom, 74 frames). The first half of his question, the
 * input of the machine.
 *
 *   push-in   the camera pushes in on his face (the film's 16-frame move, a whoosh peaking mid-move)
 *             and the approved composer comes with it out of the depth above his head: it settles
 *             flat in the band, a light sweep crosses it, and the machine's light starts to run
 *             around its edge (the mark's cyan → blue), the way an assistant shows it is listening.
 *   "what"    his question types in as he says it, word by word, each word on its own frame of
 *             his voice: "What can I learn from this". One key sound per letter.
 *   "this"    the send button arms (grey → ink, a bump, a ring) and the edge light flares once.
 *             It doesn't send: the question goes on in `version` ("and how would I make my own
 *             version?"), where the same composer picks up in the same place and sends it.
 *
 * Geometry: on the zoom his hair reaches canvas y ≈ 546–592 during this beat (face boxes in
 * take.json), so readable things stay in the band at panel y 0–270 (canvas 250–520). Cut 2 ("every word
 * meant to be read is at least 48 px, 56+ for anything that carries meaning"): the approved composer is
 * set at 80 px over two rows ("What can I learn" / "from this") and scaled as a whole to fill the band,
 * 940 × 266 at panel y 2, so his words are about 55 px on the canvas; its glow is gone by canvas ≈ 538
 * and its shadow is kept tight. Nothing is drawn over his face.
 *
 * Sound: the push-in whoosh at frame 0, a soft swish as the composer lands, keys, a tick as the
 * send arms. The film's pull-back into `version` (its first 16 frames, where that graphic is held
 * back, so its own sound layer only starts after the move) gets its whoosh from here: this beat's
 * sound layer runs past the cut, and the whoosh is placed so its peak lands mid-move.
 *
 * Truth: the only words are his (the transcript, "what" capitalised as the prompt's first word)
 * and the composer's own UI (the blue Mysocial mention). Staged for the film: the typing in sync
 * with his voice, the composer floating in his room, the edge light (the machine listening).
 * No figures.
 */

const W = PANEL.width; // 940
/**
 * The approved composer at 80 px over two rows, laid out at 1378 px wide (the question breaks after
 * "learn") and scaled by S to the panel's width: 940 × 266 on the canvas, text ≈ 55 px. Everything
 * inside the scaled box (edge light, sweep, send ring) is in the composer's own, unscaled px.
 */
const S = 0.682;
const FONT = 80;
const ROWS = 2;
const LINE_H = Math.round(FONT * 1.36);
const COMP = { top: 2, w: W / S, h: 232 + (ROWS - 1) * LINE_H + (LINE_H - 60), r: 64 } as const;
/** The send button's centre inside the composer: 78 px, 44 px from the right, 30 px from the bottom. */
const SEND = { x: COMP.w - 44 - 39, y: COMP.h - 30 - 39 } as const;
/** Where the composer floats from: the push-in's depth. */
const DEPTH = 560;

/** The question, as his words land: each word (with its leading space) types between its word and the next. */
const WORDS: Array<{ phrase: string; text: string }> = [
  { phrase: 'what can', text: 'What' },
  { phrase: 'can I learn', text: ' can' },
  { phrase: 'I learn', text: ' I' },
  { phrase: 'learn from', text: ' learn' },
  { phrase: 'from this', text: ' from' },
  { phrase: 'this', text: ' this' },
];
const TEXT = WORDS.map((w) => w.text).join('');
/** Fastest a word types: a letter every 1.4 frames (about 21 a second), a little ahead of his voice. */
const FRAMES_PER_CHAR = 1.4;

type Timed = { start: number; text: string; dur: number };

/** How many characters are in the box on `frame`: each word reveals over its `dur` from its start. */
const charsAt = (frame: number, words: Timed[]) =>
  words.reduce((n, w) => n + Math.floor(interpolate(frame, [w.start, w.start + w.dur], [0, w.text.length], clamp) + 1e-6), 0);

/**
 * The machine's light running round the composer: a ring in the mark's gradient with a white-hot head
 * and a long tail (a second, dimmer one opposite), over a faint full ring, plus its glow on the wall.
 */
const EdgeLight: React.FC<{ angle: number; o: number; flare: number }> = ({ angle, o, flare }) => {
  if (o <= 0.001) return null;
  const a = (x: number) => Math.min(1, x * (0.8 + 0.35 * flare)).toFixed(3);
  const conic = `conic-gradient(from ${angle.toFixed(1)}deg at 50% 50%, rgba(86,204,242,0) 0deg, rgba(86,204,242,${a(0.3)}) 28deg, rgba(86,204,242,${a(0.85)}) 66deg, rgba(255,255,255,${a(1)}) 84deg, rgba(61,155,249,${a(1)}) 92deg, rgba(37,110,255,0) 118deg, rgba(37,110,255,0) 182deg, rgba(86,204,242,${a(0.25)}) 212deg, rgba(61,155,249,${a(0.6)}) 252deg, rgba(37,110,255,${a(0.55)}) 266deg, rgba(37,110,255,0) 290deg)`;
  const b = (0.26 + 0.3 * flare).toFixed(3);
  const base = `linear-gradient(rgba(61,155,249,${b}), rgba(61,155,249,${b}))`;
  const ring = (pad: number, extra: React.CSSProperties): React.CSSProperties => ({
    position: 'absolute',
    left: -pad,
    top: -pad,
    width: COMP.w + pad * 2,
    height: COMP.h + pad * 2,
    borderRadius: COMP.r + pad,
    padding: pad,
    background: `${conic}, ${base}`,
    WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
    WebkitMaskComposite: 'xor',
    maskComposite: 'exclude',
    pointerEvents: 'none',
    ...extra,
  });
  return (
    <>
      {/* the glow, soft and wide, behind the box */}
      <div style={ring(15, { opacity: o * (0.6 + 0.35 * flare), filter: 'blur(11px)' })} />
      {/* the line itself, hugging the box's edge */}
      <div style={ring(4.5, { opacity: o })} />
    </>
  );
};

/** A thin ring leaving the send button as it arms: from its edge to about twice its size, gone in 16 frames. */
const SendRing: React.FC<{ p: number }> = ({ p }) => {
  if (p <= 0 || p >= 1) return null;
  const e = Easing.out(Easing.cubic)(p);
  const r = 41 + 34 * e;
  return (
    <div
      style={{
        position: 'absolute',
        left: SEND.x - r,
        top: SEND.y - r,
        width: r * 2,
        height: r * 2,
        borderRadius: '50%',
        border: `${(3.5 - 2 * p).toFixed(2)}px solid ${ms.logo.b}`,
        opacity: 0.85 * Math.pow(1 - p, 1.3),
        pointerEvents: 'none',
      }}
    />
  );
};

export const Ask: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // His words, on his voice.
  const starts = WORDS.map((w) => at(w.phrase));
  const timed: Timed[] = WORDS.map((w, i) => {
    const next = i + 1 < WORDS.length ? starts[i + 1] : frames;
    return { start: starts[i], text: w.text, dur: Math.max(1.5, Math.min(w.text.length * FRAMES_PER_CHAR, next - starts[i] - 1)) };
  });
  const thisAt = starts[starts.length - 1];
  const n = charsAt(frame, timed);
  const typed = n / TEXT.length;

  // The composer comes out of the depth with the push-in, then floats.
  const arrive = spring({ frame: frame - 1, fps, config: { damping: 200, mass: 0.8 }, durationInFrames: 18 });
  const z = -DEPTH * (1 - arrive);
  const float = interpolate(arrive, [0.6, 1], [0, 1], clamp);
  // It fills the band, so the float is small: a breath of tilt and a pixel or two of rise.
  const rx = 16 * (1 - arrive) + float * (0.8 + 0.7 * Math.sin(frame / 23));
  const ry = float * (-0.8 + 1.4 * Math.sin(frame / 31 + 0.8));
  const ty = float * 1.5 * Math.sin(frame / 27 + 0.3);
  const blur = (1 - arrive) * 7;

  // A sweep of light as it settles; the edge light comes up behind it and turns for the rest of the beat.
  const sweep = interpolate(frame, [11, 29], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const edgeIn = interpolate(frame, [12, 24], [0, 1], clamp);
  // The send arms as "this" types, so its pulse reads before the cut.
  const armAt = Math.min(thisAt + 3, frames - 8);
  const flare = interpolate(frame, [armAt - 2, armAt + 3, armAt + 18], [0, 1, 0.4], clamp);
  const angle = -30 + frame * 8;

  // "this": the send arms.
  const arm = spring({ frame: frame - armAt, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
  const bump = Math.sin(Math.min(1, arm) * Math.PI);
  const ring = interpolate(frame, [armAt + 1, armAt + 17], [0, 1], clamp);

  // One key per letter, on the frame the letter appears.
  const keyFrames: number[] = [];
  timed.forEach((w) => {
    [...w.text].forEach((ch, j) => {
      if (ch !== ' ') keyFrames.push(Math.round(w.start + ((j + 1) * w.dur) / w.text.length));
    });
  });

  // Whooshes: an air pass-by peaking mid-move, for the push in (frame 0) and the pull back into `version` (the cut).
  const peak = Math.round(whoosh.air.peak * fps);
  const mid = Math.round(FRAMING_MOVE / 2);

  return (
    <Panel
      drift={false}
      sfx={
        <>
          <Sfx src={whoosh.air.src} at={mid - peak} volume={0.26} />
          <Sfx src={asmr.swishSoft} at={8} volume={0.18} />
          {keyFrames.map((f, i) => (
            <Sfx key={i} src={asmr.key(i)} at={f} volume={0.17} />
          ))}
          <Sfx src={asmr.tick(2)} at={armAt + 1} volume={0.26} />
          <Sfx src={asmr.tap(3)} at={armAt + 2} volume={0.16} />
          <Sfx src={whoosh.air.src} at={frames + mid - peak} volume={0.26} />
        </>
      }
    >
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: PANEL.height, perspective: 1500, perspectiveOrigin: `${W / 2}px ${COMP.top + (COMP.h * S) / 2}px` }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: COMP.top,
            width: W,
            height: COMP.h * S,
            transform: `translateY(${ty.toFixed(2)}px) translateZ(${z.toFixed(1)}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`,
            opacity: interpolate(arrive, [0, 0.3], [0, 1], clamp),
            filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined,
          }}
        >
          <div style={{ position: 'absolute', left: 0, top: 0, width: COMP.w, height: COMP.h, transformOrigin: '0 0', transform: `scale(${S})` }}>
            <EdgeLight angle={angle} o={edgeIn} flare={flare} />
            <Composer
              text={TEXT}
              typed={typed}
              ready={false}
              width={COMP.w}
              rows={ROWS}
              fontSize={FONT}
              style={{ position: 'relative', boxShadow: '0 12px 26px rgba(29,29,31,0.16), 0 4px 10px rgba(29,29,31,0.08), 0 14px 30px rgba(37,110,255,0.10)' }}
              sendStyle={{ opacity: 0.25 + 0.75 * arm, scale: String(1 + 0.2 * bump) }}
            />
            <div style={{ position: 'absolute', inset: 0, borderRadius: COMP.r, overflow: 'hidden', pointerEvents: 'none' }}>
              {/* light sweep removed: Mustafa on cut 3, "the amount of times you do the sweep … scanning all the time"; kept only where something is scanned or arrives */}
            </div>
            <SendRing p={ring} />
          </div>
        </div>
      </div>
    </Panel>
  );
};
