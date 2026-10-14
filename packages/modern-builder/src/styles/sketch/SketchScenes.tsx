import React from "react";
import { AbsoluteFill } from "remotion";
import {
  AnimatedTitle,
  Caption,
  Tag,
  RoughBox,
  WritePath,
  Footer,
  useSeconds,
  ink,
  paper,
  orange,
  sans,
  mono,
} from "../shared";
import { ease, mix, progress, smooth } from "../../motion";
import { BuilderCharacter } from "../BuilderCharacter";

export const SketchBase: React.FC<{
  children: React.ReactNode;
  orangePage?: boolean;
  footer?: boolean;
}> = ({ children, orangePage = false, footer = true }) => (
  <AbsoluteFill
    style={{
      background: orangePage ? orange : paper,
      color: ink,
      overflow: "hidden",
      fontFamily: sans,
    }}
  >
    <div
      style={{
        position: "absolute",
        top: 89,
        left: 90,
        fontFamily: mono,
        fontSize: 23,
        letterSpacing: 2,
        display: "flex",
        alignItems: "center",
        gap: 13,
      }}
    >
      <span
        style={{
          width: 11,
          height: 11,
          borderRadius: "50%",
          background: orangePage ? ink : orange,
        }}
      />
      MODERN BUILDER
    </div>
    {children}
    {footer && <Footer />}
  </AbsoluteFill>
);

const Baseline: React.FC<{ time: number; y?: number }> = ({
  time,
  y = 1420,
}) => (
  <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
    <WritePath
      d={`M -10 ${y + 1} Q 240 ${y - 3} 535 ${y + 2} T 1090 ${y - 1}`}
      time={time}
      from={0.1}
      width={3.5}
    />
  </svg>
);

export const SketchOpening = () => {
  const t = useSeconds();
  const first = 1 - progress(t, 1.1, 1.5);
  const titleTime = t - 1.15;
  const rise = ease(t, 0.35, 1.1);
  return (
    <SketchBase>
      <div
        style={{
          position: "absolute",
          top: 570,
          left: 90,
          width: 900,
          textAlign: "center",
          fontFamily: mono,
          fontSize: 37,
          letterSpacing: 2,
          opacity: first * ease(t, 0.15, 0.5),
        }}
      >
        you have an idea.
      </div>
      <div style={{ opacity: ease(t, 1.1, 1.5) }}>
        <Tag text="01 / MAKE IT REAL" time={titleTime} top={224} />
        <AnimatedTitle
          lines={["Build", "something", "real."]}
          time={titleTime}
          top={310}
          size={154}
        />
        <svg
          width="1080"
          height="1920"
          style={{ position: "absolute", inset: 0 }}
        >
          <WritePath
            d="M 90 806 Q 313 793 620 803 Q 465 816 96 812"
            time={t}
            from={2.25}
            duration={0.5}
            color={orange}
            width={10}
          />
        </svg>
        <Caption time={t} from={2.75} top={930} width={550} textAlign="left">
          A first version gives you
          <br />
          something to learn from.
        </Caption>
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1080,
          height: 1330,
          overflow: "hidden",
        }}
      >
        <BuilderCharacter
          time={t}
          pose="point"
          x={mix(345, 640, smooth(t, 1.35, 2.4))}
          y={mix(1370, 948, rise)}
          size={385}
          rotate={Math.sin(t * 2) * 1.2}
        />
      </div>
      <Baseline time={t} y={1322} />
      <div
        style={{
          position: "absolute",
          left: 180,
          top: 1430,
          width: 720,
          fontFamily: mono,
          fontSize: 26,
          textAlign: "center",
          opacity: ease(t, 3.2, 3.6),
        }}
      >
        an idea → a rough build → a useful lesson
      </div>
    </SketchBase>
  );
};

const BrowserSketch: React.FC<{
  time: number;
  compact?: boolean;
  checking?: boolean;
  x?: number;
  y?: number;
}> = ({ time: t, compact = false, checking = false, x = 140, y = 775 }) => {
  const w = compact ? 480 : 800;
  const h = compact ? 510 : 530;
  const action = ease(t, 3.2, 3.55);
  return (
    <svg
      width="1080"
      height="1920"
      style={{ position: "absolute", inset: 0, overflow: "visible" }}
    >
      <g
        style={{
          transformOrigin: `${x + w / 2}px ${y + h / 2}px`,
          transform: `translateY(${mix(65, 0, ease(t, 0.15, 0.95))}px) rotate(${compact ? -3 : mix(-2, 0.6, ease(t, 0.2, 1))}deg)`,
          opacity: ease(t, 0.05, 0.55),
        }}
      >
        <path
          d={`M ${x + 12} ${y + 15} H ${x + w + 13} V ${y + h + 12} H ${x + 12} Z`}
          fill={ink}
          opacity=".11"
        />
        <RoughBox x={x} y={y} w={w} h={h} time={t} />
        <WritePath
          d={`M ${x} ${y + 59} L ${x + w} ${y + 56}`}
          time={t}
          from={0.2}
          width={2.5}
        />
        {[0, 1, 2].map((i) => (
          <circle
            key={i}
            cx={x + 25 + i * 23}
            cy={y + 29}
            r="5"
            fill={i === 0 ? orange : ink}
            opacity={ease(t, 0.25 + i * 0.09, 0.6 + i * 0.09)}
          />
        ))}
        <text
          x={x + w / 2}
          y={y + 36}
          textAnchor="middle"
          fill="#696560"
          style={{ fontFamily: mono, fontSize: 18 }}
        >
          one-useful-thing / first draft
        </text>
        <g opacity={ease(t, 0.9, 1.4)}>
          <text
            x={x + 40}
            y={y + 128}
            fill={ink}
            style={{
              fontFamily: sans,
              fontSize: compact ? 35 : 48,
              fontWeight: 750,
              letterSpacing: -1,
            }}
          >
            Save one useful idea.
          </text>
          <text
            x={x + 40}
            y={y + 170}
            fill="#7e7771"
            style={{ fontFamily: sans, fontSize: 23 }}
          >
            Make the first step easy to try.
          </text>
        </g>
        <RoughBox
          x={x + 40}
          y={y + 207}
          w={w - 80}
          h={90}
          color="#a7a19a"
          time={t}
          from={1.35}
        />
        <text
          x={x + 65}
          y={y + 261}
          fill={ink}
          style={{ fontFamily: mono, fontSize: 26 }}
          opacity={ease(t, 1.7, 2.25)}
        >
          one place for my ideas
        </text>
        <g
          style={{
            transformOrigin: `${x + 150}px ${y + 365}px`,
            scale: 1 + Math.sin(action * Math.PI) * 0.045,
          }}
        >
          <RoughBox
            x={x + 40}
            y={y + 329}
            w={compact ? 185 : 230}
            h={72}
            fill={orange}
            time={t}
            from={2.1}
          />
          <text
            x={x + 40 + (compact ? 92 : 115)}
            y={y + 375}
            fill={ink}
            textAnchor="middle"
            style={{ fontFamily: sans, fontSize: 30, fontWeight: 700 }}
            opacity={ease(t, 2.2, 2.6)}
          >
            Try it ↗
          </text>
        </g>
        <g opacity={action}>
          <circle cx={x + 48} cy={y + 456} r="11" fill={orange} />
          <text
            x={x + 72}
            y={y + 465}
            fill={ink}
            style={{ fontFamily: sans, fontSize: 25, fontWeight: 550 }}
          >
            Idea saved. Now use it.
          </text>
        </g>
        {checking && (
          <g opacity={ease(t, 3.5, 3.9)}>
            <path
              d={`M ${x + w - 100} ${y + 441} l 19 20 l 43 -55`}
              fill="none"
              stroke={orange}
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
      </g>
    </svg>
  );
};

export const SketchPrototype = () => {
  const t = useSeconds();
  return (
    <SketchBase>
      <Tag text="02 / START SMALL" time={t} />
      <AnimatedTitle lines={["Make a", "first version."]} time={t} size={125} />
      <svg
        width="1080"
        height="1920"
        style={{ position: "absolute", inset: 0 }}
      >
        <WritePath
          d="M 94 539 Q 328 553 872 538"
          time={t}
          from={0.7}
          color={orange}
          width={8}
        />
      </svg>
      <BrowserSketch time={t} />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1080,
          height: 1420,
          overflow: "hidden",
        }}
      >
        <BuilderCharacter
          time={t}
          pose="laptop"
          x={-58}
          y={1060}
          size={360}
        />
      </div>
      <Baseline time={t} />
      <Caption time={t} from={1} top={1500}>
        Get something you can actually try.
      </Caption>
    </SketchBase>
  );
};

export const SketchLearning = () => {
  const t = useSeconds();
  const fix = ease(t, 3.1, 4.5);
  const fly = ease(t, 5.1, 6.4);
  return (
    <SketchBase>
      <Tag text="03 / LEARN BY USING IT" time={t} />
      <AnimatedTitle
        lines={["Use it.", "Learn from it."]}
        time={t}
        size={126}
      />
      <svg
        width="1080"
        height="1920"
        style={{ position: "absolute", inset: 0 }}
      >
        <g
          style={{
            transform: `translateY(${mix(50, 0, ease(t, 0.2, 1))}px)`,
            opacity: ease(t, 0.3, 0.9),
          }}
        >
          <RoughBox x={120} y={820} w={340} h={415} time={t} from={0.3} />
          <text
            x="165"
            y="878"
            fill={ink}
            style={{ fontFamily: mono, fontSize: 24 }}
          >
            FIRST DRAFT
          </text>
          <WritePath d="M 120 904 H 460" time={t} from={0.5} width={2} />
          <RoughBox
            x={157}
            y={955}
            w={260}
            h={85}
            time={t}
            from={0.8}
            color="#aca49b"
          />
          <WritePath
            d="M 180 988 H 375 M 180 1010 H 316"
            time={t}
            from={1.2}
            color="#a29b92"
            width={3}
          />
          <RoughBox
            x={157}
            y={1095}
            w={180}
            h={70}
            time={t}
            from={1.4}
            fill={orange}
          />
          <text
            x="247"
            y="1140"
            textAnchor="middle"
            fill={ink}
            style={{ fontFamily: sans, fontWeight: 700, fontSize: 25 }}
            opacity={ease(t, 1.5, 1.9)}
          >
            TRY IT
          </text>
          <circle
            cx="416"
            cy="1162"
            r="36"
            fill={orange}
            opacity={ease(t, 2, 2.3) * (1 - fix)}
          />
          <text
            x="416"
            y="1176"
            textAnchor="middle"
            fill={paper}
            style={{ fontFamily: sans, fontSize: 45, fontWeight: 800 }}
            opacity={ease(t, 2, 2.3) * (1 - fix)}
          >
            ?
          </text>
        </g>
        <WritePath
          d="M 473 1032 C 530 1032 530 1030 593 1030 M 576 1010 L 596 1030 L 576 1050"
          time={t}
          from={2}
          color={orange}
          width={5}
        />
        <g opacity={ease(t, 2.5, 3.2)}>
          <RoughBox x={624} y={765} w={328} h={515} time={t} from={2.5} />
          <text
            x="667"
            y="826"
            fill={ink}
            style={{ fontFamily: mono, fontSize: 24 }}
          >
            BETTER DRAFT
          </text>
          <WritePath d="M 624 850 H 952" time={t} from={2.7} width={2} />
          {[0, 1, 2].map((i) => (
            <g key={i} opacity={ease(t, 3 + i * 0.22, 3.5 + i * 0.22)}>
              <RoughBox
                x={657}
                y={900 + i * 105}
                w={260}
                h={78}
                time={t}
                from={3 + i * 0.22}
              />
              <circle
                cx="687"
                cy={939 + i * 105}
                r="12"
                fill={i === 0 ? orange : "#e9e4dc"}
              />
              <WritePath
                d={`M 718 ${929 + i * 105} H 883 M 718 ${950 + i * 105} H 824`}
                time={t}
                from={3.15 + i * 0.22}
                color="#78716a"
                width={3}
              />
            </g>
          ))}
          <WritePath
            d="M 690 1200 L 708 1218 L 751 1175"
            time={t}
            from={4.3}
            color={orange}
            width={6}
          />
          <text
            x="771"
            y="1210"
            fill={ink}
            style={{ fontFamily: sans, fontSize: 24, fontWeight: 600 }}
            opacity={ease(t, 4.4, 4.8)}
          >
            works better
          </text>
        </g>
        <WritePath
          d="M 780 1325 C 830 1390 226 1391 263 1260 M 249 1287 L 262 1254 L 285 1277"
          time={t}
          from={4.6}
          duration={1}
          width={3}
          color="#777068"
        />
        <g
          style={{
            transform: `translate(${fly * 250}px,${-Math.sin(fly * Math.PI) * 90}px) rotate(${fly * 16}deg)`,
            transformOrigin: "544px 720px",
          }}
          opacity={ease(t, 5, 5.25) * (1 - progress(t, 6.5, 7))}
        >
          <path
            d="M 481 714 L 592 683 L 552 760 L 539 728 Z M 539 728 L 592 683"
            fill={paper}
            stroke={orange}
            strokeWidth="3"
          />
        </g>
      </svg>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1080,
          height: 1420,
          overflow: "hidden",
        }}
      >
        <BuilderCharacter
          time={t}
          pose={t > 4 ? "approve" : "think"}
          x={392}
          y={1120}
          size={300}
        />
      </div>
      <Baseline time={t} />
      <Caption time={t} from={2.6} top={1500}>
        See what breaks.
        <br />
        Make the next version better.
      </Caption>
    </SketchBase>
  );
};

export const SketchReview = () => {
  const t = useSeconds();
  const finish = ease(t, 3.3, 4.3);
  return (
    <SketchBase>
      <Tag text="04 / KEEP YOUR JUDGMENT" time={t} />
      <AnimatedTitle lines={["Review what", "matters."]} time={t} size={126} />
      <svg
        width="1080"
        height="1920"
        style={{ position: "absolute", inset: 0 }}
      >
        <WritePath
          d="M 145 980 C 280 960 305 963 385 970 M 695 970 C 801 970 829 968 925 980"
          time={t}
          from={1.1}
          duration={1.1}
          width={3}
        />
        <g opacity={ease(t, 0.5, 1)}>
          <RoughBox x={90} y={910} w={220} h={160} time={t} from={0.5} />
          <text
            x="200"
            y="978"
            textAnchor="middle"
            fill={ink}
            style={{ fontFamily: mono, fontSize: 25 }}
          >
            AI DRAFT
          </text>
          <WritePath
            d="M 129 1010 H 270 M 129 1030 H 228"
            time={t}
            from={0.8}
            color="#8f8983"
          />
        </g>
        <g
          style={{
            transformOrigin: "540px 984px",
            scale: mix(0.7, 1, ease(t, 1, 1.7)),
          }}
          opacity={ease(t, 1, 1.5)}
        >
          <circle
            cx="540"
            cy="984"
            r="128"
            fill={orange}
            stroke={ink}
            strokeWidth="4"
          />
          <path
            d="M 504 962 Q 540 920 576 962 M 489 988 Q 540 1018 591 988"
            fill="none"
            stroke={ink}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <text
            x="540"
            y="1148"
            textAnchor="middle"
            fill={ink}
            style={{ fontFamily: mono, fontSize: 28 }}
          >
            YOUR REVIEW
          </text>
          <g opacity={ease(t, 2.1, 2.6)}>
            <circle cx="516" cy="968" r="5" fill={ink} />
            <circle cx="565" cy="968" r="5" fill={ink} />
          </g>
        </g>
        <g opacity={ease(t, 2, 2.6)}>
          <RoughBox x={795} y={910} w={194} h={160} time={t} from={2} />
          <WritePath
            d="M 832 986 L 862 1019 L 950 942"
            time={t}
            from={3.3}
            color={orange}
            width={7}
          />
          <text
            x="893"
            y="1137"
            textAnchor="middle"
            fill={ink}
            style={{ fontFamily: mono, fontSize: 27 }}
          >
            SHIP
          </text>
        </g>
        {["Does it help?", "Do you understand it?", "What could go wrong?"].map(
          (question, i) => (
            <g
              key={question}
              opacity={ease(t, 1.8 + i * 0.36, 2.15 + i * 0.36)}
            >
              <text
                x="540"
                y={700 + i * 47}
                textAnchor="middle"
                fill={ink}
                style={{ fontFamily: mono, fontSize: 27 }}
              >
                {question}
              </text>
            </g>
          ),
        )}
        <g
          opacity={finish}
          style={{
            transform: `translate(${mix(0, 300, progress(t, 4.25, 6))}px,${-Math.sin(progress(t, 4.25, 6) * Math.PI) * 120}px)`,
            transformOrigin: "754px 1270px",
            rotate: `${mix(0, -10, finish)}deg`,
          }}
        >
          <path
            d="M 694 1270 L 808 1232 L 772 1320 L 751 1280 Z M 751 1280 L 808 1232"
            fill={paper}
            stroke={orange}
            strokeWidth="4"
          />
        </g>
      </svg>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1080,
          height: 1420,
          overflow: "hidden",
        }}
      >
        <BuilderCharacter
          time={t}
          pose={t > 4 ? "approve" : "think"}
          x={70}
          y={1080}
          size={340}
        />
      </div>
      <Baseline time={t} />
      <Caption time={t} from={2.6} top={1500}>
        Check the result.
        <br />
        Then ship what works.
      </Caption>
    </SketchBase>
  );
};

export const SketchClosing = () => {
  const t = useSeconds();
  const reveal = ease(t, 0, 0.7);
  return (
    <SketchBase footer={false}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1080,
          height: 1920,
          background: orange,
          clipPath: `circle(${reveal * 2250}px at 950px 1370px)`,
        }}
      />
      <div style={{ position: "absolute", inset: 0, opacity: ease(t, 0.5, 1) }}>
        <Tag text="FIELD NOTES FOR BUILDERS" time={t - 0.4} color="white" />
        <AnimatedTitle
          lines={["Modern", "Builder."]}
          time={t - 0.5}
          size={151}
          top={325}
          color="white"
        />
        <div
          style={{
            position: "absolute",
            left: 95,
            top: 735,
            color: "white",
            width: 890,
            fontSize: 44,
            lineHeight: 1.42,
            fontWeight: 500,
            letterSpacing: -1.4,
            opacity: ease(t, 1.1, 1.6),
          }}
        >
          AI, software, business.
          <br />
          And the decisions behind them.
        </div>
        <div
          style={{
            position: "absolute",
            left: 95,
            top: 963,
            display: "inline-flex",
            gap: 22,
            alignItems: "center",
            padding: "23px 32px",
            background: ink,
            color: paper,
            borderRadius: 55,
            fontFamily: sans,
            fontSize: 33,
            fontWeight: 650,
            opacity: ease(t, 1.5, 2),
          }}
        >
          Read on Substack <span>↗</span>
        </div>
        <BuilderCharacter
          time={t}
          pose="celebrate"
          x={mix(660, 340, ease(t, 0.4, 1.3))}
          y={1080}
          size={380}
          rotate={Math.sin(t * 1.5) * 1.5}
        />
        <svg
          width="1080"
          height="1920"
          style={{ position: "absolute", inset: 0 }}
        >
          <WritePath
            d="M -10 1450 Q 500 1441 1090 1451"
            time={t}
            from={0.8}
            width={4}
            color="white"
          />
        </svg>
        <div
          style={{
            position: "absolute",
            top: 1510,
            color: "white",
            left: 90,
            width: 900,
            textAlign: "center",
            fontFamily: mono,
            fontSize: 30,
            opacity: ease(t, 2.1, 2.6),
          }}
        >
          Build it. Try it. Keep learning.
        </div>
        <div
          style={{
            position: "absolute",
            top: 1680,
            left: 90,
            width: 900,
            textAlign: "center",
            fontFamily: mono,
            fontSize: 29,
            color: "white",
          }}
        >
          alialf.substack.com
        </div>
      </div>
    </SketchBase>
  );
};
