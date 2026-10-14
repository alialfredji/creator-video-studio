import React from 'react';
import { AbsoluteFill, Easing, Freeze, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Audio, Video } from '@remotion/media';
import { Backdrop } from '../../Backdrop';
import { loadMySocialFonts } from '../../fonts';
import { SceneLayerContext } from '../../lib/Scene';
import { SOUND_TAIL } from '../../lib/SceneTrack';
import { font, ms } from '../../theme';
import { Beat, FRAMING_MOVE, Framing, LAYOUT, ResolvedBeat, Take, beatAt, framing, lerpFraming, resolveBeats, wordPages } from './lib';

loadMySocialFonts();

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/**
 * The camera: which framing is live on this frame, moving from the previous
 * beat's framing over FRAMING_MOVE frames at each beat that changes layout
 * ("pan, don't cut"). `t` is 0 in the old layout and 1 in the new.
 */
const useCamera = (take: Take, beats: ResolvedBeat[]) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const i = Math.max(0, beats.findIndex((b, k) => frame >= b.start && (k === beats.length - 1 || frame < beats[k + 1].start)));
  const cur = beats[i];
  const prev = beats[i - 1];
  const curLayout = cur?.layout ?? 'split';
  // A beat without a layout is a split beat; falling back to the current layout here made a move into a zoom cut instead of tween.
  const prevLayout = prev ? (prev.layout ?? 'split') : curLayout;
  const to = framing(take, curLayout, { width, height });
  if (!prev || prevLayout === curLayout) return { framing: to, t: 1, from: curLayout, to: curLayout };
  const t = interpolate(frame - cur.start, [0, FRAMING_MOVE], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return { framing: lerpFraming(framing(take, prevLayout, { width, height }), to, t), t, from: prevLayout, to: curLayout };
};

/**
 * The presenter: the take seen through the live framing. Past the recording's end (a take's
 * `tailMs`) the window holds the last frame and fades out over TAIL_FADE frames, so the end card
 * owns the screen rather than a frozen face.
 */
const TAIL_FADE = 14;
const Presenter: React.FC<{ take: Take; f: Framing }> = ({ take, f }) => {
  const frame = useCurrentFrame();
  const last = Math.floor((take.durationMs / 1000) * take.fps) - 1;
  const past = frame - last;
  const video = <Video src={staticFile(take.source)} muted={take.muted} style={{ width: '100%', height: '100%', display: 'block' }} />;
  return (
  <div
    style={{
      position: 'absolute',
      left: f.left,
      top: f.top,
      width: f.width,
      height: f.height,
      borderRadius: f.radius,
      overflow: 'hidden',
      background: '#111',
      boxShadow: f.radius > 1 ? '0 30px 80px rgba(29,29,31,0.18), 0 6px 18px rgba(29,29,31,0.08)' : 'none',
      opacity: past > 0 ? interpolate(past, [0, TAIL_FADE], [1, 0], clamp) : 1,
      scale: past > 0 ? String(interpolate(past, [0, TAIL_FADE], [1, 0.96], { ...clamp, easing: Easing.out(Easing.cubic) })) : undefined,
    }}
  >
    <div style={{ position: 'absolute', left: f.x, top: f.y, width: take.width * f.scale, height: take.height * f.scale }}>
      {past > 0 ? <Freeze frame={last}>{video}</Freeze> : video}
    </div>
  </div>
  );
};

/** Word-timed captions: one word at a time, as in the split-screen references, with a small pop on each. In the split layout they sit on the band between graphic and window; over a full-frame take they sit low in the safe area, white. */
const Captions: React.FC<{ take: Take; over: number; opacity?: number }> = ({ take, over, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pages = React.useMemo(() => wordPages(take.captions, fps), [take, fps]);
  const page = pages.find((p) => frame >= p.from && frame < p.from + p.frames);
  // Nothing is spoken past the recording (a take's tail): the last word doesn't hang over the end card.
  if (!page || frame >= Math.floor((take.durationMs / 1000) * take.fps)) return null;
  const pop = spring({ frame: frame - page.from, fps, config: { damping: 14, mass: 0.5, stiffness: 260 }, durationInFrames: 8 });
  const scale = 0.92 + 0.08 * Math.min(1, pop);
  const cy = LAYOUT.caption.cy + (LAYOUT.captionOver.cy - LAYOUT.caption.cy) * over;
  const size = LAYOUT.caption.size + (LAYOUT.captionOver.size - LAYOUT.caption.size) * over;
  const white = over > 0.5;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: cy - size * 0.65,
        textAlign: 'center',
        fontFamily: font.sans,
        fontSize: size,
        fontWeight: 700,
        letterSpacing: '-0.03em',
        lineHeight: 1.3,
        color: white ? ms.white : ms.ink,
        textShadow: white ? '0 3px 10px rgba(0,0,0,0.55), 0 12px 40px rgba(0,0,0,0.35)' : 'none',
        scale: String(scale),
        whiteSpace: 'pre',
        opacity,
      }}
    >
      {page.text}
    </div>
  );
};

/**
 * A music bed under a film (the "Stay consistent" lofi, 2026-10-11: until then talk films had
 * no music). `from` is the second of the track heard on the film's frame 0, so a drop can be
 * placed on a word. It sits at `volume` under his voice, lifts to `tailVolume` once the recording
 * has ended (the end card) and fades out over the last 20 frames.
 */
export type Music = { src: string; from: number; volume: number; tailVolume?: number };

const MusicBed: React.FC<{ take: Take; music: Music }> = ({ take, music }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const last = Math.floor((take.durationMs / 1000) * take.fps);
  const tailVolume = music.tailVolume ?? music.volume;
  const volume = (f: number) => {
    const fadeIn = interpolate(f, [0, 6], [0, 1], clamp);
    const tail = interpolate(f, [last, last + 12], [0, 1], clamp);
    const out = interpolate(f, [durationInFrames - 20, durationInFrames - 1], [1, 0], clamp);
    return (music.volume + (tailVolume - music.volume) * tail) * fadeIn * out;
  };
  return <Audio src={staticFile(music.src)} trimBefore={Math.round(music.from * fps)} volume={volume} />;
};

/**
 * A talking-head film: the take in its window, word-timed captions, and one
 * graphic per beat in the panel above. Beats cut hard on the frame their phrase
 * is spoken. Like SceneTrack, every graphic renders twice: its picture inside
 * its beat, its sound in a Sequence that runs SOUND_TAIL frames past the cut.
 *
 * A faceless film (every beat `layout: 'none'`) has no presenter: its take is a voice-over that
 * plays under the graphics, and it has no word captions by default, since its graphics carry the
 * words on screen.
 */
export const TalkFilm: React.FC<{ take: Take; beats: Beat[]; captions?: boolean; music?: Music }> = ({ take, beats, captions, music }) => {
  const resolved = React.useMemo(() => resolveBeats(take, beats), [take, beats]);
  const cam = useCamera(take, resolved);
  const overVideo = (l: string) => (l === 'split' || l === 'none' ? 0 : 1);
  const faceless = resolved.every((b) => b.layout === 'none');
  const panelOf = (b: ResolvedBeat) => (b.layout === 'none' ? LAYOUT.panelFull : LAYOUT.panel);
  // During a camera move the captions don't slide across the moving window: they fade out in the
  // old place and back in at the new one (cut 1 of "Stay consistent", 2026-10-11).
  const moving = cam.from !== cam.to && cam.t < 1;
  const over = overVideo(moving && cam.t < 0.5 ? cam.from : cam.to);
  // Gone for the middle of the move: out over its first 30%, back only over its last 20% (at 60% the
  // word sat on his forehead in the still-large window, cut 6).
  const captionOpacity = moving ? (cam.t < 0.3 ? 1 - cam.t / 0.3 : cam.t > 0.8 ? (cam.t - 0.8) / 0.2 : 0) : 1;
  // A graphic entering a split beat from a full or zoomed beat waits for the window to settle,
  // or it would draw over the still-large take. Its phrases shift by the same hold.
  const hold = (i: number) => (i > 0 && (resolved[i].layout ?? 'split') === 'split' && (resolved[i - 1].layout ?? 'split') !== 'split' ? FRAMING_MOVE : 0);
  const heldAt = (b: ResolvedBeat, i: number) => { const at = beatAt(take, b); const h = hold(i); return (phrase: string) => at(phrase) - h; };
  return (
    <AbsoluteFill style={{ fontFamily: font.sans }}>
      <Backdrop />
      {faceless ? null : <Presenter take={take} f={cam.framing} />}
      {faceless && take.source ? <Audio src={staticFile(take.source)} muted={take.muted} /> : null}
      {music ? <MusicBed take={take} music={music} /> : null}
      <SceneLayerContext.Provider value="visual">
        {resolved.map((b, i) => b.graphic ? (
          <Sequence key={b.id} from={b.start + hold(i)} durationInFrames={b.frames - hold(i)} name={`${b.id} · ${b.from}`} layout="none">
            <div style={{ position: 'absolute', left: panelOf(b).left, top: panelOf(b).top, width: panelOf(b).width, height: panelOf(b).height }}>
              <b.graphic at={heldAt(b, i)} frames={b.frames - hold(i)} start={b.start + hold(i)} />
            </div>
          </Sequence>
        ) : null)}
      </SceneLayerContext.Provider>
      <SceneLayerContext.Provider value="audio">
        {resolved.map((b, i) => b.graphic ? (
          <Sequence key={`${b.id}-sound`} from={b.start + hold(i)} durationInFrames={b.frames - hold(i) + SOUND_TAIL} name={`${b.id} · sound`} layout="none">
            <b.graphic at={heldAt(b, i)} frames={b.frames - hold(i)} start={b.start + hold(i)} />
          </Sequence>
        ) : null)}
      </SceneLayerContext.Provider>
      {(captions ?? !faceless) && take.captions.length ? <Captions take={take} over={over} opacity={captionOpacity} /> : null}
    </AbsoluteFill>
  );
};

/** Frames a take runs, for the composition. */
export const takeFrames = (take: Take) => Math.ceil(((take.durationMs + (take.tailMs ?? 0)) / 1000) * take.fps);

/** A film with no recording yet: beats run for their holds. */
export const silentTake = (slug: string, beats: Beat[], fps = 30): Take => ({
  slug,
  source: '',
  width: 1080,
  height: 1920,
  fps,
  durationMs: Math.round((beats.reduce((n, b) => n + (b.hold ?? 0), 0) / fps) * 1000),
  faces: [],
  captions: [],
});
