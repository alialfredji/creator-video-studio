import React from 'react';
import { Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Panel, PANEL, Ring, clamp } from '../Panel';
import { LightSweep, shake } from '../mk/common';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { logoGradient, ms } from '../../../theme';
import { WINNERS, hitDna, nextIdea } from './data';

/**
 * "and what to make next." (split, ~53 frames, then the App Store scene).
 *
 * The payoff of worked / audience / next: the idea arrives. His three hits from
 * the strand the idea was built on rush into one point of light, the light
 * opens into a card, and the card is his next post, already set, drawn the way
 * his own text-card posts look on Instagram (black, white bold type, two
 * sentences). The text never animates: it is revealed whole by the card opening,
 * then the camera does the moving. "Post this next" sits over it; a check stamp
 * ("Safe to post") lands on "next".
 *
 * Truth:
 * - The hook is verbatim `nextIdea.hook` (data/memory.ts), the format is its
 *   `format` ("text card"); line breaks are computed, not retyped.
 * - The three posts are `hitDna.strands[0].evidence` (his real Instagram images):
 *   per data/memory.ts the idea is a new post in that strand, so "these became
 *   the idea" is true; the converging light itself is illustration.
 * - "Safe to post" is check_if_idea_already_posted's recommendation for this idea
 *   (duplicateRiskScore 37, "safe_to_post"). The score is not shown.
 * - "Post this next" is the launch film's label for this same idea (S12cDraft,
 *   ConnectVoiced). The card is a mock-up of the post (not yet published); his
 *   name signature from his real cards is left off.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670

/* ------------------------------------------------------------------ layout */

const CARD = { left: 14, top: 80, width: 912, height: 520, radius: 28, padX: 50 };
const CX = CARD.left + CARD.width / 2;
const CY = CARD.top + CARD.height / 2;
/** Type of the hook: lines that carry the point at 9:16 are 68 px or more (formats.md). */
const HOOK_SIZE = 75;

/** The hook as two sentences, each broken into two balanced lines (the longer one below). */
const balance = (s: string): [string, string] => {
  const words = s.split(' ');
  let best: [string, string] = [s, ''];
  let score = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    // Minimise the longest line; on a tie prefer the longer line second (a pyramid reads better).
    const sc = Math.max(a.length, b.length) * 10 + (a.length > b.length ? 1 : 0);
    if (sc < score) { score = sc; best = [a, b]; }
  }
  return best;
};
const SENTENCES = (nextIdea.hook.match(/[^.!?]+[.!?]+/g) ?? [nextIdea.hook]).map((s) => s.trim());
const PARAGRAPHS = SENTENCES.map(balance);

/** The strand the idea was built from: his three hits in it. */
const SOURCES_POSTS = WINNERS.filter((w) => w.strand === hitDna.strands[0].name).slice(0, 3);
/** Where each hit starts (panel px, centre), its tilt; all three rush to the card's centre. */
const POST = { w: 196, h: 261 };
const POST_FROM: Array<{ x: number; y: number; r: number }> = [
  { x: 150, y: 340, r: -10 },
  { x: 470, y: 175, r: 4 },
  { x: 795, y: 355, r: 11 },
];

/* ------------------------------------------------------------------ timing */

/** Everything converges on this frame (speed-ramped: ease-in, fastest at the end). */
const CONVERGE = 9;
/** The light line: grows out of the point to the card's width. */
const LINE: [number, number] = [7, 11];
/** The card opening from that line (top and bottom edges part). */
const OPEN: [number, number] = [9, 16];

const easeIn = Easing.in(Easing.cubic);

/* ------------------------------------------------------------------ sparks */

type Spark = { a: number; r: number; d: number; size: number; color: string };
const SPARK_COLORS = [ms.logo.a, ms.logo.b, ms.logo.c, '#ffffff', ms.logo.a];
const SPARKS: Spark[] = Array.from({ length: 26 }, (_, i) => ({
  a: random(`next-a-${i}`) * Math.PI * 2,
  r: 0.62 + random(`next-r-${i}`) * 0.38,
  d: random(`next-d-${i}`) * 3,
  size: 5 + random(`next-s-${i}`) * 8,
  color: SPARK_COLORS[i % SPARK_COLORS.length],
}));
/** The ellipse the sparks start on, inside the panel. */
const RX = 430;
const RY = 300;

const sparkAt = (s: Spark, f: number) => {
  const p = interpolate(f, [s.d, CONVERGE], [0, 1], { ...clamp, easing: easeIn });
  const k = 1 - p;
  return { x: CX + Math.cos(s.a) * RX * s.r * k, y: CY + Math.sin(s.a) * RY * s.r * k, p };
};

const Sparks: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame > CONVERGE + 1) return null;
  return (
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
      <defs>
        <radialGradient id="next-spark-glow">
          <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.45" stopColor={ms.logo.a} stopOpacity="0.8" />
          <stop offset="1" stopColor={ms.logo.c} stopOpacity="0" />
        </radialGradient>
      </defs>
      {SPARKS.map((s, i) => {
        const now = sparkAt(s, frame);
        const was = sparkAt(s, frame - 2.5);
        const o = interpolate(frame, [s.d, s.d + 2], [0, 1], clamp) * interpolate(now.p, [0.92, 1], [1, 0], clamp);
        if (o <= 0) return null;
        return (
          <g key={i} opacity={o}>
            {/* the trail: where it was 2.5 frames ago, so it lengthens as it speeds up */}
            <line x1={was.x} y1={was.y} x2={now.x} y2={now.y} stroke={s.color} strokeWidth={s.size * 0.55} strokeLinecap="round" opacity={0.55} />
            <circle cx={now.x} cy={now.y} r={s.size * 1.6} fill="url(#next-spark-glow)" opacity={0.6} />
            <circle cx={now.x} cy={now.y} r={s.size / 2} fill={s.color} />
          </g>
        );
      })}
    </svg>
  );
};

/* ------------------------------------------------------------------ the hits */

const Hits: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame > CONVERGE) return null;
  const p = interpolate(frame, [0, CONVERGE], [0, 1], { ...clamp, easing: easeIn });
  const prev = interpolate(frame - 2.5, [0, CONVERGE], [0, 1], { ...clamp, easing: easeIn });
  return (
    <>
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        {POST_FROM.map((s, i) => {
          const x = s.x + (CX - s.x) * p, y = s.y + (CY - s.y) * p;
          const px = s.x + (CX - s.x) * prev, py = s.y + (CY - s.y) * prev;
          return (
            <line key={i} x1={px} y1={py} x2={x} y2={y} stroke="#ffffff" strokeWidth={interpolate(p, [0, 1], [70, 16])} strokeLinecap="round" opacity={interpolate(p, [0, 0.3, 1], [0, 0.55, 0.9], clamp)} />
          );
        })}
      </svg>
      {SOURCES_POSTS.map((post, i) => {
        const s = POST_FROM[i];
        const x = s.x + (CX - s.x) * p, y = s.y + (CY - s.y) * p;
        const scale = 1 - 0.86 * p;
        return (
          <div
            key={post.key}
            style={{
              position: 'absolute',
              left: x - POST.w / 2,
              top: y - POST.h / 2,
              width: POST.w,
              height: POST.h,
              transform: `rotate(${s.r * (1 - p)}deg) scale(${scale})`,
              opacity: interpolate(p, [0.7, 1], [1, 0], clamp),
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 18,
                overflow: 'hidden',
                background: ms.white,
                boxShadow: `0 18px 40px rgba(29,29,31,0.16), 0 0 ${40 * p}px rgba(86,204,242,${0.9 * p})`,
                filter: `brightness(${1 + p * 2.2}) blur(${p * 5}px)`,
              }}
            >
              <Img src={staticFile(post.media)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
          </div>
        );
      })}
    </>
  );
};

/* ------------------------------------------------------------------ the card */

const Check: React.FC<{ size: number; draw: number }> = ({ size, draw }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ display: 'block' }}>
    <path d="M6 12.5l4 4 8-9" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
  </svg>
);

const IdeaCard: React.FC<{ frame: number }> = ({ frame }) => {
  const line = interpolate(frame, LINE, [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const open = interpolate(frame, OPEN, [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const edge = interpolate(frame, [OPEN[0], OPEN[1] - 1, OPEN[1] + 6], [1, 1, 0], clamp);
  if (frame < LINE[0]) return null;
  // The opening: the card's top and bottom edges part from its centre line, revealing the type whole.
  const inset = (1 - open) * 50;
  const halfOpen = (CARD.height / 2) * open;
  return (
    <>
      {/* shadow under the card, grows as it opens */}
      <div
        style={{
          position: 'absolute',
          left: CARD.left,
          top: CY - halfOpen,
          width: CARD.width,
          height: Math.max(2, halfOpen * 2),
          borderRadius: CARD.radius,
          boxShadow: `0 40px 90px rgba(0,0,0,${0.26 * open}), 0 8px 22px rgba(0,0,0,${0.12 * open})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: CARD.left,
          top: CARD.top,
          width: CARD.width,
          height: CARD.height,
          borderRadius: CARD.radius,
          overflow: 'hidden',
          background: '#000000',
          clipPath: `inset(${inset}% 0% ${inset}% 0% round ${CARD.radius}px)`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: CARD.padX,
            right: CARD.padX,
            top: 62,
            color: ms.white,
            fontSize: HOOK_SIZE,
            fontWeight: 700,
            letterSpacing: '-0.035em',
            lineHeight: 1.08,
          }}
        >
          {PARAGRAPHS.map((lines, i) => (
            <div key={i} style={{ marginTop: i === 0 ? 0 : HOOK_SIZE * 0.5 }}>
              {lines.filter(Boolean).map((l, k) => (
                <div key={k} style={{ whiteSpace: 'nowrap' }}>{l}</div>
              ))}
            </div>
          ))}
        </div>
        {/* a white sweep as it lands, like light catching a fresh print */}
        <LightSweep p={interpolate(frame, [OPEN[1] - 2, OPEN[1] + 16], [0, 1], clamp)} color="255,255,255" opacity={0.16} width={0.35} />
      </div>
      {/* the light line it opens from, then the two parting edges */}
      {open < 1 || edge > 0
        ? [-1, 1].map((side) => (
            <div
              key={side}
              style={{
                position: 'absolute',
                left: CX - (CARD.width / 2) * line,
                width: CARD.width * line,
                top: CY + side * halfOpen - 2,
                height: 4,
                borderRadius: 4,
                background: '#ffffff',
                boxShadow: `0 0 18px 4px rgba(86,204,242,0.85), 0 0 46px 10px rgba(61,155,249,0.45)`,
                opacity: open < 1 ? 1 : edge,
              }}
            />
          ))
        : null}
    </>
  );
};

/** The bloom where everything meets (kept inside the panel). */
const Burst: React.FC<{ frame: number }> = ({ frame }) => {
  const o = interpolate(frame, [CONVERGE - 3, CONVERGE + 1, CONVERGE + 12], [0, 1, 0], clamp);
  if (o <= 0) return null;
  const r = interpolate(frame, [CONVERGE - 3, CONVERGE + 12], [60, 300], clamp);
  return (
    <>
      <div style={{ position: 'absolute', left: CX - r * 1.5, top: CY - r, width: r * 3, height: r * 2, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(255,255,255,${0.95 * o}) 0%, rgba(86,204,242,${0.55 * o}) 35%, rgba(37,110,255,0) 100%)` }} />
      <div style={{ position: 'absolute', left: CX - 14, top: CY - 14, width: 28, height: 28, borderRadius: '50%', background: '#ffffff', boxShadow: `0 0 30px 12px rgba(86,204,242,${o})`, opacity: interpolate(frame, [CONVERGE - 2, CONVERGE, CONVERGE + 4], [0, 1, 0], clamp) }} />
    </>
  );
};

/* ------------------------------------------------------------------ scene */

export const Next: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Phrases (fall back sensibly if his take runs short): the label after the card has opened, the stamp on "next".
  const labelAt = Math.max(OPEN[1] - 4, at('what') + 2);
  const stampAt = Math.min(Math.max(at('next'), OPEN[1] + 6), Math.max(OPEN[1] + 6, frames - 16));
  const sp = (f: number, config: { damping: number; mass: number; stiffness?: number } = { damping: 200, mass: 0.6 }, d = 10) => spring({ frame: frame - f, fps, config, durationInFrames: d });
  const label = sp(labelAt);
  const stamp = sp(stampAt, { damping: 13, mass: 0.6, stiffness: 220 }, 16);
  const stampIn = interpolate(frame, [stampAt, stampAt + 2], [0, 1], clamp);
  const checkDraw = interpolate(frame, [stampAt + 3, stampAt + 9], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const ring = interpolate(frame, [stampAt + 3, stampAt + 19], [0, 1], clamp);

  // Our own camera (the text never moves on its own): a quick settle as the card opens, then a slow push-in
  // and turn for the rest of the beat, however long his take makes it; a small knock when the stamp lands.
  const end = Math.max(OPEN[1] + 10, frames);
  const push = interpolate(frame, [0, OPEN[1], end], [0.955, 1, 1.025], { ...clamp, easing: Easing.out(Easing.quad) });
  const turn = interpolate(frame, [0, end], [2.4, -1.4], clamp);
  const tilt = interpolate(frame, [0, end], [1.6, -0.4], clamp);
  const knock = shake(frame, stampAt + 3, 3.5, 8, 'next-stamp');

  return (
    <Panel
      drift={false}
      sfx={
        <>
          {/* the posts and sparks rushing in */}
          <Sfx src={asmr.swishSoft} at={0} volume={0.32} />
          {/* the point of light, then the card opening */}
          <Sfx src={asmr.tick(1)} at={CONVERGE} volume={0.35} />
          <Sfx src={asmr.pop(2)} at={OPEN[0] + 3} volume={0.42} />
          <Sfx src={asmr.tap(2)} at={labelAt + 4} volume={0.22} />
          {/* the stamp */}
          <Sfx src={asmr.pop(5)} at={stampAt + 3} volume={0.5} />
          <Sfx src={asmr.tick(3)} at={stampAt + 6} volume={0.35} />
        </>
      }
    >
      <div style={{ position: 'absolute', inset: 0, perspective: 2200, perspectiveOrigin: `${CX}px ${CY}px` }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: `${CX}px ${CY}px`,
            transform: `translate(${knock.x}px, ${knock.y}px) rotateX(${tilt}deg) rotateY(${turn}deg) scale(${push})`,
          }}
        >
          <Hits frame={frame} />
          <Sparks frame={frame} />
          <IdeaCard frame={frame} />
          <Burst frame={frame} />

          {/* "Post this next" over the card */}
          <div
            style={{
              position: 'absolute',
              left: CARD.left + 6,
              top: CARD.top - 74,
              fontSize: 48,
              fontWeight: 600,
              letterSpacing: '-0.025em',
              color: ms.ink2,
              whiteSpace: 'nowrap',
              opacity: label,
              translate: `0px ${(1 - label) * 22}px`,
            }}
          >
            Post this next
          </div>

          {/* the check stamp, straddling the card's bottom edge */}
          {frame >= stampAt ? (
            // Slams down from toward the lens. The scale is anchored at the stamp's bottom-right corner so its big
            // first frames grow up and into the card; the tilt turns about its own centre. Either way it never
            // reaches the caption band or the panel's right edge.
            <div
              style={{
                position: 'absolute',
                right: W - (CARD.left + CARD.width) + 40,
                top: CARD.top + CARD.height - 60,
                height: 90,
                opacity: stampIn,
                transform: `scale(${1.45 - 0.45 * stamp})`,
                transformOrigin: '100% 100%',
              }}
            >
              <div
                style={{
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 18,
                  padding: '0 34px 0 16px',
                  borderRadius: 999,
                  background: ms.white,
                  boxShadow: '0 22px 50px rgba(29,29,31,0.22), 0 4px 12px rgba(29,29,31,0.10)',
                  transform: `rotate(${-9 + 4.5 * stamp}deg)`,
                }}
              >
                <div style={{ position: 'relative', width: 64, height: 64, borderRadius: '50%', background: logoGradient, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Check size={48} draw={checkDraw} />
                  <Ring p={ring} radius={37} width={4} />
                </div>
                <div style={{ fontSize: 46, fontWeight: 700, letterSpacing: '-0.03em', color: ms.ink, whiteSpace: 'nowrap' }}>Safe to post</div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </Panel>
  );
};
