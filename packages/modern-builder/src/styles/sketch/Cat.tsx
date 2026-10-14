import React from "react";
import { ink, orange } from "../shared";

// Original vector mascot. Eye direction, blink, expression, and paw are articulated.
export const Cat: React.FC<{
  time: number;
  x?: number;
  y?: number;
  size?: number;
  look?: number;
  happy?: boolean;
  paw?: { x: number; y: number };
  rotate?: number;
}> = ({
  time,
  x = 90,
  y = 1150,
  size = 230,
  look = 0,
  happy = false,
  paw,
  rotate = 0,
}) => {
  const blink = Math.sin(time * 2.3) > 0.991;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 240 240"
      style={{
        position: "absolute",
        left: x,
        top: y,
        overflow: "visible",
        rotate: `${rotate}deg`,
      }}
    >
      {paw && (
        <g>
          <path
            d={`M 171 165 Q 205 144 ${paw.x} ${paw.y}`}
            fill="none"
            stroke={ink}
            strokeWidth="22"
            strokeLinecap="round"
          />
          <ellipse
            cx={paw.x}
            cy={paw.y}
            rx="14"
            ry="11"
            fill="#fffdf9"
            stroke={ink}
            strokeWidth="3"
          />
        </g>
      )}
      <path
        d="M 32 89 Q 16 36 29 29 Q 48 24 79 48 Q 113 33 154 46 Q 193 14 207 29 Q 218 38 202 90 Q 228 127 218 166 Q 208 209 125 214 Q 46 208 28 176 Q 6 137 32 89 Z"
        fill="#292a29"
        stroke={ink}
        strokeWidth="4"
      />
      <path
        d="M 36 40 Q 33 68 42 81 L 67 54 Z M 195 41 L 167 57 L 195 79 Q 204 51 195 41 Z"
        fill="#e8a3a5"
        stroke={ink}
        strokeWidth="2"
      />
      <path
        d="M 119 55 Q 110 94 72 114 Q 38 132 38 163 Q 37 193 86 205 Q 111 212 128 210 Q 189 212 203 178 Q 213 145 173 123 Q 141 103 119 55 Z"
        fill="#fffdf9"
      />
      <path
        d="M 51 97 L 35 85 M 202 91 L 212 80 M 108 40 L 118 29 M 118 39 L 130 28 M 62 51 L 52 36"
        fill="none"
        stroke={ink}
        strokeWidth="3"
        strokeLinecap="round"
      />
      {happy ? (
        <>
          <path
            d="M 65 129 Q 77 114 90 130 M 154 130 Q 166 113 179 128"
            fill="none"
            stroke={ink}
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <ellipse cx="76" cy="128" rx="15" ry={blink ? 2 : 23} fill={ink} />
          <ellipse cx="166" cy="128" rx="15" ry={blink ? 2 : 23} fill={ink} />
          {!blink && (
            <>
              <ellipse cx={73 + look * 4} cy="120" rx="5" ry="8" fill="white" />
              <ellipse
                cx={163 + look * 4}
                cy="120"
                rx="5"
                ry="8"
                fill="white"
              />
            </>
          )}
        </>
      )}
      <ellipse cx="57" cy="157" rx="13" ry="7" fill="#f0bcba" opacity=".7" />
      <ellipse cx="185" cy="157" rx="13" ry="7" fill="#f0bcba" opacity=".7" />
      <path
        d="M 111 151 Q 120 147 129 152 L 120 160 Z"
        fill="#cd888e"
        stroke={ink}
        strokeWidth="2"
      />
      <path
        d="M 120 160 Q 119 174 108 171 M 120 160 Q 124 176 136 170"
        fill="none"
        stroke={ink}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M 42 151 L 8 144 M 43 163 L 3 168 M 200 147 L 230 138 M 203 162 L 236 165"
        fill="none"
        stroke={ink}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <ellipse
        cx="74"
        cy="204"
        rx="17"
        ry="11"
        fill="#fffdf9"
        stroke={ink}
        strokeWidth="2.5"
      />
      <ellipse
        cx="171"
        cy="204"
        rx="17"
        ry="11"
        fill="#fffdf9"
        stroke={ink}
        strokeWidth="2.5"
      />
      {happy && (
        <g fill={orange}>
          <path
            d="M 104 12 L 109 26 L 124 31 L 109 36 L 104 51 L 99 36 L 85 31 L 99 26 Z"
            transform="translate(0,-33) scale(.8)"
          />
          <path
            d="M 180 12 L 185 22 L 197 27 L 185 32 L 180 44 L 175 32 L 165 27 L 175 22 Z"
            transform="translate(12,-38) scale(.7)"
          />
        </g>
      )}
    </svg>
  );
};
