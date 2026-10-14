import React from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { SceneTrack, type TrackScene } from '../../lib/SceneTrack';
import { AnswerSpec, Beat, timeline } from './spec';
import { BarsScene } from './scenes/Bars';
import { CloseScene } from './scenes/Close';
import { LineScene } from './scenes/Line';
import { NumberScene } from './scenes/Number';
import { QuestionScene } from './scenes/Question';
import { StepsScene } from './scenes/Steps';
import { ChapterLabel, Signature } from './scenes/overlay';

/** One beat kind, one scene. */
export const BeatScene: React.FC<{ beat: Beat; spec: AnswerSpec }> = ({ beat, spec }) => {
  switch (beat.kind) {
    case 'question':
      return <QuestionScene beat={beat} />;
    case 'line':
      return <LineScene beat={beat} spec={spec} />;
    case 'number':
      return <NumberScene beat={beat} spec={spec} />;
    case 'steps':
      return <StepsScene beat={beat} spec={spec} />;
    case 'bars':
      return <BarsScene beat={beat} spec={spec} />;
    case 'close':
      return <CloseScene beat={beat} spec={spec} />;
  }
};

/**
 * The answer film: the spec's beats back to back with hard cuts, their sound ringing across the
 * cuts (lib/SceneTrack), the signature popping in by `brandAt`, and on the wide cut the chapter
 * label. Both compositions (Answer.tsx, AnswerWide.tsx) are this on their own canvas: every scene
 * lays itself out from useLayout (scenes/stage.tsx).
 */
export const AnswerFilm: React.FC<{ spec: AnswerSpec; chapters?: boolean }> = ({ spec, chapters = false }) => {
  const { fps } = useVideoConfig();
  const scenes = React.useMemo<TrackScene[]>(
    () =>
      timeline(spec).map((t) => ({
        id: `${spec.id}-${t.index}`,
        name: `${t.index} ${t.beat.kind} · ${t.beat.words}`,
        component: () => <BeatScene beat={t.beat} spec={spec} />,
        frames: t.frames,
      })),
    [spec],
  );
  // The pop takes 10 frames to settle, so the mark is in place by brandAt.
  const brandAt = Math.max(0, Math.round((spec.brandAt ?? 5) * fps) - 10);
  return (
    <AbsoluteFill>
      <SceneTrack scenes={scenes} />
      <Signature spec={spec} at={brandAt} />
      {chapters ? <ChapterLabel spec={spec} /> : null}
    </AbsoluteFill>
  );
};
