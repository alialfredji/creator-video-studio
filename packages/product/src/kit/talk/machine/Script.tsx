import React from 'react';
import { Easing, Img, interpolate, interpolateColors, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps, findPhrase, msToFrame } from '../../../films/talk/lib';
import { take } from '../../../films/talk/claude-machine/take';
import { PANEL, Panel, clamp } from '../Panel';
import { LightSweep } from '../mk/common';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { READ_CPS } from '../../../lib/read';
import { logoGradient, ms } from '../../../theme';
import { IdeaCard } from './common';
import { APP, IDEA, VIDEO, creator } from './data';

/**
 * script: "It can turn that research into a script" (split, 83 frames, then `save`).
 *
 * Concepts weighed (2026-10-12):
 *   A. The flip wall (built): the research gathered so far stands as a wall of six glass tiles, one
 *      piece each (Transcript, Comments, 51× usual, Audience, Product, Voice). Claude rides a rail above
 *      it like the carriage of a precision machine; on "research" the tiles light up, then Claude steps
 *      column by column and each stop sends light down the column, which turns its three tiles over.
 *      Their backs are pieces of one card: the wall closes up into his IdeaCard, being written, on
 *      "script". It acts out his verb ("turn that research into a script"), every flip lands with a
 *      click, and it reads in one look on a phone. It is also unlike "No idea what to post", whose
 *      script beat is a prompt in the composer answered by a streamed reply.
 *   B. Through the engine: the six pieces orbit Claude's mark, are pulled in along spokes, and the
 *      camera flies through the mark into the card behind it. (Cinematic, but the intake repeats the
 *      `inputs` beat's feeding-the-machine move, and flying through an orange tile floods the frame.)
 *   C. Print head: Claude as a carriage that etches the hook letter by letter with a beam, the
 *      research loaded in as cartridges. (Precise, but it needs the caret's position on every frame,
 *      and the research gets no moment of its own.)
 *
 * What lands where (on his words; the take re-times it):
 *   frame 0     the six research tiles fly in from depth, staggered, as the rail draws and Claude
 *               docks at its left end.
 *   "turn"      Claude turns over once (a full spin), a tease of what it is about to do to the wall.
 *   "research"  all six tiles light (glyphs move: the waveform runs, the heart pops, 27× catches light).
 *   then        Claude steps over each of the two columns; light runs down it and turns its three tiles
 *               over, top to bottom; flipped tiles slide flush into the card's plane.
 *   "script"    the last tile has landed: one card, a light sweep across it; Claude leaves the rail,
 *               the camera brings the card to the panel's centre and pushes in slowly into `save`.
 *
 * The typing: the hook is written at reading speed, READ_CPS (20 characters a second), never faster.
 * At that speed its 86 characters take 129 frames, longer than this beat, so the writing starts on
 * "It" (on the tiles' hidden backs) and carries on through `save`, which continues the same count
 * (`typedChars`, film-frame based) and finishes on "Mysocial.". "Before you write your next LinkedIn
 * post," is complete on "script".
 *
 * Phone legibility (cut 2): every word on the tiles is 58 px (56+ on the canvas at the wall's camera
 * scale); the card is 920 wide so the hook is IdeaCard's largest that fits the panel (57.5 px). IdeaCard's
 * own header ("Idea", 30u) is smaller; that is common.tsx's to change.
 *
 * Truth:
 * - The only words written are IDEA.hook (data.ts), a real idea in his Mysocial in the creator niche.
 *   ILLUSTRATIVE as the output of this flow: it was not written from this research (data.ts IDEA). The flip wall, Claude's
 *   carriage and its light are staging.
 * - Tile labels are his words ("transcript", "comments", "usual", "audience", "product", "voice"). 51× is
 *   VIDEO.multiple (her views ÷ her usual views, truncated), read as "51× usual". The transcript is a
 *   waveform and the comments a bubble with a reaction badge: her words are the earlier beats' to show.
 * - Product is the Mysocial app icon (his product card is Mysocial, data.ts BRAND); Voice is his own
 *   avatar (creator.avatar). Audience is a ring of three segments: ILLUSTRATIVE proportions.
 * - Claude's mark is BrandGlyph, exactly.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670
const CX = W / 2;
const REST_CY = H / 2;

/* ------------------------------------------------------------------ the typing (shared with save) */

/** Frames after "It" (this beat's first word) before Claude starts writing: none, or the 86 characters
 * would not be written by "Mysocial." at reading speed. */
const TYPE_LEAD = 0;
const FIRST_WORD = findPhrase(take.captions, 'It can turn that research');
if (FIRST_WORD < 0) throw new Error('Script: "It can turn that research" is not in the claude-machine take');
/** The film frame the writing starts on. */
export const TYPE_FROM = msToFrame(take.captions[FIRST_WORD].startMs, take.fps) + TYPE_LEAD;
/** Characters of IDEA.hook written by this film frame, at READ_CPS. `save` reads the same count. */
export const typedChars = (filmFrame: number) =>
  Math.max(0, Math.min(IDEA.hook.length, Math.floor(((filmFrame - TYPE_FROM) * READ_CPS) / take.fps)));
/** IdeaCard's `typed` for this film frame (exactly typedChars characters). */
export const typedAt = (filmFrame: number) => typedChars(filmFrame) / IDEA.hook.length;
/** Beat-relative frames on which a word finishes writing (a soft key each). */
export const wordKeys = (start: number, from: number, to: number) => {
  const out: number[] = [];
  for (let f = Math.max(1, from); f < to; f++) {
    const a = typedChars(start + f - 1);
    const b = typedChars(start + f);
    if (b > a && /[\s.]/.test(IDEA.hook.slice(a, b))) out.push(f);
  }
  return out;
};

/* ------------------------------------------------------------------ layout */

/** His card at rest, as wide as the panel allows (IdeaCard at 920 measured 384 px tall: three hook lines at 57.5 px). */
export const CARD_W = 920;
export const CARD_H = 384;
/** Where this beat leaves the card and `save` picks it up: centred in the panel, the camera's scale. */
export const HANDOFF = { cx: CX, cy: REST_CY, scale: 1 } as const;

/** The wall: two columns by three rows of the card, so each tile is wide enough for a 58 px label. */
const COLS = 2;
const ROWS = 3;
const TW = CARD_W / COLS;
const TH = CARD_H / ROWS;
const GAP = 12;
const CLAUDE = 92;
/** Claude on its rail over the wall; the whole block centred in the panel. */
const BLOCK = CLAUDE + 30 + CARD_H + (ROWS - 1) * GAP;
const TOP = (H - BLOCK) / 2;
const RAIL_Y = TOP + CLAUDE / 2;
const WALL_TOP = TOP + CLAUDE + 30; // gapped wall's top
const WALL_CY = WALL_TOP + (CARD_H + (ROWS - 1) * GAP) / 2;
const WALL_BOTTOM = WALL_TOP + CARD_H + (ROWS - 1) * GAP;
/** The flush card's top-left (where the backs line up into one IdeaCard). */
const CARD_X = CX - CARD_W / 2;
const CARD_Y = WALL_CY - CARD_H / 2;
/** The camera's scale while the wall and its rail are up (keeps the gapped wall inside the panel; 58 px labels stay 56+). */
const WALL_S = 0.975;

type Tile = { key: string; label: string };
const TILES: Tile[] = [
  { key: 'transcript', label: 'Transcript' },
  { key: 'comments', label: 'Comments' },
  { key: 'performance', label: 'usual' },
  { key: 'audience', label: 'Audience' },
  { key: 'product', label: 'Product' },
  { key: 'voice', label: 'Voice' },
];
const colOf = (i: number) => i % COLS;
const rowOf = (i: number) => Math.floor(i / COLS);
/** Column centre x while the wall is gapped (Claude's stops). */
const colX = (c: number) => CX + (c - (COLS - 1) / 2) * (TW + GAP);

const io = Easing.inOut(Easing.cubic);
const out3 = Easing.out(Easing.cubic);

/* ------------------------------------------------------------------ the research glyphs */

const INK = ms.ink;
const BLUE = ms.logo.c;

/** Transcript: a waveform that keeps running (a transcript suggested, never readable). */
const Wave: React.FC<{ f: number; lit: number }> = ({ f, lit }) => {
  const bars = [0.35, 0.62, 0.92, 0.5, 1, 0.72, 0.42, 0.84, 0.46];
  const color = interpolateColors(lit, [0, 1], [INK, BLUE]);
  return (
    <svg width={94} height={58} viewBox="0 0 104 64" style={{ display: 'block' }}>
      {bars.map((b, i) => {
        const h = 8 + 52 * b * (0.5 + 0.5 * Math.abs(Math.sin(f * (0.2 + 0.15 * lit) + i * 0.9)));
        return <rect key={i} x={i * 11.5 + 1} y={32 - h / 2} width={7} height={h} rx={3.5} fill={color} />;
      })}
    </svg>
  );
};

/** Comments: a bubble with a reaction badge (no words). */
const Bubble: React.FC<{ lit: number; pop: number }> = ({ lit, pop }) => {
  const color = interpolateColors(lit, [0, 1], [INK, BLUE]);
  return (
    <div style={{ position: 'relative', width: 76, height: 66 }}>
      <svg width={68} height={62} viewBox="0 0 66 60" style={{ position: 'absolute', left: 0, top: 4 }}>
        <path d="M14 6h38a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10H30l-12 10v-10h-4A10 10 0 0 1 4 36V16A10 10 0 0 1 14 6z" fill="none" stroke={color} strokeWidth={4.4} strokeLinejoin="round" />
        {[22, 33, 44].map((x) => <circle key={x} cx={x} cy={26} r={3.6} fill={color} />)}
      </svg>
      <div style={{ position: 'absolute', right: -6, top: -6, width: 32, height: 32, borderRadius: '50%', background: '#ff3b5c', display: 'grid', placeItems: 'center', border: `3px solid ${ms.white}`, scale: String(1 + 0.35 * pop), boxShadow: '0 4px 10px rgba(255,59,92,0.3)' }}>
        <svg width={16} height={16} viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9C.8 8.5 3 4.5 6.8 4.5c2.2 0 3.6 1.2 5.2 3.1 1.6-1.9 3-3.1 5.2-3.1 3.8 0 6 4 4.4 7.5-2.1 4.4-9.6 9-9.6 9z" fill="#fff" /></svg>
      </div>
    </div>
  );
};

/** Performance: the multiple, VIDEO.multiple (truncated, "51×"), in the house gradient; the label reads "usual". */
const Multiple: React.FC<{ lit: number; f: number; litAt: number }> = ({ lit, f, litAt }) => (
  <div style={{ position: 'relative', overflow: 'hidden', padding: '5px 22px', borderRadius: 999, background: logoGradient, color: ms.white, fontSize: 58, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.1, boxShadow: `0 10px 24px rgba(37,110,255,${0.18 + 0.2 * lit})`, scale: String(1 + 0.06 * lit) }}>
    {VIDEO.multiple}×
    {/* light sweep removed: Mustafa on cut 3, "the amount of times you do the sweep … scanning all the time"; kept only where something is scanned or arrives */}
  </div>
);

/** Audience: a ring of three segments, turning slowly. ILLUSTRATIVE proportions. */
const Segments: React.FC<{ f: number; lit: number }> = ({ f, lit }) => {
  const r = 25;
  const c = 2 * Math.PI * r;
  const parts = [0.46, 0.32, 0.22];
  const colors = [ms.logo.c, ms.logo.b, ms.logo.a];
  let acc = 0;
  return (
    <svg width={66} height={66} viewBox="0 0 64 64" style={{ display: 'block', rotate: `${f * 1.2 - 90}deg` }}>
      {parts.map((p, i) => {
        const len = p * c - 5;
        const off = -acc * c;
        acc += p;
        return <circle key={i} cx={32} cy={32} r={r} fill="none" stroke={colors[i]} strokeOpacity={0.55 + 0.45 * lit} strokeWidth={i === 0 ? 11 + 3 * lit : 11} strokeDasharray={`${len} ${c - len}`} strokeDashoffset={off} strokeLinecap="round" />;
      })}
    </svg>
  );
};

/** Product: the Mysocial app icon (his product). */
const AppIcon: React.FC<{ size: number }> = ({ size }) => (
  <Img src={staticFile(APP.icon)} style={{ width: size, height: size, borderRadius: size * 0.2237, display: 'block', boxShadow: '0 6px 14px rgba(29,29,31,0.18)' }} />
);

/** Voice: his own face. */
const Avatar: React.FC<{ size: number; lit: number }> = ({ size, lit }) => (
  <div style={{ position: 'relative', width: size, height: size }}>
    <Img src={staticFile(creator.avatar)} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', display: 'block', border: `3px solid ${ms.white}`, boxShadow: `0 0 0 ${2 + 2 * lit}px rgba(61,155,249,${0.25 + 0.6 * lit}), 0 6px 14px rgba(29,29,31,0.16)` }} />
  </div>
);

const Glyph: React.FC<{ k: string; f: number; lit: number; litAt: number }> = ({ k, f, lit, litAt }) => {
  switch (k) {
    case 'transcript':
      return <Wave f={f} lit={lit} />;
    case 'comments':
      return <Bubble lit={lit} pop={interpolate(f, [litAt, litAt + 4, litAt + 12], [0, 1, 0], clamp)} />;
    case 'performance':
      return <Multiple lit={lit} f={f} litAt={litAt} />;
    case 'audience':
      return <Segments f={f} lit={lit} />;
    case 'product':
      return <AppIcon size={68} />;
    default:
      return <Avatar size={68} lit={lit} />;
  }
};

/* ------------------------------------------------------------------ a tile's two faces */

/** Tile labels: 58 px, so 56+ on the canvas at the wall's camera scale (cut 2: words that carry meaning are 56+). */
const LABEL = 58;

const face: React.CSSProperties = { position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };

const Front: React.FC<{ t: Tile; f: number; lit: number; litAt: number; opacity: number }> = ({ t, f, lit, litAt, opacity }) => (
  <div
    style={{
      ...face,
      borderRadius: 22,
      boxSizing: 'border-box',
      background: 'linear-gradient(158deg, rgba(255,255,255,0.98) 0%, rgba(247,250,255,0.96) 52%, rgba(236,243,253,0.95) 100%)',
      border: `1px solid rgba(255,255,255,0.95)`,
      boxShadow: `inset 0 0 0 1px rgba(61,155,249,${0.1 + 0.45 * lit}), 0 0 0 ${3 * lit}px rgba(61,155,249,${0.22 * lit}), 0 16px 34px rgba(29,29,31,${0.08 + 0.04 * lit}), 0 3px 8px rgba(29,29,31,0.04)`,
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 20,
      overflow: 'hidden',
      opacity,
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <Glyph k={t.key} f={f} lit={lit} litAt={litAt} />
    </div>
    <div style={{ fontSize: LABEL, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.05, color: interpolateColors(lit, [0, 1], [ms.ink, '#123a8f']), whiteSpace: 'nowrap' }}>{t.label}</div>
    {/* light sweep removed: Mustafa on cut 3, "the amount of times you do the sweep … scanning all the time"; kept only where something is scanned or arrives */}
  </div>
);

/** The back of a tile: its piece of the card (the same IdeaCard, clipped to this tile's region). */
const Back: React.FC<{ col: number; row: number; typed: number }> = ({ col, row, typed }) => (
  <div style={{ ...face, transform: 'rotateY(180deg)', overflow: 'hidden' }}>
    <IdeaCard width={CARD_W} typed={typed} style={{ position: 'absolute', left: -col * TW, top: -row * TH, boxShadow: 'none' }} />
  </div>
);

/* ------------------------------------------------------------------ scene */

export const Script: React.FC<GraphicProps> = ({ at, frames, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phrase = (p: string, fallback: number) => {
    try {
      const v = at(p);
      return v >= 0 && v < frames ? v : fallback;
    } catch {
      return fallback;
    }
  };
  const TURN = phrase('turn', 10);
  const R = phrase('research', Math.round(frames * 0.34));
  const S = Math.max(R + 26, phrase('script', Math.round(frames * 0.75)));

  // Claude's two stops (one per column); each stop turns that column's three tiles, top to bottom.
  const FLIP = 9;
  const STAG = 3;
  const firstStop = R + 3;
  const lastStop = S - 2 - (1 + (ROWS - 1) * STAG + FLIP); // the last tile lands 2 frames before "script"
  const stops = Array.from({ length: COLS }, (_, c) => Math.round(firstStop + ((lastStop - firstStop) * c) / Math.max(1, COLS - 1)));
  const flipFrom = (c: number, r: number) => stops[c] + 1 + r * STAG;
  const flipP = (i: number) => {
    const s = flipFrom(colOf(i), rowOf(i));
    if (frame < s) return 0;
    return spring({ frame: frame - s, fps, config: { damping: 15, mass: 0.55, stiffness: 190 }, durationInFrames: FLIP });
  };
  const allFlat = frame >= S; // every tile has landed: show the one card
  const typed = typedAt(start + frame);

  // Camera: settles in from a tilt as the wall arrives; after "script" it brings the card to the panel's
  // centre and pushes in slowly until the cut, where `save` takes over at HANDOFF.scale.
  const intro = spring({ frame, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 18 });
  const recenter = interpolate(frame, [S, S + 18], [0, 1], { ...clamp, easing: io });
  const endF = Math.max(S + 19, frames - 1);
  const s = interpolate(frame, [0, S, S + 18, endF], [WALL_S - 0.01, WALL_S + 0.005, 0.985, HANDOFF.scale], { ...clamp, easing: (x) => x });
  const ty = -s * (WALL_CY - REST_CY) * recenter + 26 * (1 - intro);
  const rx = 9 * (1 - intro);

  // Claude: docks at the rail's left end, spins once on "turn", steps column to column, leaves after "script".
  const claudeIn = spring({ frame: frame - 3, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 14 });
  const spin = interpolate(frame, [TURN, TURN + 13], [0, 360], { ...clamp, easing: io });
  let claudeX = colX(0);
  for (let c = 1; c < COLS; c++) claudeX += (colX(c) - colX(c - 1)) * interpolate(frame, [stops[c - 1] + 2, stops[c] - 1], [0, 1], { ...clamp, easing: io });
  const leave = interpolate(frame, [S - 1, S + 12], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  claudeX += 150 * leave;
  // The camera turns a little with the carriage (parallax on the wall), and squares up for the card.
  const ry = interpolate(Math.min(claudeX, colX(COLS - 1)), [colX(0), colX(COLS - 1)], [-2.2, 2.2], clamp) * (1 - recenter);
  const recoil = stops.reduce((m, st) => (frame >= st ? Math.max(m, Math.exp(-(frame - st) / 3)) : m), 0);
  const railIn = interpolate(frame, [1, 13], [0, 1], { ...clamp, easing: out3 });
  const railOut = interpolate(frame, [S + 2, S + 14], [1, 0], clamp);

  // The six tiles light on "research".
  const litAt = (i: number) => R + i;
  const litOf = (i: number) => (frame < litAt(i) ? 0 : interpolate(frame - litAt(i), [0, 3, 22], [0, 1, 0.45], clamp));

  // Card shadow grows as the pieces land; the single card carries its own after "script".
  const landed = TILES.reduce((n, _, i) => n + Math.min(1, flipP(i)), 0) / TILES.length;

  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={0} volume={0.2} />
      {TILES.map((_, i) => (i % 2 === 0 ? <Sfx key={`in${i}`} src={asmr.tap(i / 2)} at={8 + i * 2} volume={0.14} /> : null))}
      <Sfx src={asmr.swishSoft} at={TURN + 2} volume={0.14} />
      <Sfx src={asmr.pop(1)} at={R} volume={0.3} />
      <Sfx src={asmr.tick(2)} at={R + 3} volume={0.24} />
      {stops.map((st, c) => <Sfx key={`st${c}`} src={asmr.tick(c)} at={st} volume={0.22} />)}
      {TILES.map((_, i) => <Sfx key={`fl${i}`} src={asmr.tap(i)} at={flipFrom(colOf(i), rowOf(i)) + FLIP - 2} volume={0.26} />)}
      <Sfx src={asmr.pop(3)} at={S} volume={0.36} />
      <Sfx src={asmr.swishSoft} at={S + 1} volume={0.16} />
      {wordKeys(start, stops[0] + 4, frames).map((f, k) => <Sfx key={`k${f}`} src={asmr.key(k)} at={f} volume={0.13} />)}
    </>
  );

  // 2D layers ride the same camera without its small tilt: the shadow under the world, the column light over it.
  // (Inside the 3D world a turning tile's far half passed behind them and came out tinted.)
  const flat: React.CSSProperties = { position: 'absolute', inset: 0, transformOrigin: `${CX}px ${REST_CY}px`, transform: `translateY(${ty}px) scale(${s})`, pointerEvents: 'none' };

  return (
    <Panel drift={false} sfx={sfx}>
      {/* the card's shadow, growing as the pieces land (the one card carries its own after "script") */}
      <div style={flat}>
        <div style={{ position: 'absolute', left: CARD_X, top: CARD_Y, width: CARD_W, height: CARD_H, borderRadius: 34.5, boxShadow: `0 30px 70px rgba(29,29,31,${0.1 * landed}), 0 6px 16px rgba(29,29,31,${0.05 * landed})`, opacity: allFlat ? 0 : 1 }} />
      </div>

      <div style={{ position: 'absolute', inset: 0, perspective: 1700, perspectiveOrigin: `${CX}px ${REST_CY}px` }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformStyle: 'preserve-3d',
            transformOrigin: `${CX}px ${REST_CY}px`,
            transform: `translateY(${ty}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${s})`,
          }}
        >
          {/* the rail, and the light that rides it with Claude */}
          <div style={{ position: 'absolute', left: colX(0) - TW / 2, top: RAIL_Y - 1.5, width: (colX(COLS - 1) - colX(0) + TW) * railIn, height: 3, borderRadius: 3, background: 'rgba(29,29,31,0.1)', opacity: railOut }} />
          <div
            style={{
              position: 'absolute',
              left: claudeX - 170,
              top: RAIL_Y - 2,
              width: 340,
              height: 4,
              borderRadius: 4,
              background: `linear-gradient(90deg, rgba(86,204,242,0) 0%, rgba(86,204,242,0.9) 50%, rgba(86,204,242,0) 100%)`,
              boxShadow: '0 0 14px rgba(86,204,242,0.5)',
              opacity: claudeIn * railOut * (0.55 + 0.45 * recoil),
            }}
          />

          {/* the wall: six research tiles that turn over into the card */}
          {!allFlat
            ? TILES.map((t, i) => {
                const c = colOf(i);
                const r = rowOf(i);
                const p = flipP(i);
                const pc = Math.min(1, p);
                // already on its way in at the cut, a frame and a half apart
                const inP = spring({ frame: frame + 3 - i * 1.5, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
                // gapped → flush as the tile turns
                const gx = colX(c) - TW / 2;
                const gy = WALL_TOP + r * (TH + GAP);
                const fx = CARD_X + c * TW;
                const fy = CARD_Y + r * TH;
                const x = gx + (fx - gx) * pc;
                const y = gy + (fy - gy) * pc;
                const lift = 44 * Math.sin(Math.PI * pc);
                const z = -720 * (1 - inP) + lift;
                const opacity = interpolate(inP, [0, 0.3], [0, 1], clamp);
                return (
                  <div
                    key={t.key}
                    style={{
                      position: 'absolute',
                      left: x,
                      top: y,
                      width: TW,
                      height: TH,
                      transformStyle: 'preserve-3d',
                      transform: `translateZ(${z}px) rotateX(${14 * (1 - inP)}deg) rotateY(${-180 * p}deg)`,
                    }}
                  >
                    <Front t={t} f={frame} lit={litOf(i)} litAt={litAt(i)} opacity={opacity} />
                    {p > 0 ? <Back col={c} row={r} typed={typed} /> : null}
                  </div>
                );
              })
            : null}

          {/* Claude, the engine, on its carriage */}
          <div
            style={{
              position: 'absolute',
              left: claudeX - CLAUDE / 2,
              top: RAIL_Y - CLAUDE / 2 + 4 * recoil,
              width: CLAUDE,
              height: CLAUDE,
              transformStyle: 'preserve-3d',
              transform: `translateZ(${-460 * (1 - claudeIn) - 260 * leave + 20}px) rotateY(${spin}deg)`,
            }}
          >
            <div style={{ position: 'absolute', inset: -26, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(217,119,87,${0.16 + 0.22 * recoil}) 0%, rgba(217,119,87,0) 100%)`, opacity: claudeIn * (1 - leave) }} />
            <div style={{ position: 'absolute', inset: 0, opacity: interpolate(claudeIn, [0, 0.35], [0, 1], clamp) * (1 - leave), filter: `drop-shadow(0 10px 18px rgba(29,29,31,0.18))` }}>
              <BrandGlyph name="claude" size={CLAUDE} uid="zm-script-claude" />
            </div>
          </div>
        </div>
      </div>

      {/* "script": the one card, a sweep of light across it (on a flat layer: crisp, and identical to `save`'s first frame) */}
      {allFlat ? (
        <div style={flat}>
          <div style={{ position: 'absolute', left: CARD_X, top: CARD_Y, width: CARD_W, height: CARD_H }}>
            <IdeaCard width={CARD_W} typed={typed} />
            <div style={{ position: 'absolute', inset: 0, borderRadius: 34.5, overflow: 'hidden' }}>
              <LightSweep p={interpolate(frame, [S - 1, S + 18], [0, 1], clamp)} opacity={0.3} width={0.4} />
            </div>
          </div>
        </div>
      ) : null}

      {/* light running down a column from Claude: it turns the column's tiles over */}
      <div style={flat}>
        {stops.map((st, c) => {
          const lead = interpolate(frame, [st, st + 6], [0, 1], { ...clamp, easing: out3 });
          const o = interpolate(frame, [st, st + 2, st + 9, st + 16], [0, 1, 0.6, 0], clamp);
          if (o <= 0) return null;
          const top = RAIL_Y + CLAUDE / 2 - 6;
          const len = (WALL_BOTTOM - top) * lead;
          return (
            <div key={c} style={{ position: 'absolute', left: colX(c) - TW / 2 + 6, top, width: TW - 12, height: len, opacity: o }}>
              <div style={{ position: 'absolute', inset: 0, borderRadius: 20, background: 'linear-gradient(180deg, rgba(86,204,242,0.0) 0%, rgba(86,204,242,0.12) 70%, rgba(61,155,249,0.24) 100%)' }} />
              <div style={{ position: 'absolute', left: '8%', right: '8%', bottom: -2, height: 4, borderRadius: 4, background: '#ffffff', boxShadow: '0 0 16px 4px rgba(86,204,242,0.8), 0 0 40px 10px rgba(61,155,249,0.35)' }} />
            </div>
          );
        })}
      </div>
    </Panel>
  );
};
