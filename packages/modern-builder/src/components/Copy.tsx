import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../design";
import { ease, progress } from "../motion";

type CopyProps = {
  lines: string[];
  description: string;
  eyebrow: string;
  seconds: number;
  size?: number;
  top?: number;
  width?: number;
  italicLast?: boolean;
};

export const Copy: React.FC<CopyProps> = ({
  lines,
  description,
  eyebrow,
  seconds,
  size = 146,
  top = 178,
  width = 1130,
  italicLast = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const out = progress(t, seconds - 0.42, seconds - 0.06);
  return (
    <div
      style={{
        position: "absolute",
        left: 110,
        top,
        width,
        color: theme.ivory,
        opacity: 1 - out,
        translate: `0px ${-out * 28}px`,
      }}
    >
      <div
        style={{
          fontFamily: theme.sans,
          fontSize: 19,
          letterSpacing: 3.8,
          marginBottom: 32,
          color: theme.aqua,
          opacity: ease(t, 0.08, 0.45),
        }}
      >
        {eyebrow}
      </div>
      {lines.map((line, i) => (
        <div
          key={line}
          style={{ overflow: "hidden", paddingBottom: 8, marginBottom: -8 }}
        >
          <div
            style={{
              fontFamily: theme.serif,
              fontSize: size,
              lineHeight: 0.96,
              letterSpacing: -2.5,
              fontWeight: 400,
              fontStyle:
                italicLast && i === lines.length - 1 ? "italic" : "normal",
              translate: `0px ${(1 - ease(t, 0.14 + i * 0.1, 0.88 + i * 0.1)) * (size + 20)}px`,
            }}
          >
            {line}
          </div>
        </div>
      ))}
      <div
        style={{
          fontFamily: theme.sans,
          fontSize: 30,
          lineHeight: 1.5,
          maxWidth: 830,
          marginTop: 35,
          color: "rgba(250,247,237,.84)",
          opacity: ease(t, 0.65, 1.15),
          translate: `0px ${(1 - ease(t, 0.65, 1.15)) * 15}px`,
        }}
      >
        {description}
      </div>
    </div>
  );
};
