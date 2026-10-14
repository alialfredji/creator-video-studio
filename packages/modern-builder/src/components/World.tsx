import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { staticFile } from "remotion";
import { theme } from "../design";
import { key, mix, progress, smooth } from "../motion";

type WorldProps = { time: number };

export const World: React.FC<WorldProps> = ({ time: t }) => {
  const dive = smooth(t, 5.9, 9.4) * (1 - smooth(t, 23.7, 25.2));
  const small = smooth(t, 9, 11.8) * (1 - smooth(t, 23.7, 25.2));
  const x = key(
    t,
    [0, 4, 7, 9, 12, 23.7, 25.5, 30],
    [1100, 1030, 1110, 1320, 1490, 1490, 1100, 1060],
  );
  const y =
    key(
      t,
      [0, 4, 6.5, 8, 11, 23.7, 25.5, 30],
      [93, 110, 140, 350, 130, 130, 75, 96],
    ) +
    Math.sin(t * 1.75) * (small ? 8 : 15);
  const size = mix(790, 380, small);
  const rotation =
    key(
      t,
      [0, 5.5, 7, 8.7, 11, 23.7, 25.2, 30],
      [-5, -2, -24, -10, 2, 2, -4, -2],
    ) +
    Math.sin(t * 1.2) * 1.5;
  const duckOpacity = key(
    t,
    [0, 0.2, 11, 12.4, 22.8, 24, 30],
    [1, 1, 1, 0.7, 0.7, 1, 1],
  );
  return (
    <AbsoluteFill style={{ background: theme.deep, overflow: "hidden" }}>
      <Img
        src={staticFile("images/water.png")}
        style={{
          position: "absolute",
          width: mix(2560, 4053, dive),
          height: mix(1440, 2280, dive),
          left: mix(-320, -1066.5, dive),
          top: -dive * 1090,
          objectFit: "cover",
          scale: 1.02 + Math.sin(t * 0.2) * 0.008,
          translate: `${Math.sin(t * 0.28) * 9}px 0px`,
        }}
      />
      <AbsoluteFill
        style={{
          background: `linear-gradient(90deg, rgba(5,43,53,${0.48 + dive * 0.18}) 0%, rgba(5,43,53,.2) 47%, transparent 85%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg,rgba(0,24,30,.24),transparent 34%,rgba(0,30,40,.15))",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: x,
          top: y,
          width: size,
          height: size,
          rotate: `${rotation}deg`,
          opacity: duckOpacity,
          filter: `drop-shadow(0px 20px 26px rgba(2,41,47,.22)) ${dive > 0.5 ? "saturate(.95)" : ""}`,
        }}
      >
        <Img
          src={staticFile("images/duck.png")}
          style={{ width: "100%", height: "100%", objectFit: "contain" }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: "100%",
            height: "100%",
            background:
              "linear-gradient(180deg, transparent 63%,rgba(1,113,138,.38))",
            mixBlendMode: "color",
            opacity: 1 - small,
          }}
        />
      </div>
      {/* Water refraction passes in front of the mascot, with a feathered mask. */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 626,
          width: 1920,
          height: 460,
          opacity: (1 - progress(dive, 0, 0.28)) * 0.54,
          overflow: "hidden",
          maskImage: "linear-gradient(transparent,black 13%,black)",
        }}
      >
        <Img
          src={staticFile("images/water.png")}
          style={{
            position: "absolute",
            width: 2560,
            height: 1440,
            left: -320 + Math.sin(t * 0.4) * 8,
            top: -626,
            objectFit: "cover",
          }}
        />
      </div>
      <svg
        width="1920"
        height="1080"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          opacity: (1 - progress(dive, 0, 0.28)) * 0.48,
        }}
      >
        {[0, 1, 2].map((i) => (
          <ellipse
            key={i}
            cx={x + size * 0.51}
            cy={663 + i * 12}
            rx={size * 0.48 + i * 50 + Math.sin(t * 2 - i) * 18}
            ry={13 + i * 10}
            fill="none"
            stroke="rgba(180,246,250,.72)"
            strokeWidth={i === 0 ? 3 : 1.4}
          />
        ))}
      </svg>
      <Particles time={t} dive={dive} />
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse at 60% 46%,transparent 36%,rgba(0,19,26,.3) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

const Particles: React.FC<{ time: number; dive: number }> = ({
  time,
  dive,
}) => (
  <svg
    width="1920"
    height="1080"
    style={{
      position: "absolute",
      top: 0,
      left: 0,
      opacity: 0.35 + dive * 0.45,
    }}
  >
    <defs>
      <radialGradient id="bubble">
        <stop offset="0%" stopColor="#fff" stopOpacity="0" />
        <stop offset="72%" stopColor="#d7ffff" stopOpacity=".03" />
        <stop offset="95%" stopColor="#c0ffff" stopOpacity=".65" />
        <stop offset="100%" stopColor="#fff" stopOpacity=".04" />
      </radialGradient>
    </defs>
    {Array.from({ length: 35 }, (_, i) => {
      const x = 100 + ((i * 173.37) % 1730) + Math.sin(time * 0.6 + i) * 24;
      const y = 1190 - ((time * (18 + (i % 5) * 8) + i * 64) % 940);
      const r = i % 7 === 0 ? 18 : 3 + (i % 5) * 1.8;
      return (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={r}
          fill="url(#bubble)"
          opacity={y < 460 && dive < 0.3 ? 0 : 0.75}
        />
      );
    })}
    {Array.from({ length: 6 }, (_, i) => (
      <path
        key={i}
        d={`M ${1080 + i * 140} -70 L ${620 + i * 160 + Math.sin(time * 0.3) * 15} 1100 L ${730 + i * 160} 1100 Z`}
        fill="#b9f8dc"
        opacity={0.014 + 0.01 * Math.sin(time * 0.4 + i)}
      />
    ))}
  </svg>
);

export const Chrome: React.FC<{ time: number; brand: string }> = ({
  time,
  brand,
}) => (
  <>
    <div
      style={{
        position: "absolute",
        top: 55,
        left: 110,
        display: "flex",
        alignItems: "center",
        gap: 15,
        color: theme.ivory,
      }}
    >
      <div
        style={{
          width: 10,
          height: 10,
          background: theme.yellow,
          borderRadius: "50%",
        }}
      />
      <span
        style={{
          fontFamily: theme.sans,
          fontWeight: 600,
          fontSize: 22,
          letterSpacing: 2.6,
        }}
      >
        {brand.toUpperCase()}
      </span>
    </div>
    <div
      style={{
        position: "absolute",
        top: 57,
        right: 110,
        fontFamily: theme.sans,
        fontSize: 17,
        letterSpacing: 3,
        color: "rgba(250,247,237,.72)",
      }}
    >
      WORK, WITH A WAY THROUGH
    </div>
    <div
      style={{
        position: "absolute",
        bottom: 49,
        left: 110,
        width: 1700,
        height: 1,
        background: "rgba(245,248,239,.16)",
      }}
    >
      <div
        style={{
          height: 2,
          width: `${progress(time, 0, 30) * 100}%`,
          background: theme.yellow,
        }}
      />
    </div>
    <div
      style={{
        position: "absolute",
        bottom: 64,
        right: 110,
        fontFamily: theme.sans,
        fontSize: 16,
        letterSpacing: 2.2,
        color: "rgba(250,247,237,.58)",
      }}
    >
      FROM SCATTERED TO SYSTEM
    </div>
  </>
);
