import React from 'react';
import { Easing, Img, interpolate, interpolateColors, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { full } from '../../../lib/format';
import { font, logoGradient, ms } from '../../../theme';
import { PANEL, Panel, clamp } from '../Panel';
import { LightSweep, Odometer } from '../mk/common';
import { audience, commentAsk, wall } from './data';

/*
 * "what your audience actually cares about," (Stay consistent, beat `audience`, split).
 *
 * The magnet. Three of his own posts sit at the foot of the panel and a storm of
 * comment bubbles pours out of them (each bubble a coloured avatar dot with a
 * reaction badge and a motion trail, never words: commenters are third parties)
 * while an odometer rolls to every comment Mysocial analyzed (13,930). It lands
 * as the storm freezes on "actually": the noise greys back, the 34 bubbles that
 * ask light up. A card appears in the middle, the ask in Mysocial's own words,
 * and the 34 askers are pulled into it like filings to a magnet, each one
 * becoming a dot in two neat rows. The card locks on "cares"; "34 people ·
 * 21 posts" lands on "about". The odometer shrinks into the card's kicker.
 *
 *   storm   frame 0 → "actually"  (a burst of bubbles on "audience")
 *   freeze  "actually"            (asks light up, posts sink away)
 *   pull    "actually" → "cares"  (the card appears, the dots fly in, left to right)
 *   lock    "cares"               (border goes blue, a sweep, a pulse)
 *   proof   "about"               (34 people · 21 posts)
 *
 * Facts (kit/talk/zero/data.ts): audience.commentsRead 13,930 (get_audience,
 * model built 2026-09-21); commentAsk label, 34 people, 21 posts
 * (find_content_gaps, 2026-09-25). The card is drawn like the product's demand
 * gap card (connect-web DemandGapsBoard: the label as its title, then
 * "34 people · 21 posts" as its meta line).
 *
 * ILLUSTRATIVE (drawn for the film, not data): the storm itself (how many
 * bubbles, their colours, reactions and paths); the three posts as the source
 * (the comments come from across his channels, the 21 posts are not
 * necessarily these three, though the ask does sit behind the effort meme in
 * the middle); which bubbles are the askers. The NUMBER of askers (34 dots)
 * is real; their colours are not anyone's.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670

/* ------------------------------------------------------------- layout */

/** His posts (public/posts), the effort meme in front: the ask sits behind it. */
const POSTS = [
  { key: 'ig-butterflies', cx: 258, w: 150, rz: -9 },
  { key: 'ig-grocery', cx: 682, w: 150, rz: 9 },
  { key: 'ig-effort', cx: 470, w: 180, rz: 0 },
].map((p) => {
  const h = (p.w * 4) / 3;
  return { ...p, h, top: H - 16 - h + (p.w < 170 ? 24 : 0) };
});
/** Index into POSTS by role: the bubbles' source posts. */
const POST_LEFT = 0;
const POST_RIGHT = 1;
const POST_MID = 2;

/** The ask card, panel-local. */
const CARD = { w: 880, left: (W - 880) / 2, top: 168, padX: 44, padTop: 38, radius: 40 } as const;
const LABEL_SIZE = 72;
const LABEL_H = 2 * LABEL_SIZE * 1.08;
/** The askers' dots: two rows of 17, one per person. */
const DOT = 32;
const DOT_GAP = 10;
const COLS = Math.ceil(commentAsk.people / 2);
const DOTS_W = COLS * DOT + (COLS - 1) * DOT_GAP;
const DOTS_TOP = CARD.top + CARD.padTop + LABEL_H + 30;
const DOTS_LEFT = (W - DOTS_W) / 2;
const META_TOP = DOTS_TOP + 2 * DOT + DOT_GAP + 22;
const META_SIZE = 42;
const CARD_H = META_TOP + META_SIZE * 1.2 - CARD.top + 38;
/** The odometer: big over the storm, then the card's kicker. */
const COUNT_CY = { storm: 100, kicker: CARD.top - 58 } as const;

const slotCentre = (j: number) => {
  const col = Math.floor(j / 2);
  const row = j % 2;
  return { x: DOTS_LEFT + col * (DOT + DOT_GAP) + DOT / 2, y: DOTS_TOP + row * (DOT + DOT_GAP) + DOT / 2 };
};

/* ------------------------------------------------------------ bubbles */

/** Avatar gradients: people, not grey skeletons. */
const PALETTE: Array<[string, string]> = [
  ['#FF9A8B', '#FF5E8A'],
  ['#FFC46B', '#FF8A4C'],
  ['#7EE8B5', '#22B59B'],
  ['#B39CFF', '#6E6BFF'],
  ['#FFE07A', '#F5A623'],
  ['#F7A1D0', '#C46BF5'],
  ['#8FD8F7', '#4C8DFF'],
  ['#BDE57E', '#4FBF6A'],
];

type Reaction = 'heart' | 'dots' | 'smile' | 'ask';
const BADGE: Record<Reaction, string> = { heart: '#FF3B5C', dots: ms.ink, smile: '#FFAA1F', ask: ms.ink2 };

type Bubble = {
  id: string;
  ask: boolean;
  /** A noise bubble in the burst on "audience". */
  burst: boolean;
  post: number;
  u: number;
  ox: number;
  ang: number;
  v0: number;
  k: number;
  /** depth 0 (far) … 1 (near) */
  d: number;
  pal: number;
  react: Reaction;
  ph1: number;
  ph2: number;
  swirl: number;
  tilt: number;
  jitter: number;
};

const N_NOISE = 64;
const N_BURST = 18;

const makeBubble = (id: string, ask: boolean, burst: boolean): Bubble => {
  const r = (k: string) => random(`aud-${id}-${k}`);
  const post = r('p') < (ask ? 0.5 : 0.4) ? POST_MID : r('q') < 0.5 ? POST_LEFT : POST_RIGHT;
  const side = post === POST_MID ? 0 : post === POST_LEFT ? -1 : 1;
  const lean = side * (ask ? 11 : 22);
  const spread = ask ? 30 : 46;
  const deg = -90 + lean + (r('a') - 0.5) * 2 * spread;
  const x = r('r');
  const react: Reaction = ask ? 'ask' : x < 0.45 ? 'heart' : x < 0.75 ? 'dots' : 'smile';
  return {
    id,
    ask,
    burst,
    post,
    u: r('u'),
    ox: r('o') - 0.5,
    ang: (deg * Math.PI) / 180,
    v0: 14 + r('v') * 14,
    k: 0.07 + r('k') * 0.025,
    d: r('d'),
    pal: Math.floor(r('c') * PALETTE.length),
    react,
    ph1: r('f') * Math.PI * 2,
    ph2: r('g') * Math.PI * 2,
    swirl: 10 + r('s') * 18,
    tilt: (r('t') - 0.5) * 14,
    jitter: r('w'),
  };
};

const NOISE = Array.from({ length: N_NOISE }, (_, i) => makeBubble(`n${i}`, false, i < N_BURST));
/** One bubble per person who asked (commentAsk.people). */
const ASKS = Array.from({ length: commentAsk.people }, (_, i) => makeBubble(`a${i}`, true, false));
/** Far first, so near bubbles draw on top. */
const STORM = [...NOISE, ...ASKS].sort((a, b) => a.d - b.d);

const bubbleH = (b: Bubble) => 42 + 26 * b.d;
const bubbleW = (b: Bubble) => bubbleH(b) * 1.62;

/** Where a bubble is `age` frames after it left its post: launched, slowed by drag, then drifting and swirling. */
const stormPos = (b: Bubble, age: number) => {
  const p = POSTS[b.post];
  const ox = p.cx + b.ox * p.w * 0.6;
  const oy = p.top + 20;
  const travel = (b.v0 / b.k) * (1 - Math.exp(-b.k * age));
  const dx = Math.cos(b.ang);
  const dy = Math.sin(b.ang);
  const ramp = Math.min(1, age / 14);
  return {
    x: ox + dx * travel + dx * 0.5 * age + Math.sin(age * 0.12 + b.ph1) * b.swirl * ramp,
    y: oy + dy * travel - 1.0 * age + Math.cos(age * 0.1 + b.ph2) * b.swirl * 0.6 * ramp,
  };
};

/* -------------------------------------------------------------- glyphs */

const Glyph: React.FC<{ react: Reaction; size: number }> = ({ react, size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block' }}>
    {react === 'heart' ? <path d="M12 20.6 4.6 13.4A4.7 4.7 0 0 1 11.2 6.7l.8.8.8-.8a4.7 4.7 0 0 1 6.6 6.7Z" fill="#fff" /> : null}
    {react === 'dots' ? [6.2, 12, 17.8].map((cx) => <circle key={cx} cx={cx} cy={12.5} r={2.3} fill="#fff" />) : null}
    {react === 'smile' ? (
      <>
        <circle cx={8.4} cy={9.4} r={1.9} fill="#fff" />
        <circle cx={15.6} cy={9.4} r={1.9} fill="#fff" />
        <path d="M6.6 13.4c1.3 2.6 3.2 3.9 5.4 3.9s4.1-1.3 5.4-3.9" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" fill="none" />
      </>
    ) : null}
    {react === 'ask' ? (
      <text x={12} y={18.6} textAnchor="middle" fontFamily={font.sans} fontSize={19} fontWeight={800} fill="#fff">
        ?
      </text>
    ) : null}
  </svg>
);

const avatarFill = (pal: number) => `linear-gradient(135deg, ${PALETTE[pal][0]} 0%, ${PALETTE[pal][1]} 100%)`;

/** A comment, abstracted: a white speech bubble holding a person (a coloured dot) and how they reacted. */
const CommentBubble: React.FC<{ b: Bubble; lit: number; avatar?: boolean }> = ({ b, lit, avatar = true }) => {
  const h = bubbleH(b);
  const w = bubbleW(b);
  const edge = b.ask ? interpolateColors(lit, [0, 1], [ms.line, ms.logo.b]) : ms.line;
  const badge = h * 0.52;
  return (
    <div style={{ position: 'relative', width: w, height: h }}>
      {/* the tail, under the shell so the join is seamless */}
      <div
        style={{
          position: 'absolute',
          left: h * 0.34,
          bottom: -h * 0.11,
          width: h * 0.3,
          height: h * 0.3,
          background: ms.white,
          borderRight: `${1.5 + lit}px solid ${edge}`,
          borderBottom: `${1.5 + lit}px solid ${edge}`,
          transform: 'rotate(45deg)',
          borderBottomRightRadius: 3,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: h / 2,
          background: ms.white,
          border: `${1.5 + lit}px solid ${edge}`,
          boxShadow: lit > 0 ? `0 0 ${34 * lit}px rgba(86,204,242,${0.55 * lit}), 0 10px 24px rgba(29,29,31,0.10)` : '0 10px 24px rgba(29,29,31,0.10)',
        }}
      />
      {avatar ? (
        <div
          style={{
            position: 'absolute',
            left: h * 0.14,
            top: h * 0.14,
            width: h * 0.72,
            height: h * 0.72,
            borderRadius: '50%',
            background: avatarFill(b.pal),
            boxShadow: 'inset 0 -3px 6px rgba(0,0,0,0.10), inset 0 3px 6px rgba(255,255,255,0.35)',
          }}
        />
      ) : null}
      {/* the reaction badge: an ask turns from grey to the mark's blue when it lights up */}
      <div
        style={{
          position: 'absolute',
          right: h * 0.16,
          top: (h - badge) / 2,
          width: badge,
          height: badge,
          borderRadius: '50%',
          background: BADGE[b.ask ? 'dots' : b.react],
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <Glyph react={b.ask ? 'dots' : b.react} size={badge * 0.72} />
      </div>
      {b.ask && lit > 0 ? (
        <div
          style={{
            position: 'absolute',
            right: h * 0.16,
            top: (h - badge) / 2,
            width: badge,
            height: badge,
            borderRadius: '50%',
            background: logoGradient,
            boxShadow: `0 0 ${16 * lit}px rgba(86,204,242,${0.8 * lit})`,
            display: 'grid',
            placeItems: 'center',
            opacity: lit,
          }}
        >
          <Glyph react="ask" size={badge * 0.72} />
        </div>
      ) : null}
    </div>
  );
};

/** A tapered streak from `tail` to `head`, `width` wide at the head. */
const streak = (tail: { x: number; y: number }, head: { x: number; y: number }, width: number) => {
  const dx = head.x - tail.x;
  const dy = head.y - tail.y;
  const len = Math.hypot(dx, dy);
  if (len < 4) return null;
  const nx = (-dy / len) * (width / 2);
  const ny = (dx / len) * (width / 2);
  return `M${tail.x.toFixed(1)} ${tail.y.toFixed(1)} L${(head.x + nx).toFixed(1)} ${(head.y + ny).toFixed(1)} L${(head.x - nx).toFixed(1)} ${(head.y - ny).toFixed(1)} Z`;
};

/* --------------------------------------------------------------- scene */

export const Audience: React.FC<GraphicProps> = ({ at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // His words → frames, kept in order even if a take runs them together.
  const A = at('audience');
  const B = Math.max(at('actually'), A + 8);
  const C = Math.max(at('cares'), B + 10);
  const D = Math.max(at('about'), C + 4);
  const metaAt = Math.min(D, C + 10);
  /** The card grows out of the lined-up askers and settles on "cares". */
  const cardIn = Math.max(B + 7, C - 9);

  /* storm clock: runs until "actually", then glides to a stop */
  const FREEZE = 4;
  const tau = (f: number) => (f <= B ? f : B + FREEZE * (1 - Math.exp(-(f - B) / FREEZE)));
  const spawnOf = (b: Bubble) => {
    if (b.ask) return B - 28 + b.u * 22; // in flight, mid-panel, when the storm stops
    if (b.burst) return A - 1 + b.u * 6; // the burst on "audience"
    return -16 + b.u * (B - 1 + 16); // already pouring on frame 0
  };

  /* which asker lands in which slot: left to right, so the paths don't cross */
  const frozen = ASKS.map((b) => {
    const p = stormPos(b, B + FREEZE - spawnOf(b));
    return { b, x: p.x - bubbleW(b) / 2 + bubbleH(b) / 2, y: p.y };
  }).sort((a, b) => a.x - b.x);
  for (let j = 0; j + 1 < frozen.length; j += 2) {
    if (frozen[j].y > frozen[j + 1].y) [frozen[j], frozen[j + 1]] = [frozen[j + 1], frozen[j]];
  }
  const slotOf = new Map<string, number>(frozen.map((f, j) => [f.b.id, j]));
  // They light up on "actually", then fly to their slots left to right, before the card exists.
  const arrive = (j: number) => B + 5 + Math.round((j / Math.max(1, ASKS.length - 1)) * 6);
  const pullStart = (b: Bubble, j: number) => Math.min(arrive(j) - 4, B + 2 + Math.round(b.jitter * 2));
  const lastArrive = arrive(ASKS.length - 1);

  const lit = spring({ frame: frame - B, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });

  /** The avatar's centre on its curved run into slot j (a field line: every path curls the same way). */
  const pullPos = (b: Bubble, j: number, f: number) => {
    const ps = pullStart(b, j);
    const pe = arrive(j);
    const s = 1 + 0.12 * lit;
    const p0raw = stormPos(b, tau(ps) - spawnOf(b));
    const p0 = { x: p0raw.x + (bubbleH(b) / 2 - bubbleW(b) / 2) * s, y: p0raw.y };
    const p1 = slotCentre(j);
    const t = interpolate(f, [ps, pe], [0, 1], clamp);
    const e = Math.pow(t, 1.8); // drawn in harder as it nears the magnet
    const mx = (p0.x + p1.x) / 2;
    const my = (p0.y + p1.y) / 2;
    const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
    const cx = mx + (-(p1.y - p0.y) / dist) * dist * 0.32;
    const cy = my + ((p1.x - p0.x) / dist) * dist * 0.32;
    const q = 1 - e;
    return {
      x: q * q * p0.x + 2 * q * e * cx + e * e * p1.x,
      y: q * q * p0.y + 2 * q * e * cy + e * e * p1.y,
      t,
      size: interpolate(e, [0, 1], [bubbleH(b) * 0.72 * s, DOT]),
      start: p0raw,
    };
  };

  /* --------------------------------------------------------- the rest */
  const postsIn = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 10 });
  const postsOut = interpolate(frame, [B + 1, B + 9], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const counterIn = spring({ frame: frame + 3, fps, config: { damping: 14, mass: 0.5, stiffness: 190 }, durationInFrames: 10 });
  const roll = interpolate(frame, [1, Math.max(8, B - 2)], [0, 1], clamp);
  const kick = spring({ frame: frame - (B + 6), fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const card = spring({ frame: frame - cardIn, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 10 });
  const lock = interpolate(frame, [C, C + 6], [0, 1], clamp);
  const pulse = interpolate(frame, [C, C + 18], [0, 1], clamp);
  const sweep = interpolate(frame, [C - 2, C + 18], [0, 1], clamp);
  const meta = spring({ frame: frame - metaAt, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });
  /** The label waits for the last dot, so nothing flies across it while it's read. */
  const labelIn = interpolate(frame, [lastArrive - 1, lastArrive + 4], [0, 1], clamp);
  const noiseDim = interpolate(frame, [B, B + 4], [0, 1], clamp);
  const noiseOut = interpolate(frame, [B + 4, B + 11], [1, 0], clamp);

  /* sound: ticks under the roll, a pop on the burst, the pull, the dots landing, the lock */
  const ticks = Array.from({ length: 9 }, (_, k) => Math.round(2 + (B - 4) * Math.pow(k / 8, 1.6)));
  const firstPull = Math.min(...ASKS.map((b) => pullStart(b, slotOf.get(b.id)!)));
  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={0} volume={0.26} />
      {ticks.map((t, k) => (
        <Sfx key={`t${k}`} src={asmr.tick(k)} at={t} volume={0.16 + k * 0.015} />
      ))}
      <Sfx src={asmr.pop(1)} at={A + 1} volume={0.3} />
      <Sfx src={asmr.pop(3)} at={B + 2} volume={0.3} />
      <Sfx src={asmr.swishLong} at={firstPull} volume={0.32} />
      {[arrive(0), arrive(Math.floor(ASKS.length / 2)), arrive(ASKS.length - 1)].map((t, k) => (
        <Sfx key={`l${k}`} src={asmr.tick(k + 1)} at={t} volume={0.2} />
      ))}
      <Sfx src={asmr.pop(5)} at={C} volume={0.48} />
      <Sfx src={asmr.chimeLow} at={C + 1} volume={0.28} />
      <Sfx src={asmr.tap(2)} at={metaAt} volume={0.34} />
    </>
  );

  /* the storm layer: noise, and askers until their pull starts */
  const trails: Array<{ d: string; fill: string; o: number; top: boolean }> = [];
  const stormEls: React.ReactNode[] = [];
  const pulledEls: React.ReactNode[] = [];
  const shellEls: React.ReactNode[] = [];

  for (const b of STORM) {
    const spawn = spawnOf(b);
    const age = tau(frame) - spawn;
    if (age < 0) continue;
    const h = bubbleH(b);
    const w = bubbleW(b);
    const j = b.ask ? slotOf.get(b.id)! : -1;
    const ps = b.ask ? pullStart(b, j) : Infinity;

    if (b.ask && frame >= ps) {
      // pulled: the bubble pops open where it stopped and the person flies to the card
      const p = pullPos(b, j, frame);
      const shellO = interpolate(p.t, [0, 0.35], [1, 0], clamp);
      if (shellO > 0.01) {
        const s = (1 + 0.12 * lit) * (1 + 0.3 * p.t);
        shellEls.push(
          <div key={`s-${b.id}`} style={{ position: 'absolute', left: p.start.x - w / 2, top: p.start.y - h / 2, opacity: shellO, transform: `scale(${s})` }}>
            <CommentBubble b={b} lit={lit} avatar={false} />
          </div>,
        );
      }
      const tail = pullPos(b, j, frame - 3);
      const tr = streak(tail, p, p.size * 0.8);
      if (tr && p.t < 1) trails.push({ d: tr, fill: PALETTE[b.pal][1], o: 0.35, top: true });
      const pe = arrive(j);
      const land = spring({ frame: frame - pe, fps, config: { damping: 12, mass: 0.4, stiffness: 220 }, durationInFrames: 10 });
      const s = frame < pe ? 1 : 1.3 - 0.3 * land;
      pulledEls.push(
        <div
          key={`p-${b.id}`}
          style={{
            position: 'absolute',
            left: p.x - p.size / 2,
            top: p.y - p.size / 2,
            width: p.size,
            height: p.size,
            borderRadius: '50%',
            background: avatarFill(b.pal),
            boxShadow: `0 0 0 3px ${ms.white}, 0 6px 14px rgba(29,29,31,0.16)`,
            transform: `scale(${s})`,
          }}
        />,
      );
      continue;
    }

    const pos = stormPos(b, age);
    const inP = interpolate(age, [0, 7], [0.2, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) });
    const far = b.d < 0.15 ? (0.15 - b.d) * 10 : 0;
    const near = b.d > 0.84 ? (b.d - 0.84) * 10 : 0;
    let opacity = Math.min(1, age / 3) * (b.d < 0.15 ? 0.82 : 1);
    let filter = far + near > 0 ? `blur(${(far + near).toFixed(2)}px)` : '';
    const blit = b.ask ? lit : 0;
    if (!b.ask) {
      opacity *= (1 - 0.55 * noiseDim) * noiseOut;
      if (noiseDim > 0) filter = `grayscale(${noiseDim}) blur(${(far + near + noiseDim * 3).toFixed(2)}px)`;
    }
    if (opacity < 0.01) continue;

    // the streak behind it, while it's still moving
    const back = stormPos(b, Math.max(0, tau(frame - 6) - spawn));
    const tr = streak(back, pos, h * 0.7);
    if (tr) trails.push({ d: tr, fill: PALETTE[b.pal][0], o: 0.3 * opacity, top: false });

    stormEls.push(
      <div
        key={b.id}
        style={{
          position: 'absolute',
          left: pos.x - w / 2,
          top: pos.y - h / 2,
          opacity,
          transform: `scale(${inP * (1 + 0.12 * blit)}) rotate(${b.tilt * (1 - blit)}deg)`,
          filter: filter || undefined,
          zIndex: b.ask ? 2 : 1,
        }}
      >
        <CommentBubble b={b} lit={blit} />
      </div>,
    );
  }

  const fade = (edge: 'bottom' | 'right') =>
    edge === 'bottom'
      ? 'linear-gradient(to bottom, transparent 0px, #000 44px, #000 100%)'
      : 'linear-gradient(to right, transparent 0px, #000 44px, #000 calc(100% - 44px), transparent 100%)';

  const numSize = interpolate(kick, [0, 1], [112, 44]);
  const labSize = interpolate(kick, [0, 1], [46, 42]);
  const countCy = interpolate(kick, [0, 1], [COUNT_CY.storm, COUNT_CY.kicker]);
  const border = interpolateColors(lock, [0, 1], [ms.line, ms.logo.c]);
  const bw = 2 + lock;

  return (
    <Panel sfx={sfx}>
      {/* the storm, faded at the panel's edges */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, overflow: 'hidden', WebkitMaskImage: fade('bottom'), maskImage: fade('bottom') }}>
        <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: fade('right'), maskImage: fade('right') }}>
          <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
            {trails
              .filter((t) => !t.top)
              .map((t, i) => (
                <path key={i} d={t.d} fill={t.fill} opacity={t.o} />
              ))}
          </svg>
          {stormEls}
        </div>
      </div>

      {/* his posts, where the comments come from */}
      {POSTS.map((p, k) => (
        <div
          key={p.key}
          style={{
            position: 'absolute',
            left: p.cx - p.w / 2,
            top: p.top,
            width: p.w,
            height: p.h,
            opacity: 1 - postsOut,
            // they shrink back in place: sliding down would cross the caption band
            transform: `translateY(${(1 - postsIn) * 30}px) rotate(${p.rz}deg) scale(${1 - 0.2 * postsOut})`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 18,
              overflow: 'hidden',
              border: `5px solid ${ms.white}`,
              background: ms.white,
              boxShadow: '0 24px 50px rgba(29,29,31,0.16), 0 4px 12px rgba(29,29,31,0.08)',
              filter: postsOut > 0 ? `blur(${(postsOut * 6).toFixed(2)}px)` : undefined,
            }}
          >
            <Img src={staticFile(wall[p.key as keyof typeof wall].media!)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          </div>
          <div style={{ position: 'absolute', right: -12, top: -12, filter: 'drop-shadow(0 6px 12px rgba(29,29,31,0.18))' }}>
            <BrandGlyph name="instagram" size={k === POST_MID ? 40 : 34} uid={`aud-ig-${k}`} />
          </div>
        </div>
      ))}

      {/* the magnet: the ask, in Mysocial's words (its demand-gap card) */}
      <div
        style={{
          position: 'absolute',
          left: CARD.left,
          top: CARD.top,
          width: CARD.w,
          height: CARD_H,
          opacity: interpolate(card, [0, 0.45], [0, 1], clamp),
          transform: `scale(${interpolate(card, [0, 1], [0.72, 1])})`,
          transformOrigin: `${W / 2 - CARD.left}px ${DOTS_TOP + DOT + DOT_GAP / 2 - CARD.top}px`,
        }}
      >
        <div style={{ position: 'absolute', inset: 0 }}>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: CARD.radius,
              background: ms.white,
              border: `${bw}px solid ${border}`,
              boxShadow: `0 40px 100px rgba(29,29,31,0.10), 0 8px 20px rgba(29,29,31,0.05), 0 0 ${110 * lock}px rgba(86,204,242,${0.38 * lock})`,
              overflow: 'hidden',
            }}
          >
            <LightSweep p={sweep} opacity={0.28} />
          </div>
          {/* the speech tail: all those comments, one voice */}
          <div
            style={{
              position: 'absolute',
              left: 104,
              bottom: -24,
              width: 48,
              height: 48,
              background: ms.white,
              borderRight: `${bw}px solid ${border}`,
              borderBottom: `${bw}px solid ${border}`,
              transform: 'rotate(45deg)',
              borderBottomRightRadius: 6,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: CARD.padX,
              right: CARD.padX,
              top: CARD.padTop,
              textAlign: 'center',
              fontSize: LABEL_SIZE,
              fontWeight: 700,
              letterSpacing: '-0.04em',
              lineHeight: 1.08,
              color: ms.ink,
              textWrap: 'balance',
              opacity: labelIn,
              transform: `translateY(${(1 - labelIn) * 14}px)`,
            }}
          >
            {commentAsk.label}
          </div>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: META_TOP - CARD.top,
              textAlign: 'center',
              fontSize: META_SIZE,
              fontWeight: 600,
              letterSpacing: '-0.02em',
              color: ms.ink2,
              opacity: meta,
              transform: `translateY(${(1 - meta) * 18}px)`,
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ color: ms.ink }}>{commentAsk.people}</span> people · <span style={{ color: ms.ink }}>{commentAsk.posts}</span> posts
          </div>
        </div>
        {/* the lock: one pulse off the card */}
        {pulse > 0 && pulse < 1 ? (
          <div
            style={{
              position: 'absolute',
              inset: -pulse * 26,
              borderRadius: CARD.radius + pulse * 26,
              border: `3px solid ${ms.logo.b}`,
              opacity: (1 - pulse) * 0.6,
            }}
          />
        ) : null}
      </div>

      {/* the askers, popping open and flying in */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }}>
        {shellEls}
        <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
          {trails
            .filter((t) => t.top)
            .map((t, i) => (
              <path key={i} d={t.d} fill={t.fill} opacity={t.o} />
            ))}
        </svg>
        {pulledEls}
      </div>

      {/* the odometer: every comment Mysocial analyzed, then the card's kicker */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: countCy,
          display: 'flex',
          justifyContent: 'center',
          transform: `translateY(-50%) scale(${0.9 + 0.1 * counterIn})`,
          opacity: Math.min(1, counterIn * 1.5),
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: interpolate(kick, [0, 1], [18, 12]),
            padding: `${interpolate(kick, [0, 1], [14, 10])}px ${interpolate(kick, [0, 1], [44, 30])}px`,
            borderRadius: 999,
            background: ms.white,
            border: `1.5px solid ${ms.line}`,
            boxShadow: '0 24px 60px rgba(29,29,31,0.12), 0 4px 12px rgba(29,29,31,0.06)',
            whiteSpace: 'nowrap',
          }}
        >
          <Odometer text={full(audience.commentsRead)} p={roll} style={{ fontSize: numSize, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1, color: ms.ink }} />
          <span style={{ fontSize: labSize, fontWeight: 600, letterSpacing: '-0.02em', color: ms.ink2 }}>comments</span>
        </div>
      </div>
    </Panel>
  );
};
