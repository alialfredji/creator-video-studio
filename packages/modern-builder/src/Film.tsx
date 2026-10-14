import React from "react";
import {
  AbsoluteFill,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  staticFile,
} from "remotion";
import { Audio } from "@remotion/media";
import { World, Chrome } from "./components/World";
import { WorkObjects } from "./components/WorkObjects";
import { Scattered } from "./scenes/Scattered";
import { Friction } from "./scenes/Friction";
import { Organize } from "./scenes/Organize";
import { Flow } from "./scenes/Flow";
import { Resolve } from "./scenes/Resolve";
import { VideoProps } from "./design";
import { theme } from "./design";

export const Film: React.FC<VideoProps> = ({ brand, conclusion, audio }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ background: theme.deep }}>
      <World time={t} />
      <WorkObjects time={t} />
      <Sequence
        name="01 · Scattered work"
        durationInFrames={4 * fps}
        premountFor={fps}
      >
        <Scattered />
      </Sequence>
      <Sequence
        name="02 · Dive below the surface"
        from={4 * fps}
        durationInFrames={5 * fps}
        premountFor={fps}
      >
        <Friction />
      </Sequence>
      <Sequence
        name="03 · Build the system"
        from={9 * fps}
        durationInFrames={7 * fps}
        premountFor={fps}
      >
        <Organize />
      </Sequence>
      <Sequence
        name="04 · Move a task through"
        from={16 * fps}
        durationInFrames={8 * fps}
        premountFor={fps}
      >
        <Flow />
      </Sequence>
      <Sequence
        name="05 · Repeat the result"
        from={24 * fps}
        durationInFrames={6 * fps}
        premountFor={fps}
      >
        <Resolve conclusion={conclusion} />
      </Sequence>
      <Chrome time={t} brand={brand} />
      {audio && (
        <Audio
          src={staticFile("audio/score.wav")}
          premountFor={fps}
          volume={0.85}
        />
      )}
    </AbsoluteFill>
  );
};

// Scene previews reuse the exact world clock, so isolated reviews match the master.
export const SceneReview: React.FC<{
  start: number;
  children: React.ReactNode;
}> = ({ start, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = start + frame / fps;
  return (
    <AbsoluteFill>
      <World time={t} />
      <WorkObjects time={t} />
      {children}
      <Chrome time={t} brand="Modern Builder" />
    </AbsoluteFill>
  );
};
export const ReviewScattered = () => (
  <SceneReview start={0}>
    <Scattered />
  </SceneReview>
);
export const ReviewFriction = () => (
  <SceneReview start={4}>
    <Friction />
  </SceneReview>
);
export const ReviewOrganize = () => (
  <SceneReview start={9}>
    <Organize />
  </SceneReview>
);
export const ReviewFlow = () => (
  <SceneReview start={16}>
    <Flow />
  </SceneReview>
);
export const ReviewResolve = () => (
  <SceneReview start={24}>
    <Resolve />
  </SceneReview>
);
