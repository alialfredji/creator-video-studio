import React from 'react';
import { Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps, framing } from '../../../films/talk/lib';
import { take } from '../../../films/talk/claude-machine/take';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { ms } from '../../../theme';
import { PANEL, Panel, clamp } from '../Panel';
import { ClaudeMark } from './common';

/**
 * "Claude social media machine", beat 1 (hook, layout full, 48 frames): "This is how you turn Claude".
 * The camera pulls back into the split on "into", where `machine` takes over.
 *
 * Cut 2 (his note on cut 1: "Claude is too small … I want the icon to be big. I want it to spin in."):
 * Claude's mark is the hero of the title band, big, with the title beside it, stacked like his
 * reference ("talking / head"): "social media" in white over "machine" in #FFE800, larger, the topic
 * word. BR Sonoma 900, lowercase, −0.06em, line-height 0.86, a tight shadow of its own.
 *
 * His face fills the canvas and nothing is drawn over it (talking-head skill, Titles). Everything sits
 * in the strip above his head, placed from the take's face boxes: his hair reaches canvas y ≈ 480 here,
 * so the band runs from the safe top (250) to 40 px above it (440). The mark's size is set so that even
 * turned 45° (a rounded square's corners reach out to 0.587 of its side) it stays inside the band.
 *
 *   frames 0–10  the mark spins in, already on its way on frame 0: a turn and a half, growing from half
 *                its size, a little overshoot in both, settled by frame 10 (a swish, a pop as it lands).
 *                The words are there from frame 0 (the thumbnail); a slow push under a riser.
 *   "turn"       the mark turns a notch, like a key in an ignition (a click).
 *   "Claude"     it pops, starts to spin up, and a warm light runs out of it through the words into
 *                "machine", which charges as the riser climbs.
 *   the cut      on "into" the title pops away (a thump) and the camera pulls back (the whoosh); the
 *                machine scene opens on the same mark, spinning, at the heart of the machine.
 *
 * Every word on screen is his ("social media machine"); the mark is the real Claude mark
 * (BrandGlyph via ClaudeMark), turned, spun and scaled, never redrawn. The spins and the light are
 * staged (illustrative); there are no figures here.
 *
 * Sound: the camera move into `machine` gets its whoosh here, peaking mid-move. `machine`'s own sound
 * layer only starts once its graphic shows (16 frames into the beat, after the move), too late to
 * carry a whoosh whose peak must land inside the move.
 */

const W = PANEL.width; // 940
const YELLOW = '#FFE800';
const LH = 0.86;
const TRACK = -0.06; // em
/** A tight dark edge and a soft spread: the title lifts itself off the lilac wall, no scrim behind it. */
const SHADOW = '0 2px 5px rgba(0,0,0,0.5), 0 8px 26px rgba(0,0,0,0.34)';
/** The Claude tile's own colour (BrandGlyph: #d97757), for its glow. */
const CLAUDE_RGB = '217,119,87';

const LINE1 = 'social media';
const LINE2 = 'machine';

/** BR Sonoma Black advance widths (em), from BRSonoma-Black.otf (hmtx), so the block is sized and centred exactly. */
const ADV: Record<string, number> = { s: 0.528, o: 0.62, c: 0.616, i: 0.282, a: 0.606, l: 0.282, ' ': 0.21, m: 0.956, e: 0.62, d: 0.652, h: 0.638, n: 0.638 };
const ems = (s: string) => [...s].reduce((n, ch) => n + (ADV[ch] ?? 0.6) + TRACK, 0);
/** In a line box of 0.86 em, BR Sonoma Black's baseline sits 0.7975 em from the top (ascent 973, descent 238); the i's dot reaches the box top. */
const BASE_EM = 0.7975;

/**
 * The hero: Claude's tile, 184 px upright. Turned, a rounded square reaches further from its centre
 * (BrandGlyph's corner radius is 0.29 of the side: 0.587 of the side at 45°), so whenever it turns its
 * scale is capped to keep it inside the band; it presses in a little as it turns, like a key.
 */
const MARK = 184;
const R_FRAC = 0.29;
const halfExtent = (deg: number) => {
  const t = (deg * Math.PI) / 180;
  return (0.5 - R_FRAC) * (Math.abs(Math.cos(t)) + Math.abs(Math.sin(t))) + R_FRAC;
};
/** px the turning tile's corners may pass the band's edges for a frame or two. */
const SLACK = 5;
const GAP = 38;
/** The title beside it: the topic word louder, the block a little shorter than the mark, so the mark leads. */
const SIZE1 = 80;
const SIZE2 = 104;
const W1 = ems(LINE1) * SIZE1;
const W2 = ems(LINE2) * SIZE2;
const TEXT_W = Math.max(W1, W2);
const X0 = (W - (MARK + GAP + TEXT_W)) / 2;
const TEXT_X = X0 + MARK + GAP;
/** From line 1's top (the i's dot) to line 2's baseline (no descenders in either line). */
const EXTENT = LH * SIZE1 + BASE_EM * SIZE2;

/**
 * Where his head reaches during this beat, in canvas px: the highest face box minus 45% of its height
 * for the hair (Apple Vision boxes run from the brows to the chin), through the full framing. The band's
 * foot stays CLEAR px above it and never above the safe area's top.
 */
const CLEAR = 40;
const FULL = framing(take, 'full', { width: 1080, height: 1920 });
const headTop = (toMs: number) => {
  const tops = take.faces.filter((f) => f.face && f.ms <= toMs).map((f) => FULL.y + (f.face!.y - 0.45 * f.face!.h) * FULL.scale);
  return tops.length ? Math.min(...tops) : PANEL.top + 340;
};

/** A slanted band of light centred (at mid-height) on x = c px of a w × h element (as in zero/Built). */
const ANG = (105 * Math.PI) / 180;
const sweepGradient = (c: number, w: number, h: number, stops: Array<[number, string]>) => {
  const len = Math.abs(w * Math.sin(ANG)) + Math.abs(h * Math.cos(ANG));
  const base = (c - w / 2) * Math.sin(ANG) + len / 2;
  return `linear-gradient(105deg, ${stops.map(([o, col]) => `${col} ${(base + o).toFixed(1)}px`).join(', ')})`;
};

const outBack = (s: number) => {
  const e = Easing.out(Easing.back(s));
  return (t: number) => e(Math.max(0, Math.min(1, t)));
};
/** The spin-in: from frame IN0 (before the beat, so frame 0 already shows it on its way) to IN1. */
const IN0 = -2;
const IN1 = 10;
const SPIN_IN = 540;
const spinInEase = outBack(0.6); // about 7° past upright, back
const growEase = outBack(1.2); // about 4% past full size, back
const GHOSTS = 5;

export const Hook: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const F = frames;
  const within = (v: number, fallback: number) => (Number.isFinite(v) && v >= 0 && v < F ? v : fallback);
  const TURN = within(at('turn Claude'), Math.round(F * 0.55));
  const CLAUDE = within(at('Claude'), Math.min(F - 8, TURN + 8));
  // The beat ends on "into": the hit is the cut.
  const X = Math.max(0, F - 5);
  const exit = interpolate(frame, [X, F], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });

  // The band: panel-local y 0 to its foot, which clears his head.
  const foot = Math.max(150, Math.min(340, headTop((F / fps) * 1000) - CLEAR - PANEL.top));
  const cy = foot / 2;
  const textTop = cy - EXTENT / 2;

  /*
   * The mark's turn (deg) and size at any frame: the spin-in, the key on "turn" (a quarter turn with a
   * little overshoot), then from "Claude" a spin-up, faster and faster into the cut (36°/frame on the
   * last frame), where `machine` picks it up.
   */
  const acc = 36 / Math.max(1, F - CLAUDE);
  const angleAt = (f: number) => {
    const spinIn = -SPIN_IN * (1 - spinInEase((f - IN0) / (IN1 - IN0)));
    const key = 90 * outBack(2.2)((f - TURN) / 6);
    const u = Math.max(0, f - CLAUDE - 2);
    return spinIn + key + 0.5 * acc * u * u;
  };
  // "Claude": a pop (upright, so it has the room), then the spin-up runs at a steady scale that fits at any angle.
  const popAt = (f: number) => (f >= CLAUDE ? Math.sin(Math.PI * interpolate(f, [CLAUDE, CLAUDE + 6], [0, 1], clamp)) : 0);
  const halfMax = foot / 2 + SLACK;
  const revCap = halfMax / (MARK * halfExtent(45));
  const sizeAt = (f: number) => {
    const wanted = (0.5 + 0.5 * growEase((f - IN0) / (IN1 - IN0 - 1))) * (1 + 0.05 * popAt(f));
    const fit = halfMax / (MARK * halfExtent(angleAt(f)));
    const rev = interpolate(f, [CLAUDE + 3, CLAUDE + 8], [1, revCap], clamp);
    return Math.min(wanted, fit, rev);
  };
  const angle = angleAt(frame);
  const size = sizeAt(frame);
  const omega = Math.abs(angleAt(frame) - angleAt(frame - 1));
  const land = frame >= IN1 - 2 ? Math.exp(-(frame - (IN1 - 2)) / 5) : 0;
  const glow = Math.max(0.6 * land, frame >= CLAUDE ? Math.max(Math.exp(-(frame - CLAUDE) / 5), 0.35 + 0.4 * Math.min(1, (acc * (frame - CLAUDE)) / 36)) : 0);

  // The light that runs out of the mark through the words into "machine" (px from the words' left edge).
  const glintC = interpolate(frame, [CLAUDE + 1, CLAUDE + 11], [-80, TEXT_W + 110], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  // The warm light running through the title on "Claude" is off: Mustafa on cut 3, the sweep was "scanning all the time".
  const glinting = false && frame > CLAUDE && glintC > -70 && glintC < TEXT_W + 100;
  // "machine" charges once the light reaches it, up to the cut.
  const charge = interpolate(frame, [CLAUDE + 7, F], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });

  const sfx = (
    <>
      {/* the spin-in: an airy swish, and a pop as the mark lands */}
      <Sfx src={asmr.swish} at={0} volume={0.26} />
      <Sfx src={asmr.pop(2)} at={IN1 - 2} volume={0.28} />
      {/* the riser ("some kind of riser … suspenseful in the beginning"): the synthesized swell ends on
          "into", and the recorded riser's peak (1.45 s in) lands there too */}
      <Sfx src={asmr.rise} at={F - 66} volume={0.45} />
      <Sfx src={staticFile('sfx/reveal-riser.wav')} at={F - 44} volume={0.3} />
      {/* "turn": the key's click */}
      <Sfx src={asmr.tick(2)} at={TURN + 3} volume={0.32} />
      {/* the hit on "into", and the camera's pull-back into the split: the whoosh peaks mid-move */}
      <Sfx src={asmr.thump} at={F} volume={0.42} />
      <Sfx src={asmr.tick(1)} at={F + 1} volume={0.2} />
      <Sfx src={whoosh.air.src} at={F + 8 - Math.round(whoosh.air.peak * fps)} volume={0.28} />
    </>
  );

  const settle = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 10 });
  const push = (0.985 + 0.015 * settle) * interpolate(frame, [0, Math.max(1, X)], [1, 1.03], clamp) * (1 + 0.12 * exit);

  const line = (size: number): React.CSSProperties => ({
    position: 'absolute',
    left: TEXT_X,
    height: LH * size,
    whiteSpace: 'pre',
    fontSize: size,
    fontWeight: 900,
    letterSpacing: `${TRACK}em`,
    lineHeight: LH,
  });
  const yellowShadow = `${SHADOW}, 0 0 ${(16 + 24 * charge).toFixed(1)}px rgba(255,232,0,${(0.3 + 0.45 * charge).toFixed(3)})`;
  const glint = (w: number, h: number): React.CSSProperties => ({
    color: 'transparent',
    backgroundImage: sweepGradient(glintC, w, h, [
      [-110, 'rgba(255,214,190,0)'],
      [-40, `rgba(${CLAUDE_RGB},0.85)`],
      [0, 'rgba(255,236,222,1)'],
      [36, `rgba(${CLAUDE_RGB},0.8)`],
      [104, 'rgba(255,214,190,0)'],
    ]),
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
  });

  // Motion trail: the same mark a fraction of a frame earlier along its path (spin and growth), fading.
  const ghosts =
    omega > 6
      ? Array.from({ length: GHOSTS }, (_, j) => {
          const back = ((j + 1) / GHOSTS) * Math.min(0.6, 30 / omega + 0.12);
          return { j, a: angleAt(frame - back), s: sizeAt(frame - back) };
        })
      : [];

  return (
    <Panel drift={false} sfx={sfx}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: W,
          height: foot,
          transformOrigin: `${W / 2}px ${foot}px`,
          // the words are set on frame 0 (the thumbnail); a slow push while he talks, a pop away on the hit
          scale: String(push),
          opacity: 1 - exit,
        }}
      >
        {/* Claude's mark, the hero, centred in the band */}
        <div style={{ position: 'absolute', left: X0, top: cy - MARK / 2, width: MARK, height: MARK }}>
          {ghosts.map(({ j, a, s }) => (
            <ClaudeMark
              key={j}
              size={MARK}
              uid={`zmh-g${j}`}
              style={{ position: 'absolute', inset: 0, rotate: `${a.toFixed(2)}deg`, scale: String(s), opacity: 0.3 * (1 - (j + 1) / (GHOSTS + 1)) }}
            />
          ))}
          <ClaudeMark
            size={MARK}
            uid="zmh"
            style={{
              position: 'absolute',
              inset: 0,
              rotate: `${angle.toFixed(2)}deg`,
              scale: String(size),
              filter: `drop-shadow(0 4px 7px rgba(0,0,0,0.42)) drop-shadow(0 12px 26px rgba(0,0,0,0.26))${glow > 0.01 ? ` drop-shadow(0 0 ${(12 + 16 * glow).toFixed(1)}px rgba(${CLAUDE_RGB},${(0.85 * glow).toFixed(3)}))` : ''}`,
            }}
          />
        </div>

        {/* the title: "social media" over "machine" */}
        <div style={{ ...line(SIZE1), top: textTop, color: ms.white, textShadow: SHADOW }}>{LINE1}</div>
        <div style={{ ...line(SIZE2), top: textTop + LH * SIZE1, color: YELLOW, textShadow: yellowShadow }}>{LINE2}</div>

        {/* the light running out of the mark through the words: the same lines, clipped to their letters */}
        {glinting ? (
          <>
            <div style={{ ...line(SIZE1), top: textTop, width: W1 + 0.2 * SIZE1, ...glint(W1 + 0.2 * SIZE1, LH * SIZE1) }}>{LINE1}</div>
            <div style={{ ...line(SIZE2), top: textTop + LH * SIZE1, width: W2 + 0.2 * SIZE2, ...glint(W2 + 0.2 * SIZE2, LH * SIZE2) }}>{LINE2}</div>
          </>
        ) : null}
      </div>
    </Panel>
  );
};
