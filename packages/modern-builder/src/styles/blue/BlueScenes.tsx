import React from "react";
import { AbsoluteFill } from "remotion";
import { Phone } from "./Phone";
import { AnimatedTitle, blue, ink, sans, mono, useSeconds } from "../shared";
import { ease, key, mix, progress, smooth } from "../../motion";
import { BuilderCharacter } from "../BuilderCharacter";

export const BlueBase: React.FC<{
  children: React.ReactNode;
  dark?: boolean;
  solid?: boolean;
  time?: number;
}> = ({ children, dark = false, solid = false, time = 0 }) => (
  <AbsoluteFill
    style={{
      overflow: "hidden",
      fontFamily: sans,
      background: solid ? blue : dark ? "#070b13" : "#f4f7fb",
      color: dark || solid ? "white" : ink,
    }}
  >
    {!dark && !solid && (
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 53% 75%,rgba(131,180,243,.3),transparent 50%),linear-gradient(135deg,#fbfcfd,#edf3fa)",
        }}
      />
    )}
    {!dark && (
      <div
        style={{
          position: "absolute",
          width: 1500,
          height: 1500,
          top: 850,
          left: -850,
          border: `125px solid ${solid ? "rgba(255,255,255,.045)" : "rgba(57,123,213,.024)"}`,
          borderRadius: "50%",
          rotate: `${time * 3}deg`,
        }}
      />
    )}
    {children}
  </AbsoluteFill>
);

export const StoryProgress: React.FC<{ time: number; light: boolean }> = ({
  time,
  light,
}) => (
  <div
    style={{
      position: "absolute",
      left: 58,
      top: 60,
      width: 964,
      display: "flex",
      gap: 14,
    }}
  >
    {[0, 1, 2].map((i) => (
      <div
        key={i}
        style={{
          height: 4,
          width: 312,
          background: light ? "rgba(255,255,255,.2)" : "rgba(10,25,44,.14)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${progress(time, i * 5, (i + 1) * 5) * 100}%`,
            height: "100%",
            background: light ? "rgba(255,255,255,.85)" : "#1c2636",
          }}
        />
      </div>
    ))}
  </div>
);

export const BlueOpening = () => {
  const t = useSeconds();
  const circle = ease(t, 1.62, 2);
  return (
    <BlueBase dark>
      <div
        style={{
          position: "absolute",
          left: 88,
          top: 148,
          fontFamily: mono,
          fontSize: 25,
          letterSpacing: 2,
          color: "#93a5c0",
        }}
      >
        MODERN BUILDER
      </div>
      <AnimatedTitle
        lines={["Good tools.", "Better", "judgment."]}
        time={t}
        from={-0.1}
        top={515}
        size={128}
        left={85}
        color="white"
      />
      <div
        style={{
          position: "absolute",
          left: 90,
          top: 980,
          width: 650,
          height: 12,
          background: blue,
          scale: `${ease(t, 0.8, 1.3)} 1`,
          transformOrigin: "left",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 540,
          top: 1010,
          width: 2,
          height: 2,
          background: blue,
          borderRadius: "50%",
          scale: 1 + circle * 2200,
          boxShadow: "0 0 35px rgba(9,104,255,.4)",
        }}
      />
      <BuilderCharacter
        pose="point"
        time={t}
        x={340}
        y={1050}
        size={500}
        from={0.1}
      />
    </BlueBase>
  );
};

export const BlueIdea = () => {
  const t = useSeconds();
  const zoom = 1 - smooth(t, 1.08, 1.5) * 0.28;
  return (
    <BlueBase solid time={t}>
      <svg
        width="1080"
        height="1920"
        style={{ position: "absolute", inset: 0, opacity: 0.7 }}
      >
        {Array.from({ length: 56 }, (_, i) => {
          const a = (i / 56) * Math.PI * 2 - Math.PI / 2;
          const x = 540 + Math.cos(a) * 362;
          const y = 950 + Math.sin(a) * 362;
          return (
            <path
              key={i}
              d={`M ${x} ${y} L ${540 + Math.cos(a) * 385} ${950 + Math.sin(a) * 385}`}
              stroke="white"
              strokeWidth={i % 7 === 0 ? 4 : 2}
              opacity={i / 56 < ease(t, 0.08, 1.1) ? 0.8 : 0.15}
            />
          );
        })}
      </svg>
      <div
        style={{
          position: "absolute",
          left: 90,
          top: 670,
          width: 900,
          textAlign: "center",
          color: "white",
          fontSize: 146,
          lineHeight: 1.06,
          fontWeight: 740,
          letterSpacing: -6,
          scale: zoom,
          translate: `0px ${mix(35, 0, ease(t, 0, 0.35))}px`,
          opacity: ease(t, -0.1, 0.2),
        }}
      >
        ONE
        <br />
        GOOD
        <br />
        IDEA.
      </div>
      <div
        style={{
          position: "absolute",
          top: 1410,
          left: 90,
          width: 900,
          textAlign: "center",
          fontSize: 24,
          letterSpacing: 5,
          opacity: ease(t, 0.35, 0.75),
        }}
      >
        A PLACE TO START
      </div>
    </BlueBase>
  );
};

export const BlueReader = () => {
  const t = useSeconds();
  const arrive = ease(t, 0, 0.85);
  return (
    <BlueBase time={t}>
      <AnimatedTitle
        lines={["Field notes.", "For builders."]}
        time={t}
        from={0.05}
        top={160}
        size={102}
        accentLine={1}
      />
      <Phone
        x={235}
        y={mix(745, 555, arrive)}
        width={610}
        rotateY={mix(24, -5, arrive) + Math.sin(t * 0.9) * 3}
        rotateZ={mix(8, -2, arrive)}
        rotateX={mix(9, 0, arrive)}
        scale={mix(0.84, 1, arrive)}
        time={t}
      />
      <BuilderCharacter
        pose="wave"
        time={t}
        x={700}
        y={1300}
        size={360}
        from={0.7}
      />
      <div
        style={{
          position: "absolute",
          left: 150,
          top: 1800,
          width: 780,
          textAlign: "center",
          color: "#6e7b8d",
          fontSize: 26,
          opacity: ease(t, 1, 1.4),
        }}
      >
        By Ali Alfredji · Read on Substack
      </div>
    </BlueBase>
  );
};

export const BlueArticles = () => {
  const t = useSeconds();
  const card1 = ease(t, 0.3, 0.95);
  const card2 = ease(t, 1.2, 1.85);
  return (
    <BlueBase time={t}>
      <AnimatedTitle
        lines={["AI. Software.", "Human judgment."]}
        time={t}
        top={160}
        size={86}
        accentLine={1}
      />
      <Phone
        x={mix(217, 85, ease(t, 0, 0.8))}
        y={590}
        width={612}
        rotateY={key(t, [0, 1.4, 3.5], [-5, 17, 12])}
        rotateZ={mix(-2, -8, ease(t, 0.05, 0.9))}
        scale={0.91}
        time={t}
      />
      <div
        style={{
          position: "absolute",
          left: mix(950, 481, card1),
          top: 920,
          width: 480,
          minHeight: 270,
          padding: "33px 34px",
          borderRadius: 31,
          background: "white",
          border: "1px solid #dce4ef",
          boxShadow: "0 27px 70px rgba(35,69,121,.18)",
          rotate: `${mix(14, 5, card1)}deg`,
          opacity: card1,
          color: ink,
        }}
      >
        <div
          style={{
            fontSize: 19,
            fontWeight: 700,
            letterSpacing: 3,
            color: blue,
          }}
        >
          BUILDING
        </div>
        <div
          style={{
            fontSize: 41,
            fontWeight: 740,
            letterSpacing: -1.7,
            lineHeight: 1.1,
            marginTop: 20,
          }}
        >
          Stop being so afraid
          <br />
          of vibe coding
        </div>
        <div style={{ fontSize: 22, color: "#788597", marginTop: 20 }}>
          Modern Builder ↗
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: mix(1000, 477, card2),
          top: 1270,
          width: 500,
          minHeight: 268,
          padding: "35px 35px",
          borderRadius: 31,
          background: "linear-gradient(135deg,#328bff,#0861f1)",
          boxShadow: "0 27px 70px rgba(27,90,199,.23)",
          rotate: `${mix(-15, -5, card2)}deg`,
          opacity: card2,
          color: "white",
        }}
      >
        <div
          style={{
            fontSize: 19,
            fontWeight: 600,
            letterSpacing: 3,
            color: "rgba(255,255,255,.75)",
          }}
        >
          JUDGMENT
        </div>
        <div
          style={{
            fontSize: 43,
            fontWeight: 740,
            letterSpacing: -1.8,
            lineHeight: 1.11,
            marginTop: 20,
          }}
        >
          You are still
          <br />
          the Driver.
        </div>
        <div
          style={{
            fontSize: 24,
            marginTop: 22,
            color: "rgba(255,255,255,.85)",
          }}
        >
          Keep the decisions yours.
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 90,
          top: 1750,
          width: 900,
          textAlign: "center",
          fontSize: 27,
          color: "#61718a",
          opacity: ease(t, 2.4, 2.9),
        }}
      >
        Ideas you can think through and try.
      </div>
      <BuilderCharacter
        pose="laptop"
        time={t}
        x={20}
        y={1380}
        size={335}
        from={0.35}
      />
    </BlueBase>
  );
};

export const BlueAction = () => {
  const t = useSeconds();
  return (
    <BlueBase solid>
      <AnimatedTitle
        lines={["Read.", "Try.", "Build."]}
        time={t}
        from={-0.1}
        top={515}
        size={178}
        left={90}
        color="white"
      />
      <BuilderCharacter pose="celebrate" time={t} x={630} y={710} size={390} />
      <div
        style={{
          position: "absolute",
          left: 90,
          top: 1320,
          width: 900,
          fontSize: 35,
          color: "rgba(255,255,255,.8)",
          opacity: ease(t, 0.55, 0.85),
        }}
      >
        Keep learning from the work.
      </div>
    </BlueBase>
  );
};

export const BlueClosing = () => {
  const t = useSeconds();
  return (
    <BlueBase time={t}>
      <div
        style={{
          position: "absolute",
          left: 420,
          top: 320,
          width: 240,
          height: 240,
          borderRadius: 58,
          background: "linear-gradient(145deg,#5baaff,#0767ff 65%,#0346ce)",
          boxShadow:
            "0 24px 53px rgba(29,99,226,.22),inset 0 1px 4px rgba(255,255,255,.5)",
          display: "grid",
          placeItems: "center",
          color: "white",
          fontSize: 80,
          fontWeight: 780,
          letterSpacing: -5,
          scale: mix(0.4, 1, ease(t, 0, 0.65)),
          rotate: `${mix(-15, 0, ease(t, 0, 0.65))}deg`,
        }}
      >
        MB
      </div>
      <BuilderCharacter
        pose="approve"
        time={t}
        x={340}
        y={1310}
        size={400}
        from={0.45}
      />
      <div
        style={{
          position: "absolute",
          left: 90,
          top: 630,
          width: 900,
          fontSize: 125,
          lineHeight: 1.02,
          letterSpacing: -6,
          fontWeight: 760,
          textAlign: "center",
          opacity: ease(t, 0.15, 0.55),
          translate: `0px ${mix(25, 0, ease(t, 0.15, 0.55))}px`,
        }}
      >
        Modern
        <br />
        Builder.
      </div>
      <div
        style={{
          position: "absolute",
          left: 90,
          top: 944,
          width: 900,
          fontSize: 33,
          textAlign: "center",
          color: "#66778d",
          opacity: ease(t, 0.45, 0.85),
        }}
      >
        Field notes for people who build.
      </div>
      <div
        style={{
          position: "absolute",
          left: 215,
          top: 1070,
          width: 650,
          height: 105,
          borderRadius: 57,
          background: ink,
          color: "white",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 20,
          fontSize: 35,
          fontWeight: 650,
          opacity: ease(t, 0.65, 1.05),
        }}
      >
        Read on Substack <span>↗</span>
      </div>
      <div
        style={{
          position: "absolute",
          left: 90,
          top: 1235,
          width: 900,
          fontSize: 28,
          fontFamily: mono,
          textAlign: "center",
          color: "#61718a",
          opacity: ease(t, 0.8, 1.15),
        }}
      >
        alialf.substack.com
      </div>
    </BlueBase>
  );
};
