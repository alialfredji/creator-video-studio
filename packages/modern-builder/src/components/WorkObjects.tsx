import React from "react";
import { tasks, steps } from "../story.mjs";
import { theme } from "../design";
import { ease, mix, progress, smooth } from "../motion";

const xs = [250, 600, 950, 1300, 1650];
const railY = 700;

export const WorkObjects: React.FC<{ time: number }> = ({ time: t }) => {
  const organize = smooth(t, 9.2, 12.8);
  const exit = smooth(t, 23.8, 25.3);
  const rail = ease(t, 10.25, 13);
  const run = progress(t, 16.35, 19);
  const run2 = progress(t, 19.4, 22);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - exit }}>
      <svg
        width="1920"
        height="1080"
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <linearGradient id="rail" x1="0%" x2="100%">
            <stop stopColor={theme.aqua} />
            <stop offset="100%" stopColor={theme.yellow} />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>
        <path
          d={`M ${xs[0]} ${railY} H ${xs[4]}`}
          stroke="rgba(216,246,247,.14)"
          strokeWidth="2"
          fill="none"
          opacity={rail}
        />
        <path
          d={`M ${xs[0]} ${railY} H ${xs[4]}`}
          stroke="url(#rail)"
          strokeWidth="3"
          fill="none"
          strokeDasharray="1400"
          strokeDashoffset={1400 * (1 - rail)}
        />
        {t > 16.35 &&
          t < 23.5 &&
          [run, run2].map((p, i) => {
            if ((i === 1 && t < 19.4) || p === 1) return null;
            const x = mix(xs[0], xs[4], p);
            return (
              <g key={i}>
                <path
                  d={`M ${Math.max(xs[0], x - 105)} ${railY} H ${x}`}
                  stroke={theme.yellow}
                  strokeWidth="8"
                  opacity=".65"
                  filter="url(#glow)"
                />
                <circle
                  cx={x}
                  cy={railY}
                  r={24}
                  fill={theme.yellow}
                  opacity=".3"
                  filter="url(#glow)"
                />
                <circle cx={x} cy={railY} r={12} fill={theme.yellow} />
                <circle cx={x - 3} cy={railY - 4} r={4} fill="#fffbe6" />
              </g>
            );
          })}
      </svg>
      {tasks.map((task, i) => {
        const arrival = ease(t, 0.5 + i * 0.24, 1.6 + i * 0.24);
        const ox = task.x + Math.sin(t * (0.45 + i * 0.07) + i * 2) * 40;
        const oy =
          task.y +
          Math.sin(t * 0.8 + i) * 25 -
          smooth(t, 5.5, 8.5) * (i % 2 ? 70 : 15);
        const target = xs[Math.min(4, i)] + (i === 5 ? -65 : 0);
        const x = mix(ox, target, organize);
        const y = mix(oy, railY, organize);
        const scale = mix(arrival, 0.18, organize);
        return (
          <div
            key={task.label}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: task.size,
              height: 84,
              translate: "-50% -50%",
              rotate: `${mix(task.rotate + Math.sin(t + i) * 4, 0, organize)}deg`,
              scale,
              opacity: arrival * (1 - progress(organize, 0.72, 1)),
              border: "1px solid rgba(224,252,255,.48)",
              borderRadius: 50,
              background:
                "linear-gradient(135deg,rgba(232,255,255,.19),rgba(134,222,230,.06))",
              boxShadow:
                "inset 0 2px 5px rgba(255,255,255,.18), 0 14px 28px rgba(0,27,35,.2)",
              display: "grid",
              placeItems: "center",
              color: theme.ivory,
              fontFamily: theme.sans,
              fontSize: 23,
              fontWeight: 500,
              letterSpacing: 2,
            }}
          >
            {task.label}
          </div>
        );
      })}
      {steps.map((step, i) => {
        const show = ease(t, 10.4 + i * 0.27, 11.3 + i * 0.27);
        const completed = i === 4 && t > 19;
        const reached = t > 16.35 && Math.max(run, run2) >= i / 4;
        const pulse = completed ? 1 + Math.sin(t * 2) * 0.025 : 1;
        return (
          <div
            key={step}
            style={{
              position: "absolute",
              left: xs[i],
              top: railY,
              width: 148,
              height: 148,
              translate: "-50% -50%",
              scale: mix(0.6, pulse, show),
              opacity: show,
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: -8,
                border: `1px solid ${completed ? "rgba(245,232,75,.4)" : "rgba(211,248,249,.16)"}`,
                borderRadius: "50%",
                scale: completed ? 1 + 0.08 * Math.sin(t * 3) : 1,
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                border: `1px solid ${reached ? theme.yellow : "rgba(218,254,255,.5)"}`,
                borderRadius: "50%",
                background: completed
                  ? "radial-gradient(circle at 30% 25%,#fffbb4,#f5e84b 60%,#d9bb1c)"
                  : "radial-gradient(circle at 30% 22%,rgba(188,249,255,.35),rgba(10,77,87,.82) 75%)",
                boxShadow:
                  "inset 0 4px 16px rgba(250,255,255,.2), 0 18px 35px rgba(0,20,29,.27)",
                display: "grid",
                placeItems: "center",
              }}
            >
              <Icon
                index={i}
                color={
                  completed ? theme.deep : reached ? theme.yellow : theme.ivory
                }
              />
            </div>
            <div
              style={{
                position: "absolute",
                width: 250,
                left: -51,
                top: 188,
                textAlign: "center",
                fontFamily: theme.sans,
                color: completed ? theme.yellow : theme.ivory,
                fontSize: 24,
                fontWeight: 500,
                letterSpacing: 3,
              }}
            >
              {step}
            </div>
            <div
              style={{
                position: "absolute",
                width: 200,
                left: -26,
                top: 236,
                textAlign: "center",
                fontFamily: theme.serif,
                fontSize: 28,
                fontStyle: "italic",
                color: "rgba(235,252,250,.6)",
              }}
            >
              {
                [
                  "Get it out of your head",
                  "Choose what matters",
                  "Move it forward",
                  "Make it better",
                  "Ready to ship",
                ][i]
              }
            </div>
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: 105,
          top: 1010,
          opacity: ease(t, 14, 15),
          fontFamily: theme.sans,
          fontSize: 18,
          letterSpacing: 2,
          color: "rgba(247,253,249,.58)",
        }}
      >
        A CLEAR NEXT STEP. EVERY TIME.
      </div>
      {t > 18.9 && (
        <div
          style={{
            position: "absolute",
            left: 1548,
            top: 526,
            padding: "12px 21px",
            border: "1px solid rgba(245,232,75,.5)",
            borderRadius: 40,
            color: theme.yellow,
            background: "rgba(3,49,58,.6)",
            fontSize: 18,
            letterSpacing: 2,
            fontFamily: theme.sans,
            opacity: ease(t, 18.9, 19.4),
            translate: `0px ${mix(14, 0, ease(t, 18.9, 19.4))}px`,
          }}
        >
          {t >= 22 ? "02 FINISHED" : "01 FINISHED"}
        </div>
      )}
    </div>
  );
};

const Icon: React.FC<{ index: number; color: string }> = ({ index, color }) => (
  <svg
    width="70"
    height="70"
    viewBox="0 0 70 70"
    fill="none"
    stroke={color}
    strokeWidth="2.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {index === 0 && (
      <>
        <path d="M 15 24 L 10 48 H 60 L 55 24 H 45 M 25 24 H 15 M 25 32 L 35 42 L 45 32 M 35 10 V 40" />
        <path d="M 11 48 V 58 H 59 V 48" />
      </>
    )}
    {index === 1 && (
      <>
        <path d="M 35 58 V 35 M 35 35 L 18 18 M 35 35 L 52 18 M 12 18 H 23 V 29 M 47 18 H 58 V 29" />
        <circle cx="35" cy="35" r="4" />
      </>
    )}
    {index === 2 && <path d="M 27 13 L 52 35 L 27 57 Z" />}
    {index === 3 && (
      <>
        <circle cx="31" cy="30" r="18" />
        <path d="M 44 44 L 60 60 M 22 30 L 28 36 L 40 23" />
      </>
    )}
    {index === 4 && <path d="M 16 35 L 29 48 L 55 22" />}
  </svg>
);
