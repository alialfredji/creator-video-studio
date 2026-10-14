import React from 'react';
import { ArrowUpRight } from '../../../../lib/icons';
import { LOGO_DOTS, LOGO_DOT_D, logoDotCentre } from '../../../../lib/Logo';
import { font } from '../../../../theme';
import { type Cam, type Pt, INK, PAPER, SCREEN, SAFE } from '../../kit';

/**
 * THE END CARD'S TYPE, printed on the page: the Mysocial lockup (the mark beside "Mysocial", as the
 * website header and the house end card set them), the tagline under it and the way in (mysocial.io).
 *
 * Laid out in SCREEN px for the card's camera (FINAL, no float) from BR Sonoma's measured widths, then
 * printed in WORLD px under the live camera, so the type sits on the paper and floats with it. The mark's
 * three dots are drawn by the scene (idea dots on the page); this module says where they go.
 */

export const NAME = 'Mysocial';
export const URL = 'mysocial.io';
export const NAME_SIZE = 150;
const NAME_TRACK = -0.045;
export const TAG_SIZE = 70;
const TAG_WEIGHT = 600;
const TAG_TRACK = -0.02;
const PILL_SIZE = 44;
const PILL_H = Math.round(PILL_SIZE * 2.1);
/** The mark's box (screen px): the dots are LOGO_DOT_D of it across. */
export const MARK_SIZE = 168;
/**
 * BR Sonoma: the l's ascender, the cap height and the descender, as fractions of the size; and where the
 * baseline sits in a line-height-1 box (ascent 974, descent 234: half-leading −0.104 + 0.974).
 */
const BASE_IN_BOX = 0.87;
const ASC = 0.73;
const CAP = 0.7;
const DESC = 0.214;
/** The tagline's capitals sit on this line; the lockup is built above it, the pill below. */
const TAG_Y = 560;
const LOCK_GAP = 32;
const GAP_TAG = 64;
const GAP_PILL = 56;
/** The mark's drawn extent inside its box. */
const INK_HALF_V = Math.max(...LOGO_DOTS.map((p) => p.v)) + LOGO_DOT_D / 2 - 0.5;
const INK_L = Math.min(...LOGO_DOTS.map((p) => p.u)) - LOGO_DOT_D / 2;
const INK_R = Math.max(...LOGO_DOTS.map((p) => p.u)) + LOGO_DOT_D / 2;

let ctx: CanvasRenderingContext2D | null = null;
const widthCache = new Map<string, number>();
/** Advance width of `text` in BR Sonoma at `size` and `weight`, with `trackEm` letter-spacing (screen px). */
export const measure = (text: string, size: number, weight: number, trackEm: number) => {
  const key = `${text}|${size}|${weight}|${trackEm}`;
  const hit = widthCache.get(key);
  if (hit !== undefined) return hit;
  const fallback = text.length * size * 0.56 * (1 + trackEm);
  if (typeof document === 'undefined') return fallback;
  ctx = ctx ?? document.createElement('canvas').getContext('2d');
  if (!ctx) return fallback;
  const spec = `${weight} ${size}px 'BR Sonoma'`;
  ctx.font = spec;
  (ctx as unknown as { letterSpacing: string }).letterSpacing = `${trackEm * size}px`;
  const w = ctx.measureText(text).width;
  if (document.fonts.check(spec)) widthCache.set(key, w);
  return w;
};

export type CardLayout = {
  /** the mark's box: centre and size (screen px) */
  mark: { cx: number; cy: number; size: number };
  /** each logo dot's centre (screen px), LOGO_DOTS order: bottom-left, top, bottom-right */
  dots: Pt[];
  dotR: number;
  name: { left: number; baseline: number; width: number };
  tag: { cx: number; capY: number; width: number };
  pill: { cx: number; cy: number; w: number; h: number };
  top: number;
  bottom: number;
};

let cache: CardLayout | null = null;
/** The card in screen px for the card's camera. */
export const cardLayout = (tagline: string): CardLayout => {
  if (cache) return cache;
  const S = MARK_SIZE;
  const nameW = measure(NAME, NAME_SIZE, 700, NAME_TRACK);
  const width = (INK_R - INK_L) * S + LOCK_GAP + nameW;
  const left = SCREEN.cx - width / 2;
  const tagCapTop = TAG_Y - (CAP / 2) * TAG_SIZE;
  // The mark is centred on the name's ascender-to-descender middle (as the house lockup).
  const lockMid = ((ASC - DESC) / 2) * NAME_SIZE;
  const below = Math.max(INK_HALF_V * S - lockMid, DESC * NAME_SIZE);
  const baseline = tagCapTop - GAP_TAG - below;
  const cy = baseline - lockMid;
  const cx = left - INK_L * S + S / 2;
  const pillTop = tagCapTop + (CAP + DESC) * TAG_SIZE + GAP_PILL;
  const urlW = measure(URL, PILL_SIZE, 600, -0.02);
  const pillW = urlW + PILL_SIZE * (0.94 + 0.3 + 0.86 + 0.8);
  const top = Math.min(cy - INK_HALF_V * S, baseline - ASC * NAME_SIZE);
  const bottom = pillTop + PILL_H;
  const tagW = measure(tagline, TAG_SIZE, TAG_WEIGHT, TAG_TRACK);
  const inside = top >= SAFE.top && bottom <= SAFE.bottom && left >= SAFE.left && left + width <= SAFE.right && SCREEN.cx - tagW / 2 >= SAFE.left;
  if (!inside) throw new Error(`Mark: the end card (${Math.round(top)}–${Math.round(bottom)}, tagline ${Math.round(tagW)} px) must sit inside SAFE`);
  const L: CardLayout = {
    mark: { cx, cy, size: S },
    dots: LOGO_DOTS.map((_, i) => {
      const c = logoDotCentre(i, cx, cy, S);
      return [c.x, c.y] as Pt;
    }),
    dotR: (S * LOGO_DOT_D) / 2,
    name: { left: left + (INK_R - INK_L) * S + LOCK_GAP, baseline, width: nameW },
    tag: { cx: SCREEN.cx, capY: TAG_Y, width: tagW },
    pill: { cx: SCREEN.cx, cy: pillTop + PILL_H / 2, w: pillW, h: PILL_H },
    top,
    bottom,
  };
  if (typeof document !== 'undefined' && document.fonts.check(`700 ${NAME_SIZE}px 'BR Sonoma'`)) cache = L;
  return L;
};

/**
 * World-space HTML: children are positioned in world px and filmed by `cam` (the same transform Paper
 * gives its SVG), so the card's type is printed on the page. Put it in Paper's `screen` slot.
 */
export const OnPage: React.FC<{ cam: Cam; children: React.ReactNode }> = ({ cam, children }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      transformOrigin: '0 0',
      transform: `translate(${SCREEN.cx}px, ${SCREEN.cy}px) scale(${cam.zoom}) rotate(${cam.rot}deg) translate(${-cam.x}px, ${-cam.y}px)`,
      mixBlendMode: 'multiply',
    }}
  >
    {children}
  </div>
);

/** How a line arrives: it rises a little, sharpens and inks in over ARRIVE frames from `at`. */
export const ARRIVE = 6;
const arrival = (frame: number, at: number) => {
  const u = Math.max(0, Math.min(1, (frame - at) / ARRIVE));
  return 1 - Math.pow(1 - u, 3);
};

/**
 * The card's type in world px (`k` = 1 / the card camera's zoom: screen px → world px). `nameAt`,
 * `tagAt`, `pillAt` are when each starts to arrive; `pill` 0 → 1 is the pill's pop (a spring).
 */
export const CardType: React.FC<{ L: CardLayout; cam: Cam; world: (p: Pt) => Pt; k: number; frame: number; nameAt: number; tagAt: number; pillAt: number; pill: number; tagline: string }> = ({
  L,
  cam,
  world,
  k,
  frame,
  nameAt,
  tagAt,
  pillAt,
  pill,
  tagline,
}) => {
  const nameE = arrival(frame, nameAt);
  const tagE = arrival(frame, tagAt);
  const nameTop = world([L.name.left, L.name.baseline - NAME_SIZE * BASE_IN_BOX]);
  // a line-height-1 box's middle sits 0.02 em above its capitals' middle
  const tagMid = world([L.tag.cx, L.tag.capY - 0.02 * TAG_SIZE]);
  const pillC = world([L.pill.cx, L.pill.cy]);
  const line = (e: number): React.CSSProperties => ({
    opacity: e,
    transform: `translateY(${(1 - e) * 22 * k}px)`,
    filter: e < 1 ? `blur(${((1 - e) * 6 * k).toFixed(2)}px)` : undefined,
  });
  return (
    <OnPage cam={cam}>
      {frame >= nameAt ? (
        <div
          style={{
            position: 'absolute',
            left: nameTop[0],
            top: nameTop[1],
            fontFamily: font.sans,
            fontWeight: 700,
            fontSize: NAME_SIZE * k,
            lineHeight: 1,
            letterSpacing: `${NAME_TRACK}em`,
            color: INK.color,
            whiteSpace: 'nowrap',
            ...line(nameE),
          }}
        >
          {NAME}
        </div>
      ) : null}
      {frame >= tagAt ? (
        <div
          style={{
            position: 'absolute',
            left: tagMid[0],
            top: tagMid[1],
            translate: '-50% -50%',
            fontFamily: font.sans,
            fontWeight: TAG_WEIGHT,
            fontSize: TAG_SIZE * k,
            lineHeight: 1,
            letterSpacing: `${TAG_TRACK}em`,
            color: INK.color,
            whiteSpace: 'nowrap',
            ...line(tagE),
          }}
        >
          {tagline}
        </div>
      ) : null}
      {frame >= pillAt ? (
        <div
          style={{
            position: 'absolute',
            left: pillC[0],
            top: pillC[1],
            height: L.pill.h * k,
            translate: '-50% -50%',
            display: 'flex',
            alignItems: 'center',
            gap: Math.round(PILL_SIZE * 0.3) * k,
            padding: `0 ${PILL_SIZE * 0.8 * k}px 0 ${PILL_SIZE * 0.94 * k}px`,
            borderRadius: 999,
            background: INK.color,
            fontFamily: font.sans,
            fontSize: PILL_SIZE * k,
            lineHeight: 1,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            color: PAPER.ground,
            whiteSpace: 'nowrap',
            opacity: Math.min(1, pill * 1.5),
            scale: String(0.85 + 0.15 * pill),
          }}
        >
          {URL}
          <ArrowUpRight size={Math.round(PILL_SIZE * 0.86 * k)} color={PAPER.ground} />
        </div>
      ) : null}
    </OnPage>
  );
};
