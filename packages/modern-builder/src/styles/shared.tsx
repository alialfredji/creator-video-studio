import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../design";
import { ease, mix, progress } from "../motion";

export const useSeconds = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};
export const ink = "#101d33";
export const paper = "#f5f8ff";
export const blue = "#0968ff";
// The sketch template shares the same brand accent as the phone film.
export const orange = blue;
export const sans = theme.sans;
export const mono = "Studio Mono, ui-monospace, monospace";

export const WritePath: React.FC<{
  d: string;
  time: number;
  from?: number;
  duration?: number;
  color?: string;
  width?: number;
  length?: number;
  opacity?: number;
}> = ({
  d,
  time,
  from = 0,
  duration = 0.65,
  color = ink,
  width = 4,
  length = 2000,
  opacity = 1,
}) => (
  <path
    d={d}
    fill="none"
    stroke={color}
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeDasharray={length}
    strokeDashoffset={length * (1 - ease(time, from, from + duration))}
    opacity={opacity}
  />
);

export const RoughBox: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  fill?: string;
  time?: number;
  from?: number;
}> = ({ x, y, w, h, color = ink, fill = paper, time = 10, from = 0 }) => (
  <g>
    <path
      d={`M ${x + 10} ${y + 1} L ${x + w - 8} ${y - 2} Q ${x + w + 2} ${y} ${x + w} ${y + 12} L ${x + w + 3} ${y + h - 10} Q ${x + w} ${y + h + 3} ${x + w - 10} ${y + h} L ${x + 6} ${y + h + 2} Q ${x - 2} ${y + h} ${x} ${y + h - 9} L ${x - 1} ${y + 10} Q ${x} ${y} ${x + 10} ${y + 1} Z`}
      fill={fill}
      opacity={ease(time, from, from + 0.4)}
    />
    <WritePath
      d={`M ${x + 10} ${y + 1} L ${x + w - 8} ${y - 2} Q ${x + w + 2} ${y} ${x + w} ${y + 12} L ${x + w + 3} ${y + h - 10} Q ${x + w} ${y + h + 3} ${x + w - 10} ${y + h} L ${x + 6} ${y + h + 2} Q ${x - 2} ${y + h} ${x} ${y + h - 9} L ${x - 1} ${y + 10} Q ${x} ${y} ${x + 10} ${y + 1} Z`}
      time={time}
      from={from}
      color={color}
      width={3.5}
      length={2 * (w + h) + 100}
    />
  </g>
);

export const AnimatedTitle: React.FC<{
  lines: string[];
  time: number;
  size?: number;
  top?: number;
  left?: number;
  color?: string;
  accentLine?: number;
  from?: number;
  maxWidth?: number;
}> = ({
  lines,
  time,
  size = 136,
  top = 240,
  left = 90,
  color = ink,
  accentLine = -1,
  from = 0,
  maxWidth = 940,
}) => (
  <div
    style={{
      position: "absolute",
      left,
      top,
      width: maxWidth,
      fontFamily: sans,
      fontSize: size,
      lineHeight: 1.06,
      letterSpacing: -size * 0.025,
      fontWeight: 780,
      color,
    }}
  >
    {lines.map((line, i) => (
      <div
        key={`${i}-${line}`}
        style={{ overflow: "hidden", paddingBottom: 13, marginBottom: -13 }}
      >
        <div
          style={{
            color: i === accentLine ? blue : color,
            translate: `0px ${mix(size + 20, 0, ease(time, from + i * 0.085, from + 0.55 + i * 0.085))}px`,
            opacity: progress(time, from + i * 0.085, from + 0.12 + i * 0.085),
          }}
        >
          {line}
        </div>
      </div>
    ))}
  </div>
);

export const Tag: React.FC<{
  text: string;
  time: number;
  color?: string;
  top?: number;
}> = ({ text, time, color = ink, top = 164 }) => (
  <div
    style={{
      position: "absolute",
      left: 90,
      top,
      display: "flex",
      alignItems: "center",
      gap: 12,
      border: `2px solid ${color}`,
      borderRadius: 30,
      padding: "10px 19px",
      fontFamily: mono,
      fontSize: 23,
      color,
      opacity: ease(time, 0.1, 0.5),
      rotate: "-.4deg",
    }}
  >
    <span
      style={{ width: 8, height: 8, borderRadius: "50%", background: orange }}
    />
    {text}
  </div>
);

export const Caption: React.FC<{
  children: React.ReactNode;
  time: number;
  from?: number;
  top?: number;
  color?: string;
  width?: number;
  textAlign?: "left" | "center";
}> = ({
  children,
  time,
  from = 0.5,
  top = 1460,
  color = ink,
  width = 900,
  textAlign = "center",
}) => (
  <div
    style={{
      position: "absolute",
      left: 90,
      top,
      width,
      fontFamily: sans,
      fontSize: 43,
      fontWeight: 600,
      letterSpacing: -1.3,
      lineHeight: 1.35,
      textAlign,
      color,
      opacity: ease(time, from, from + 0.55),
      translate: `0px ${mix(14, 0, ease(time, from, from + 0.55))}px`,
    }}
  >
    {children}
  </div>
);

export const Footer: React.FC<{ dark?: boolean }> = ({ dark = false }) => (
  <div
    style={{
      position: "absolute",
      bottom: 110,
      width: "100%",
      textAlign: "center",
      fontFamily: mono,
      fontSize: 25,
      letterSpacing: 1,
      color: dark ? "rgba(255,255,255,.68)" : "#76716b",
    }}
  >
    alialf.substack.com
  </div>
);
