import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { readFrames } from '../../../lib/read';
import { Dot, LOGO_DOTS, LOGO_DOT_D, logoDotCentre } from '../../../lib/Logo';
import { ArrowUpRight } from '../../../lib/icons';
import { font, ms } from '../../../theme';
import { clock } from '../grid';
import { CX, Line, SAFE16, TStage } from '../look';
import { URL_TEXT, linesOf } from '../script';
import { CAP, CameraLayer, CloseWords, DESC, HANDOFF, LightLift, Room, dawnExposure, fromScreen, measureWidth, pushAt, useCloseGeometry, type CloseGeo } from './close/line';

/**
 * 7 · The mark (film beats 72–77.75). On frame 0 the drums stop and the song's last chord rings out; the
 * chord is the sting, so the picture adds one soft pop and nothing else.
 *
 * The cut is invisible: frame 0 is Next's last frame (the same dawn studio, line and dot, close/line.tsx).
 * Then the morning floods the room: the studio brightens and blurs into the house ground while the line
 * dissolves into the light, "next" first. Only the full stop, the idea, stays sharp: it lifts off the line
 * and sweeps into the Mysocial mark; the other two dots spring in (the house dot spring) to meet it, and
 * the name rises beside it: the lockup the website header uses. The tagline under it, then the way in.
 * Nothing else; the song fades to silence by itself.
 *
 *   0       beat 0  drums stop; the frame is Next's last
 *   1–7             the line dissolves into the light, right to left
 *   1–20            the studio brightens, blurs and resolves into the house ground
 *   1–16            the dot lifts off and flies into the mark's bottom-right place, growing
 *   8, 11           the top and bottom-left dots spring in
 *   16      beat 1  the dot docks: the mark is whole; one soft pop; "Mysocial" rises in beside it (in by 20)
 *   18              the tagline follows it in (in by 22)
 *   31      beat 2  mysocial.io
 *   90              end, on the song's silence
 */

const C = clock('end');
export const LEN = C.len;

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const TAGLINE = (() => {
  const lines = linesOf('end');
  if (lines.length !== 1) throw new Error('tribute End: expected one "end" line');
  return lines[0];
})();
/** The wordmark, set as the house end card sets it (S15EndCard): BR Sonoma 700, -0.045em, ink. */
const BRAND = 'Mysocial';

/* ----------------------------------------------------------------- time */

/** The dot leaves a frame after the beat, so frame 0 is exactly Next's last frame. */
const LIFT = 1;
const DOCK = C.b(1);
/** The name lands with the mark; the tagline follows two frames behind; the link on the next beat. */
const NAME_AT = DOCK;
const TAG_AT = DOCK + 2;
const LINK_AT = C.b(2);
/** look.tsx's Line starts arriving 2 frames before `at` and is fully in ARRIVE - 2 frames after it. */
const ARRIVE = 6;
const lineIn = (at: number) => at + ARRIVE - 2;
/** The link pill's spring has it fully in by then. */
const LINK_IN = 8;
/** The mark's other two dots, top then bottom-left; the flying dot becomes the bottom-right one. */
const JOIN = [
  { i: 1, at: 8 },
  { i: 0, at: 11 },
] as const;
const FLYER = 2;

const check = (ok: boolean, what: string) => {
  if (!ok) throw new Error(`tribute End: ${what}`);
};
// Reading time, before the film's last frame: the name 45 frames, the tagline 65, the link 45.
check(LEN - lineIn(NAME_AT) >= readFrames(BRAND), `the name holds ${LEN - lineIn(NAME_AT)} frames, needs ${readFrames(BRAND)}`);
check(LEN - lineIn(TAG_AT) >= readFrames(TAGLINE.text), `the tagline holds ${LEN - lineIn(TAG_AT)} frames, needs ${readFrames(TAGLINE.text)}`);
check(LEN - (LINK_AT + LINK_IN) >= readFrames(URL_TEXT), `the link holds ${LEN - (LINK_AT + LINK_IN)} frames, needs ${readFrames(URL_TEXT)}`);

/* --------------------------------------------------------------- layout */

const NAME_SIZE = 156;
const NAME_TRACK = -0.045;
const TAG_SIZE = 72;
const TAG_WEIGHT = 600;
const LINK_SIZE = 46;
const LINK_H = Math.round(LINK_SIZE * 2.1);
/** The mark's drawn extent inside its box (it is symmetric top to bottom). */
const INK_HALF_V = Math.max(...LOGO_DOTS.map((p) => p.v)) + LOGO_DOT_D / 2 - 0.5;
const INK_L = Math.min(...LOGO_DOTS.map((p) => p.u)) - LOGO_DOT_D / 2;
const INK_R = Math.max(...LOGO_DOTS.map((p) => p.u)) + LOGO_DOT_D / 2;
/** BR Sonoma's ascender (the l reaches 730 of 1000 units). */
const ASC = 0.73;
/** look.tsx's Line centres its box; with BR Sonoma's metrics (ascent 974, descent 234) the capitals sit 0.02 em below the box's middle. */
const lineYForCaps = (capY: number, size: number) => capY - 0.02 * size;
/** The tagline's capitals (cut 1's slot for the closing line); the card is built around it. */
const CARD_Y = 520;

type CardLayout = {
  mark: { cx: number; cy: number; size: number };
  name: { cx: number; capY: number };
  tagCapY: number;
  linkY: number;
  /** The card's drawn extent and centre (it pushes in about the centre). */
  top: number;
  bottom: number;
  centre: { x: number; y: number };
};

/** The lockup: the mark beside the name, as the website header sets them. */
const MARK_SIZE = 170;
/** The mark's right edge to the name's box; with the M's own side bearing the gap reads about 0.27× the mark's height, as on the website. */
const LOCK_GAP = 32;
/** Air under the lockup to the tagline's capitals, and under the tagline's descenders to the link. */
const GAP_TAG = 64;
const GAP_LINK = 56;

let layoutCache: CardLayout | null = null;
/**
 * The end card, laid out once BR Sonoma is in (the lockup is centred on the name's measured width).
 * The mark and the name make one lockup, the mark as tall as the name's ascender-to-descender and
 * centred on it; the tagline under it (its capitals on CARD_Y); the link under that.
 * (A stacked house layout, mark over name, was stilled too: four rows read crowded, as Mustafa found
 * S15EndCard with its pills in.)
 */
const cardLayout = (): CardLayout => {
  if (layoutCache) return layoutCache;
  const size = MARK_SIZE;
  const nameW = measureWidth(BRAND, NAME_SIZE, 700, NAME_TRACK);
  const width = (INK_R - INK_L) * size + LOCK_GAP + nameW;
  const left = CX - width / 2;
  const nameLeft = left + (INK_R - INK_L) * size + LOCK_GAP;
  const tagCapTop = CARD_Y - (CAP / 2) * TAG_SIZE;
  // The name's ascender–descender middle (above its baseline), and how far the lockup reaches below the baseline.
  const lockMid = ((ASC - DESC) / 2) * NAME_SIZE;
  const below = Math.max(INK_HALF_V * size - lockMid, DESC * NAME_SIZE);
  const baseline = tagCapTop - GAP_TAG - below;
  const cy = baseline - lockMid;
  const linkTop = tagCapTop + (CAP + DESC) * TAG_SIZE + GAP_LINK;
  const top = Math.min(cy - INK_HALF_V * size, baseline - ASC * NAME_SIZE);
  const bottom = linkTop + LINK_H;
  check(top >= SAFE16.top && bottom <= SAFE16.bottom && left >= SAFE16.left && left + width <= SAFE16.right, `the end card (${Math.round(top)}–${Math.round(bottom)}) must sit inside SAFE16`);
  layoutCache = {
    mark: { cx: left - INK_L * size + size / 2, cy, size },
    name: { cx: nameLeft + nameW / 2, capY: baseline - (CAP / 2) * NAME_SIZE },
    tagCapY: CARD_Y,
    linkY: linkTop + LINK_H / 2,
    top,
    bottom,
    centre: { x: CX, y: (top + bottom) / 2 },
  };
  return layoutCache;
};

/** The card's own slow push-in, about its middle. */
const CARD_PUSH = 0.02;
const cardPush = (f: number) => 1 + (CARD_PUSH * f) / LEN;
const onCard = (L: CardLayout, p: { x: number; y: number }, f: number) => ({
  x: L.centre.x + (p.x - L.centre.x) * cardPush(f),
  y: L.centre.y + (p.y - L.centre.y) * cardPush(f),
});

/* --------------------------------------------------------------- pieces */

/**
 * The full stop in flight at (fractional) frame f. It starts exactly where Next left it (position and
 * size), rises straight up (it sits just right of the last glyph, so rising never crosses a letter),
 * sweeps left over the line and settles into the mark from above, growing to the mark's dot size.
 *
 * Worked out in the coordinates of Next's camera layer at its last frame (S0), and drawn inside that layer,
 * so on frame 0 the dot is the very element Next drew (same box, same transform, same pixels). The map
 * to the screen is affine, so the path on screen is the same curve. It never blurs or brightens with the
 * room: the idea is the one thing that stays.
 */
const S0 = pushAt(HANDOFF);
const flyerAt = (geo: CloseGeo, L: CardLayout, f: number) => {
  const p0 = { x: geo.dot.cx, y: geo.dot.cy };
  const d0 = geo.dot.d;
  const target = onCard(L, logoDotCentre(FLYER, L.mark.cx, L.mark.cy, L.mark.size), f);
  const p1 = fromScreen(target.x, target.y, S0);
  const d1 = (L.mark.size * LOGO_DOT_D * cardPush(f)) / S0;
  // The curve's control point: just right of and well above the start, so it leaves straight up.
  const c = { x: p0.x + 40 / S0, y: Math.min(p0.y, p1.y) - 120 / S0 };
  const t = interpolate(f, [LIFT, DOCK], [0, 1], { ...clamp, easing: Easing.bezier(0.45, 0, 0.2, 1) });
  return {
    x: (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * c.x + t ** 2 * p1.x,
    y: (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * c.y + t ** 2 * p1.y,
    d: lerp(d0, d1, t),
  };
};

/**
 * Motion blur for the flying dot alone: SAMPLES copies across a 180° shutter centred on the frame, added
 * with plus-lighter inside an isolated layer (a box filter, exactly as CameraMotionBlur does for a whole
 * frame). 255 / 15 = 17, so the copies' 8-bit opacities sum back to exactly 100%. CameraMotionBlur itself
 * trims its samples for the first `0.5 × samples` frames, which is where this flight is fastest.
 */
const SAMPLES = 15;
const SHUTTER = 0.5;
const Flyer: React.FC<{ geo: CloseGeo; L: CardLayout }> = ({ geo, L }) => {
  const frame = useCurrentFrame();
  const n = frame > LIFT - SHUTTER && frame < DOCK + SHUTTER ? SAMPLES : 1;
  return (
    <CameraLayer s={S0}>
      <div style={{ position: 'absolute', inset: 0, isolation: 'isolate' }}>
        {Array.from({ length: n }, (_, k) => {
          const p = flyerAt(geo, L, n === 1 ? frame : frame + SHUTTER * ((k + 0.5) / n - 0.5));
          return (
            <Dot
              key={k}
              size={p.d}
              style={{ position: 'absolute', left: p.x - p.d / 2, top: p.y - p.d / 2, ...(n > 1 ? { opacity: 1 / n, mixBlendMode: 'plus-lighter' as const } : {}) }}
            />
          );
        })}
      </div>
    </CameraLayer>
  );
};

/** The way in: the house link pill (S17Available), ink with the arrow. */
const Link: React.FC<{ y: number; p: number }> = ({ y, p }) => (
  <div
    style={{
      position: 'absolute',
      left: CX,
      top: y,
      height: LINK_H,
      translate: '-50% -50%',
      display: 'flex',
      alignItems: 'center',
      gap: Math.round(LINK_SIZE * 0.3),
      padding: `0 ${Math.round(LINK_SIZE * 0.8)}px 0 ${Math.round(LINK_SIZE * 0.94)}px`,
      borderRadius: 999,
      background: ms.ink,
      fontFamily: font.sans,
      fontSize: LINK_SIZE,
      lineHeight: 1,
      fontWeight: 600,
      letterSpacing: '-0.02em',
      color: ms.white,
      whiteSpace: 'nowrap',
      opacity: Math.min(1, p * 1.5),
      scale: String(0.85 + 0.15 * p),
    }}
  >
    {URL_TEXT}
    <ArrowUpRight size={Math.round(LINK_SIZE * 0.86)} />
  </div>
);

const Card: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const geo = useCloseGeometry();
  if (!geo) return null;
  const L = cardLayout();

  // The morning floods the studio: it brightens and blurs, then gives way to the house ground under it,
  // as the mark assembles. The mark's own light comes up.
  const flood = interpolate(frame, [1, 14], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const room = interpolate(frame, [4, 20], [1, 0], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const glow = interpolate(frame, [10, 40], [0, 1], clamp);

  // The closing line, still on the wall, dissolving into the light word by word from the right; gone
  // before the dot, picking up speed, crosses where it was.
  const words = geo.words.length;
  const leave = (w: number) => {
    const j = words - 1 - w;
    return interpolate(frame, [1 + 0.5 * j, 5 + 0.5 * j], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  };
  const roomGone = frame > 20;
  const lineGone = frame > 5 + 0.5 * (words - 1);
  const D = L.mark.size * LOGO_DOT_D * cardPush(frame);
  const link = spring({ frame: frame - LINK_AT, fps, config: { damping: 14, mass: 0.45, stiffness: 200 }, durationInFrames: 12 });

  return (
    <>
      {roomGone ? null : (
        <CameraLayer s={pushAt(HANDOFF + frame)}>
          <Room exposure={dawnExposure(HANDOFF + frame) * (1 + 0.9 * flood)} blur={30 * flood} opacity={room} />
          <LightLift geo={geo} o={room} />
          {lineGone ? null : (
            <CloseWords
              geo={geo}
              wordStyle={(w) => {
                const q = leave(w);
                return q > 0 ? { opacity: 1 - q, filter: `blur(${(q * 10).toFixed(2)}px)`, translate: `0px ${(-q * 0.14 * geo.size).toFixed(2)}px` } : {};
              }}
            />
          )}
        </CameraLayer>
      )}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 58% 52% at 50% ${(L.mark.cy / 1080) * 100}%, ${ms.logo.a}24 0%, ${ms.logo.c}0d 38%, transparent 72%)`,
          opacity: glow,
        }}
      />

      {/* the card: name, tagline and link, under its own slow push */}
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${cardPush(frame)})`, transformOrigin: `${L.centre.x}px ${L.centre.y}px` }}>
        <Line
          text={BRAND}
          at={NAME_AT}
          arrive={ARRIVE}
          size={NAME_SIZE}
          ground="light"
          x={L.name.cx}
          y={lineYForCaps(L.name.capY, NAME_SIZE)}
          dot={false}
          push={0}
          style={{ letterSpacing: `${NAME_TRACK}em` }}
        />
        <Line text={TAGLINE.text} at={TAG_AT} arrive={ARRIVE} size={TAG_SIZE} weight={TAG_WEIGHT} ground="light" y={lineYForCaps(L.tagCapY, TAG_SIZE)} dot={false} push={0} />
        {frame >= LINK_AT ? <Link y={L.linkY} p={link} /> : null}
      </div>

      {/* the mark: two dots spring in, the idea docks into the third */}
      {JOIN.map(({ i, at }) => {
        const pop = spring({ frame: frame - at, fps, config: { damping: 11, mass: 0.45, stiffness: 200 }, durationInFrames: 16 });
        if (pop <= 0) return null;
        const c = onCard(L, logoDotCentre(i, L.mark.cx, L.mark.cy, L.mark.size), frame);
        return <Dot key={i} size={D} style={{ position: 'absolute', left: c.x - D / 2, top: c.y - D / 2, scale: String(pop), opacity: Math.min(1, pop * 1.5) }} />;
      })}
      <Flyer geo={geo} L={L} />
    </>
  );
};

/**
 * The song's last chord is the sting. One very soft pop as the mark closes: pop-1 sits near D, the chord's
 * strongest note; at 0.15 it is just under the ringing chord in its own band (measured 2026-10-12).
 */
const Sound: React.FC = () => <Sfx src={asmr.pop(1)} at={DOCK} volume={0.15} />;

export const End: React.FC = () => (
  <TStage ground="light" sfx={<Sound />}>
    <Card />
  </TStage>
);
