import React, { useContext } from 'react';
import { Easing, Img, interpolate, interpolateColors, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps, LAYOUT } from '../../../films/talk/lib';
import { take } from '../../../films/talk/claude-machine/take';
import { SAFE_CY } from '../../../lib/canvas';
import { Dot, LOGO_DOTS, LOGO_DOT_D } from '../../../lib/Logo';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { LogoSting, StingVariantContext } from '../../../lib/sting';
import { ms } from '../../../theme';
import { keys, springs } from '../mk/common';
import { PANEL, Panel, Ring, clamp } from '../Panel';
import { APP } from './data';

/**
 * cta: "If you wanna try it, start with Mysocial through the link in our bio." then the film's
 * close over the take's 3 s tail.
 *
 * Cut 5 (2026-10-12, Mustafa: "I don't want it to be a bell-like hit. I want it to be this cinematic
 * ending we had in the media kit video"): no bell anywhere and no light sweep. While he speaks it is
 * simple and readable (the audience is marketing managers, CEOs and GTM teams: premium, calm); after
 * his last word the media-kit film's close plays (kit/talk/mk/Close.tsx, its approach copied here).
 *
 * Concepts weighed for the speech part (2026-10-12):
 *   A. The product, then the link (built): the real app icon floats in and lifts on "try it", "Start
 *      with Mysocial" lands word by word under it, then both fold into a generic bio row (the icon
 *      becomes its picture, the line its link) and a finger taps the link on "link". (Built: one
 *      object at a time, every word he says on screen, nothing to decode.)
 *   B. The bio row from the first frame, the words typing into its link. (Small type for 4 s, and
 *      "try it" has no picture.)
 *   C. A phone with the profile, a finger scrolling to the link. (Too much UI, too close to "Stay
 *      consistent"'s Store phone.)
 *   The cut-1 machine (a dial with three arms that locked into the mark on "Mysocial" with a bell) is
 *   gone: the mark now forms once, at the end, from depth.
 *
 * What lands where (beat frames from his words; the take re-times them):
 *   frame 0     the app icon floats in from depth, turning to face the lens.
 *   "try it"    it lifts toward the lens (a soft pop).
 *   "start"     "Start" rises under it, "with" on "with", "Mysocial" on "Mysocial" (soft ticks, a pop).
 *   "through"   icon and line fold into a bio row: the icon becomes its round picture, the line its
 *               link (blue, a link glyph), the name "Mysocial" rises above the link.
 *   "the link"  a finger comes in over the row.  "link": it taps the link (press, a ring).
 *   "bio."      the row falls back into depth as three dots come out of it toward the lens on a
 *               helix (rack focus, light trails); the choir sting begins to swell.
 *   rec. ends   his window fades (TalkFilm, 14 frames); the camera creeps in and tilts down to the
 *               centre of the safe area as the dots hang one breath in a loose triangle.
 *   lock        once his window has gone (frame 160 on his take) they snap into the mark dead centre of
 *               the safe area (canvas y 845) on the house choir sting (lib/sting "C", his pick for films
 *               without music); light blooms out and a ring leaves the mark (no glint).
 *   after       the camera pulls back to the end card: the mark, "Mysocial" letter by letter, the dark
 *               "Link in bio" pill opening out of a dot; it holds still for the last ~1 s.
 *
 * Window and captions: until his recording ends nothing leaves the panel (the captions sit under it);
 * until his window has faded nothing reaches it (the dots' flight is framed high and the light is
 * masked above it), checked frame by frame. Only then does the close use the full canvas.
 *
 * Illustrative (drawn for the film, not product UI): the bio row is a generic profile drawn for the
 * moment (no platform's chrome, no handle, no URL, no counts: the app icon as its picture, the
 * product's name, a link titled with his words); the finger and its tap are staged; the dots' flight
 * is the house logo reveal. Real: the app icon (APP.icon, the app's own icon file) and the three-dot
 * mark (LOGO_DOTS). Words: his ("Start with Mysocial", "link in our bio" → "Link in bio") and the
 * product's name. No numbers.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670
const C = { x: W / 2, y: H / 2 };

const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
const inOut = Easing.inOut(Easing.cubic);
const outCubic = Easing.out(Easing.cubic);
/** 0 → 1 between frames a and b (a < b), eased. */
const ramp = (t: number, a: number, b: number, easing: (x: number) => number = inOut) => interpolate(t, [a, b], [0, 1], { ...clamp, easing });

/* ------------------------------------------------------------------ timing */

/** The take's tail after his last word (3 s): the window fades over its first 14 frames (TalkFilm), the close fills the rest. */
const TAIL = Math.round(((take.tailMs ?? 0) / 1000) * take.fps);
const WINDOW_FADE = 14;

type Plan = { tryIt: number; start: number; withW: number; brand: number; fold: number; enter: number; tap: number; bio: number; recEnd: number; clear: number; lock: number };

const plan = (at: GraphicProps['at'], frames: number): Plan => {
  const tryIt = at('try it');
  const start = Math.max(tryIt + 6, at('start with'));
  const withW = Math.max(start + 4, at('with Mysocial'));
  const brand = Math.max(withW + 4, at('Mysocial through'));
  // "Mysocial" holds a moment as a line before it folds into the bio row.
  const fold = Math.max(brand + 14, at('through the'));
  const enter = Math.max(fold + 12, at('the link'));
  const tap = Math.max(enter + 10, at('link in our'));
  const bio = Math.max(tap + 8, at('bio'));
  // His recording ends here (the window starts to fade) and is gone WINDOW_FADE frames later.
  const recEnd = frames - TAIL;
  const clear = recEnd + WINDOW_FADE - 1;
  // The flight runs 41 frames from the first dot's launch to the lock: launched around "bio.", it
  // locks once his window has gone, and leaves the end card ~1 s to hold still.
  const lock = Math.min(frames - 60, Math.max(bio + 39, clear + 8));
  return { tryIt, start, withW, brand, fold, enter, tap, bio, recEnd, clear, lock };
};

/* ------------------------------------------------------------------ type (BR Sonoma, measured from the .otf files) */

/** At line-height 1 BR Sonoma's baseline sits 0.87 em below the line box's top (hhea 974 / −234), so 0.37 em below its centre. */
const BASE = 0.37;
const CAP = 0.7;
/** 'l' and 'h' reach 0.73 em, 'y' drops 0.211 em. */
const ASC = 0.73;
const DESC = 0.211;
/** "Mysocial", Bold, −0.045em: 4.014 em. "Start with " SemiBold −0.03em + "Mysocial": 8.694 em. "Link in bio" SemiBold −0.02em: 4.637 em. */
const NAME_EM = 4.014;
const HEAD_EM = 8.694;
const PILL_TEXT_EM = 4.637;

/* ------------------------------------------------------------------ the speech part's layout (panel px) */

/** The app icon and "Start with Mysocial" under it, centred in the panel as one block. */
const ICON = 220;
const ICON_R = 0.2237;
const LINE_SIZE = 84;
const LINE_GAP = 54;
const BLOCK_TOP = C.y - (ICON + LINE_GAP + (ASC + DESC) * LINE_SIZE) / 2;
/** The icon alone is centred; it rises to ICON_Y when the line comes in under it. */
const ICON_Y = BLOCK_TOP + ICON / 2;
const LINE_Y = BLOCK_TOP + ICON + LINE_GAP + ASC * LINE_SIZE - BASE * LINE_SIZE;

/** The bio row: a white card, the picture on the left, the name over the link. */
const CARD = { x: 36, w: 868, h: 244, r: 46 };
const CARD_Y = C.y - CARD.h / 2;
const AV = { d: 160, cx: CARD.x + 44 + 80, cy: C.y };
const COL = AV.cx + AV.d / 2 + 40;
const NAME_SIZE = 64;
const LINK_SIZE = 50;
const LINK_GLYPH = 46;
const LINK_GAP = 14;
const BIO_GAP = 26;
const BIO_TOP = C.y - ((ASC + DESC) * NAME_SIZE + BIO_GAP + (CAP + DESC) * LINK_SIZE) / 2;
const NAME_BASE = BIO_TOP + ASC * NAME_SIZE;
const NAME_Y = NAME_BASE - BASE * NAME_SIZE;
const NAME_CX = COL + (NAME_EM * NAME_SIZE) / 2;
const LINK_BASE = NAME_BASE + DESC * NAME_SIZE + BIO_GAP + CAP * LINK_SIZE;
const LINK_Y = LINK_BASE - BASE * LINK_SIZE;
const LINK_TEXT_X = COL + LINK_GLYPH + LINK_GAP;
const LINK_CX = LINK_TEXT_X + (HEAD_EM * LINK_SIZE) / 2;
/** The glyph sits on the link's x-height. */
const LINK_GLYPH_Y = LINK_BASE - 0.27 * LINK_SIZE;
/** Where the finger presses: the end of the link, a little low, so most of "Mysocial" stays readable under the press. */
const CONTACT = { x: LINK_TEXT_X + 0.98 * HEAD_EM * LINK_SIZE, y: LINK_Y + 10 };

const LINK_BLUE = ms.logo.c;

/* ------------------------------------------------------------------ the speech part */

/** On "bio." the row falls back into depth: the camera goes past it toward where the dots come from. */
const awayAt = (t: number, p: Plan) => ramp(t, p.bio + 1, p.bio + 8, Easing.in(Easing.quad));

/**
 * The app icon (APP.icon, the app's own icon file): floats in from depth turning to face the lens, lifts
 * on "try it", rises to make room for the line on "start", and on "through" becomes the bio row's round
 * picture.
 */
const Hero: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Already on its way at the cut (the spring starts 4 frames before the beat), so frame 0 is never empty.
  const arrive = spring({ frame: t + 4, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 14 });
  const lift = spring({ frame: t - p.tryIt, fps, config: springs.pop, durationInFrames: 22 });
  const up = ramp(t, p.start, p.start + 12);
  // The fold: heads left first (x eases out) so it is clear of the line rising beside it.
  const f = ramp(t, p.fold, p.fold + 14);
  const x = lerp(C.x, AV.cx, ramp(t, p.fold, p.fold + 14, outCubic));
  const y = lerp(lerp(C.y, ICON_Y, up), AV.cy, f);
  const size = lerp(ICON, AV.d, f);
  const radius = lerp(ICON_R * 100, 50, f);
  // Lifted toward the lens on "try it", set down again as it becomes the picture.
  const l = lift * (1 - f);
  const turn = lerp(-16, 0, ramp(t, 0, p.start, Easing.out(Easing.quad)));
  return (
    <div
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        transform: `translateZ(${((1 - arrive) * -420 + 30 * l).toFixed(1)}px) rotateY(${(turn * (1 - f)).toFixed(2)}deg) rotateX(${((1 - arrive) * 14).toFixed(2)}deg) translateY(${(-10 * l).toFixed(1)}px)`,
        opacity: interpolate(arrive, [0, 0.3], [0, 1], clamp),
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: `${radius}%`,
          overflow: 'hidden',
          boxShadow: `0 ${(0.14 * size * (1 + 0.5 * l)).toFixed(1)}px ${(0.3 * size * (1 + 0.4 * l)).toFixed(1)}px rgba(14,14,18,${(0.22 + 0.06 * l - 0.08 * f).toFixed(3)}), 0 ${(0.03 * size).toFixed(1)}px ${(0.07 * size).toFixed(1)}px rgba(14,14,18,0.12)`,
        }}
      >
        <Img src={staticFile(APP.icon)} style={{ width: '100%', height: '100%', display: 'block' }} />
      </div>
    </div>
  );
};

/**
 * "Start with Mysocial" (his words): word by word as he says them, then the bio row's link. One element
 * drawn at the line's size and scaled down for the link, so the line visibly becomes it.
 */
const WORDS: Array<{ text: string; weight: number; track: string; key: 'start' | 'withW' | 'brand' }> = [
  { text: 'Start ', weight: 600, track: '-0.03em', key: 'start' },
  { text: 'with ', weight: 600, track: '-0.03em', key: 'withW' },
  { text: 'Mysocial', weight: 700, track: '-0.045em', key: 'brand' },
];

const Line: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (t < p.start) return null;
  // Two frames behind the icon on the fold, so the icon has passed before the line rises into the row.
  const f = ramp(t, p.fold + 2, p.fold + 14);
  const press = interpolate(t, [p.tap - 1, p.tap + 1, p.tap + 9], [0, 1, 0], clamp);
  const x = lerp(C.x, LINK_CX, f);
  const y = lerp(LINE_Y, LINK_Y, f);
  const s = lerp(1, LINK_SIZE / LINE_SIZE, f) * (1 - 0.03 * press);
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${s.toFixed(4)})`, fontSize: LINE_SIZE, lineHeight: 1, whiteSpace: 'pre' }}>
      {WORDS.map((w) => {
        const r = spring({ frame: t - p[w.key], fps, config: springs.settle, durationInFrames: 12 });
        const color = interpolateColors(f, [0, 1], [w.key === 'brand' ? ms.ink : ms.ink2, LINK_BLUE]);
        return (
          <span key={w.key} style={{ display: 'inline-block', fontWeight: w.weight, letterSpacing: w.track, color, opacity: interpolate(r, [0, 0.35], [0, 1], clamp), translate: `0px ${((1 - r) * 0.42).toFixed(3)}em`, whiteSpace: 'pre' }}>
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

/** The bio row's name, "Mysocial", rising above the link once the icon has passed. */
const Name: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (t < p.fold + 8) return null;
  const r = spring({ frame: t - (p.fold + 9), fps, config: springs.settle, durationInFrames: 12 });
  return (
    <div
      style={{
        position: 'absolute',
        left: NAME_CX,
        top: NAME_Y + (1 - r) * 22,
        transform: 'translate(-50%, -50%)',
        fontSize: NAME_SIZE,
        fontWeight: 700,
        letterSpacing: '-0.045em',
        lineHeight: 1,
        whiteSpace: 'pre',
        color: ms.ink,
        opacity: interpolate(r, [0, 0.35], [0, 1], clamp),
      }}
    >
      Mysocial
    </div>
  );
};

/** A link glyph (two chain halves), as the kit's link pill draws it. */
const LinkGlyph: React.FC<{ size: number; color: string; width?: number }> = ({ size, color, width = 2.3 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ display: 'block' }}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" stroke={color} strokeWidth={width} strokeLinecap="round" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke={color} strokeWidth={width} strokeLinecap="round" />
  </svg>
);

/** The link's glyph, rising in front of it with the row. */
const Glyph: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (t < p.fold + 9) return null;
  const r = spring({ frame: t - (p.fold + 10), fps, config: springs.settle, durationInFrames: 12 });
  return (
    <div style={{ position: 'absolute', left: COL, top: LINK_GLYPH_Y - LINK_GLYPH / 2 + (1 - r) * 22, width: LINK_GLYPH, height: LINK_GLYPH, opacity: interpolate(r, [0, 0.35], [0, 1], clamp) }}>
      <LinkGlyph size={LINK_GLYPH} color={LINK_BLUE} />
    </div>
  );
};

/** The bio row's card (illustrative, a generic profile row): in on "through", pressed on "link". */
const Card: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const inn = ramp(t, p.fold + 1, p.fold + 12);
  if (inn <= 0) return null;
  const press = interpolate(t, [p.tap - 1, p.tap + 1, p.tap + 16], [0, 1, 0], clamp);
  // The pressed link: a soft highlight behind it, as a tapped link shows.
  const hl = { x: COL - 18, y: LINK_Y - 40, w: LINK_GLYPH + LINK_GAP + HEAD_EM * LINK_SIZE + 36, h: 84 };
  return (
    <div
      style={{
        position: 'absolute',
        left: CARD.x,
        top: CARD_Y,
        width: CARD.w,
        height: CARD.h,
        borderRadius: CARD.r,
        background: ms.white,
        border: `1px solid ${ms.line}`,
        boxShadow: '0 34px 80px rgba(29,29,31,0.12), 0 8px 20px rgba(29,29,31,0.06)',
        opacity: inn,
        scale: String(lerp(0.94, 1, inn)),
        transform: 'translateZ(-1px)',
      }}
    >
      {press > 0 ? (
        <div style={{ position: 'absolute', left: hl.x - CARD.x, top: hl.y - CARD_Y, width: hl.w, height: hl.h, borderRadius: 22, background: `rgba(37,110,255,${(0.1 * press).toFixed(3)})` }} />
      ) : null}
    </div>
  );
};

/* ------------------------------------------------------------------ the finger (illustrative) */

/** A fingertip seen from above, pointing up; its contact point is the element's origin (as zero/Store.tsx draws it; nobody in particular). */
const Finger: React.FC = () => (
  <svg width={150} height={600} viewBox="0 0 150 600" style={{ position: 'absolute', left: -75, top: -40, overflow: 'visible' }}>
    <defs>
      <linearGradient id="cta-skin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#a4654a" />
        <stop offset="0.24" stopColor="#d49c7e" />
        <stop offset="0.52" stopColor="#e7b497" />
        <stop offset="0.8" stopColor="#cf977a" />
        <stop offset="1" stopColor="#965a41" />
      </linearGradient>
      <linearGradient id="cta-skin-v" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
        <stop offset="0.25" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#3a1f12" stopOpacity="0.22" />
      </linearGradient>
      <linearGradient id="cta-nail" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f8e6dd" />
        <stop offset="0.22" stopColor="#efc9b8" />
        <stop offset="1" stopColor="#dda28c" />
      </linearGradient>
    </defs>
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill="url(#cta-skin)" />
    <path d="M 22 600 L 20 86 C 20 34 44 6 75 6 C 106 6 130 34 130 86 L 128 600 Z" fill="url(#cta-skin-v)" />
    <path d="M 46 44 C 46 24 58 15 75 15 C 92 15 104 24 104 44 L 103 116 C 103 127 92 133 75 133 C 58 133 47 127 47 116 Z" fill="url(#cta-nail)" stroke="#bf826b" strokeOpacity={0.45} strokeWidth={1.6} />
    <path d="M 51 36 C 55 24 64 19 75 19 C 86 19 95 24 99 36" stroke="#ffffff" strokeOpacity={0.75} strokeWidth={4} fill="none" strokeLinecap="round" />
    <path d="M 62 60 C 64 82 64 100 63 116" stroke="#ffffff" strokeOpacity={0.28} strokeWidth={6} fill="none" strokeLinecap="round" />
    <path d="M 43 128 C 56 146 94 146 107 128" stroke="#a96d53" strokeOpacity={0.45} strokeWidth={3} fill="none" strokeLinecap="round" />
    <path d="M 38 262 C 58 253 92 253 112 262" stroke="#8a5038" strokeOpacity={0.32} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    <path d="M 42 275 C 60 268 90 268 108 275" stroke="#8a5038" strokeOpacity={0.22} strokeWidth={2} fill="none" strokeLinecap="round" />
  </svg>
);

const FINGER_TILT = -28;
const HOVER = 100;
const DOWN = 5;

const fingerAt = (t: number, p: Plan) => {
  const off = { x: W + 140, y: H + 230 };
  const hover = { x: CONTACT.x + 22, y: CONTACT.y + 30 };
  const lift = { x: CONTACT.x + 40, y: CONTACT.y + 46 };
  const ks = [p.enter, p.tap - 3, p.tap, p.tap + 4, p.tap + 14];
  const track = (vals: number[], easing = inOut) => keys(t, ks.map((f, i) => [f, vals[i]] as [number, number]), easing);
  return {
    x: track([off.x, hover.x, CONTACT.x, lift.x, off.x + 40]),
    y: track([off.y, hover.y, CONTACT.y, lift.y, off.y + 60]),
    z: track([340, HOVER, DOWN, 96, 340]),
    on: t >= p.enter && t <= p.tap + 14,
  };
};

const FingerLayer: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const fg = fingerAt(t, p);
  const ring = interpolate(t, [p.tap, p.tap + 13], [0, 1], clamp);
  return (
    <>
      {ring > 0 && ring < 1 ? (
        <div style={{ position: 'absolute', left: CONTACT.x, top: CONTACT.y, width: 0, height: 0, transform: 'translateZ(1px)' }}>
          <Ring p={ring} radius={48} width={4} />
        </div>
      ) : null}
      {fg.on ? (
        <>
          {/* its shadow on the card: soft and offset while it hovers, tight when it presses */}
          <div style={{ position: 'absolute', left: fg.x + fg.z * 0.2, top: fg.y + fg.z * 0.4, width: 0, height: 0, transform: `translateZ(1px) rotate(${FINGER_TILT}deg)` }}>
            <div style={{ position: 'absolute', left: -50, top: -30, width: 100, height: 520, borderRadius: 50, background: `rgba(20,12,8,${interpolate(fg.z, [DOWN, 300], [0.3, 0.08], clamp).toFixed(3)})`, filter: `blur(${(6 + fg.z * 0.09).toFixed(1)}px)` }} />
          </div>
          <div style={{ position: 'absolute', left: fg.x, top: fg.y, width: 0, height: 0, transform: `translateZ(${(fg.z + 4).toFixed(1)}px) rotate(${FINGER_TILT}deg)` }}>
            <div style={{ position: 'absolute', left: 0, top: 0, filter: 'blur(0.6px)' }}>
              <Finger />
            </div>
          </div>
        </>
      ) : null}
    </>
  );
};

/**
 * The speech part on one light 3D stage: flat while the icon and the line read, tilted a little back
 * for the bio row (so the finger has depth over it). While the finger is in, the stage is clipped
 * softly at the panel's foot so the finger's hand never reaches the caption band. On "bio." it falls
 * back into depth and is gone before the close needs the screen.
 */
const SpeechStage: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const away = awayAt(t, p);
  if (away >= 1) return null;
  const k = ramp(t, p.fold, p.fold + 20) * (1 - ramp(t, p.bio, p.bio + 10));
  const dip = interpolate(t, [p.tap - 1, p.tap + 1, p.tap + 10], [0, 1, 0], clamp);
  // A very slow push, so nothing is a screenshot.
  const push = interpolate(t, [0, p.bio], [0.985, 1.015], clamp) * (1 - 0.22 * away);
  const clipOn = t >= p.enter - 1 && t <= p.tap + 16;
  const MASK = `linear-gradient(to bottom, #000 0px, #000 ${PANEL.top + H - 58}px, transparent ${PANEL.top + H - 2}px)`;
  return (
    <div
      style={{
        position: 'absolute',
        left: -PANEL.left,
        top: -PANEL.top,
        width: 1080,
        height: PANEL.top + H,
        ...(clipOn ? { WebkitMaskImage: MASK, maskImage: MASK } : {}),
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: PANEL.left,
          top: PANEL.top,
          width: W,
          height: H,
          perspective: 2200,
          perspectiveOrigin: `${C.x}px ${C.y}px`,
          opacity: 1 - away,
          filter: away > 0.02 ? `blur(${(7 * away).toFixed(2)}px)` : undefined,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformStyle: 'preserve-3d',
            transformOrigin: `${C.x}px ${C.y}px`,
            transform: `translateZ(${(-4 * dip).toFixed(2)}px) scale(${push.toFixed(4)}) rotateX(${(7 * k).toFixed(3)}deg) rotateY(${(-8 * k).toFixed(3)}deg)`,
          }}
        >
          <Card p={p} />
          <Hero p={p} />
          <Name p={p} />
          <Line p={p} />
          <Glyph p={p} />
          <FingerLayer p={p} />
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ the close (canvas px), after kit/talk/mk/Close.tsx */

/** The end card, settled: the mark over "Mysocial" over the "Link in bio" pill, centred on the safe area. */
const S = 320;
const END_NAME_SIZE = 180;
const END_PILL = { h: 136, font: 68, glyph: 60, gap: 18, padL: 56, padR: 64 };
const END_PILL_W = END_PILL.padL + END_PILL.glyph + END_PILL.gap + PILL_TEXT_EM * END_PILL.font + END_PILL.padR;
/** Gaps between inks: mark → name (cap/ascender top), name descender → pill, as the media-kit card spaces them. */
const END_GAP1 = 73;
const END_GAP2 = 64;
const INK_TOP = LOGO_DOTS[1].v - LOGO_DOT_D / 2;
const INK_H = LOGO_DOTS[0].v + LOGO_DOT_D / 2 - INK_TOP;
const END_TOP = SAFE_CY - (INK_H * S + END_GAP1 + (ASC + DESC) * END_NAME_SIZE + END_GAP2 + END_PILL.h) / 2;
/** The mark's box centre on the settled card (its ink is centred in its box). */
const END_Y = END_TOP - INK_TOP * S + S / 2;
const END_NAME_BASE = END_TOP + INK_H * S + END_GAP1 + ASC * END_NAME_SIZE;
/** "Mysocial" sits in a line box of 1.3 em, whose baseline is 1.02 em below its top. */
const END_NAME_TOP = END_NAME_BASE - 1.02 * END_NAME_SIZE;
const END_PILL_TOP = END_NAME_BASE + DESC * END_NAME_SIZE + END_GAP2;
const CX = 540;
/** The panel's centre on the canvas: where the flight is framed while his window is still there. */
const PANEL_CY = PANEL.top + C.y;

/* The flight, in the media-kit close's own frames (its lock at 28): `rel` maps a beat frame onto them. */
const MK_LOCK = 28;
const FLY = 26;
/** Arrival of each dot by LOGO_DOTS index (0 bottom-left, 1 top, 2 bottom-right): top, then clockwise. */
const ARRIVE = [19, 13, 16] as const;
/** All three hang in a loose triangle and draw a breath … */
const BREATH = 20;
/** … then snap together. */
const SNAP = 24;
const rel = (t: number, p: Plan) => t - p.lock + MK_LOCK;
/** The first dot leaves the depth this many frames before the lock. */
const LAUNCH = MK_LOCK - (Math.min(...ARRIVE) - FLY);

/** The camera's zoom on the lock (the mark locks at ~430 px), and its creep in from the first launch. */
const Z0 = 1.35;
const CREEP0 = 0.8;

const D = S * LOGO_DOT_D;
/** The dots' centroid in the mark's box: they sit on a circle around it, a third of a turn apart. */
const CU = (LOGO_DOTS[0].u + LOGO_DOTS[1].u + LOGO_DOTS[2].u) / 3;
const CV = (LOGO_DOTS[0].v + LOGO_DOTS[1].v + LOGO_DOTS[2].v) / 3;
/** Perspective: a dot DEPTH px behind the card, through a LENS px lens, shows at LENS / (LENS + depth) of its size. */
const LENS = 1000;
const DEPTH = 4200;
/** Turns of the helix each dot unwinds on its way in, and how much wider the helix is in the distance. */
const TWIST = 0.85 * 2 * Math.PI;
const FAR = 1.4;
const eDepth = Easing.bezier(0.3, 0, 0.18, 1);
const eTwist = Easing.bezier(0.2, 0.15, 0.25, 1);
const eWide = Easing.bezier(0.2, 0, 0.3, 1);
const eSnap = Easing.in(Easing.cubic);
const eBreath = Easing.inOut(Easing.sin);

/** The triangle's radius (× the mark's own): loose while they gather, a breath out, then the snap. */
const spread = (r: number) =>
  r < SNAP ? interpolate(r, [BREATH, SNAP], [1.7, 1.84], { ...clamp, easing: eBreath }) : interpolate(r, [SNAP, MK_LOCK], [1.84, 1], { ...clamp, easing: eSnap });
/** The triangle's turn (rad): a slow clockwise drift, then the twist home on the snap. */
const spin = (r: number) =>
  ((r < SNAP ? interpolate(r, [-12, SNAP], [-34, -11], clamp) : interpolate(r, [SNAP, MK_LOCK], [-11, 0], { ...clamp, easing: eSnap })) * Math.PI) / 180;
/** On the breath the dots lean toward the lens a touch, and settle back as they snap. */
const lean = (r: number) =>
  r < SNAP ? interpolate(r, [BREATH, SNAP], [1, 1.05], { ...clamp, easing: eBreath }) : interpolate(r, [SNAP, MK_LOCK], [1.05, 1], { ...clamp, easing: eSnap });
/** The lock: a quick swell and a small recoil, settled in about 15 frames. */
const pulse = (r: number) => (r <= MK_LOCK ? 1 : 1 + 0.11 * Math.exp(-(r - MK_LOCK) / 4) * Math.sin((Math.PI * (r - MK_LOCK)) / 6));

/** Dot k at media-kit frame r, in the mark's own box (0…S); from the lock on it is exactly LOGO_DOTS[k]. */
const dotAt = (k: number, r: number) => {
  const p = interpolate(r, [ARRIVE[k] - FLY, ARRIVE[k]], [0, 1], clamp);
  const s = LENS / (LENS + DEPTH * (1 - eDepth(p)));
  const th = spin(r) - TWIST * (1 - eTwist(p));
  const ox = (LOGO_DOTS[k].u - CU) * S;
  const oy = (LOGO_DOTS[k].v - CV) * S;
  const f = spread(r) * (1 + FAR * (1 - eWide(p))) * s;
  return {
    x: CU * S + (ox * Math.cos(th) - oy * Math.sin(th)) * f,
    y: CV * S + (ox * Math.sin(th) + oy * Math.cos(th)) * f,
    d: D * s * lean(r),
    s,
    // Out of nothing: each dot fades in early in its flight, once the bio row has fallen away.
    o: interpolate(p, [0.1, 0.24], [0, 1], clamp),
  };
};

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** Far dots are paler (air between them and us) … */
const haze = (s: number) => 0.62 + 0.38 * smooth(0.25, 0.75, s);
/** … and a little soft: the lens racks to the card as they arrive. */
const defocus = (s: number) => 3.5 * (1 - smooth(0.3, 0.85, s));
const blurOf = (px: number) => (px > 0.05 ? `blur(${px.toFixed(2)}px)` : undefined);

/**
 * The camera: framed on the panel while his window is still there, creeping in through the flight and
 * tilting down to the centre of the safe area for the breath and the snap, still on the lock, then
 * pulling back to the end card. Returns the zoom and where the mark's box centre is on the canvas.
 */
const useCam = (p: Plan) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  const creep = interpolate(t, [p.lock - LAUNCH, p.lock], [CREEP0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const tilt = ramp(t, p.lock - 17, p.lock - 1);
  const cam = spring({ frame: t - (p.lock + 5), fps, config: { damping: 200, mass: 0.9 }, durationInFrames: 26 });
  const y = t < p.lock ? lerp(PANEL_CY, SAFE_CY, tilt) : lerp(SAFE_CY, END_Y, cam);
  return { k: (Z0 + (1 - Z0) * cam) * creep, y };
};

const GHOSTS = 7;
const GHOST_GAP = 0.75;

/** The three dots, their light trails and the lock pulse, in the mark's own box. No glint. */
const Mark: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const r = rel(t, p);
  const dots = [0, 1, 2].map((k) => ({ k, ...dotAt(k, r) }));
  const trails = dots.flatMap(({ k, x, y, o }) => {
    const before = dotAt(k, r - 1);
    const gate = r < MK_LOCK ? interpolate(Math.hypot(x - before.x, y - before.y) * Z0, [3, 16], [0, 1], clamp) : 0;
    if (gate <= 0) return [];
    return Array.from({ length: GHOSTS }, (_, j) => {
      const g = dotAt(k, r - (j + 1) * GHOST_GAP);
      const d = g.d * (1 - 0.035 * (j + 1));
      const a = gate * 0.3 * (1 - (j + 1) / (GHOSTS + 1)) * haze(g.s) * o;
      return <Dot key={`${k}-${j}`} size={d} style={{ position: 'absolute', left: g.x - d / 2, top: g.y - d / 2, opacity: a, filter: blurOf(defocus(g.s) + j * 0.5) }} />;
    });
  });
  return (
    <div style={{ position: 'absolute', left: CX - S / 2, top: END_Y - S / 2, width: S, height: S, scale: String(pulse(r)) }}>
      {trails}
      {[...dots]
        .sort((a, b) => a.s - b.s)
        .map(({ k, x, y, d, s, o }) => (
          <Dot key={k} size={d} style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, opacity: haze(s) * o, filter: blurOf(defocus(s)) }} />
        ))}
    </div>
  );
};

/** On the lock a ring in the mark's gradient leaves it, a thin echo behind it; both are gone before the name. */
const Rings: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const r = rel(t, p);
  const ring = (at: number, len: number, reach: number, w0: number, w1: number, o: number, id: string) => {
    const a = interpolate(r, [at, at + len], [0, 1], clamp);
    if (a <= 0 || a >= 1) return null;
    const rad = S * (0.56 + reach * outCubic(a));
    const w = w0 + (w1 - w0) * a;
    return (
      <svg key={id} width={2 * (rad + w)} height={2 * (rad + w)} style={{ position: 'absolute', left: CX - rad - w, top: END_Y - rad - w, overflow: 'visible', opacity: o * Math.pow(1 - a, 1.6) }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={ms.logo.a} />
            <stop offset="0.52" stopColor={ms.logo.b} />
            <stop offset="1" stopColor={ms.logo.c} />
          </linearGradient>
        </defs>
        <circle cx={rad + w} cy={rad + w} r={rad} fill="none" stroke={`url(#${id})`} strokeWidth={w} />
      </svg>
    );
  };
  return (
    <>
      {ring(MK_LOCK + 3, 16, 0.95, 3, 1, 0.4, 'cta-close-echo')}
      {ring(MK_LOCK, 18, 1.2, 8, 2.5, 0.9, 'cta-close-ring')}
    </>
  );
};

/** "Mysocial" rises letter by letter out of a line under the mark. */
const EndName: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = p.lock + 12;
  if (t < at - 1) return null;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: END_NAME_TOP, height: END_NAME_SIZE * 1.3, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
      <div style={{ fontSize: END_NAME_SIZE, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.3, color: ms.ink, whiteSpace: 'pre' }}>
        {[...'Mysocial'].map((ch, i) => {
          const q = spring({ frame: t - at - i * 1.3, fps, config: { damping: 200, mass: 0.5, stiffness: 180 }, durationInFrames: 14 });
          return (
            <span key={i} style={{ display: 'inline-block', translate: `0px ${((1 - q) * 1.05).toFixed(4)}em`, opacity: interpolate(q, [0, 0.35], [0, 1], clamp) }}>
              {ch}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/** The way in (his words): a dark dot pops and opens into the "Link in bio" pill, the words arrive. */
const EndPill: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = p.lock + 19;
  if (t < at) return null;
  const pop = spring({ frame: t - at, fps, config: { damping: 13, mass: 0.5, stiffness: 210 }, durationInFrames: 14 });
  const open = spring({ frame: t - at - 4, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const words = interpolate(open, [0.35, 0.95], [0, 1], clamp);
  const h = END_PILL.h;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: END_PILL_TOP, display: 'flex', justifyContent: 'center' }}>
      <div style={{ scale: String(pop), filter: `drop-shadow(0px 18px 32px rgba(29,29,31,${(0.2 * open).toFixed(3)}))` }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: END_PILL.gap,
            width: END_PILL_W,
            height: h,
            boxSizing: 'border-box',
            padding: `0 ${END_PILL.padR}px 0 ${END_PILL.padL}px`,
            borderRadius: 999,
            background: ms.ink,
            color: ms.white,
            fontSize: END_PILL.font,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
            clipPath: `inset(0px calc((50% - ${h / 2}px) * ${(1 - open).toFixed(4)}) round ${h / 2}px)`,
          }}
        >
          <span style={{ display: 'flex', opacity: words, translate: `${((1 - words) * -10).toFixed(2)}px ${((1 - words) * 10).toFixed(2)}px` }}>
            <LinkGlyph size={END_PILL.glyph} color={ms.white} width={2.2} />
          </span>
          <span style={{ opacity: words, translate: `0px ${((1 - words) * 14).toFixed(2)}px` }}>Link in bio</span>
        </div>
      </div>
    </div>
  );
};

/** The end card in canvas px, under the camera (zoomed about the mark, tilted down to the centre, then the pull-back). */
const EndCard: React.FC<{ p: Plan }> = ({ p }) => {
  const { k, y } = useCam(p);
  return (
    <div style={{ position: 'absolute', inset: 0, transformOrigin: `${CX}px ${END_Y}px`, transform: `translateY(${(y - END_Y).toFixed(2)}px) scale(${k.toFixed(4)})` }}>
      <Rings p={p} />
      <Mark p={p} />
      <EndName p={p} />
      <EndPill p={p} />
    </div>
  );
};

/**
 * The light, full canvas: a white pool and a soft glow in the mark's colours (a Gaussian falloff, so no
 * disc edge). Faint and far on the launch, gathering on the breath, flooding out on the lock, settling
 * to a soft halo on the card. Masked above the caption band while he speaks and above his window until
 * it has faded.
 */
const Light: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const { k, y } = useCam(p);
  const r0 = rel(t, p);
  const fadeIn = ramp(t, p.lock - LAUNCH, p.lock - LAUNCH + 12);
  const a = interpolate(r0, [0, BREATH, SNAP, MK_LOCK, MK_LOCK + 2, MK_LOCK + 24], [0.14, 0.2, 0.28, 0.36, 0.44, 0.18], clamp) * fadeIn;
  const r = interpolate(r0, [0, MK_LOCK, MK_LOCK + 3, MK_LOCK + 24], [1.5, 1.7, 3, 2.1], clamp) * S * k;
  const pool = interpolate(r0, [BREATH - 6, MK_LOCK, MK_LOCK + 3, MK_LOCK + 24], [0, 0.6, 1, 0.85], clamp);
  const glow = (m: number, c: string) => `rgba(${c},${(a * m).toFixed(4)})`;
  // The light stops above the caption band while he speaks, above his window while it fades, then opens down.
  const band = PANEL.top + H;
  const win = LAYOUT.window.top - 10;
  const cut = t < p.clear ? lerp(band, win, ramp(t, p.recEnd - 1, p.recEnd + 3)) : lerp(win, 1920 + 120, ramp(t, p.clear, p.clear + 10));
  const mask = `linear-gradient(to bottom, #000 0px, #000 ${(cut - 70).toFixed(1)}px, transparent ${cut.toFixed(1)}px)`;
  return (
    <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: mask, maskImage: mask, pointerEvents: 'none' }}>
      {pool > 0 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: pool,
            background: `radial-gradient(circle ${(S * 1.3 * k).toFixed(1)}px at ${CX}px ${y.toFixed(1)}px, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.5) 40%, rgba(255,255,255,0) 100%)`,
          }}
        />
      ) : null}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle ${r.toFixed(1)}px at ${CX}px ${y.toFixed(1)}px, ${glow(1, '86,204,242')} 0%, ${glow(0.8, '78,190,245')} 20%, ${glow(0.4, '61,155,249')} 40%, ${glow(0.13, '50,135,252')} 60%, ${glow(0.027, '37,110,255')} 80%, rgba(37,110,255,0) 100%)`,
        }}
      />
    </div>
  );
};

/** The close on its own full-canvas layer (the panel's box is the canvas offset by the panel's corner). */
const Close: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  if (t < p.lock - LAUNCH) return null;
  return (
    <div style={{ position: 'absolute', left: -PANEL.left, top: -PANEL.top, width: 1080, height: 1920 }}>
      <Light p={p} />
      <EndCard p={p} />
    </div>
  );
};

/* ------------------------------------------------------------------ sound */

const Sounds: React.FC<{ p: Plan }> = ({ p }) => (
  <>
    {/* the icon floats in; it lifts on "try it" */}
    <Sfx src={asmr.swishSoft} at={1} volume={0.12} />
    <Sfx src={asmr.pop(1)} at={p.tryIt + 2} volume={0.2} />
    {/* "Start with Mysocial", word by word: soft ticks, a pop on the name (no bell) */}
    <Sfx src={asmr.tick(0)} at={p.start + 2} volume={0.14} />
    <Sfx src={asmr.tick(1)} at={p.withW + 2} volume={0.14} />
    <Sfx src={asmr.pop(2)} at={p.brand + 3} volume={0.22} />
    {/* "through": the fold into the bio row, the link lands */}
    <Sfx src={asmr.swishSoft} at={p.fold + 1} volume={0.15} />
    <Sfx src={asmr.pop(1)} at={p.fold + 13} volume={0.18} />
    {/* "link": the tap */}
    <Sfx src={asmr.tap(0)} at={p.tap} volume={0.38} />
    {/* the close: without music, the house logo reveal (choir, his pick) swells under the flight and lands on the lock;
        with music (the film sets StingVariantContext to 'D'), the song's drop lands on the lock and the sound is short:
        a soft swish into it, a thump and a click. Sting D's crystal sparkle is left out: it is a bell, and he asked for
        no "bell-like hit" at the end (2026-10-12). */}
    <LockSound at={p.lock} />
    <Sfx src={asmr.pop(3)} at={p.lock + 21} volume={0.32} />
    <Sfx src={asmr.swishSoft} at={p.lock + 24} volume={0.2} />
  </>
);

/** The logo lock's sound: the choir over silence, a short swish-thump-click over music (see the note at its use). */
const LockSound: React.FC<{ at: number }> = ({ at }) => {
  const variant = useContext(StingVariantContext);
  if (variant !== 'D') return <LogoSting at={at} variant="C" />;
  return (
    <>
      <Sfx src={asmr.swishSoft} at={at - 15} peak={15} volume={0.4} />
      <Sfx src={asmr.thump} at={at} volume={0.75} />
      <Sfx src={asmr.pop(5)} at={at} volume={0.42} />
    </>
  );
};

/* ------------------------------------------------------------------ the scene */

export const Cta: React.FC<GraphicProps> = ({ at, frames }) => {
  const p = plan(at, frames);
  return (
    <Panel drift={false} sfx={<Sounds p={p} />}>
      <SpeechStage p={p} />
      <Close p={p} />
    </Panel>
  );
};
