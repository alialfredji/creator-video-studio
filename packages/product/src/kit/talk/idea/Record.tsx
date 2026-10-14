import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FRAMING_MOVE, GraphicProps, framing } from '../../../films/talk/lib';
import { take } from '../../../films/talk/no-idea/take';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { ms } from '../../../theme';
import { PANEL, Panel, clamp } from '../Panel';

/**
 * "No idea what to post", beat 14 (record, layout full): "Next time you sit down to record,"
 *
 * The camera pulls out to his full frame and the frame becomes a camera's viewfinder: we are
 * looking through the lens he is about to record into. The readable part sits in the band above
 * his head (placed from this take's face boxes, in the hook's voice); the brackets frame the
 * canvas edges. Nothing is drawn over his face.
 *
 *   in          as the full frame settles, four corner brackets snap in from beyond the edges and the
 *               HUD wakes: a hollow dot, "REC" dimmed, the timecode held at 00:00:00:00 (standby).
 *   "sit down"  the brackets breathe in and out once, hunting focus, and lock (a double tick).
 *   "record"    the dot fills red with a ring, the brackets kick in once and turn red, "REC" goes full
 *               white, the timecode starts running; a soft tick and a low pop (no synthesized beep).
 *   → the cut   the brackets fly out past the edges and the HUD lifts away as the camera pulls back.
 *
 * ILLUSTRATIVE (Truth): the viewfinder, the standby state and the timecode are staged camera UI;
 * "REC" is a camera's own label. No figures.
 */

const W = PANEL.width; // 940
const RED = '#ff3b30';
const SHADOW = '0 2px 6px rgba(0,0,0,0.45), 0 10px 32px rgba(0,0,0,0.35)';

/** His hair during this beat (full frame), in canvas px: face top − 45% of the face height. The HUD's foot stays CLEAR above it. */
const CLEAR = 40;
const FULL = framing(take, 'full', { width: 1080, height: 1920 });
const headTop = (fromMs: number, toMs: number) => {
  const tops = take.faces.filter((f) => f.face && f.ms >= fromMs && f.ms <= toMs).map((f) => FULL.y + (f.face!.y - 0.45 * f.face!.h) * FULL.scale);
  return tops.length ? Math.min(...tops) : PANEL.top + 300;
};

/** The brackets, in canvas px: inset from the canvas edges, arm length, stroke. */
const INSET = 58;
const ARM = 104;
const STROKE = 8;

/** The HUD. */
const REC_SIZE = 112;
const TC_SIZE = 62;
/** Every timecode digit in a box this wide (BR Sonoma's digits are proportional; a running counter must not jitter). */
const DIGIT_W = 0.64;

/** White → the REC red. */
const mix = (t: number) => `rgb(${Math.round(255 + (255 - 255) * t)},${Math.round(255 + (59 - 255) * t)},${Math.round(255 + (48 - 255) * t)})`;

const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');
const timecode = (f: number, fps: number) => `${pad(f / (fps * 3600))}:${pad((f / (fps * 60)) % 60)}:${pad((f / fps) % 60)}:${pad(f % fps)}`;

export const Record: React.FC<GraphicProps> = ({ at, frames, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const F = frames;

  /* ---------------------------------------------------------------- timing, from his words */
  // The take covers the top of the canvas about 10 frames into the 16-frame move: the viewfinder arrives with it, never over the light ground.
  const snapAt = Math.round(FRAMING_MOVE * 0.5);
  const sit = Math.max(at('sit down'), snapAt + 10);
  const lock = Math.max(at('down'), sit + 5) + 3;
  const rec = Math.max(at('record'), lock + 4);
  const X = F - 5;

  /* ---------------------------------------------------------------- layout */
  const foot = headTop(((start - 8) / fps) * 1000, ((start + F + 8) / fps) * 1000) - CLEAR - PANEL.top; // panel px
  const tcTop = foot - TC_SIZE * 1.0;
  const recTop = tcTop - 22 - REC_SIZE * 0.86;

  /* ---------------------------------------------------------------- motion */
  const snap = spring({ frame: frame - snapAt, fps, config: { damping: 13, mass: 0.5, stiffness: 220 }, durationInFrames: 16 });
  // Focus hunt on "sit down": in, past, back, locked.
  const hunt = interpolate(frame, [sit, sit + 5, lock - 1, lock + 3], [0, 26, -8, 0], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const exit = interpolate(frame, [X, F], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  // On "record" the brackets kick in once and go red: the whole frame says it's rolling.
  const kick = frame >= rec ? 16 * Math.exp(-(frame - rec) / 3.5) * Math.sin(Math.min(Math.PI, ((frame - rec + 1) * Math.PI) / 5)) : 0;
  const inset = interpolate(snap, [0, 1], [-ARM, INSET]) + hunt + kick - exit * (INSET + ARM);
  const red = interpolate(frame, [rec, rec + 2], [0, 1], clamp);
  // A slow handheld breath, so the frame is never still.
  const breathX = 3 * Math.sin((frame / fps) * 1.7);
  const breathY = 2.2 * Math.sin((frame / fps) * 1.3 + 1);

  const hud = interpolate(frame, [snapAt + 3, snapAt + 9], [0, 1], clamp) * (1 - exit);
  const on = spring({ frame: frame - rec + 1, fps, config: { damping: 16, mass: 0.45, stiffness: 260 }, durationInFrames: 10 });
  const recording = frame >= rec;
  const blink = recording ? ((frame - rec) % 24 < 17 ? 1 : 0.35) : 1;
  const ring = interpolate(frame - rec, [0, 14], [0, 1], clamp);
  const tcFrames = recording ? frame - rec : 0;
  const tc = timecode(tcFrames, fps);

  const sfx = (
    <>
      {/* the camera out to his full frame: a pass-by whoosh peaking mid-move */}
      <Sfx src={whoosh.air.src} at={Math.round(FRAMING_MOVE / 2) - Math.round(whoosh.air.peak * fps)} volume={0.2} />
      {/* the brackets snap in */}
      <Sfx src={asmr.tap(1)} at={snapAt + 4} volume={0.16} />
      <Sfx src={asmr.tick(0)} at={snapAt + 5} volume={0.12} />
      {/* focus locks: a double tick */}
      <Sfx src={asmr.tick(2)} at={lock} volume={0.14} />
      <Sfx src={asmr.tick(3)} at={lock + 3} volume={0.11} />
      {/* REC on "record": a soft tick and a low real pop in place of a beep */}
      <Sfx src={asmr.tick(1)} at={rec} volume={0.2} />
      <Sfx src={asmr.pop(0)} at={rec + 1} volume={0.24} />
      {/* the pull back into the split */}
      <Sfx src={whoosh.air.src} at={F + 8 - Math.round(whoosh.air.peak * fps)} volume={0.2} />
    </>
  );

  const corner = (x: number, y: number, sx: number, sy: number) => `M${x} ${y + sy * ARM} V${y} H${x + sx * ARM}`;

  return (
    <Panel drift={false} sfx={sfx}>
      {/* the viewfinder's corner brackets, on the full canvas (from the panel's origin at 70, 250) */}
      <svg
        width={1080}
        height={1920}
        viewBox="0 0 1080 1920"
        style={{ position: 'absolute', left: -PANEL.left, top: -PANEL.top, overflow: 'visible', opacity: interpolate(snap, [0, 0.25], [0, 1], clamp) * (1 - exit), filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.45))', translate: `${breathX.toFixed(2)}px ${breathY.toFixed(2)}px` }}
      >
        <g stroke={red > 0 ? mix(red) : ms.white} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={corner(inset, inset, 1, 1)} />
          <path d={corner(1080 - inset, inset, -1, 1)} />
          <path d={corner(inset, 1920 - inset, 1, -1)} />
          <path d={corner(1080 - inset, 1920 - inset, -1, -1)} />
        </g>
      </svg>

      {/* the HUD over his head: REC and the timecode */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: foot, opacity: hud, translate: `0 ${(-20 * exit + (1 - hud) * 10).toFixed(2)}px` }}>
        <div style={{ position: 'absolute', left: 0, width: W, top: recTop, height: REC_SIZE * 0.86, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: REC_SIZE * 0.3 }}>
          {/* the dot: hollow in standby, red on "record" */}
          <div style={{ position: 'relative', width: REC_SIZE * 0.6, height: REC_SIZE * 0.6, translate: `0 ${(REC_SIZE * 0.02).toFixed(1)}px` }}>
            {/* the hollow standby ring stays until the red has filled it, so the dot is never missing */}
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `${(REC_SIZE * 0.07).toFixed(1)}px solid rgba(255,255,255,${(0.85 * (1 - Math.min(1, Math.max(0, on) * 1.6))).toFixed(3)})`, boxShadow: on > 0.6 ? 'none' : '0 2px 6px rgba(0,0,0,0.35)' }} />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                background: `radial-gradient(circle at 35% 30%, #ff6b5e, ${RED} 60%, #d92a20)`,
                boxShadow: `0 2px 6px rgba(0,0,0,0.35), 0 0 ${(24 * on).toFixed(1)}px rgba(255,59,48,${(0.55 * on).toFixed(3)})`,
                scale: String(Math.max(0, on)),
                opacity: blink,
              }}
            />
            {ring > 0 && ring < 1 ? (
              <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `${(5 - 3 * ring).toFixed(2)}px solid ${RED}`, scale: String(1 + 1.3 * Easing.out(Easing.cubic)(ring)), opacity: Math.pow(1 - ring, 1.5) }} />
            ) : null}
          </div>
          <div
            style={{
              fontSize: REC_SIZE,
              fontWeight: 900,
              letterSpacing: '0.02em',
              lineHeight: 0.86,
              color: ms.white,
              opacity: recording ? 1 : 0.62,
              textShadow: SHADOW,
              scale: String(1 + 0.06 * Math.sin(Math.PI * Math.min(1, Math.max(0, (frame - rec) / 8)))),
            }}
          >
            REC
          </div>
        </div>
        <div style={{ position: 'absolute', left: 0, width: W, top: tcTop, height: TC_SIZE, display: 'flex', justifyContent: 'center', fontSize: TC_SIZE, fontWeight: 700, lineHeight: 1, color: ms.white, opacity: recording ? 0.95 : 0.6, textShadow: SHADOW }}>
          {[...tc].map((c, i) => (
            <span key={i} style={{ display: 'inline-block', width: c === ':' ? '0.34em' : `${DIGIT_W}em`, textAlign: 'center' }}>
              {c}
            </span>
          ))}
        </div>
      </div>
    </Panel>
  );
};
