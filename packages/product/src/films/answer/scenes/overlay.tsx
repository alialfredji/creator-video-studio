import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { LogoMark } from '../../../lib/Logo';
import { kitTheme } from '../../../kit/theme';
import { font } from '../../../theme';
import { AnswerSpec, Timing, beatTiming, chapterTimes, timeline } from '../spec';
import { clamp, pop, settle, useLayout } from './stage';

/** Whether the beat under `frame` is the night beat, so the overlays switch to the night ink. */
const useNight = (spec: AnswerSpec) => {
  const frame = useCurrentFrame();
  const beats = React.useMemo(() => timeline(spec), [spec]);
  const cur = beats.filter((b) => frame >= b.start).pop();
  return cur?.beat.kind === 'line' && Boolean(cur.beat.night);
};

/** The film frame on which the close's line leaves and its dots fly in: the mark takes over from the signature there. */
const useHandover = (spec: AnswerSpec) => {
  const beats = React.useMemo(() => timeline(spec), [spec]);
  const close = beats[beats.length - 1];
  if (close.beat.kind !== 'close') return Infinity;
  return close.start + (beatTiming(close.beat, spec) as Extract<Timing, { kind: 'close' }>).leave;
};

/**
 * The signature: the mark and "Mysocial", small, in the band above the beats, popping in so it is
 * on screen by `brandAt` and staying to the end (the four hits name the product by about 5 s).
 * Centred on 9:16, left on 16:9. Rendered above SceneTrack, so it never fights a scene for its frame.
 */
export const Signature: React.FC<{ spec: AnswerSpec; at: number }> = ({ spec, at }) => {
  const L = useLayout();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const night = useNight(spec);
  const theme = kitTheme(night ? 'night' : 'light');
  const p = spring({ frame: frame - at, fps, config: pop, durationInFrames: 18 });
  const handover = useHandover(spec);
  const out = interpolate(frame, [handover, handover + 8], [1, 0], clamp);
  const mark = 48 * L.k;
  const name = 44 * L.k;
  return (
    <>
      <Sfx src={asmr.pop(2)} at={at} volume={0.34} />
      <Sfx src={asmr.tick(1)} at={at + 5} volume={0.22} />
      {frame >= at ? (
        <div
          style={{
            position: 'absolute',
            left: L.band.left,
            top: L.band.top,
            width: L.band.width,
            height: L.band.height,
            display: 'flex',
            alignItems: 'center',
            justifyContent: L.tall ? 'center' : 'flex-start',
            gap: 16 * L.k,
            opacity: interpolate(p, [0, 0.3], [0, 1], clamp) * out,
            scale: String((0.8 + 0.2 * Math.min(1.05, p)) * (0.9 + 0.1 * out)),
            fontFamily: font.sans,
          }}
        >
          <LogoMark size={mark} />
          <div style={{ fontSize: name, fontWeight: 600, letterSpacing: '-0.03em', color: theme.ink, lineHeight: 1 }}>Mysocial</div>
        </div>
      ) : null}
    </>
  );
};

/**
 * The wide cut's chapter label: "01 · The answer", right of the band, rising out of a mask at each
 * chapter's first frame. The same chapters are listed as YouTube timestamps in HANDOFF.md
 * (spec.ts chapterTimes).
 */
export const ChapterLabel: React.FC<{ spec: AnswerSpec }> = ({ spec }) => {
  const L = useLayout();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const night = useNight(spec);
  const theme = kitTheme(night ? 'night' : 'light');
  const chapters = React.useMemo(() => chapterTimes(spec), [spec]);
  const i = chapters.reduce((acc, c, idx) => (frame >= c.start ? idx : acc), -1);
  if (i < 0) return null;
  const c = chapters[i];
  const p = spring({ frame: frame - c.start, fps, config: settle, durationInFrames: 10 });
  const size = 40 * L.k;
  return (
    <div
      style={{
        position: 'absolute',
        left: L.band.left,
        top: L.band.top,
        width: L.band.width,
        height: L.band.height,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        overflow: 'hidden',
        fontFamily: font.sans,
      }}
    >
      <div style={{ translate: `0 ${(1 - p) * size}px`, opacity: p, fontSize: size, fontWeight: 600, letterSpacing: '-0.02em', color: theme.ink2, whiteSpace: 'pre', fontVariantNumeric: 'tabular-nums' }}>
        {String(i + 1).padStart(2, '0')}
        <span style={{ opacity: 0.5 }}>  ·  </span>
        {c.title}
      </div>
    </div>
  );
};
