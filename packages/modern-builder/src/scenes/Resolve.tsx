import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Copy } from "../components/Copy";
import { theme } from "../design";
import { ease, progress } from "../motion";

export const Resolve: React.FC<{ conclusion?: string }> = ({
  conclusion = "Build the system. Repeat the result.",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <>
      <Copy
        seconds={7}
        eyebrow="05 / THE REPEATABLE PART"
        lines={["LESS CHASING.", "MORE SHIPPING."]}
        description={conclusion}
        size={145}
        width={1110}
        top={180}
        italicLast
      />
      <div
        style={{
          position: "absolute",
          left: 112,
          top: 658,
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "17px 27px",
          borderRadius: 40,
          background: theme.yellow,
          color: theme.deep,
          fontFamily: theme.sans,
          fontSize: 21,
          fontWeight: 650,
          letterSpacing: 1.7,
          opacity: ease(t, 1.8, 2.45),
          translate: `0px ${(1 - ease(t, 1.8, 2.45)) * 15}px`,
        }}
      >
        MAKE IT REPEATABLE <span style={{ fontSize: 27 }}>↗</span>
      </div>
      <svg
        width="650"
        height="115"
        style={{
          position: "absolute",
          left: 110,
          top: 850,
          opacity: ease(t, 2.15, 2.8),
        }}
      >
        <path
          d="M 60 55 H 520 C 605 55 605 108 520 108 H 60 C 20 108 20 55 60 55"
          fill="none"
          stroke="rgba(235,252,250,.3)"
          strokeWidth="1.5"
        />
        {[60, 175, 290, 405, 520].map((x, i) => (
          <g key={x}>
            <circle
              cx={x}
              cy="55"
              r="13"
              fill={i === 4 ? theme.yellow : theme.aqua}
            />
            <text
              x={x}
              y="20"
              textAnchor="middle"
              fill={theme.ivory}
              style={{
                fontFamily: theme.sans,
                fontSize: 15,
                letterSpacing: 1.2,
              }}
            >
              {["CAPTURE", "DECIDE", "DO", "REVIEW", "SHIP"][i]}
            </text>
          </g>
        ))}
        <circle
          cx={60 + progress(t, 2.4, 5.4) * 460}
          cy="55"
          r="7"
          fill={theme.ivory}
        />
      </svg>
    </>
  );
};
