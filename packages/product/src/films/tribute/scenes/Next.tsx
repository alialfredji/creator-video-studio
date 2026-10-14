import React from 'react';
import { Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { Dot } from '../../../lib/Logo';
import { READ_CPS, readFrames, revealFrames } from '../../../lib/read';
import { logoGradient, ms } from '../../../theme';
import { BEAT, FPS, clock } from '../grid';
import { TStage } from '../look';
import { CameraLayer, CloseWords, GLYPHS, LightLift, NEXT_LINE, Room, caretBox, dawnExposure, pushAt, useCloseGeometry } from './close/line';

/**
 * 6 · "Here’s to what you make next." (film beats 64–72, the song's gentler 8-beat outro.)
 *
 * Dawn in a quiet creator's studio (the `dawn` still): light through the window, a pale wall, a desk with a
 * camera and a laptop. The camera pushes in slowly while the dawn brightens. On the wall a cursor blinks
 * on the beat, then the line types itself in at reading speed, as if the viewer were writing their next
 * post, in two rows like a post being written; its full stop is the idea: on the beat, the cursor falls
 * into the blue dot. The words, the cursor and a soft lift of light behind them sit on the wall and move
 * with it. Then the line holds. End takes the room, the line and the dot from here (close/line.tsx).
 *
 *   0       beat 0  cut to the studio at dawn; the cursor is on (it blinks on the beat)
 *   15      beat 1  typing starts, 20 characters a second; the carriage return after "what"; a breath before "next"
 *   57              the last letter; the cursor starts to fall
 *   62      beat 4  the cursor has become the dot (it lands, then settles with the house dot spring)
 *   62–125          the line holds, typed, for 63 frames
 */

const C = clock('next');
export const LEN = C.len;

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Typing starts on the outro's second beat; the full stop lands on its fifth. */
const TYPE_AT = C.b(1);
const LAND = C.b(4);
/** Frames per key at reading speed (20 characters a second = 1.5 frames). */
const STEP = FPS / READ_CPS;
/** A breath before the last word, as a person types. */
const BREATH = 1.5;
const LAST_WORD = GLYPHS.lastIndexOf(' ') + 1;
/** The frame each glyph appears (its key press). */
const KEYS = GLYPHS.map((_, i) => Math.round(TYPE_AT + i * STEP + (i >= LAST_WORD ? BREATH : 0)));
/** After the last letter the cursor falls into the dot, landing on the beat. */
const FALL_AT = KEYS[KEYS.length - 1];
/** The dot lands a little smaller and springs to size. */
const LANDING = 0.7;

const check = (ok: boolean, what: string) => {
  if (!ok) throw new Error(`tribute Next: ${what}`);
};
// Reading speed: the keys are a full STEP apart by construction; rounding to frames must never stack two
// glyphs on one frame, the full stop comes at least a STEP after the last letter, and all 29 characters
// take no less than revealFrames.
check(KEYS.every((k, i) => i === 0 || k - KEYS[i - 1] >= 1), 'two glyphs on one frame');
check(LAND - FALL_AT >= STEP, 'the full stop must come a key after the last letter');
check(LAND - TYPE_AT >= revealFrames(NEXT_LINE.text), `types faster than reading speed (${LAND - TYPE_AT} < ${revealFrames(NEXT_LINE.text)} frames)`);
// Reading time: the typed line holds, legible, for readFrames after its full stop lands.
check(LEN - LAND >= readFrames(NEXT_LINE.text), `holds ${LEN - LAND} frames, needs ${readFrames(NEXT_LINE.text)}`);

const Studio: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const geo = useCloseGeometry();
  if (!geo) return null;

  const typed = KEYS.filter((k) => frame >= k).length;

  // The cursor: blinking on the beat while the wall is blank (on for the first half of each beat, as
  // look.tsx's Cursor), solid while typing, then it falls into the dot.
  const caret = caretBox(geo, typed);
  const blinkOn = frame >= TYPE_AT || (frame % BEAT) / BEAT < 0.5;
  const fall = interpolate(frame, [FALL_AT, LAND], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const dl = geo.dot.d * LANDING;
  const base = geo.rows[1].baseline;
  const box = {
    x: interpolate(fall, [0, 1], [caret.x, geo.dot.cx - dl / 2]),
    y: interpolate(fall, [0, 1], [caret.y, base - dl]),
    w: interpolate(fall, [0, 1], [caret.w, dl]),
    h: interpolate(fall, [0, 1], [caret.h, dl]),
  };
  const radius = interpolate(fall, [0, 1], [2, dl / 2]);
  // It stays ink while it falls (a crossfade from ink to the gradient passes through slate) and lights up blue as it lands.
  const blue = interpolate(fall, [0.62, 1], [0, 1], clamp);

  // Landed: the dot springs from LANDING to full size (a touch of overshoot), sitting on the baseline.
  const pop = spring({ frame: frame - LAND, fps, config: { damping: 11, mass: 0.45, stiffness: 200 }, durationInFrames: 16 });
  const dotScale = interpolate(pop, [0, 1], [LANDING, 1]);
  // The light on the wall comes up with the words.
  const lift = interpolate(frame, [0, LAND], [0.75, 1], clamp);

  return (
    <CameraLayer s={pushAt(frame)}>
      <Room exposure={dawnExposure(frame)} />
      <LightLift geo={geo} o={lift} />
      <CloseWords geo={geo} typed={typed} />
      {frame < LAND ? (
        blinkOn ? (
          <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: radius, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, background: ms.ink, opacity: 1 - blue }} />
            <div style={{ position: 'absolute', inset: 0, background: logoGradient, opacity: blue }} />
          </div>
        ) : null
      ) : (
        // Once the spring has settled the dot is drawn plain, exactly as End draws it on its first frame.
        <Dot
          size={geo.dot.d}
          style={{ position: 'absolute', left: geo.dot.x, top: geo.dot.y, ...(frame < LAND + 16 ? { scale: String(dotScale), transformOrigin: '50% 100%' } : {}) }}
        />
      )}
    </CameraLayer>
  );
};

/**
 * Soft key presses under the song (the space bar a little softer), the full stop's key, and a small pop as
 * the dot lands on the beat. Measured against the song (2026-10-12): the outro is loud, so even at the top
 * of the brief's 0.12–0.2 the keys sit about 17 dB under it in their own band (2–8 kHz), a texture more felt
 * than heard; the pop lands about 7 dB under the kick in its band. pop-1 sits near D, inside the outro's
 * B minor chord.
 */
const Sound: React.FC = () => (
  <>
    {KEYS.map((at, i) => (
      <Sfx key={i} src={asmr.key(i)} at={at} volume={GLYPHS[i] === ' ' ? 0.16 : 0.18 + 0.02 * random(`next-key-${i}`)} />
    ))}
    <Sfx src={asmr.key(GLYPHS.length)} at={LAND} volume={0.2} />
    <Sfx src={asmr.pop(1)} at={LAND} volume={0.2} />
  </>
);

export const Next: React.FC = () => (
  <TStage ground="page" sfx={<Sound />}>
    <Studio />
  </TStage>
);
