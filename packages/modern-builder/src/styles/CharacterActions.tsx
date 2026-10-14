import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { BuilderCharacter, BuilderPose } from "./BuilderCharacter";
import { ink, paper, sans, blue } from "./shared";

export const CharacterActions = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const actions: { pose: BuilderPose; title: string }[] = [
    { pose: "wave", title: "Wave + blink" },
    { pose: "point", title: "Reach + point" },
    { pose: "laptop", title: "Type + look down" },
    { pose: "think", title: "Think + glance" },
    { pose: "approve", title: "Approve + nod" },
    { pose: "celebrate", title: "Celebrate + react" },
  ];
  return (
    <AbsoluteFill style={{ background: paper, color: ink, fontFamily: sans }}>
      {actions.map(({ pose, title }, i) => (
        <React.Fragment key={pose}>
          <div
            style={{
              position: "absolute",
              left: (i % 3) * 640 + 45,
              top: Math.floor(i / 3) * 540 + 24,
              fontSize: 27,
              fontWeight: 650,
              color: blue,
            }}
          >
            {title}
          </div>
          <BuilderCharacter
            pose={pose}
            time={t + 0.5}
            x={(i % 3) * 640 + 100}
            y={Math.floor(i / 3) * 540 + 65}
            size={440}
          />
        </React.Fragment>
      ))}
    </AbsoluteFill>
  );
};
