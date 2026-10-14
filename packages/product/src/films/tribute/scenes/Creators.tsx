import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { readFrames } from '../../../lib/read';
import { BEAT, clock } from '../grid';
import { holdFrames, linesOf, type ScriptLine } from '../script';
import { CX, CY, SAFE16, TStage, Window, springs } from '../look';
import { STILLS } from '../stills';
import { BloomDisc, DotCore, GlowDisc, MotionBlur } from './toast/kit';
import { COVER, Cam, Crop, GradeDefs, Shade, Still, toScreen } from './makers/still';
import { Super, superBox, superDot } from './makers/type';
import { HERO, TILE_H, Wall } from './makers/wall';
import { Whip, whipWindow } from './makers/whip';

/**
 * 1 · Creators (film beats 0–16, 250 frames): the opening. Cut 2 (Mustafa on cut 1: "so boring… not
 * visual… I want it to be faster"). Every frame is a full-bleed picture, the picture changes every beat
 * or two, and the camera never stops. Each line's full stop has its own small story: the lens's light,
 * a drop of paint, a thought that lands a beat late, and the idea lifting out of a bead of ink.
 *
 *   0    the drop: a cinema lens, the camera rushing into its blue glint, which sparks
 *   8    the glint flashes (the off-beat hit); "Here's to the creators." comes up out of the light and
 *        the light gathers into its full stop (in by 14)
 *   16   mic (a cut with a punch-in) · 31 strings · 47 film (whip pans): one still per beat under the held line
 *   63   paint: "The artists" cut on the downbeat, and its full stop is the falling drop of blue paint
 *   94   the lamp: "The thinkers."; its full stop lands on the clap at 110 as the bulb's light swells
 *   125  the creator's setup: his TikTok on the phone in the ring light, the camera rushing at the screen:
 *        "The game changers."
 *   157  the screen explodes into a wall of his posts, which pulls back fast; the line goes big
 *   188  a pen over a blank sheet: "Something out of nothing" (no stop yet); 203 closer on the nib
 *   219  the macro: the ink bead turns blue, the idea lifts out of it and lands as the full stop on the clap (235)
 *   250  cut to Machines
 */
const C = clock('creators');
export const LEN = C.len;
const b = C.b;
const clampX = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const [TOAST, ARTISTS, THINKERS, CHANGERS, NOTHING] = linesOf('creators');

/* ----------------------------------------------------------------- the clock */

const SHOT = {
  lens: [0, b(1)],
  mic: [b(1), b(2)],
  strings: [b(2), b(3)],
  film: [b(3), b(4)],
  paint: [b(4), b(6)],
  lamp: [b(6), b(8)],
  phone: [b(8), b(10)],
  wall: [b(10), b(12)],
  pen: [b(12), b(13)],
  closer: [b(13), b(14)],
  nib: [b(14), LEN],
} as const;

/** Whip pans on B2 and B3 (the montage under the toast); hard cuts with punch-ins everywhere else. */
const WHIP_STRINGS = whipWindow(b(2));
const WHIP_FILM = whipWindow(b(3));

/** The glint flashes on the off-beat hit (B0.5). */
const FLASH = b(0.5);
/** "Here's to the creators." comes up under the flash: words in by TOAST_AT - 2 + TOAST_ARRIVE. */
const TOAST_AT = 11;
const TOAST_ARRIVE = 5;
/** "The thinkers." full stop waits for the clap. */
const THOUGHT = b(7) - b(6);
/** The idea lifts out of the ink just after B14 and lands as the full stop on the clap of B15. */
const LIFT = 2;
const LAND = b(15) - b(14);

/* Reading time (lib/read.ts, script.ts holdFrames): every line stays fully legible this long once it is in. */
const legible = (line: ScriptLine, arrived: number, until: number) => {
  const need = holdFrames(line, readFrames);
  if (until - arrived < need) throw new Error(`Creators: "${line.text}" is legible for ${until - arrived} frames but needs ${need}`);
};
legible(TOAST, TOAST_AT - 2 + TOAST_ARRIVE, b(4)); // 14 → 63: 49 ≥ 47
legible(ARTISTS, b(4), b(6)); // cut on, in full on its first frame: 31 ≥ 30
legible(THINKERS, b(6), b(8)); // 31 ≥ 30
legible(CHANGERS, b(8) + 4, b(12)); // 59 ≥ 45
legible(NOTHING, b(12) + 4, LEN); // 58 ≥ 50

/* ------------------------------------------------------------------ helpers */

/** A punch-in hit: +amt on frame `at`, decaying. */
const punch = (t: number, at: number, amt: number, tau = 3.2) => (t < at ? 1 : 1 + amt * Math.exp(-(t - at) / tau));
/** A steady push: +pct per beat. */
const push = (t: number, pct: number) => 1 + (pct * t) / BEAT;
/** A point on the quadratic Bézier a → c → z at p. */
const bez = (a: number, c: number, z: number, p: number) => (1 - p) * (1 - p) * a + 2 * (1 - p) * p * c + p * p * z;

/* --------------------------------------------------------------- type layout */

const TOAST_SIZE = 146;
/** Cap height centred on the frame. */
const TOAST_BASE = CY + 0.35 * TOAST_SIZE;
const TOAST_DOT = superDot(TOAST.text, TOAST_SIZE, CX, TOAST_BASE);

const WORD_SIZE = 236;
/** "The artists" sits just above the canvas, so the drop hanging from the brush is its full stop. */
const ARTISTS_BASE = 690;
const ARTISTS_DOT = superDot(ARTISTS.text, WORD_SIZE, CX, ARTISTS_BASE);
const THINKERS_BASE = CY + 0.35 * WORD_SIZE;

const CHANGERS_SIZE = 150;
const CHANGERS_BASE = 790;
/** "The game changers." goes big on the explosion (the most SAFE16 allows with its push). */
const CHANGERS_BIG = 1.09;
const CHANGERS_PUSH = 0.004;

const NOTHING_SIZE = 126;
const NOTHING_BASE = 292;
const NOTHING_DOT = superDot(NOTHING.text, NOTHING_SIZE, CX, NOTHING_BASE);

{
  // Every line inside YouTube's safe box at its biggest: its largest scale, about the point it scales from
  // (its full stop, or the cap-height centre), ascenders and descenders included.
  const check = (text: string, size: number, base: number, scale: number, origin: 'dot' | 'centre') => {
    const bx = superBox(text, size, CX, base);
    const o = origin === 'dot' ? superDot(text, size, CX, base) : { x: CX, y: base - 0.35 * size };
    const at = (v: number, c: number) => c + (v - c) * scale;
    const left = at(bx.left, o.x);
    const right = at(bx.right, o.x);
    const top = at(bx.capTop - 0.27 * size, o.y);
    const bottom = at(bx.descent, o.y);
    if (left < SAFE16.left || right > SAFE16.right || top < SAFE16.top || bottom > SAFE16.bottom) {
      throw new Error(`Creators: "${text}" leaves SAFE16 (x ${Math.round(left)}–${Math.round(right)}, y ${Math.round(top)}–${Math.round(bottom)})`);
    }
  };
  check(TOAST.text, TOAST_SIZE, TOAST_BASE, push(b(4), 0.006), 'dot');
  check(ARTISTS.text, WORD_SIZE, ARTISTS_BASE, 1.06, 'dot');
  check(THINKERS.text, WORD_SIZE, THINKERS_BASE, 1.06, 'dot');
  check(CHANGERS.text, CHANGERS_SIZE, CHANGERS_BASE, CHANGERS_BIG * push(b(12) - b(8), CHANGERS_PUSH), 'centre');
  check(NOTHING.text, NOTHING_SIZE, NOTHING_BASE, push(LEN - b(12), 0.004), 'dot');
}

/** The house dot in a slot of diameter d: the gradient core and its glow (k), from toast/kit. */
const SlotDot: React.FC<{ d: number; k?: number; pop?: number }> = ({ d, k = 1, pop = 1 }) =>
  pop <= 0.001 ? null : (
    <div style={{ position: 'absolute', inset: 0, scale: String(pop) }}>
      <GlowDisc d={d} k={k} />
      <DotCore />
    </div>
  );

/** A disc of the idea's light (white-hot core, the mark's cyan and blue), radius r, strength o (0 → 1). */
const LightDisc: React.FC<{ x: number; y: number; r: number; o: number }> = ({ x, y, r, o }) =>
  o <= 0.001 ? null : (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle ${r}px at ${x}px ${y}px, rgba(255,255,255,${(0.95 * o).toFixed(3)}) 0%, rgba(196,236,255,${(0.8 * o).toFixed(3)}) 14%, rgba(86,204,242,${(0.5 * o).toFixed(3)}) 34%, rgba(37,110,255,${(0.2 * o).toFixed(3)}) 60%, rgba(37,110,255,0) 100%)`,
      }}
    />
  );

/* ============================================================ B0–B4: the toast */

/** The lens: its blue glint (image px, measured) at the frame's centre, the camera rushing into it. */
const GLINT = { x: 1374, y: 766, d: 40 };
/** A hard rush from the drop: 1.3× to 3.2× cover in the beat, at an even zoom speed. */
const lensCam = (t: number): Cam => {
  const rush = Math.exp(Math.log(3.2 / 1.3) * Math.min(1, Math.max(0, t) / 15));
  return { k: 1.3 * rush, fx: GLINT.x, fy: GLINT.y, sx: CX, sy: CY };
};

const Lens: React.FC = () => {
  const t = useCurrentFrame();
  const pic = <Still src={STILLS.lens.src} cam={lensCam(t)} vignette={0.55} />;
  return <AbsoluteFill>{t >= 2 ? <MotionBlur samples={5}>{pic}</MotionBlur> : pic}</AbsoluteFill>;
};

/** The glint sparks on the drop and builds; on the off-beat it flashes, and its light gathers into the line's full stop. */
const GlintLight: React.FC = () => {
  const t = useCurrentFrame();
  const g = toScreen(lensCam(t), GLINT.x, GLINT.y);
  const d = GLINT.d * g.s;
  // A hit on the drop, a breath, building into the flash.
  const spark = interpolate(t, [0, 3, FLASH - 1, FLASH], [1.35, 0.95, 1.3, 0], clampX);
  const flash = interpolate(t, [FLASH - 2, FLASH, FLASH + 2, 15], [0, 1, 0.75, 0], { ...clampX, easing: Easing.out(Easing.quad) });
  const gather = interpolate(t, [FLASH, 15], [0, 1], { ...clampX, easing: Easing.inOut(Easing.cubic) });
  const fx = g.x + (TOAST_DOT.x - g.x) * gather;
  const fy = g.y + (TOAST_DOT.y - g.y) * gather;
  return (
    <AbsoluteFill>
      {spark > 0.001 ? (
        <div style={{ position: 'absolute', left: g.x, top: g.y }}>
          <BloomDisc r={Math.max(200, d * 6) * (0.8 + 0.4 * spark)} o={0.7 * spark} />
          <div style={{ position: 'absolute', left: -d / 2, top: -d / 2, width: d, height: d }}>
            <GlowDisc d={d} k={1.4 + spark} />
            <DotCore hot={0.55 * spark} />
          </div>
        </div>
      ) : null}
      <LightDisc x={fx} y={fy} r={1250 - 900 * gather} o={flash} />
    </AbsoluteFill>
  );
};

/** One still per beat under the toast, each cut on its beat with a punch-in. */
const MicShot: React.FC = () => {
  const t = useCurrentFrame();
  const k = 1.24 * punch(t, 0, 0.08) * push(t, 0.05);
  return <Still src={STILLS.mic.src} cam={{ k, fx: 1580, fy: 610, sx: 1290, sy: 330 }} vignette={0.45} />;
};
const StringsShot: React.FC = () => {
  const t = useCurrentFrame();
  const k = 1.3 * punch(t, 0, 0.08) * push(t, 0.05);
  const rot = interpolate(t, [0, 16], [-2.2, -0.8]);
  return <Still src={STILLS.strings.src} cam={{ k, fx: 1376, fy: 768, sx: CX, sy: CY, rot }} vignette={0.5} />;
};
const FilmShot: React.FC = () => {
  const t = useCurrentFrame();
  const k = 1.28 * punch(t, 0, 0.08) * push(t, 0.05);
  // Slide along the strip, bottom-left to top-right.
  const sx = interpolate(t, [0, 16], [1010, 930]);
  const sy = interpolate(t, [0, 16], [560, 590]);
  return <Still src={STILLS.film.src} cam={{ k, fx: 1500, fy: 760, sx, sy }} vignette={0.5} />;
};

const Toast: React.FC = () => {
  const t = useCurrentFrame();
  const shade = interpolate(t, [FLASH, 14], [0, 1], clampX);
  const glow = interpolate(t, [12, 26], [3.2, 1.1], { ...clampX, easing: Easing.out(Easing.cubic) });
  return (
    <>
      <AbsoluteFill style={{ opacity: shade }}>
        <Shade x={CX} y={CY} rx={1150} ry={250} a={0.62} />
      </AbsoluteFill>
      <Super
        text={TOAST.text}
        size={TOAST_SIZE}
        x={CX}
        baseline={TOAST_BASE}
        at={TOAST_AT}
        arrive={TOAST_ARRIVE}
        frame={t}
        scale={push(Math.max(0, t - 14), 0.006)}
        dot={(d) => (t >= 12 ? <SlotDot d={d} k={glow} /> : null)}
      />
    </>
  );
};

/* ======================================================= B4–B8: artists, thinkers */

/**
 * The paint: the falling drop is "The artists"' full stop. Its round bulb (image px, measured: centre
 * 1384, 972, radius 42, bottom 1015) starts where the stop's slot starts and falls just past the baseline.
 * The black bars at the still's sides are cropped.
 */
const DROP = { x: 1384, y: 972, r: 42, bottom: 1015 };
const PAINT_CROP: Crop = { l: 90, r: 90 };
const PAINT_K = 1.78;
const PAINT_S = PAINT_K * COVER;
const DROP_AT = { x: ARTISTS_DOT.x - ARTISTS_DOT.d / 2 + DROP.r * PAINT_S, y: ARTISTS_BASE + 12 - (DROP.bottom - DROP.y) * PAINT_S };
const PaintShot: React.FC = () => {
  const t = useCurrentFrame();
  const k = PAINT_K * punch(t, 0, 0.08) * punch(t, b(5) - b(4), 0.05) * push(t, 0.06);
  return (
    <Still
      src={STILLS.paint.src}
      cam={{ k, fx: DROP.x, fy: DROP.y, sx: DROP_AT.x, sy: DROP_AT.y }}
      crop={PAINT_CROP}
      exposure={0.74}
      contrast={1.18}
      vignette={0.65}
    />
  );
};

/** A word cut on the beat: there in full on its first frame, settling from a punch. `stop` draws its full stop. */
const WordCut: React.FC<{ text: string; base: number; stop?: 'dot' | 'late' | 'none'; dotAt?: number }> = ({ text, base, stop = 'dot', dotAt = 0 }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = interpolate(t, [0, 5], [1.06, 1], { ...clampX, easing: Easing.out(Easing.cubic) }) * push(t, 0.012);
  const pop = stop === 'late' ? spring({ frame: t - (dotAt - 3), fps, config: springs.dot, durationInFrames: 16 }) : 1;
  return (
    <>
      <Shade x={CX} y={base - 0.35 * WORD_SIZE} rx={1100} ry={270} a={0.58} />
      <Super
        text={text}
        size={WORD_SIZE}
        x={CX}
        baseline={base}
        frame={t}
        origin="dot"
        scale={s}
        wordStyle={() => ({})}
        dot={(d) => (stop === 'none' ? null : <SlotDot d={d} pop={pop} />)}
      />
    </>
  );
};

/** The lamp's bulb (image px, measured: the brightest blob). */
const BULB = { x: 857, y: 317 };
const lampCam = (t: number): Cam => ({ k: 1.2 * punch(t, 0, 0.08) * punch(t, THOUGHT, 0.05) * push(t, 0.06), fx: 1160, fy: 660, sx: CX, sy: CY });
const LampShot: React.FC = () => {
  const t = useCurrentFrame();
  const cam = lampCam(t);
  const bulb = toScreen(cam, BULB.x, BULB.y);
  // The light swells on the cut and again as the thought lands (warm, never blue: the dot is the only blue).
  const glow = Math.max(t >= 0 ? Math.exp(-t / 5) : 0, t >= THOUGHT ? Math.exp(-(t - THOUGHT) / 5) : 0);
  return (
    <AbsoluteFill>
      <Still src={STILLS.lamp.src} cam={cam} vignette={0.5} />
      <AbsoluteFill
        style={{
          mixBlendMode: 'screen',
          background: `radial-gradient(circle ${Math.round(260 + 160 * glow)}px at ${bulb.x}px ${bulb.y}px, rgba(255,214,150,${(0.22 + 0.4 * glow).toFixed(3)}) 0%, rgba(255,190,120,${(0.08 + 0.16 * glow).toFixed(3)}) 45%, rgba(255,190,120,0) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

/* ============================================== B8–B12: the setup, the explosion */

/** The phone's blank screen in the still (image px, measured 2026-10-12): frontal, notch at the top. */
const SCREEN = { x: 1282, y: 375, w: 178, h: 381, r: 20 };
const SCREEN_C = { x: SCREEN.x + SCREEN.w / 2, y: SCREEN.y + SCREEN.h / 2 };
const PHONE_FRAMES = SHOT.phone[1] - SHOT.phone[0];
const phoneCam = (t: number): Cam => {
  const rush = Math.exp(Math.log(2.25 / 1.15) * Math.pow(Math.min(1, t / PHONE_FRAMES), 2));
  const k = 1.15 * rush * punch(t, 0, 0.09) * punch(t, b(9) - b(8), 0.05);
  return { k, fx: SCREEN_C.x, fy: SCREEN_C.y, sx: CX, sy: 386 };
};

const PhoneShot: React.FC = () => {
  const t = useCurrentFrame();
  const pic = (
    <Still src={STILLS.phone.src} cam={phoneCam(t)} exposure={0.8} vignette={0.55}>
      {/* His TikTok on the phone. */}
      <div style={{ position: 'absolute', left: SCREEN.x, top: SCREEN.y, width: SCREEN.w, height: SCREEN.h, borderRadius: SCREEN.r, overflow: 'hidden', background: '#000' }}>
        <Img src={staticFile(HERO)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', filter: 'brightness(1.12)' }} />
        <div style={{ position: 'absolute', left: (SCREEN.w - 92) / 2, top: 0, width: 92, height: 15, borderRadius: '0 0 9px 9px', background: '#0a0a0a' }} />
      </div>
    </Still>
  );
  return <AbsoluteFill>{t >= PHONE_FRAMES - 8 ? <MotionBlur samples={5}>{pic}</MotionBlur> : pic}</AbsoluteFill>;
};

/** Where the phone's screen sits on screen at the cut: the wall's hero starts exactly there. */
const SCREEN_AT_CUT = toScreen(phoneCam(PHONE_FRAMES - 1), SCREEN_C.x, SCREEN_C.y);
const HERO_START_SCALE = (SCREEN.h * SCREEN_AT_CUT.s) / TILE_H;
const WALL_REST = { x: CX, y: 420 };

const WallShot: React.FC = () => {
  const t = useCurrentFrame();
  const out = interpolate(t, [0, 11], [0, 1], { ...clampX, easing: Easing.out(Easing.exp) });
  const scale = Math.exp(Math.log(HERO_START_SCALE) * (1 - out)) * push(Math.max(0, t - 11), 0.015) * punch(t, b(11) - b(10), 0.07);
  const centre = { x: SCREEN_AT_CUT.x + (WALL_REST.x - SCREEN_AT_CUT.x) * out, y: SCREEN_AT_CUT.y + (WALL_REST.y - SCREEN_AT_CUT.y) * out };
  // Already flying on the cut frame (as if it began a moment before, inside the screen).
  const burst = interpolate(t, [-2.5, 8], [0, 1], clampX);
  const turn = { x: interpolate(t, [0, 31], [5, -2]), y: interpolate(t, [0, 31], [-7, 4]) };
  // The rows behind "The game changers." go into shadow as the wall settles.
  const shadow = interpolate(t, [2, 9], [0, 1], clampX);
  const wall = <Wall centre={centre} scale={scale} burst={burst} turn={turn} shadeFrom={3} shadow={shadow} />;
  // The ring light's burst of light as the screen explodes.
  const pop = interpolate(t, [0, 5], [1, 0], { ...clampX, easing: Easing.out(Easing.quad) });
  return (
    <AbsoluteFill style={{ backgroundColor: '#07080b' }}>
      {t < 11 ? <MotionBlur samples={5}>{wall}</MotionBlur> : wall}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 75% 75% at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.55) 100%)' }} />
      {pop > 0.001 ? (
        <AbsoluteFill
          style={{
            mixBlendMode: 'screen',
            background: `radial-gradient(circle 620px at ${centre.x}px ${centre.y}px, rgba(255,255,255,${0.7 * pop}) 0%, rgba(255,255,255,${0.18 * pop}) 40%, rgba(255,255,255,0) 100%)`,
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

const Changers: React.FC = () => {
  const t = useCurrentFrame();
  const wallAt = b(10) - b(8);
  const big = interpolate(t, [wallAt, wallAt + 4], [1, CHANGERS_BIG], { ...clampX, easing: Easing.out(Easing.cubic) });
  const band = interpolate(t, [wallAt - 1, wallAt + 3], [0, 1], clampX);
  return (
    <>
      {/* Over the wall his posts' own words would compete: a dark band under the line keeps it alone. */}
      <AbsoluteFill
        style={{
          opacity: band,
          background: `linear-gradient(180deg, rgba(0,0,0,0) ${CHANGERS_BASE - 250}px, rgba(0,0,0,0.8) ${CHANGERS_BASE - 150}px, rgba(0,0,0,0.86) ${CHANGERS_BASE + 20}px, rgba(0,0,0,0.8) ${CHANGERS_BASE + 120}px, rgba(0,0,0,0.5) 1080px)`,
        }}
      />
      <Shade x={CX} y={CHANGERS_BASE - 0.35 * CHANGERS_SIZE} rx={1150} ry={230} a={0.7} />
      <Super text={CHANGERS.text} size={CHANGERS_SIZE} x={CX} baseline={CHANGERS_BASE} frame={t} origin="centre" scale={big * push(t, CHANGERS_PUSH)} dot={(d) => <SlotDot d={d} />} />
    </>
  );
};

/* ===================================================== B12–B16: out of nothing */

/** The pen's ink bead (image px, measured). */
const BEAD = { x: 1381, y: 760, d: 76 };
/** Wide (B12), closer (B13), the macro (B14): the camera steps in on the beats, the sheet's edge always below the line. */
const penCam = (t: number): Cam => ({ k: 1.22 * punch(t, 0, 0.09) * push(t, 0.07), fx: BEAD.x, fy: BEAD.y, sx: CX, sy: 652 });
const closerCam = (t: number): Cam => ({ k: 1.72 * punch(t, 0, 0.06) * push(t, 0.06), fx: BEAD.x, fy: BEAD.y, sx: 935, sy: 735 });
const nibCam = (t: number): Cam => ({ k: 2.45 * punch(t, 0, 0.05) * punch(t, LAND, 0.03) * push(t, 0.04), fx: BEAD.x, fy: BEAD.y, sx: 905, sy: 812 });

const PenShot: React.FC = () => {
  const t = useCurrentFrame();
  return <Still src={STILLS.pen.src} cam={penCam(t)} vignette={0.5} />;
};
const CloserShot: React.FC = () => {
  const t = useCurrentFrame();
  return <Still src={STILLS.pen.src} cam={closerCam(t)} vignette={0.5} />;
};

/** The nib, closer: the bead turns blue on the beat, and the blue drains from it as the idea lifts out. */
const NibShot: React.FC = () => {
  const t = useCurrentFrame();
  const cam = nibCam(t);
  const bead = toScreen(cam, BEAD.x, BEAD.y);
  const d = BEAD.d * bead.s;
  const blue = interpolate(t, [0, 2, LIFT + 1, LIFT + 8], [0, 1, 1, 0], clampX);
  return (
    <AbsoluteFill>
      <Still src={STILLS.pen.src} cam={cam} vignette={0.5} />
      {/* The mark's gradient screened over the black bead: blue, keeping the ink's gloss. */}
      {blue > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: bead.x - d / 2,
            top: bead.y - d / 2,
            width: d,
            height: d,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 40% 35%, #56CCF2 0%, #3D9BF9 52%, #256EFF 100%)',
            mixBlendMode: 'screen',
            opacity: blue,
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

/** The idea: born in the bead, it rises in an arc (in from the right, clear of the words) and lands as the full stop. */
const Idea: React.FC = () => {
  const t = useCurrentFrame();
  if (t >= LAND) return null;
  const bead = toScreen(nibCam(t), BEAD.x, BEAD.y);
  const beadD = BEAD.d * bead.s;
  const p = interpolate(t, [LIFT, LAND], [0, 1], { ...clampX, easing: Easing.inOut(Easing.cubic) });
  const ctrl = { x: NOTHING_DOT.x + 260, y: bead.y - 80 };
  const x = bez(bead.x, ctrl.x, NOTHING_DOT.x, p);
  const y = bez(bead.y, ctrl.y, NOTHING_DOT.y, p);
  const d = beadD * 0.82 + (NOTHING_DOT.d - beadD * 0.82) * p;
  const born = interpolate(t, [0, 2], [0, 1], clampX);
  const flare = Math.exp(-t / 5);
  const moving = p > 0.03 && p < 0.97;
  const dot = (
    <div style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d, opacity: born }}>
      <GlowDisc d={d} k={1 + 0.8 * flare} />
      <DotCore hot={0.5 * flare} />
    </div>
  );
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: bead.x, top: bead.y }}>
        <BloomDisc r={beadD * 2.6} o={born * (0.3 + 0.9 * flare) * (1 - p)} />
      </div>
      {moving ? <MotionBlur samples={15}>{dot}</MotionBlur> : dot}
    </AbsoluteFill>
  );
};

const Nothing: React.FC = () => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  const land = b(14) - b(12) + LAND;
  const pop = spring({ frame: t - land, fps, config: springs.dot, durationInFrames: 16 });
  const settle = t >= land ? Math.max(1, pop) : 0;
  return (
    <>
      <Shade x={CX} y={NOTHING_BASE - 0.35 * NOTHING_SIZE} rx={1150} ry={210} a={0.55} />
      <Super
        text={NOTHING.text}
        size={NOTHING_SIZE}
        x={CX}
        baseline={NOTHING_BASE}
        frame={t}
        scale={push(t, 0.004)}
        dot={(d) => (settle > 0 ? <SlotDot d={d} k={1 + 1.2 * Math.exp(-(t - land) / 6)} pop={settle} /> : null)}
      />
    </>
  );
};

/* ------------------------------------------------------------------- sound */

/**
 * Three accents. whoosh.fast rises into a dead stop 0.76 s in: placed so the stop is the cut to the mic
 * (B1), it is the rush into the lens. whoosh.cinematic swells into the explosion (its peak, 1.08 s in, on
 * B10). One soft real pop (pop-1, about D5, in key with the song's B) as the idea lands as the full stop (B15).
 */
const SOUND = (
  <>
    <Sfx src={whoosh.fast.src} at={b(1) - Math.round(whoosh.fast.peak * 30) - 1} volume={0.25} />
    <Sfx src={whoosh.cinematic.src} at={b(10) - Math.round(whoosh.cinematic.peak * 30)} volume={0.28} />
    <Sfx src={asmr.pop(1)} at={b(14) + LAND} volume={0.32} />
  </>
);

/* ------------------------------------------------------------------- scene */

const shot = (k: keyof typeof SHOT, node: React.ReactNode) => (
  <Window from={SHOT[k][0]} to={SHOT[k][1]} name={k}>
    {node}
  </Window>
);

export const Creators: React.FC = () => (
  <TStage ground="night" sfx={SOUND}>
    <GradeDefs />
    {shot('lens', <Lens />)}
    {shot('mic', <MicShot />)}
    {shot('strings', <StringsShot />)}
    {shot('film', <FilmShot />)}
    {/* Under the held toast, the montage whips from still to still on B2 and B3. */}
    <Window {...WHIP_STRINGS} name="whip: mic → strings">
      <Whip out={<MicShot />} inn={<StringsShot />} outFrom={WHIP_STRINGS.from - SHOT.mic[0]} />
    </Window>
    <Window {...WHIP_FILM} name="whip: strings → film">
      <Whip out={<StringsShot />} inn={<FilmShot />} outFrom={WHIP_FILM.from - SHOT.strings[0]} />
    </Window>
    {shot('paint', <PaintShot />)}
    {shot('lamp', <LampShot />)}
    {shot('phone', <PhoneShot />)}
    {shot('wall', <WallShot />)}
    {shot('pen', <PenShot />)}
    {shot('closer', <CloserShot />)}
    {shot('nib', <NibShot />)}

    <Window from={0} to={b(4)} name={TOAST.text}>
      <Toast />
    </Window>
    <Window from={0} to={b(1)} name="the glint">
      <GlintLight />
    </Window>
    <Window from={b(4)} to={b(6)} name={ARTISTS.text}>
      <WordCut text={ARTISTS.text} base={ARTISTS_BASE} stop="none" />
    </Window>
    <Window from={b(6)} to={b(8)} name={THINKERS.text}>
      <WordCut text={THINKERS.text} base={THINKERS_BASE} stop="late" dotAt={THOUGHT} />
    </Window>
    <Window from={b(8)} to={b(12)} name={CHANGERS.text}>
      <Changers />
    </Window>
    <Window from={b(12)} to={LEN} name={NOTHING.text}>
      <Nothing />
    </Window>
    <Window from={b(14)} to={LEN} name="the idea">
      <Idea />
    </Window>
  </TStage>
);
