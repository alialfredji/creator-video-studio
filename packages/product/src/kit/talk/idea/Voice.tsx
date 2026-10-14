import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Panel, clamp } from '../Panel';
import { LightSweep } from '../mk/common';
import { Sfx } from '../../../lib/Sfx';
import { asmr, typingFrames } from '../../../lib/asmr';
import { SCRIPT } from './data';
import { Dock, L, REELS, ReelTile, SCRIPT_CAM, STRIP, Thread, toPanel, ThreadState, VOICE_CAM, VOICE_FREEZE, X, lerp, sched, stripPose, track } from './Script';

/**
 * "using your experience and your voice" (split, 100 frames, straight after `script`: the same Claude
 * thread, the same docked composer; Script.tsx holds the thread both beats draw).
 *
 * How Claude generates the idea, shown the way Claude shows it:
 *   using your   the Mysocial tool call that `script` left running (search_content) spins, its name
 *                shimmering; the thread scrolls down to make room under it.
 *   experience   it ticks, and his own reels fan out of the row toward the camera: his three real TikToks as
 *                9:16 video cards, playing muted, the TikTok mark on each, "805K views" on self-control.
 *   and          the fan folds into a strip of reel thumbnails under the row (how a tool's results stay in the
 *                reply), and the next call slides in: get_brand_identity, with his avatar and the waveform
 *                of his voice as he says "and your voice" (his real loudness, frame by frame).
 *   voice        it ticks (a ring from his avatar) and the script streams into the reply: SCRIPT.intro,
 *                then SCRIPT.hook big and bold with the mark's bar beside it (lands during "voice", a soft
 *                light behind it), then SCRIPT.lines and SCRIPT.close below. The camera keeps his voice
 *                and the hook in frame; the rest of the reply streams on under it.
 * It ends on the thread holding the intro and the hook with his voice above, the composer docked: where
 * Save.tsx starts.
 *
 * Truth:
 * - The reels are his real TikToks (public/posts/tt-selfcontrol.mp4, tt-rightperson.mp4, tt-loneliest.mp4),
 *   playing muted from a lively second (Script.tsx REELS). Mustafa on cut 2: "you're actually just showing
 *   quote images, not actual video reels, which is contradicting because we're speaking about reels." The
 *   only number is self-control's views, 805K (data/memory.ts wall, read_post_brief: 805,686, truncated).
 * - The waveform is his real voice (Script.tsx `level`: the take's loudness per frame); it keeps the shape
 *   it had when the call finished.
 * - Claude's words are only data.ts SCRIPT, in order. The tool names are real Mysocial MCP tools.
 * - ILLUSTRATIVE: which calls Claude makes and when, the fan, the voice result's look (get_brand_identity
 *   returns his audience/voice context as text, not a waveform), and the streaming (data.ts: SCRIPT was
 *   written by Claude for this film from his posts' voice and his audience's ask; its hook is his real
 *   saved next idea).
 */

/**
 * The fan his reels open into, drawn over the thread toward the camera (panel px: centre, tilt, depth), then
 * folded back into the strip under search_content. 9:16 cards, the middle one (self-control) in front.
 */
const POST = { w: 186, h: 331 };
const FAN = REELS.map((r, i) => {
  const o = i - 1;
  return { reel: r, x: 470 + o * 218, y: 282 + Math.abs(o) * 14, r: o * 7, z: 60 - Math.abs(o) * 40 };
});
/** Where they come out of: under the row's middle (world px). */
const FROM = { x: X.col + 300, y: L.r1.top + L.r1.h };

export const Voice: React.FC<GraphicProps> = ({ at, frames, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sp = (f: number, config: { damping: number; mass: number; stiffness?: number } = { damping: 200, mass: 0.6 }, d = 12) =>
    spring({ frame: frame - f, fps, config, durationInFrames: d });

  // His words: "using@0 your@15 experience@28 and@60 your@69 voice@81".
  const EXP = at('experience');
  const AND = at('and');
  const LAUNCH = 3; // frames between his reels leaving the row
  const FOLD = Math.max(EXP + (REELS.length - 1) * LAUNCH + 16, AND - 7); // after a hold with the fan fully open
  const foldAt = (k: number) => FOLD + 1.5 * (REELS.length - 1 - k); // right to left, clear of the next row
  const R2 = FOLD + 12;
  /** get_brand_identity finishes (and his waveform is kept) on a fixed film frame, so Save.tsx draws the same bars. */
  const TICK2 = Math.max(R2 + 10, Math.min(frames - 20, VOICE_FREEZE - start));
  const END = frames - 1;

  /* the two calls */
  const r1 = { in: 1, done: interpolate(frame, [EXP, EXP + 14], [0, 1], clamp) };
  const r2 = { in: sp(R2, { damping: 200, mass: 0.55 }, 10), done: interpolate(frame, [TICK2, TICK2 + 14], [0, 1], clamp) };

  /* the reply: the intro, then the hook landing during "voice", then the rest */
  const words = (t: string) => t.split(' ').length;
  const HOOK_END = Math.min(END - 9, TICK2 + 12);
  const text: ThreadState['text'] = {
    intro: sched(TICK2 + 1, TICK2 + 6, words(SCRIPT.intro)),
    hook: sched(Math.min(TICK2 + 3, HOOK_END - 6), HOOK_END, words(SCRIPT.hook)),
    l0: sched(HOOK_END + 1, HOOK_END + 4, words(SCRIPT.lines[0])),
    l1: sched(HOOK_END + 3, HOOK_END + 6, words(SCRIPT.lines[1])),
    l2: sched(HOOK_END + 5, HOOK_END + 8, words(SCRIPT.lines[2])),
    close: sched(Math.min(END - 6, HOOK_END + 6), Math.min(END - 4, HOOK_END + 8), words(SCRIPT.close)),
  };

  /* the camera: down to the fan, back to the calls, down to the hook */
  const fy = track(frame, [
    [0, SCRIPT_CAM.fy],
    [EXP - 9, SCRIPT_CAM.fy],
    [EXP + 7, 468],
    [FOLD, 468],
    [FOLD + 14, 474],
    [TICK2 - 2, 474],
    [HOOK_END + 2, VOICE_CAM.fy - 10],
    [END, VOICE_CAM.fy],
  ]);
  const z = track(frame, [
    [0, SCRIPT_CAM.z],
    [EXP - 9, SCRIPT_CAM.z],
    [EXP + 7, 1.0],
    [FOLD, 1.0],
    [FOLD + 14, 1.0],
    [TICK2 - 2, 1.0],
    [HOOK_END + 2, VOICE_CAM.z - 0.01],
    [END, VOICE_CAM.z],
  ]);

  const s: ThreadState = {
    fy,
    z,
    g: start + frame,
    att: 1,
    bub1: 1,
    mark1: 1,
    work1: 1,
    r1,
    r2,
    strip: REELS.filter((_, k) => frame >= foldAt(k) + 9).length,
    voice: sp(R2 + 3, { damping: 200, mass: 0.6 }, 12),
    voicePulse: interpolate(frame, [TICK2, TICK2 + 16], [0, 1], clamp),
    text,
    hookLand: interpolate(frame, [HOOK_END - 2, END], [0, 1], clamp), // gone by the cut
  };

  const streamKeys = typingFrames(TICK2 + 1, Math.min(END, HOOK_END + 8), 2, 'zi-voice-stream');

  return (
    <Panel
      drift={false}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={EXP - 8} volume={0.16} />
          <Sfx src={asmr.tick(3)} at={EXP + 2} volume={0.3} />
          {FAN.map((_, k) => (
            <Sfx key={k} src={asmr.pop(k)} at={EXP + LAUNCH * k + 5} volume={0.26 + k * 0.02} />
          ))}
          <Sfx src={asmr.beam} at={EXP + 15} volume={0.16} />
          <Sfx src={asmr.swishSoft} at={FOLD + 1} volume={0.2} />
          <Sfx src={asmr.tap(0)} at={R2 + 2} volume={0.24} />
          <Sfx src={asmr.tick(1)} at={TICK2 + 2} volume={0.3} />
          {streamKeys.map((f, i) => (
            <Sfx key={`s${i}`} src={asmr.key(i + 2)} at={f} volume={0.1} />
          ))}
          <Sfx src={asmr.pop(4)} at={HOOK_END} volume={0.36} />
        </>
      }
    >
      <Thread
        s={s}
        dock={<Dock p={1} text="" typed={1} draft={0} placeholder={1} ready={false} />}
        over={REELS.map((reel, k) => {
          // his reels: out of the row into the fan on "experience", folded into the strip under the row before "and"
          const f = FAN[k];
          const t0 = EXP + LAUNCH * k;
          if (frame < t0) return null;
          const out = spring({ frame: frame - t0, fps, config: { damping: 15, mass: 0.6, stiffness: 170 }, durationInFrames: 16 });
          const fold = interpolate(frame, [foldAt(k), foldAt(k) + 9], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
          if (fold >= 1) return null; // the thread draws the strip from here
          const cam = { fy, z };
          const from = toPanel(FROM.x, FROM.y, cam);
          const st = stripPose(k);
          const to = toPanel(st.x, st.y, cam);
          const fx = lerp(from.x, f.x, out);
          const fyy = lerp(from.y, f.y, out) + Math.sin(Math.PI * Math.min(1, out)) * 24;
          const x = lerp(fx, to.x, fold);
          const y = lerp(fyy, to.y, fold);
          const w = lerp(POST.w, STRIP.w * z, fold);
          const h = lerp(POST.h, STRIP.h * z, fold);
          const sc = lerp(0.15, 1, Math.min(1.08, out));
          const sweep = interpolate(frame, [EXP + 14 + k * 2, EXP + 28 + k * 2], [0, 1], clamp);
          const glow = interpolate(frame, [t0 + 2, t0 + 6, t0 + 16], [0, 1, 0], clamp);
          return (
            <div
              key={reel.key}
              style={{
                position: 'absolute',
                left: x - w / 2,
                top: y - h / 2,
                width: w,
                height: h,
                zIndex: 5 - Math.abs(k - 1),
                opacity: interpolate(out, [0, 0.25], [0, 1], clamp),
                transform: `translateZ(${f.z * (1 - fold)}px) rotate(${f.r * (1 - fold) * Math.min(1, out)}deg) scale(${sc})`,
              }}
            >
              <ReelTile reel={reel} w={w} h={h} g={start + frame} frame={frame} radius={lerp(20, 10, fold)} glow={glow} />
              <div style={{ position: 'absolute', inset: 0, borderRadius: 20, overflow: 'hidden', pointerEvents: 'none' }}>
                <LightSweep p={sweep} color="255,255,255" opacity={0.45} width={0.5} />
              </div>
            </div>
          );
        })}
      />
    </Panel>
  );
};
