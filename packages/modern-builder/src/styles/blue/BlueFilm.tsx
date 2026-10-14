import React from "react";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Audio } from "@remotion/media";
import {
  BlueOpening,
  BlueIdea,
  BlueReader,
  BlueArticles,
  BlueAction,
  BlueClosing,
  StoryProgress,
} from "./BlueScenes";

export const BlueFilm: React.FC<{ audio: boolean }> = ({ audio }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const t = frame / fps;
  return (
    <AbsoluteFill>
      <Sequence
        name="Tools and judgment"
        durationInFrames={2 * fps}
        premountFor={fps}
      >
        <BlueOpening />
      </Sequence>
      <Sequence
        name="One good idea"
        from={2 * fps}
        durationInFrames={1.5 * fps}
        premountFor={fps}
      >
        <BlueIdea />
      </Sequence>
      <Sequence
        name="Publication in a phone"
        from={3.5 * fps}
        durationInFrames={4 * fps}
        premountFor={fps}
      >
        <BlueReader />
      </Sequence>
      <Sequence
        name="Field notes and essays"
        from={7.5 * fps}
        durationInFrames={3.5 * fps}
        premountFor={fps}
      >
        <BlueArticles />
      </Sequence>
      <Sequence
        name="Read try build"
        from={11 * fps}
        durationInFrames={1.5 * fps}
        premountFor={fps}
      >
        <BlueAction />
      </Sequence>
      <Sequence
        name="Modern Builder closing"
        from={12.5 * fps}
        durationInFrames={2.5 * fps}
        premountFor={fps}
      >
        <BlueClosing />
      </Sequence>
      <StoryProgress time={t} light={t < 3.5 || (t >= 11 && t < 12.5)} />
      {audio && (
        <Audio
          src={staticFile("audio/blue-score.wav")}
          premountFor={fps}
          volume={0.82}
        />
      )}
    </AbsoluteFill>
  );
};
