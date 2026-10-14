import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { take } from '../../../films/talk/no-idea/take';
import { SAFE_CY } from '../../../lib/canvas';
import { Dot } from '../../../lib/Logo';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { ms } from '../../../theme';
import { LightSweep, springs } from '../mk/common';
import { PANEL, Panel, clamp } from '../Panel';
import { APP } from './data';

/**
 * cta: "Try it through the link in our bio." then the end card over the take's tail.
 *
 * Concepts weighed (2026-10-12):
 *   A. Lockup + link pill, tapped (built): the three gradient dots swirl in from the lens and lock
 *      into the real app icon (the film's one chime), which settles beside "Mysocial"; on "the
 *      link" a dark link pill pops in under the lockup, a cursor glides onto it and taps on
 *      "link" (a gradient ring), the pill unfurls word by word to "Link in bio" on his words; when
 *      his recording ends the card glides to the centre of the safe area and holds. (Built: it
 *      reads in 2.6 s on a phone, every part lands on a word, and it ends clean on the name and
 *      the place to tap.)
 *   B. A profile bio: a phone with a profile header, the link line in the bio, the camera pushing
 *      in as a finger taps it. (Too much UI for the seconds, and a profile layout, handle and
 *      counts we don't have in data.ts would be invented.)
 *   C. The composer from home base (Claude) folds into a link pill that drops into the bio.
 *      (A nice rhyme, but two ideas in one short beat, and the end card would start late.)
 *
 * What lands where (beat frames from his words; the take re-times them):
 *   "Try"        the dots fly in from beyond the panel, large and out of focus, swirling.
 *   "through"    they lock into the app icon's dots (chime, thump, a ring, a halo); the dark tile
 *                grows under them and the real icon (APP.icon) takes over, then slides into the
 *                lockup as "Mysocial" rises beside it.
 *   "the link"   the pill pops in under the lockup (its link glyph), a cursor glides onto it.
 *   "link"       the tap: the pill presses, a ring leaves the tip, "Link" unfurls.
 *   "in", "bio." "in", then "bio" join it: "Link in bio" (his words), a gloss runs over it.
 *   rec. ends    his window fades (TalkFilm); the card glides from the panel to SAFE_CY 845 at its
 *                own size (as "Stay consistent" cut 3 did) and holds about 1 s.
 *
 * Illustrative (staged for the film, not a product screen): the cursor and its tap, the swirl,
 * ring, halo and gloss. Real: the app icon (APP.icon, the app's own icon file) and the three-dot
 * mark. Words: his ("link in our bio" → "Link in bio") and the product's name. No numbers.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670
const C = { x: W / 2, y: H / 2 };

const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
const inOut = Easing.inOut(Easing.cubic);
const outCubic = Easing.out(Easing.cubic);

/* ------------------------------------------------------------------ timing */

/** After the recording ends (the take's tailMs) the card glides to the centre and holds. */
const TAIL = Math.round(((take.tailMs ?? 0) / 1000) * take.fps);
const CENTRE_MOVE = 22;

type Plan = { lock: number; pill: number; tap: number; inW: number; bio: number; end: number };

const plan = (at: GraphicProps['at'], frames: number): Plan => {
  const end = frames - TAIL;
  // The dots need about 8 frames to swirl in; they lock on "through" (10 in his read).
  const lock = Math.max(8, Math.min(at('through'), 16));
  // The icon needs ~16 frames to become itself and slide into the lockup before the pill comes.
  const pill = Math.max(lock + 18, at('the link') + 5);
  const tap = Math.max(pill + 2, at('link'));
  const inW = Math.max(tap + 8, at('in our'));
  const bio = Math.max(inW + 5, at('bio'));
  return { lock, pill, tap, inW, bio, end: Math.max(bio + 12, end) };
};

/* ------------------------------------------------------------------ the icon */

/**
 * The app icon (APP.icon: services/connect-mobile/assets/images/icon.png), as measured for
 * "Stay consistent" (zero/Close.tsx, 2026-10-11): three dots on #0e0e12, dots 131/512 wide,
 * centres in LOGO_DOTS order (bottom-left, top, bottom-right).
 */
const ICON_BG = '#0e0e12';
const ICON_DOTS = [
  { u: 162.69 / 512, v: 337.34 / 512 },
  { u: 255.47 / 512, v: 173.66 / 512 },
  { u: 348.31 / 512, v: 337.35 / 512 },
];
const ICON_DOT_D = 131 / 512;
const ICON_CU = (ICON_DOTS[0].u + ICON_DOTS[1].u + ICON_DOTS[2].u) / 3;
const ICON_CV = (ICON_DOTS[0].v + ICON_DOTS[1].v + ICON_DOTS[2].v) / 3;
/** iOS's corner radius for an app icon, as a share of its side. */
const ICON_R = 0.2237;
/** The icon's size where the dots lock (dead centre of the panel) and in the lockup. */
const I_HERO = 300;
const I_END = 188;

/* ------------------------------------------------------------------ the card (panel px) */

const NAME = 'Mysocial';
const NAME_SIZE = 124;
/** "Mysocial" at 124 px, BR Sonoma Bold, -0.045em (BRSonoma-Bold.otf: 4.374 em advance less 8 × 0.045). */
const NAME_W = Math.ceil((4.374 - 8 * 0.045) * NAME_SIZE);
const GAP = 38;
const LOCKUP_W = I_END + GAP + NAME_W;
const LOCKUP_L = (W - LOCKUP_W) / 2;

const PILL_H = 128;
const PILL_FONT = 64;
const GLYPH = 62;
const PILL_PAD = 52;
const PILL_GAP = 20;
const STACK_GAP = 52;
const STACK_TOP = (H - (I_END + STACK_GAP + PILL_H)) / 2;

const ICON_END = { x: LOCKUP_L + I_END / 2, y: STACK_TOP + I_END / 2 };
const NAME_X = LOCKUP_L + I_END + GAP;
const PILL_CY = STACK_TOP + I_END + STACK_GAP + PILL_H / 2;

/**
 * "Link in bio" word by word, BR Sonoma SemiBold at 64 px, -0.02em (BRSonoma-SemiBold.otf
 * advances: "Link" 2.012 em, " in" 1.102, " bio" 1.743), so each word's slot opens to its width.
 */
const TRACK = -0.02;
const WORDS = [
  { text: 'Link', w: Math.ceil((2.012 + 4 * TRACK) * PILL_FONT) },
  { text: ' in', w: Math.ceil((1.102 + 3 * TRACK) * PILL_FONT) },
  { text: ' bio', w: Math.ceil((1.743 + 4 * TRACK) * PILL_FONT) + 3 },
] as const;

/** Where the icon is and how big, from the lock: hero size dead centre, then into the lockup. */
const iconAt = (t: number, lock: number) => {
  const mv = interpolate(t, [lock + 6, lock + 17], [0, 1], { ...clamp, easing: Easing.bezier(0.3, 0.1, 0.1, 1) });
  return { x: lerp(C.x, ICON_END.x, mv), y: lerp(C.y, ICON_END.y, mv), size: lerp(I_HERO, I_END, mv), mv };
};

/* ------------------------------------------------------------------ the swirl (frame 0 → lock) */

/**
 * Each dot swirls 220° in, starting large, soft and see-through as if right at the lens, and lands on
 * its place in the icon. R0 and the start size keep every dot (and its trail) inside the panel.
 */
const SWIRL = (220 * Math.PI) / 180;
const R0 = 236;
const D0 = 1.8;

const dotAt = (k: number, t: number, lock: number) => {
  const u = interpolate(t, [0, lock], [0, 1], clamp);
  const e = Easing.bezier(0.3, 0, 0.2, 1)(u);
  const gx = C.x + (ICON_CU - 0.5) * I_HERO;
  const gy = C.y + (ICON_CV - 0.5) * I_HERO;
  const tx = (ICON_DOTS[k].u - ICON_CU) * I_HERO;
  const ty = (ICON_DOTS[k].v - ICON_CV) * I_HERO;
  const a = Math.atan2(ty, tx) - SWIRL * (1 - e);
  const r = lerp(R0, Math.hypot(tx, ty), e);
  return { x: gx + r * Math.cos(a), y: gy + r * Math.sin(a), d: ICON_DOT_D * I_HERO * lerp(D0, 1, e), blur: 14 * Math.pow(1 - e, 1.5) };
};

const Swirl: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  if (t >= p.lock) return null;
  const o = interpolate(t, [0, 3], [0.25, 1], clamp);
  return (
    <>
      {[0, 1, 2].map((k) => {
        const q = dotAt(k, t, p.lock);
        // Light trails behind each dot while it moves.
        const ghosts = Array.from({ length: 8 }, (_, j) => {
          if (t - (j + 1) * 0.28 < 0) return null;
          const g = dotAt(k, t - (j + 1) * 0.28, p.lock);
          const moved = Math.hypot(q.x - g.x, q.y - g.y);
          const go = interpolate(moved, [3, 20], [0, 0.2], clamp) * (1 - (j + 1) / 9) * o;
          return go > 0.01 ? <Dot key={`g${j}`} size={g.d} style={{ position: 'absolute', left: g.x - g.d / 2, top: g.y - g.d / 2, opacity: go, filter: `blur(${(4 + g.blur + j).toFixed(1)}px)` }} /> : null;
        });
        return (
          <React.Fragment key={k}>
            {ghosts}
            <Dot size={q.d} style={{ position: 'absolute', left: q.x - q.d / 2, top: q.y - q.d / 2, opacity: o, filter: q.blur > 0.3 ? `blur(${q.blur.toFixed(2)}px)` : undefined }} />
          </React.Fragment>
        );
      })}
    </>
  );
};

/* ------------------------------------------------------------------ pieces */

/** From the lock: the dark tile grows under the dots, the real icon takes over, it slides into the lockup. */
const Icon: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (t < p.lock) return null;
  const L = p.lock;
  const ic = iconAt(t, L);
  const tile = spring({ frame: t - L - 1, fps, config: { damping: 15, mass: 0.6, stiffness: 190 }, durationInFrames: 14 });
  const tileScale = 0.74 + 0.26 * tile;
  const radius = lerp(50, ICON_R * 100, Math.min(1, tile));
  const tileO = interpolate(tile, [0, 0.1], [0, 1], clamp);
  // The real icon comes in opaque under the drawn dots (which already sit on its dots), then the drawn dots fade off it.
  const png = interpolate(t, [L + 5, L + 7], [0, 1], clamp);
  const real = interpolate(t, [L + 8, L + 12], [0, 1], clamp);
  const pulse = 1 + 0.1 * Math.exp(-(t - L) / 4) * Math.sin((Math.PI * (t - L)) / 6);
  const s = ic.size;
  const shadow = `0 ${(0.12 * s).toFixed(1)}px ${(0.26 * s).toFixed(1)}px rgba(14,14,18,${(0.26 * tileO).toFixed(3)}), 0 ${(0.03 * s).toFixed(1)}px ${(0.07 * s).toFixed(1)}px rgba(14,14,18,${(0.14 * tileO).toFixed(3)})`;
  // A gloss across the icon once the card has settled in the centre, so the hold is never a screenshot.
  const gloss = interpolate(t, [p.end + CENTRE_MOVE + 2, p.end + CENTRE_MOVE + 20], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', left: ic.x - s / 2, top: ic.y - s / 2, width: s, height: s }}>
      <div style={{ position: 'absolute', inset: 0, scale: String(tileScale), borderRadius: `${radius}%`, background: ICON_BG, opacity: tileO, boxShadow: shadow }} />
      <div style={{ position: 'absolute', inset: 0, scale: String(tileScale), borderRadius: `${radius}%`, overflow: 'hidden', opacity: png }}>
        <Img src={staticFile(APP.icon)} style={{ width: '100%', height: '100%', display: 'block' }} />
        <LightSweep p={gloss} angle={20} width={0.4} color="255,255,255" opacity={0.28} />
      </div>
      {real < 1 ? (
        <div style={{ position: 'absolute', inset: 0, scale: String(pulse), opacity: 1 - real }}>
          {ICON_DOTS.map((dot, k) => {
            const d = ICON_DOT_D * s;
            return <Dot key={k} size={d} style={{ position: 'absolute', left: dot.u * s - d / 2, top: dot.v * s - d / 2 }} />;
          })}
        </div>
      ) : null}
    </div>
  );
};

/** On the lock a ring in the mark's gradient leaves it. */
const LockRing: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const a = interpolate(t, [p.lock, p.lock + 15], [0, 1], clamp);
  if (a <= 0 || a >= 1) return null;
  const r = lerp(I_HERO * 0.45, H / 2 - 30, outCubic(a));
  const w = 7 - 5 * a;
  return (
    <svg width={2 * (r + w)} height={2 * (r + w)} style={{ position: 'absolute', left: C.x - r - w, top: C.y - r - w, overflow: 'visible', opacity: 0.85 * Math.pow(1 - a, 1.5) }}>
      <defs>
        <linearGradient id="cta-lock-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={ms.logo.a} />
          <stop offset="0.52" stopColor={ms.logo.b} />
          <stop offset="1" stopColor={ms.logo.c} />
        </linearGradient>
      </defs>
      <circle cx={r + w} cy={r + w} r={r} fill="none" stroke="url(#cta-lock-ring)" strokeWidth={w} />
    </svg>
  );
};

/** An ellipse inscribed in the panel, solid in the middle and gone at every edge, so the light never shows the panel's rectangle. */
const SOFT = 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 52%, rgba(0,0,0,0.6) 72%, transparent 100%)';

/** Atmosphere: a halo blooms behind the mark on the lock and stays, faint, behind the icon. */
const Halo: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const L = p.lock;
  const ic = t >= L ? iconAt(t, L) : { x: C.x, y: C.y };
  // It follows the icon into the lockup and is gone once the name is in, so the end card stays even.
  const o = interpolate(t, [L - 6, L, L + 3, L + 22, L + 34], [0, 0.6, 1, 0.4, 0], clamp);
  const r = interpolate(t, [L - 6, L, L + 4, L + 24], [180, 300, 420, 280], clamp);
  if (o <= 0) return null;
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', WebkitMaskImage: SOFT, maskImage: SOFT }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: o,
          background: `radial-gradient(circle ${r.toFixed(1)}px at ${ic.x.toFixed(1)}px ${ic.y.toFixed(1)}px, rgba(255,255,255,0.95) 0%, rgba(214,240,255,0.7) 28%, rgba(86,204,242,0.2) 58%, rgba(86,204,242,0) 100%)`,
        }}
      />
    </div>
  );
};

/** "Mysocial" rising out of its slot beside the icon. */
const Name: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  const from = p.lock + 10;
  if (t < from) return null;
  const r = spring({ frame: t - from, fps, config: { damping: 200, mass: 0.5, stiffness: 170 }, durationInFrames: 12 });
  const h = NAME_SIZE * 1.3;
  return (
    <div style={{ position: 'absolute', left: NAME_X - 8, top: ICON_END.y - h / 2, width: NAME_W + 30, height: h, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: 8,
          top: (h - NAME_SIZE) / 2 - NAME_SIZE * 0.02,
          fontSize: NAME_SIZE,
          lineHeight: `${NAME_SIZE}px`,
          fontWeight: 700,
          letterSpacing: '-0.045em',
          color: ms.ink,
          whiteSpace: 'pre',
          translate: `0px ${((1 - r) * h).toFixed(2)}px`,
          opacity: interpolate(r, [0, 0.3], [0, 1], clamp),
        }}
      >
        {NAME}
      </div>
    </div>
  );
};

/** The link glyph (two chain links), white on the dark pill. */
const LinkGlyph: React.FC = () => (
  <svg width={GLYPH} height={GLYPH} viewBox="0 0 24 24" fill="none" style={{ display: 'block', flexShrink: 0 }}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" stroke={ms.white} strokeWidth={2.3} strokeLinecap="round" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke={ms.white} strokeWidth={2.3} strokeLinecap="round" />
  </svg>
);

/** The pill's width and its parts at frame t: the glyph alone until the tap, then each word's slot opening on its word. */
const pillAt = (t: number, p: Plan, fps: number) => {
  const open = (at: number) => spring({ frame: t - at, fps, config: { damping: 200, mass: 0.5, stiffness: 190 }, durationInFrames: 9 });
  const words = [open(p.tap + 2), open(p.inW), open(p.bio)];
  const label = WORDS.reduce((s, w, i) => s + w.w * words[i], 0);
  const lead = interpolate(words[0], [0, 1], [0, 1], clamp);
  const pad = lerp((PILL_H - GLYPH) / 2, PILL_PAD, lead);
  const gap = PILL_GAP * lead;
  return { words, label, pad, gap, width: 2 * pad + GLYPH + gap + label };
};

/** The tap point: the glyph's centre the moment the cursor presses it (the pill is still a circle then). */
const TAP = { x: C.x + 8, y: PILL_CY + 6 };

const Pill: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = p.pill - 7;
  if (t < enter) return null;
  const pop = spring({ frame: t - enter, fps, config: springs.pop, durationInFrames: 18 });
  const q = pillAt(t, p, fps);
  // The press: down over 2 frames on the tap, back with a little give.
  const press = t < p.tap - 1 ? 0 : t < p.tap + 1 ? interpolate(t, [p.tap - 1, p.tap + 1], [0, 1], clamp) : spring({ frame: t - p.tap - 1, fps, config: { damping: 12, mass: 0.5, stiffness: 220 }, durationInFrames: 12 }) * -1 + 1;
  const scale = (0.45 + 0.55 * pop) * (1 - 0.07 * press);
  const lit = interpolate(t, [p.tap, p.tap + 2, p.tap + 10], [0, 1, 0], clamp);
  const gloss = interpolate(t, [p.bio + 6, p.bio + 22], [0, 1], clamp);
  return (
    <div
      style={{
        position: 'absolute',
        left: C.x - q.width / 2,
        top: PILL_CY - PILL_H / 2,
        width: q.width,
        height: PILL_H,
        boxSizing: 'border-box',
        paddingLeft: q.pad,
        borderRadius: PILL_H / 2,
        background: ms.ink,
        boxShadow: `0 22px 50px rgba(29,29,31,${(0.2 + 0.1 * lit).toFixed(3)}), 0 6px 14px rgba(29,29,31,0.12), 0 0 0 ${(5 * lit).toFixed(1)}px rgba(86,204,242,${(0.35 * lit).toFixed(3)})`,
        display: 'flex',
        alignItems: 'center',
        overflow: 'hidden',
        scale: String(scale),
        translate: `0px ${((1 - Math.min(1, pop)) * 26).toFixed(2)}px`,
        opacity: interpolate(pop, [0, 0.25], [0, 1], clamp),
      }}
    >
      <LinkGlyph />
      <div style={{ width: q.gap, flexShrink: 0 }} />
      {WORDS.map((w, i) => (
        <div key={w.text} style={{ width: w.w * q.words[i], height: PILL_FONT * 1.2, overflow: 'hidden', flexShrink: 0, position: 'relative' }}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: PILL_FONT * 0.1,
              fontSize: PILL_FONT,
              lineHeight: `${PILL_FONT}px`,
              fontWeight: 600,
              letterSpacing: `${TRACK}em`,
              color: ms.white,
              whiteSpace: 'pre',
              translate: `0px ${((1 - q.words[i]) * PILL_FONT * 0.9).toFixed(2)}px`,
              opacity: interpolate(q.words[i], [0, 0.4], [0, 1], clamp),
            }}
          >
            {w.text}
          </div>
        </div>
      ))}
      <LightSweep p={gloss} angle={20} width={0.35} color="255,255,255" opacity={0.22} />
    </div>
  );
};

/** A pointer, tip at its origin. Illustrative: the tap is staged, not a recording. */
const Pointer: React.FC = () => (
  <svg width={52} height={76} viewBox="0 0 22 32" style={{ position: 'absolute', left: -3.5, top: -3.5, overflow: 'visible', filter: 'drop-shadow(0 6px 10px rgba(29,29,31,0.28))' }}>
    <path d="M1.5 1.5 L1.5 24.6 L7.3 19.4 L11 28.3 L14.7 26.8 L11 18.1 L18.5 18.1 Z" fill={ms.ink} stroke={ms.white} strokeWidth={1.7} strokeLinejoin="round" />
  </svg>
);

/** The cursor glides in on a slight arc, taps the pill on "link" and gets out of the way as the label unfurls. */
const Cursor: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const a0 = p.tap - 10;
  const leave = p.tap + 1;
  const OUT = 11;
  if (t < a0 || t > leave + OUT) return null;
  const from = { x: W - 170, y: H - 110 }; // the pointer (76 px tall) stays inside the panel
  const away = { x: W - 120, y: H - 110 };
  let x: number;
  let y: number;
  if (t <= p.tap) {
    const u = interpolate(t, [a0, p.tap - 1], [0, 1], { ...clamp, easing: outCubic });
    x = lerp(from.x, TAP.x, u);
    y = lerp(from.y, TAP.y, u) + Math.sin(Math.PI * u) * -40;
  } else {
    const u = interpolate(t, [leave, leave + OUT], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
    x = lerp(TAP.x, away.x, u);
    y = lerp(TAP.y, away.y, u) + Math.sin(Math.PI * u) * 24;
  }
  const o = Math.min(interpolate(t, [a0, a0 + 3], [0, 1], clamp), interpolate(t, [leave + 4, leave + OUT], [1, 0], clamp));
  const press = interpolate(t, [p.tap - 1, p.tap, p.tap + 4], [1, 0.84, 1], clamp);
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity: o, scale: String(press), transformOrigin: '0 0' }}>
      <Pointer />
    </div>
  );
};

/** The tap's ring, leaving the tip. */
const TapRing: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const a = interpolate(t, [p.tap, p.tap + 16], [0, 1], clamp);
  if (a <= 0 || a >= 1) return null;
  const r = lerp(22, 118, outCubic(a));
  const w = 6 - 4 * a;
  return (
    <svg width={2 * (r + w)} height={2 * (r + w)} style={{ position: 'absolute', left: TAP.x - r - w, top: TAP.y - r - w, overflow: 'visible', opacity: 0.9 * Math.pow(1 - a, 1.4) }}>
      <defs>
        <linearGradient id="cta-tap-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={ms.logo.a} />
          <stop offset="0.52" stopColor={ms.logo.b} />
          <stop offset="1" stopColor={ms.logo.c} />
        </linearGradient>
      </defs>
      <circle cx={r + w} cy={r + w} r={r} fill="none" stroke="url(#cta-tap-ring)" strokeWidth={w} />
    </svg>
  );
};

/* ------------------------------------------------------------------ the glide to the centre */

/**
 * After his recording ends (the take's tailMs) his window fades out and the end card glides from
 * the panel to the centre of the platform's safe area (lib/canvas SAFE_CY 845, not the canvas's
 * 960: the button rail starts below y 900), at its own size, then holds. Copied from
 * zero/Close.tsx (Mustafa on "Stay consistent" cut 2: "I want it to be animated to the center").
 */
const CENTRE_DY = SAFE_CY - (PANEL.top + C.y);

const ToCentre: React.FC<{ p: Plan; children: React.ReactNode }> = ({ p, children }) => {
  const t = useCurrentFrame();
  const m = TAIL > 0 ? interpolate(t, [p.end, p.end + CENTRE_MOVE], [0, 1], { ...clamp, easing: inOut }) : 0;
  return <div style={{ position: 'absolute', inset: 0, translate: `0px ${(CENTRE_DY * m).toFixed(1)}px` }}>{children}</div>;
};

/** A very slow push over the whole beat, so nothing is a screenshot; slow enough that the card reads as still. */
const Breath: React.FC<{ frames: number; children: React.ReactNode }> = ({ frames, children }) => {
  const t = useCurrentFrame();
  const s = interpolate(t, [0, Math.max(1, frames)], [0.985, 1.012], clamp);
  return <div style={{ position: 'absolute', inset: 0, scale: String(s), transformOrigin: `${C.x}px ${C.y}px` }}>{children}</div>;
};

/* ------------------------------------------------------------------ sound */

const Sounds: React.FC<{ p: Plan }> = ({ p }) => {
  const L = p.lock;
  return (
    <>
      {/* the dots swirling in, rising pops as they near the mark */}
      <Sfx src={asmr.swishSoft} at={0} volume={0.16} />
      {[0, 1, 2].map((i) => <Sfx key={`d${i}`} src={asmr.pop(1 + i)} at={L - 6 + i * 2} volume={0.24} />)}
      {/* the lock: the film's one chime, a soft thump under it */}
      <Sfx src={asmr.chime} at={L} volume={0.42} />
      <Sfx src={asmr.thump} at={L} volume={0.28} />
      {/* the icon slides into the lockup, the name rises */}
      <Sfx src={asmr.swishSoft} at={L + 7} volume={0.12} />
      <Sfx src={asmr.tick(1)} at={L + 17} volume={0.12} />
      {/* the pill pops in, the tap, each word landing */}
      <Sfx src={asmr.pop(3)} at={p.pill - 3} volume={0.24} />
      <Sfx src={asmr.tap(1)} at={p.tap} volume={0.36} />
      <Sfx src={asmr.tick(2)} at={p.tap + 1} volume={0.14} />
      <Sfx src={asmr.tick(3)} at={p.inW + 2} volume={0.12} />
      <Sfx src={asmr.tick(0)} at={p.bio + 2} volume={0.14} />
      {/* the glide is a camera move: a soft air whoosh peaking mid-move, a tick as it settles */}
      {TAIL > 0 ? (
        <>
          <Sfx src={whoosh.air.src} at={Math.max(0, p.end + Math.round(CENTRE_MOVE / 2) - Math.round(whoosh.air.peak * 30))} volume={0.14} />
          <Sfx src={asmr.tick(2)} at={p.end + CENTRE_MOVE} volume={0.14} />
        </>
      ) : null}
    </>
  );
};

/* ------------------------------------------------------------------ the scene */

export const Cta: React.FC<GraphicProps> = ({ at, frames }) => {
  const p = plan(at, frames);
  return (
    <Panel drift={false} sfx={<Sounds p={p} />}>
      <ToCentre p={p}>
        <Breath frames={frames}>
          <Halo p={p} />
          <LockRing p={p} />
          <Swirl p={p} />
          <Icon p={p} />
          <Name p={p} />
          <Pill p={p} />
          <TapRing p={p} />
          <Cursor p={p} />
        </Breath>
      </ToCentre>
    </Panel>
  );
};
