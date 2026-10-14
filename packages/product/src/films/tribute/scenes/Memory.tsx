import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { clock } from '../grid';
import { holdFrames, linesOf } from '../script';
import { STILLS } from '../stills';
import { Bloom, Line, STOP_D, TStage, Window, dotGlow } from '../look';
import { readFrames } from '../../../lib/read';
import { Sfx } from '../../../lib/Sfx';
import { whoosh } from '../../../lib/asmr';
import { logoGradient } from '../../../theme';
import { Card } from './memory/Card';
import { span } from './memory/pool';
import { BEAD, INK, STOP_OFFSET } from './memory/handoff';
import { CARDS, TUN, dofOf, fogOf, nearOf, placeCard, speedOf } from './memory/tunnel';
import { REMEMBERED_SIZE, TILES, TILT, WALL, absorbedOf, diveOf, flightOf, leanOf, placeTile, poured, scanStart, wallSpeedOf } from './memory/wall';

/*
 * SCENE 3 · Memory (cut 2, film beats 28–36, 125 frames): "Every idea you've posted. / Remembered."
 *
 * Mustafa on cut 1: "so boring… not visual… I want it to be faster." So every frame is full of picture
 * and the picture changes on every beat:
 *
 *   0    B28  downbeat  his posts burst out of the blue ink the machines scene ends on, toward the lens
 *   8         the hat   "Every idea / you've posted." lands, over a dark falloff
 *   16, 32, 47 kicks    the camera surges forward through the stream (dense, double speed)
 *   55   B31.5         the camera whips right; everything streaks left
 *   63   B32  downbeat  the whip lands on the scan wall (the launch film's S05Scan look) and
 *                       "Remembered" arrives; the app's scan beam sweeps it, grey into colour, a check each
 *   94   B34  kick      the full stop is born; posts from across the wall start pouring into it, the
 *                       rest lean in
 *   110  B35  kick      everything else pours in at once, swirling, under motion blur
 *   112–124             the camera dives into the full stop (the memory) as the last posts land, until
 *                       the dot fills the frame on the cut to Understood
 *
 * Only his own posts (memory/pool.ts). The blue is the idea's: the ink, the app's scan beam, the dot.
 */

const C = clock('memory');
export const LEN = C.len;

const [EVERY, REMEMBERED] = linesOf('memory');
const clampX = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/* ------------------------------------------------------------------ timing */

/** Line lands its words 2 frames before `at` and has them all by `at + 4` (arrive 6). */
const ARRIVED_AFTER_AT = 4;
const W1 = { from: C.B(EVERY.land), to: C.B(EVERY.until), at: C.b(0.5) };
const W2 = { from: C.B(REMEMBERED.land), to: Math.min(C.len, C.B(REMEMBERED.until)), at: 0 };

// Reading time, asserted: each line stays fully legible for its hold (lib/read.ts, script.ts holdFrames).
for (const [line, w] of [
  [EVERY, W1],
  [REMEMBERED, W2],
] as const) {
  const legible = w.to - (w.from + w.at + ARRIVED_AFTER_AT);
  const need = holdFrames(line, readFrames);
  if (legible < need) throw new Error(`Memory: "${line.text}" is legible ${legible} frames, needs ${need}`);
}
// …and the dive into the full stop only starts once "Remembered." has held its reading time.
if (W2.from + W2.at + ARRIVED_AFTER_AT + holdFrames(REMEMBERED, readFrames) > WALL.dive) {
  throw new Error('Memory: the dive starts before "Remembered." has held its reading time');
}

/** "Every idea you've posted." as a two-line super: its first two words, then the rest. */
const EVERY_SUPER = (() => {
  const w = EVERY.text.split(' ');
  return `${w.slice(0, 2).join(' ')}\n${w.slice(2).join(' ')}`;
})();
const SUPER = 176;
/** Both lines are placed so their full stop lands on the idea: the bead the machines scene leaves (handoff.ts). */
const AT1 = { x: BEAD.x - STOP_OFFSET.every.x, y: BEAD.y - STOP_OFFSET.every.y };
const AT2 = { x: BEAD.x - STOP_OFFSET.remembered.x, y: BEAD.y - STOP_OFFSET.remembered.y };

/** "Remembered." pushes slowly to the scene's end; its full stop is the memory, drawn by the scene. */
const PUSH2 = { push: 0.04, hold: W2.to - W2.from };
const pushOf2 = (f: number) => 1 + interpolate(f - W2.from, [W2.at, W2.at + PUSH2.hold], [0, PUSH2.push], clampX);
/** Where the full stop is at frame f (it pushes with its line, about the line's anchor). */
const dotAt = (f: number) => {
  const k = pushOf2(f);
  return { x: AT2.x + STOP_OFFSET.remembered.x * k, y: AT2.y + STOP_OFFSET.remembered.y * k };
};

/* ------------------------------------------------------------- the opening */

/**
 * The blue ink the machines scene ends on, framed exactly as it leaves it (handoff.ts): the camera flies
 * into the bead, faster and faster, as his posts burst out of it, and the ink goes.
 */
const Ink: React.FC = () => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [TUN.burst + 3, TUN.burst + 14], [1, 0], { ...clampX, easing: (t) => t * t });
  if (o <= 0) return null;
  const k = INK.scale * Math.exp(Math.log(2.1) * Math.pow(span(frame, TUN.burst, TUN.burst + 14), 1.6));
  return (
    <AbsoluteFill style={{ opacity: o, backgroundColor: '#000' }}>
      <Img
        src={STILLS.ink.src}
        style={{
          position: 'absolute',
          left: BEAD.x - INK.bead.x * k,
          top: BEAD.y - INK.bead.y * k,
          width: INK.still.w * k,
          height: INK.still.h * k,
          filter: INK.grade,
        }}
      />
    </AbsoluteFill>
  );
};

/** The stream: every card in the tunnel where it is now, far first. */
const Tunnel: React.FC = () => {
  const frame = useCurrentFrame();
  const shown = CARDS.map((c) => {
    const at = placeCard(c, frame);
    const fog = fogOf(at.s);
    const near = nearOf(at.s);
    const hw = (c.post.w * at.s) / 2;
    const hh = (c.post.h * at.s) / 2;
    if (fog <= 0 || near <= 0 || at.x + hw < -60 || at.x - hw > 1980 || at.y + hh < -60 || at.y - hh > 1140) return null;
    return { c, at, fog, near };
  })
    .filter((v): v is NonNullable<typeof v> => v !== null)
    .sort((a, b) => b.at.d - a.at.d);
  return (
    <AbsoluteFill>
      {shown.map(({ c, at, fog, near }) => (
        <div
          key={c.id}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: c.post.w,
            height: c.post.h,
            transformOrigin: '50% 50%',
            transform: `translate(${(at.x - c.post.w / 2).toFixed(1)}px, ${(at.y - c.post.h / 2).toFixed(1)}px) scale(${at.s.toFixed(4)}) perspective(1500px) rotateY(${c.ry}deg) rotateZ(${c.rz}deg)`,
            filter: `blur(${(dofOf(at.s) / Math.max(0.25, at.s)).toFixed(2)}px) brightness(${(fog * (0.55 + 0.45 * near)).toFixed(3)})`,
            opacity: near,
          }}
        >
          <Card post={c.post} />
        </div>
      ))}
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- the wall */

/** The scan wall, then the pour: each tile on the wall (grey → scanned → coloured, checked), then in flight into the dot. */
const Wall: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dot = dotAt(frame);
  const shown = TILES.map((t, i) => {
    const placed = placeTile(t, frame);
    const lean = leanOf(i, frame);
    const onWall = { ...placed, x: placed.x + (dot.x - placed.x) * lean, y: placed.y + (dot.y - placed.y) * lean };
    const tf = flightOf(i, frame);
    if (tf >= 1) return null;
    const at = tf > 0 ? poured(onWall, tf, t.h, dot) : { ...onWall, spin: 0 };
    const k = (t.w / t.post.w) * at.s;
    const hw = (t.post.w * k) / 2;
    const hh = (t.post.h * k) / 2;
    if (at.x + hw < -60 || at.x - hw > 1980 || at.y + hh < -60 || at.y - hh > 1140) return null;
    const start = scanStart(i);
    const scan = interpolate(frame, [start, start + WALL.pass], [0, 1], clampX);
    const grey = interpolate(frame, [start, start + WALL.pass * 0.7], [1, 0], clampX);
    const check = spring({ frame: frame - (start + WALL.pass), fps, config: { damping: 14, mass: 0.4, stiffness: 200 }, durationInFrames: 14 });
    const opacity = tf > 0.9 ? 1 - (tf - 0.9) / 0.1 : 1;
    return { t, at, k, scan, grey, check, opacity, z: tf > 0 ? 1e6 + tf : -at.d };
  })
    .filter((v): v is NonNullable<typeof v> => v !== null)
    .sort((a, b) => a.z - b.z);
  return (
    <AbsoluteFill>
      {shown.map(({ t, at, k, scan, grey, check, opacity }) => (
        <div
          key={t.id}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: t.post.w,
            height: t.post.h,
            transformOrigin: '50% 50%',
            transform: `translate(${(at.x - t.post.w / 2).toFixed(1)}px, ${(at.y - t.post.h / 2).toFixed(1)}px) scale(${k.toFixed(4)}) perspective(1800px) rotateX(${TILT.rx}deg) rotateZ(${(TILT.rz + at.spin).toFixed(2)}deg)`,
            opacity,
          }}
        >
          <Card post={t.post} grey={grey} scan={scan} check={check} />
        </div>
      ))}
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- the dot */

/** The memory, born on the kick at the full stop of "Remembered." and filling with everything that pours in. */
const dotState = (frame: number) => {
  const final = REMEMBERED_SIZE * STOP_D * pushOf2(frame);
  const born = span(frame, WALL.stream, WALL.stream + 4);
  const fill = absorbedOf(frame);
  const size = final * (0.35 * born + 0.65 * fill);
  const charge = interpolate(frame, [WALL.stream, WALL.stream + 12, WALL.end], [0, 0.7, 1], clampX);
  return { size, ...dotAt(frame), charge };
};

const DotDisc: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < WALL.stream) return null;
  const { size, x, y, charge } = dotState(frame);
  if (size <= 0.5) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: '50%',
        background: logoGradient,
        boxShadow: [dotGlow(size), `0 0 ${Math.round(size * 2.4)}px ${Math.round(size * 0.35)}px rgba(86, 204, 242, ${(0.4 * charge).toFixed(3)})`].join(', '),
      }}
    />
  );
};

const DotLight: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < WALL.stream) return null;
  const { x, y, charge } = dotState(frame);
  return <Bloom x={x} y={y} r={320} o={0.6 * charge} />;
};

/* ------------------------------------------------------------------ pieces */

/** The dark falloff under a line, so big white type reads over any picture. */
const Scrim: React.FC<{ w: number; h: number; o: number; x: number; y: number }> = ({ w, h, o, x, y }) =>
  o > 0 ? (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse ${w}px ${h}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, rgba(4,5,8,${(0.86 * o).toFixed(3)}) 0%, rgba(4,5,8,${(0.62 * o).toFixed(3)}) 48%, rgba(4,5,8,0) 100%)`,
      }}
    />
  ) : null;

/** Motion blur for the fast moves only, over a transparent layer (the ground stays outside it). */
const Blurred: React.FC<{ on: boolean; children: React.ReactNode }> = ({ on, children }) =>
  on ? (
    <CameraMotionBlur shutterAngle={180} samples={8}>
      {children}
    </CameraMotionBlur>
  ) : (
    <>{children}</>
  );

/* ------------------------------------------------------------------- act B */

/**
 * "Remembered.": the wall, the dot and the line in one frame that dives into the full stop from the kick
 * on (computed inside, so motion blur samples it). Before the dive the wall carries its own blur (the whip
 * landing, the pour); during the dive one blur takes the whole frame.
 */
const ActB: React.FC = () => {
  const frame = useCurrentFrame();
  const z = diveOf(frame);
  const dot = dotAt(frame);
  const diving = frame >= WALL.dive;
  const scrim = interpolate(frame, [WALL.in - 1, WALL.in + 3], [0.6, 1], clampX);
  return (
    <AbsoluteFill style={{ transformOrigin: `${dot.x.toFixed(1)}px ${dot.y.toFixed(1)}px`, transform: z > 1.0001 ? `scale(${z.toFixed(4)})` : undefined }}>
      <Blurred on={!diving && (wallSpeedOf(frame) > 0.12 || frame >= WALL.stream)}>
        <Wall />
      </Blurred>
      <Scrim w={1500} h={430} o={scrim} x={AT2.x} y={AT2.y} />
      <DotLight />
      <DotDisc />
      <Window from={W2.from} to={W2.to} name={REMEMBERED.text}>
        <Line text={REMEMBERED.text} at={W2.at} size={REMEMBERED_SIZE} x={AT2.x} y={AT2.y} dotScale={0} hold={PUSH2.hold} push={PUSH2.push} />
      </Window>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------- scene */

export const Memory: React.FC = () => {
  const frame = useCurrentFrame();
  const scrimA = interpolate(frame, [W1.at - 3, W1.at + 3], [0, 1], clampX);
  return (
    <TStage
      ground="night"
      sfx={
        <>
          {/* the burst out of the ink: an air pass-by joined at its swell, so it peaks on frame 3 */}
          <Sfx src={whoosh.air.src} at={3 - Math.round(whoosh.air.peak * 30)} volume={0.3} />
          {/* the whip: a quick rise to a hard stop as it lands on the wall, on the downbeat */}
          <Sfx src={whoosh.fast.src} at={WALL.in - Math.round(whoosh.fast.peak * 30)} volume={0.32} />
          {/* the pour and the dive: a swell that builds as everything goes in, peaking on the cut to Understood */}
          <Sfx src={whoosh.cinematic.src} at={C.len - Math.round(whoosh.cinematic.peak * 30)} volume={0.35} />
        </>
      }
    >
      {frame < WALL.in ? (
        <>
          <Ink />
          <Blurred on={speedOf(frame) > 0.18}>
            <Tunnel />
          </Blurred>
          <Scrim w={1250} h={520} o={scrimA} x={AT1.x} y={AT1.y} />
          <Window from={W1.from} to={W1.to} name={EVERY.text}>
            <Line text={EVERY_SUPER} at={W1.at} size={SUPER} x={AT1.x} y={AT1.y} lineHeight={1.02} hold={W1.to - W1.from} push={0.035} />
          </Window>
        </>
      ) : (
        <Blurred on={frame >= WALL.dive}>
          <ActB />
        </Blurred>
      )}
    </TStage>
  );
};
