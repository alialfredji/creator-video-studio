import React, { useId } from "react";
import { Img, staticFile } from "remotion";
import { ease, mix } from "../motion";
import { characterMotion } from "./character-motion.mjs";

export type BuilderPose =
  | "wave"
  | "think"
  | "point"
  | "laptop"
  | "approve"
  | "celebrate";
type Point = { x: number; y: number };
type Arm = { shoulder: Point; elbow: Point; wrist: Point };
const outline = "#0b0c0e";

const Sleeve: React.FC<{ arm: Arm; gradient: string }> = ({
  arm,
  gradient,
}) => {
  const d = `M ${arm.shoulder.x} ${arm.shoulder.y} L ${arm.elbow.x} ${arm.elbow.y} L ${arm.wrist.x} ${arm.wrist.y}`;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={outline} strokeWidth={30} />
      <path d={d} stroke={`url(#${gradient})`} strokeWidth={24} />
      <path
        d={`M ${arm.elbow.x} ${arm.elbow.y - 5} l 8 4`}
        stroke="#383b40"
        strokeWidth={2.3}
        opacity={0.5}
      />
      <circle
        cx={arm.wrist.x}
        cy={arm.wrist.y}
        r={12.4}
        fill="#111316"
        stroke={outline}
        strokeWidth={2}
      />
    </g>
  );
};

const Hand: React.FC<{
  at: Point;
  kind: string;
  angle: number;
  time: number;
  skin: string;
  extension?: number;
  right?: boolean;
}> = ({ at, kind, angle, time, skin, extension = 1, right = false }) => {
  const fingers = [-10, -3, 4, 11];
  return (
    <g
      transform={`translate(${at.x} ${at.y}) rotate(${angle})`}
      fill={`url(#${skin})`}
      stroke={outline}
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === "type" ? (
        <>
          <path d="M -13 -6 Q -15 -19 -2 -20 Q 11 -20 14 -6 L 11 3 L -10 3 Z" />
          {fingers.map((x, i) => {
            const tap =
              Math.max(
                0,
                Math.sin(
                  time * Math.PI * 2 * (5.2 + i * 0.38) +
                    i * 1.4 +
                    (right ? 1.2 : 0),
                ),
              ) * 7;
            return (
              <path
                key={i}
                d={`M ${x} -7 Q ${x + 4} ${-5 - tap} ${x + 5} ${7 - tap} Q ${x + 1} ${10 - tap} ${x - 1} ${6 - tap} Z`}
              />
            );
          })}
          <path d="M -11 -6 Q -24 -8 -21 1 Q -16 6 -9 0" />
        </>
      ) : kind === "wave" ? (
        <>
          {fingers.map((x, i) => (
            <path
              key={i}
              d={`M ${x - 3} -10 L ${x - 4 + Math.sin(time * 3 + i) * 1.2} ${-31 - [3, 10, 7, 1][i]} Q ${x} ${-39 - [3, 10, 7, 1][i]} ${x + 3} ${-32 - [3, 10, 7, 1][i]} L ${x + 4} -9 Z`}
            />
          ))}
          <path d="M -11 -11 Q -26 -25 -29 -18 Q -29 -12 -15 1 L 9 3 Q 21 -6 14 -17 Z" />
        </>
      ) : kind === "point" ? (
        <>
          <path d="M -12 -4 Q -18 -15 -8 -21 Q 3 -26 11 -16 L 16 -7 Q 19 3 8 7 L -6 6 Z" />
          <path
            d={`M 3 -18 Q 6 -29 ${7 + extension * 18} ${-23 - extension * 21} Q ${13 + extension * 18} ${-27 - extension * 21} ${13 + extension * 19} ${-18 - extension * 21} L 13 -10 Z`}
          />
          <path
            d="M -6 -13 Q 0 -20 5 -13 M -8 -5 Q -1 -12 7 -5"
            fill="none"
            strokeWidth={1.7}
          />
        </>
      ) : kind === "approve" ? (
        <>
          <path d="M -13 1 L -14 -14 Q -17 -25 -13 -37 Q -9 -44 -4 -38 L -3 -21 L 12 -21 Q 21 -20 20 -9 L 16 7 L -8 8 Z" />
          <path
            d="M 3 -16 H 17 M 2 -8 H 18 M 1 0 H 16"
            fill="none"
            strokeWidth={1.7}
          />
        </>
      ) : kind === "think" ? (
        <>
          <path d="M -11 4 Q -19 -9 -11 -17 L 4 -18 Q 16 -16 14 -5 L 7 6 Z" />
          <path d="M -7 -10 L -3 -30 Q -2 -39 5 -35 L 7 -19 L 2 -8" />
        </>
      ) : (
        <>
          <path d="M -13 -2 Q -20 -15 -10 -22 Q -4 -28 2 -24 Q 15 -26 18 -15 L 15 2 Q 4 11 -10 6 Z" />
          <path
            d="M -8 -15 Q 0 -19 8 -14 M -7 -7 Q 1 -11 11 -5"
            fill="none"
            strokeWidth={1.6}
          />
        </>
      )}
    </g>
  );
};

const Shoe: React.FC<{ x: number; y: number; flip?: boolean }> = ({
  x,
  y,
  flip = false,
}) => (
  <g
    transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}
    stroke={outline}
    strokeLinejoin="round"
  >
    <path
      d="M -16 -15 L 7 -16 Q 12 -9 27 -7 Q 34 -5 34 5 Q 34 15 22 16 L -24 16 Q -32 15 -30 3 L -26 -6 Z"
      fill="#eeeae4"
      strokeWidth={3.5}
    />
    <path
      d="M -28 7 Q 2 13 33 5 L 31 13 Q 4 21 -25 14 Z"
      fill="#fbf9f4"
      strokeWidth={2}
    />
    <path
      d="M -14 -7 L 3 -6 M -16 -2 L 5 0 M -17 3 L 6 5"
      fill="none"
      stroke="#b7b0a8"
      strokeWidth={2.1}
    />
  </g>
);

const Laptop: React.FC<{ time: number }> = ({ time }) => (
  <g stroke={outline} strokeLinejoin="round">
    <path
      d="M 151 414 L 358 414 L 381 455 Q 384 462 366 465 L 146 463 Q 131 461 134 454 Z"
      fill="#727b87"
      strokeWidth={3.4}
    />
    <path
      d="M 163 418 L 347 418 L 363 445 L 148 443 Z"
      fill="#282e37"
      strokeWidth={1.5}
    />
    {[0, 1, 2, 3].map((row) => (
      <g key={row}>
        {Array.from({ length: 12 }, (_, col) => (
          <rect
            key={col}
            x={164 + col * 15.2 - row * 2.3}
            y={421 + row * 6}
            width={11}
            height={3.3}
            rx={0.8}
            fill={
              (col + row) % 6 === Math.floor(time * 7) % 6
                ? "#8ab8ff"
                : "#77808c"
            }
            stroke="none"
          />
        ))}
      </g>
    ))}
    <path
      d="M 234 449 H 284 L 289 458 H 230 Z"
      fill="#a6adb7"
      stroke="#424a55"
      strokeWidth={1}
    />
    <path
      d="M 162 414 L 173 317 Q 174 311 183 311 H 346 Q 352 311 351 320 L 340 414 Z"
      fill="#343c48"
      strokeWidth={4}
    />
    <path
      d="M 180 322 H 340 L 329 400 H 171 Z"
      fill="#101d33"
      strokeWidth={1.5}
    />
    <circle cx={189} cy={334} r={2.5} fill="#0968ff" stroke="none" />
    {[0, 1, 2, 3, 4].map((i) => (
      <path
        key={i}
        d={`M 185 ${348 + i * 9} H ${185 + Math.min(128, Math.max(8, (time * 38 - i * 20) % 125))}`}
        stroke={i % 2 ? "#a7c5f6" : "#4d8bea"}
        strokeWidth={3}
        opacity={0.8}
      />
    ))}
    <rect
      x={192 + ((time * 38) % 120)}
      y={385}
      width={2.5}
      height={7}
      fill="white"
      opacity={Math.floor(time * 2) % 2 ? 0 : 1}
      stroke="none"
    />
  </g>
);

/** Two-bone arms, independent fingers, gaze, eyelids and expression. */
export const BuilderCharacter: React.FC<{
  pose: BuilderPose;
  time: number;
  x: number;
  y: number;
  size?: number;
  from?: number;
  rotate?: number;
  flip?: boolean;
}> = ({ pose, time, x, y, size = 360, from = 0, rotate = 0, flip = false }) => {
  const id = `jdev${useId().replace(/[^a-z0-9]/gi, "")}`;
  const m = characterMotion(pose, time - from);
  const arrive = ease(time, from, from + 0.45);
  const headY = m.seated ? 42 : 20;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: size,
        height: size,
        opacity: arrive,
        transformOrigin: "50% 94%",
        transform: `translateY(${mix(36, 0, arrive)}px) rotate(${rotate}deg) scaleX(${flip ? -1 : 1})`,
      }}
    >
      <svg
        viewBox="0 0 512 512"
        width={size}
        height={size}
        style={{ overflow: "visible" }}
      >
        <defs>
          <linearGradient id={`${id}cloth`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#31353c" />
            <stop offset="0.5" stopColor="#171a1f" />
            <stop offset="1" stopColor="#0f1115" />
          </linearGradient>
          <linearGradient id={`${id}skin`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#ffc080" />
            <stop offset="1" stopColor="#ed914e" />
          </linearGradient>
          <radialGradient id={`${id}iris`}>
            <stop stopColor="#171b20" />
            <stop offset="0.68" stopColor="#050708" />
            <stop offset="1" stopColor="#292b2c" />
          </radialGradient>
        </defs>
        <g transform={`translate(0 ${m.bob})`}>
          {m.seated ? (
            <g fill="#2b2e34" stroke={outline} strokeWidth={4}>
              <path d="M 219 390 Q 169 408 161 440 Q 155 454 185 466 L 272 474 L 288 451 L 220 428 L 256 420 Z" />
              <path d="M 290 391 Q 337 407 350 438 Q 357 455 321 466 L 240 479 L 224 452 L 292 430 L 257 419 Z" />
              <Shoe x={209} y={465} flip />
              <Shoe x={299} y={463} />
            </g>
          ) : (
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path
                d="M 233 367 Q 229 413 218 462 M 281 367 Q 280 414 289 461"
                stroke={outline}
                strokeWidth={32}
              />
              <path
                d="M 233 367 Q 229 413 218 462 M 281 367 Q 280 414 289 461"
                stroke="#2a2d33"
                strokeWidth={25}
              />
              <path
                d="M 237 386 L 235 420 M 277 386 L 278 421"
                stroke="#44464c"
                strokeWidth={2.2}
                opacity={0.5}
              />
              <Shoe x={219} y={473} flip />
              <Shoe x={291} y={472} />
            </g>
          )}
        </g>
        <g transform={`translate(0 ${m.bodyY})`}>
          <path
            d={`M 213 ${m.seated ? 276 : 257} Q 193 ${m.seated ? 291 : 276} 200 ${m.seated ? 330 : 311} L 206 ${m.seated ? 394 : 378} Q 253 ${m.seated ? 409 : 390} 304 ${m.seated ? 394 : 378} L 311 ${m.seated ? 330 : 308} Q 315 ${m.seated ? 289 : 272} 294 ${m.seated ? 276 : 258} Q 256 ${m.seated ? 264 : 244} 213 ${m.seated ? 276 : 257} Z`}
            fill={`url(#${id}cloth)`}
            stroke={outline}
            strokeWidth={4.5}
          />
          <path
            d={`M 232 ${m.seated ? 276 : 258} Q 255 ${m.seated ? 305 : 287} 279 ${m.seated ? 276 : 258}`}
            fill="none"
            stroke={outline}
            strokeWidth={5}
          />
          <path
            d={`M 211 ${m.seated ? 382 : 366} Q 258 ${m.seated ? 393 : 378} 301 ${m.seated ? 382 : 366}`}
            fill="none"
            stroke="#0a0b0e"
            strokeWidth={3}
          />
          <path
            d={`M 216 ${m.seated ? 318 : 307} l 7 24 M 293 ${m.seated ? 318 : 307} l -6 20`}
            fill="none"
            stroke="#41434a"
            strokeWidth={2}
            opacity={0.35}
          />
        </g>
        <Sleeve arm={m.left} gradient={`${id}cloth`} />
        <Sleeve arm={m.right} gradient={`${id}cloth`} />
        <g
          transform={`translate(256 ${headY + 250 + m.bodyY}) rotate(${m.headAngle}) translate(-256 ${-headY - 250})`}
        >
          <svg
            x={124}
            y={headY}
            width={264}
            height={264}
            viewBox="0 0 1280 1280"
            overflow="visible"
          >
            <g>
              <foreignObject width={1280} height={1280}>
                <Img
                  src={staticFile("characters/jdev-head-plate.png")}
                  style={{ width: 1280, height: 1280, display: "block" }}
                />
              </foreignObject>
            </g>
            {[444, 833].map((cx) => (
              <g key={cx}>
                <g
                  transform={`translate(${cx} 744) scale(1 ${m.blink})`}
                  opacity={Math.min(1, Math.max(0, (m.blink - 0.08) / 0.12))}
                >
                  <ellipse
                    rx={132}
                    ry={122}
                    fill="#fffefd"
                    stroke="#141313"
                    strokeWidth={9}
                  />
                  <ellipse
                    cx={m.gazeX * 28}
                    cy={m.gazeY * 20}
                    rx={85}
                    ry={100}
                    fill={`url(#${id}iris)`}
                    stroke="#090b0c"
                    strokeWidth={6}
                  />
                  <ellipse
                    cx={m.gazeX * 28 + 28}
                    cy={m.gazeY * 20 - 53}
                    rx={20}
                    ry={23}
                    fill="white"
                  />
                  <circle
                    cx={m.gazeX * 28 + 45}
                    cy={m.gazeY * 20 - 16}
                    r={8}
                    fill="white"
                  />
                </g>
                <path
                  d={`M ${cx - 116} 744 Q ${cx} 780 ${cx + 116} 744`}
                  fill="none"
                  stroke="#141313"
                  strokeWidth={10}
                  strokeLinecap="round"
                  opacity={
                    1 - Math.min(1, Math.max(0, (m.blink - 0.08) / 0.12))
                  }
                />
              </g>
            ))}
            {m.joy > 0.05 && (
              <g opacity={Math.min(1, m.joy * 2.5)}>
                <path
                  d={`M 512 914 Q 631 979 742 914 Q 738 ${942 + m.joy * 90} 635 ${947 + m.joy * 80} Q 541 ${950 + m.joy * 70} 512 914 Z`}
                  fill="#39211e"
                  stroke="#151010"
                  strokeWidth={8}
                  strokeLinejoin="round"
                />
                <path
                  d="M 523 922 Q 632 960 732 922 L 722 944 Q 632 976 535 944 Z"
                  fill="#fffaf1"
                />
                <ellipse
                  cx={639}
                  cy={966 + m.joy * 43}
                  rx={40 + m.joy * 15}
                  ry={9 + m.joy * 10}
                  fill="#e87783"
                />
              </g>
            )}
          </svg>
        </g>
        {m.seated && <Laptop time={time} />}
        <Hand
          at={m.left.wrist}
          kind={m.leftHand}
          angle={m.leftAngle}
          time={time}
          skin={`${id}skin`}
        />
        <Hand
          at={m.right.wrist}
          kind={m.rightHand}
          angle={m.rightAngle}
          time={time}
          skin={`${id}skin`}
          extension={m.finger}
          right
        />
      </svg>
    </div>
  );
};
