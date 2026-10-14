import React from "react";
import { AbsoluteFill, Sequence, staticFile, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import {
  SketchOpening,
  SketchPrototype,
  SketchLearning,
  SketchReview,
  SketchClosing,
} from "./SketchScenes";

export const SketchFilm: React.FC<{ audio: boolean }> = ({ audio }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <Sequence
        name="Idea becomes something real"
        durationInFrames={5 * fps}
        premountFor={fps}
      >
        <SketchOpening />
      </Sequence>
      <Sequence
        name="Draw the first version"
        from={5 * fps}
        durationInFrames={7 * fps}
        premountFor={fps}
      >
        <SketchPrototype />
      </Sequence>
      <Sequence
        name="Use and improve the draft"
        from={12 * fps}
        durationInFrames={7 * fps}
        premountFor={fps}
      >
        <SketchLearning />
      </Sequence>
      <Sequence
        name="Review before shipping"
        from={19 * fps}
        durationInFrames={6 * fps}
        premountFor={fps}
      >
        <SketchReview />
      </Sequence>
      <Sequence
        name="Modern Builder closing"
        from={25 * fps}
        durationInFrames={5 * fps}
        premountFor={fps}
      >
        <SketchClosing />
      </Sequence>
      {audio && (
        <Audio
          src={staticFile("audio/sketch-score.wav")}
          premountFor={fps}
          volume={0.82}
        />
      )}
    </AbsoluteFill>
  );
};
