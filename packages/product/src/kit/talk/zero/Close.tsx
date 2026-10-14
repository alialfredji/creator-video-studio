import React from 'react';
import { Easing, Img, interpolate, interpolateColors, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { Dot, LOGO_DOTS, LOGO_DOT_D } from '../../../lib/Logo';
import { font, ms } from '../../../theme';
import { LightSweep, keys, shake, springs } from '../mk/common';
import { PANEL, Panel, clamp } from '../Panel';
import { APP, MOTIF, WINNERS } from './data';
import { take } from '../../../films/talk/consistent/take';
import { SAFE_CY } from '../../../lib/canvas';

/**
 * close: "and stop starting from zero every morning." then the end card.
 *
 * Concepts weighed (2026-10-11):
 *   A. Stop the loop, break the 0 into the mark (built): the grind's loop is
 *      running when we cut in; on "stop" it brakes dead at 12 o'clock, the
 *      stations fly off at the lens, and on "zero" the ring snaps into the same
 *      big 0 that ended `again` (same glyph, size and place). Light leaks
 *      through a Y-shaped crack, the 0 breaks into three arcs that curl into the
 *      three gradient dots, and they swirl in and lock into the Mysocial mark on
 *      "morning" as a warm morning light rises and sweeps the panel. The mark
 *      grows its dark tile, becomes the real app icon, and flies into the end
 *      card: [icon] Search / Mysocial / on the App Store. (Built: it pays off
 *      both motifs, the loop and the 0, and ends on the thing to search for.)
 *   B. Sunrise: the 0 rises over a horizon like the sun on "every morning" and
 *      splits into the dots at the top of its arc. (Pretty, but "stop" has no
 *      picture and the sun reads before the 0 does.)
 *   C. A calendar of mornings, each day's page stamped 0, torn off faster and
 *      faster until "stop" freezes one and its 0 becomes the mark. (Busy for
 *      2.5 s on a phone, and it drops the ring the other cuts share.)
 *
 * What lands where (all on his words; the take re-times it):
 *   frame 0     the loop at full speed: five stations (idea, film, post, reply,
 *               numbers) clockwise from 12, a light lapping them, as `again` opens.
 *   "stop"      the light brakes hard and parks on 12 o'clock (a tap and a thump).
 *   "starting"  the stations fly off toward the lens, one after another.
 *   "zero"      the ring snaps into the 0 of BR Sonoma Bold (720 px, ink, its
 *               ink centred on the panel centre, exactly where `again` left it)
 *               and slams down.
 *   "every"     light leaks through a Y in the 0; it breaks into three arcs that
 *               curl into gradient dots and swirl (240°); the morning comes up.
 *   "morning"   the dots lock into the mark (the film's one chime); it grows its
 *               dark tile, turns into the real app icon and flies left as
 *               "Search / Mysocial / on the App Store" rises beside it, readable
 *               about 20 frames after the lock and held still to the end.
 *
 * Illustrative (drawn for the film, not product UI): the loop, its light and the
 * five station icons (a callback to grind/`again`, copied from `again` so the
 * cut rhymes; the post card is his own post, ig-butterflies, from data.ts);
 * the crack, the light and the sunrise warmth are atmosphere. Real: the app icon
 * (APP.icon, the app's own icon file) and the three-dot mark (LOGO_DOTS). Words:
 * his ("Search Mysocial … on the App Store"); no claims beyond data.ts.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670
const C = { x: W / 2, y: H / 2 };

/* ------------------------------------------------------------------ timing */

type Plan = { stop: number; fly: number; zero: number; crack: number; lock: number; every: number };

/** The first spelling of a word that is in the beat (Whisper may write "zero" as "0"), else a share of the beat. */
const tryAt = (at: GraphicProps['at'], phrases: string[], fallback: number) => {
  for (const p of phrases) {
    try {
      return at(p);
    } catch {
      /* not in this take: try the next spelling */
    }
  }
  return fallback;
};

/** The card must be fully readable for at least HOLD frames (1.5 s) before the beat (and the film) ends. */
const HOLD = 46;
/** Lock → every word of the card readable. */
const READ = 20;

const plan = (at: GraphicProps['at'], frames: number): Plan => {
  const share = (x: number) => Math.round(frames * x);
  const stopW = tryAt(at, ['stop'], share(0.06));
  const startingW = tryAt(at, ['starting'], share(0.14));
  const zeroW = tryAt(at, ['zero', '0'], share(0.33));
  const everyW = tryAt(at, ['every'], share(0.39));
  const morningW = tryAt(at, ['morning'], share(0.48));
  // The 0 holds a breath (8 frames) before it cracks, the dots need 12 to swirl in, and the
  // mark locks on "morning", unless the beat is too short to then hold the card for 1.5 s.
  const crack0 = Math.max(everyW, zeroW + 8);
  const lock = Math.max(40, Math.min(Math.max(crack0 + 12, morningW), frames - HOLD - READ));
  const crack = Math.min(crack0, lock - 12);
  const zero = Math.max(16, Math.min(zeroW, crack - 6));
  // The stations need about 16 frames to fly off before the ring snaps (6 frames before "zero").
  const fly = Math.max(5, Math.min(Math.max(startingW, stopW + 6), zero - 18));
  const stop = Math.max(1, Math.min(stopW, fly - 4));
  return { stop, fly, zero, crack, lock, every: Math.min(everyW, lock - 8) };
};

const inOut = Easing.inOut(Easing.cubic);
const outCubic = Easing.out(Easing.cubic);
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;

/* ------------------------------------------------------------------ the loop (as `again` draws it) */

/** The loop's track (centreline radius), its width and colour, the station discs: `again`'s values. */
const R = 236;
const TRACK_W = 12;
const TRACK_COLOR = '#dcdce1';
const ST = 120;
/** Clockwise from 12 o'clock (screen degrees, 0 = 3 o'clock, y down). */
const STATIONS = ['idea', 'film', 'post', 'reply', 'numbers'] as const;
type Station = (typeof STATIONS)[number];
const ANG = STATIONS.map((_, k) => -90 + k * 72);
/** The light's speed while the loop runs (`again`: a lap in 13 frames), the brake, and the recoil after it. */
const PLAY = 360 / 13;
const BRAKE = 7;
const RECOIL = 8;

/** Degrees travelled by frame t. */
const travel = (t: number, stop: number) => {
  if (t <= stop) return PLAY * t;
  const u = Math.min(t - stop, BRAKE);
  let d = PLAY * stop + PLAY * (u - (u * u) / (2 * BRAKE));
  if (t - stop > BRAKE) d -= RECOIL * (1 - Math.exp(-(t - stop - BRAKE) / 2.2));
  return d;
};
/** The light's head (screen degrees); it comes to rest on 12 o'clock, the idea station. */
const phiAt = (t: number, stop: number) => -90 - (PLAY * stop + (PLAY * BRAKE) / 2 - RECOIL) + travel(t, stop);
const omegaAt = (t: number, stop: number) => (t <= stop ? PLAY : t - stop <= BRAKE ? PLAY * (1 - (t - stop) / BRAKE) : 0);
/** Frames up to `until` on which the light passes station k. */
const passFrames = (k: number, until: number, stop: number) => {
  const out: number[] = [];
  for (let i = 1; i <= until; i++) {
    const a = phiAt(i - 1, stop);
    const b = phiAt(i, stop);
    if (b > a && Math.floor((b - ANG[k]) / 360) > Math.floor((a - ANG[k]) / 360)) out.push(i);
  }
  return out;
};
const arc = (a: number, b: number) => {
  const p = (d: number) => `${(R * Math.cos((d * Math.PI) / 180)).toFixed(2)} ${(R * Math.sin((d * Math.PI) / 180)).toFixed(2)}`;
  return `M${p(a)}A${R} ${R} 0 0 1 ${p(b)}`;
};

/* Station icons, copied from `again` (lit: the loop is running). Illustrative. */
const Bulb: React.FC = () => (
  <svg width={66} height={66} viewBox="0 0 120 120">
    <defs>
      <radialGradient id="close-bulb" cx="40%" cy="35%" r="70%">
        <stop offset="0%" stopColor={ms.logo.a} />
        <stop offset="55%" stopColor={ms.logo.b} />
        <stop offset="100%" stopColor={ms.logo.c} />
      </radialGradient>
    </defs>
    {[0, 1, 2, 3, 4, 5, 6].map((i) => {
      const a = (-150 + i * 30) * (Math.PI / 180);
      return <line key={i} x1={60 + Math.cos(a) * 46} y1={52 + Math.sin(a) * 46} x2={60 + Math.cos(a) * 59} y2={52 + Math.sin(a) * 59} stroke={ms.logo.b} strokeWidth={6} strokeLinecap="round" />;
    })}
    <path d="M60 18c-17 0-30 13-30 29 0 10 5 17 11 23 4 4 6 8 6 13h26c0-5 2-9 6-13 6-6 11-13 11-23 0-16-13-29-30-29z" fill="url(#close-bulb)" stroke={ms.ink} strokeWidth={5} strokeLinejoin="round" />
    <rect x="47" y="88" width="26" height="8" rx="3" fill={ms.ink} />
    <rect x="50" y="99" width="20" height="7" rx="3" fill={ms.ink} />
  </svg>
);
const Rec: React.FC<{ frame: number }> = ({ frame }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
    <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#ff3b30', opacity: 0.75 + 0.25 * Math.cos(frame * 0.9), boxShadow: '0 0 10px rgba(255,59,48,0.55)' }} />
    <div style={{ fontSize: 27, fontWeight: 700, letterSpacing: '-0.01em', color: ms.ink }}>REC</div>
  </div>
);
/** His own post (Hit DNA evidence), as in `again`: the post is real, the moment is staged. */
const Post: React.FC = () => (
  <div style={{ width: 52, height: 66, borderRadius: 9, overflow: 'hidden', border: `2px solid ${ms.ink}`, background: ms.white }}>
    <Img src={staticFile(WINNERS[0].media)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 30%', display: 'block' }} />
  </div>
);
const Reply: React.FC = () => (
  <svg width={74} height={62} viewBox="0 0 74 62">
    <path d="M8 4h38a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8H20l-9 8v-8H8a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8z" transform="translate(2 0)" fill={ms.ink} />
    {[0, 1, 2].map((i) => <circle key={i} cx={18 + i * 11} cy={20} r={3.2} fill={ms.white} />)}
    <path d="M36 30h28a7 7 0 0 1 7 7v10a7 7 0 0 1-7 7h-2v7l-8-7H36a7 7 0 0 1-7-7V37a7 7 0 0 1 7-7z" fill={ms.logo.b} />
  </svg>
);
const Bars: React.FC = () => (
  <svg width={70} height={62} viewBox="0 0 70 62">
    {[0.45, 0.72, 1].map((h, i) => <rect key={i} x={6 + i * 22} y={56 - 50 * h} width={16} height={50 * h} rx={4} fill={i === 2 ? ms.logo.c : ms.logo.b} />)}
    <line x1="2" y1="58" x2="68" y2="58" stroke={ms.line} strokeWidth={3} strokeLinecap="round" />
  </svg>
);
const StationIcon: React.FC<{ kind: Station; frame: number }> = ({ kind, frame }) =>
  kind === 'idea' ? <Bulb /> : kind === 'film' ? <Rec frame={frame} /> : kind === 'post' ? <Post /> : kind === 'reply' ? <Reply /> : <Bars />;

/* ------------------------------------------------------------------ the 0 */

/** The final 0 of `again`: BR Sonoma 700 at 720 px, its ink centred on the panel centre. */
const F = 720;
const ZS = F / 1000;
/** Glyph origin (x) and baseline (y) relative to the panel centre, from the glyph's ink centre (315.5, 350) in font units. */
const ZX = -315.5 * ZS;
const ZY = 350 * ZS;

type Pt = [number, number];
/** BR Sonoma Bold "zero" (BRSonoma-Bold.otf, upm 1000, y up), outer and inner contours, 4 cubics each (from `again`). */
const Z_OUTER: Pt[] = [[316, -8], [478, -8], [588, 120], [588, 350], [588, 580], [478, 708], [316, 708], [154, 708], [43, 580], [43, 350], [43, 120], [154, -8], [316, -8]];
const Z_INNER: Pt[] = [[316, 127], [243, 127], [194, 193], [194, 350], [194, 507], [243, 573], [316, 573], [389, 573], [438, 507], [438, 350], [438, 193], [389, 127], [316, 127]];
const toLocal = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [ZX + x * ZS, ZY - y * ZS]);
const KAPPA = 0.5523;
/** A circle as 4 cubics in the glyph contours' point order (outer: bottom → right → top → left; inner: bottom → left → top → right). */
const circle = (r: number, dir: 1 | -1): Pt[] => {
  const k = KAPPA * r;
  const s = dir;
  return [[0, r], [s * k, r], [s * r, k], [s * r, 0], [s * r, -k], [s * k, -r], [0, -r], [-s * k, -r], [-s * r, -k], [-s * r, 0], [-s * r, k], [-s * k, r], [0, r]];
};
const RING_OUTER = circle(R + TRACK_W / 2, 1);
const RING_INNER = circle(R - TRACK_W / 2, -1);
const ZERO_OUTER = toLocal(Z_OUTER);
const ZERO_INNER = toLocal(Z_INNER);
const lerpPts = (a: Pt[], b: Pt[], m: number): Pt[] => a.map(([x, y], i) => [x + (b[i][0] - x) * m, y + (b[i][1] - y) * m]);
const contour = (p: Pt[]) => {
  const f = (q: Pt) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`;
  return `M${f(p[0])}C${f(p[1])} ${f(p[2])} ${f(p[3])}C${f(p[4])} ${f(p[5])} ${f(p[6])}C${f(p[7])} ${f(p[8])} ${f(p[9])}C${f(p[10])} ${f(p[11])} ${f(p[12])}Z`;
};
/** The loop's track at m = 0, the 0's outline at m = 1. */
const ringToZero = (m: number) => contour(lerpPts(RING_OUTER, ZERO_OUTER, m)) + contour(lerpPts(RING_INNER, ZERO_INNER, m));

/**
 * The same glyph as a superellipse ring, for breaking it (measured from
 * BRSonoma-Bold.otf, 2026-10-11): outer half-axes 0.2725 × 0.358 em (n 2.1),
 * inner 0.122 × 0.223 em (n 2.2); its stroke centre line 0.197 × 0.2905 em
 * (n 2.15), the stroke about 0.145 em.
 */
const ZA = 0.19725 * F;
const ZB = 0.2905 * F;
const ZN = 2.15;
const ZW = 0.145 * F;
const SE_OUT = { a: 0.2725 * F, b: 0.358 * F, n: 2.1 };
const SE_IN = { a: 0.122 * F, b: 0.223 * F, n: 2.2 };
const rho = (th: number, a: number, b: number, n: number) => Math.pow(Math.pow(Math.abs(Math.cos(th)) / a, n) + Math.pow(Math.abs(Math.sin(th)) / b, n), -1 / n);

/* ------------------------------------------------------------------ the mark and the icon */

/** The mark's box when it locks, dead centre of the panel. */
const S_LOCK = 300;
const D_LOCK = S_LOCK * LOGO_DOT_D;
const CU = (LOGO_DOTS[0].u + LOGO_DOTS[1].u + LOGO_DOTS[2].u) / 3;
const CV = (LOGO_DOTS[0].v + LOGO_DOTS[1].v + LOGO_DOTS[2].v) / 3;
/** The dots sit on a circle around the mark's centroid, a third of a turn apart (150°, 270°, 30° in screen degrees). */
const R_LOCK = Math.hypot(LOGO_DOTS[1].u - CU, LOGO_DOTS[1].v - CV) * S_LOCK;
const G_OFF = (CV - 0.5) * S_LOCK;
/** The 0 breaks at its top, lower right and lower left (screen degrees, y down); the crack runs between them. */
const MU = [-90, 30, 150];
const CRACKS = [-30, 90, -150];
/** A third of a turn plus a third: each piece swirls 240° clockwise and lands on a dot of the mark. */
const SWIRL = 240;

/**
 * The app icon (APP.icon: services/connect-mobile/assets/images/icon.png), measured
 * 2026-10-11: three dots on #0e0e12, mark box 0.651 of the icon, dots 131/512 wide,
 * centres in LOGO_DOTS order (bottom-left, top, bottom-right).
 */
const ICON_BG = '#0e0e12';
const ICON_MARK = 0.6509;
const ICON_DOTS = [
  { u: 162.69 / 512, v: 337.34 / 512 },
  { u: 255.47 / 512, v: 173.66 / 512 },
  { u: 348.31 / 512, v: 337.35 / 512 },
];
const ICON_DOT_D = 131 / 512;
/** iOS's corner radius for an app icon, as a share of its side. */
const ICON_R = 0.2237;
const I_HERO = S_LOCK / ICON_MARK;

/* ------------------------------------------------------------------ the end card (panel px) */

const I_END = 272;
const GAP = 42;
const NAME = 'Mysocial';
const NAME_SIZE = 136;
/** "Mysocial" at 136 px with -0.045em tracking (BRSonoma-Bold.otf: 595 px advance less 8 × 6.1). */
const NAME_W = 546;
const SMALL = 60;
const LOCKUP_L = (W - (I_END + GAP + NAME_W)) / 2;
const END = { x: LOCKUP_L + I_END / 2, y: C.y };
const TEXT_X = LOCKUP_L + I_END + GAP;
/** The three lines of "Search Mysocial on the App Store": top of each line box, size, colour, weight. */
const LINES = [
  { text: 'Search', top: C.y - 146, size: SMALL, color: ms.ink2, weight: 600, track: '-0.02em' },
  { text: NAME, top: C.y - 80, size: NAME_SIZE, color: ms.ink, weight: 700, track: '-0.045em' },
  { text: 'on the App Store', top: C.y + 68, size: SMALL, color: ms.ink2, weight: 600, track: '-0.02em' },
] as const;

/** Where the icon is, how big, at frame t (from the lock: hero size dead centre, then the flight into the lockup). */
const iconAt = (t: number, lock: number) => {
  const mv = interpolate(t, [lock + 5, lock + 15], [0, 1], { ...clamp, easing: Easing.bezier(0.3, 0.1, 0.1, 1) });
  return { x: lerp(C.x, END.x, mv), y: lerp(C.y, END.y, mv), size: lerp(I_HERO, I_END, mv), mv };
};

/* ------------------------------------------------------------------ the swirl */

/** Piece k (MU order) at frame t from the crack: where its centre is, its radius from the swirl's centre, its angle. */
const pieceAt = (k: number, t: number, p: Plan) => {
  const u = interpolate(t, [p.crack, p.lock], [0, 1], clamp);
  const phi = SWIRL * Easing.bezier(0.55, 0, 0.3, 1)(u);
  const mu = (MU[k] * Math.PI) / 180;
  const r0 = rho(mu, ZA, ZB, ZN);
  // Bursting out a little on the crack, then swirling in to the mark.
  const R = interpolate(u, [0, 0.3, 1], [r0, r0 + 48, R_LOCK], { ...clamp, easing: inOut });
  const cy = G_OFF * inOut(u);
  const th = mu + (phi * Math.PI) / 180;
  return { x: R * Math.cos(th), y: cy + R * Math.sin(th), R, th, phi: (phi * Math.PI) / 180, mu, r0, cy };
};
const dotD = (t: number, p: Plan) => interpolate(t, [p.crack, p.crack + 7, p.lock], [ZW, 110, D_LOCK], { ...clamp, easing: inOut });
const strokeW = (t: number, p: Plan) => interpolate(t, [p.crack, p.crack + 7], [ZW, 110], { ...clamp, easing: inOut });

/** The arc piece k as an SVG path (relative to the panel centre), its visible ends `half` radians from its middle. */
const arcPath = (k: number, t: number, p: Plan, half: number) => {
  const q = pieceAt(k, t, p);
  const N = 28;
  let d = '';
  for (let j = 0; j <= N; j++) {
    const a = q.th - half + (2 * half * j) / N;
    const r = (q.R * rho(a - q.phi, ZA, ZB, ZN)) / q.r0;
    d += `${j ? 'L' : 'M'}${(r * Math.cos(a)).toFixed(2)} ${(q.cy + r * Math.sin(a)).toFixed(2)}`;
  }
  return d;
};

/* ------------------------------------------------------------------ pieces */

/** The loop: track, light, stations; on "zero" the ring snaps into the 0 and slams down. */
const Loop: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (t >= p.crack) return null;
  const phi = phiAt(t, p.stop);
  const w = omegaAt(t, p.stop);
  // Once the stations are gone the ring tightens, slowly then all at once, into the 0 on "zero",
  // and slams down (as `again` lands it).
  const m = interpolate(t, [Math.max(p.fly + 10, p.zero - 12), p.zero], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const slam = spring({ frame: t - p.zero, fps, config: springs.slam, durationInFrames: 12 });
  const zScale = t < p.zero ? 1 + 0.07 * m : 1 + 0.07 * (1 - slam);
  const settled = t >= p.zero + 12;
  const light = interpolate(t, [p.fly, p.fly + 8], [1, 0], clamp);
  const tail = Math.max(16, Math.min(170, w * 4.4));
  const hd = { x: R * Math.cos((phi * Math.PI) / 180), y: R * Math.sin((phi * Math.PI) / 180) };
  // A tremor just before it breaks.
  const tremor = t > p.crack - 4 ? Math.sin(t * 2.7) * 2.2 : 0;
  return (
    <>
      <svg width={W} height={H} viewBox={`${-C.x} ${-C.y} ${W} ${H}`} style={{ position: 'absolute', left: -C.x, top: -C.y, overflow: 'visible', translate: `${tremor.toFixed(2)}px 0px` }}>
        <defs>
          <radialGradient id="close-head" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor={ms.logo.a} />
            <stop offset="52%" stopColor={ms.logo.b} />
            <stop offset="100%" stopColor={ms.logo.c} />
          </radialGradient>
        </defs>
        {settled ? (
          <text x={ZX} y={ZY} fontFamily={font.sans} fontWeight={700} fontSize={F} letterSpacing="-0.04em" fill={ms.ink}>
            {MOTIF.zero}
          </text>
        ) : (
          <g transform={`scale(${zScale.toFixed(4)})`}>
            <path d={ringToZero(m)} fill={interpolateColors(m, [0, 1], [TRACK_COLOR, ms.ink])} fillRule="evenodd" />
          </g>
        )}
        {light > 0 ? (
          <g opacity={light}>
            {Array.from({ length: 22 }, (_, i) => {
              const a = phi - tail * ((i + 1) / 22);
              const b = phi - tail * (i / 22);
              return <path key={i} d={arc(a, b)} stroke={ms.logo.b} strokeWidth={TRACK_W + 2} fill="none" opacity={Math.pow(1 - i / 22, 1.7)} />;
            })}
            <circle cx={hd.x} cy={hd.y} r={14} fill="url(#close-head)" style={{ filter: `drop-shadow(0 0 10px ${ms.logo.a})` }} />
          </g>
        ) : null}
      </svg>
      <div style={{ position: 'absolute', left: 0, top: 0, perspective: 1400, transformStyle: 'preserve-3d' }}>
        {STATIONS.map((kind, k) => {
          const passes = passFrames(k, t, p.stop);
          const last = passes.length ? passes[passes.length - 1] : -99;
          const pulse = Math.max(0, 1 - (t - last) / 7);
          // On "starting" they fly off toward the lens, one after another clockwise from the idea.
          const off = interpolate(t, [p.fly + k * 1.5, p.fly + k * 1.5 + 10], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
          if (off >= 1) return null;
          const a = (ANG[k] * Math.PI) / 180;
          const x = R * Math.cos(a);
          const y = R * Math.sin(a);
          return (
            <div
              key={kind}
              style={{
                position: 'absolute',
                left: x - ST / 2,
                top: y - ST / 2,
                width: ST,
                height: ST,
                transform: `translate3d(0px, ${(-46 * off).toFixed(1)}px, ${(300 * off).toFixed(1)}px) rotateZ(${(off * (k % 2 ? 22 : -22)).toFixed(1)}deg) scale(${(1 + 0.08 * pulse).toFixed(4)})`,
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '50%',
                  boxSizing: 'border-box',
                  background: ms.white,
                  border: `2px solid ${pulse > 0 ? interpolateColors(pulse, [0, 1], [ms.line, ms.logo.b]) : ms.line}`,
                  boxShadow: '0 18px 40px rgba(29,29,31,0.10), 0 4px 12px rgba(29,29,31,0.06)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: 1 - Math.pow(off, 0.7),
                  filter: off > 0.02 ? `blur(${(off * 8).toFixed(2)}px)` : undefined,
                }}
              >
                <StationIcon kind={kind} frame={t} />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
};

/** The crack: light leaking through a Y in the 0, flaring out as it breaks. */
const Crack: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  if (t < p.crack - 5 || t > p.crack + 8) return null;
  const c = interpolate(t, [p.crack - 5, p.crack], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const flare = interpolate(t, [p.crack, p.crack + 7], [0, 1], { ...clamp, easing: outCubic });
  const o = c * (1 - flare);
  const core = interpolate(t, [p.crack - 4, p.crack + 1, p.crack + 8], [0, 0.85, 0], clamp);
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: -SE_IN.b * 1.6,
          top: -SE_IN.b * 1.6,
          width: SE_IN.b * 3.2,
          height: SE_IN.b * 3.2,
          borderRadius: '50%',
          opacity: core,
          background: 'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(200,236,255,0.7) 30%, rgba(86,204,242,0.25) 55%, rgba(86,204,242,0) 72%)',
        }}
      />
      <svg width={W} height={H} viewBox={`${-C.x} ${-C.y} ${W} ${H}`} style={{ position: 'absolute', left: -C.x, top: -C.y, overflow: 'visible', opacity: o }}>
        <defs>
          <filter id="close-crack-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={7} />
          </filter>
        </defs>
        {CRACKS.map((deg) => {
          const th = (deg * Math.PI) / 180;
          const ri = rho(th, SE_IN.a, SE_IN.b, SE_IN.n) - 4;
          const ro = rho(th, SE_OUT.a, SE_OUT.b, SE_OUT.n) + 4;
          const mid = (ri + ro) / 2;
          const half = ((ro - ri) / 2) * c;
          const a = mid - half - flare * 30;
          const b = mid + half + flare * 230;
          const P = (r: number) => `${(r * Math.cos(th)).toFixed(2)} ${(r * Math.sin(th)).toFixed(2)}`;
          return (
            <g key={deg}>
              <path d={`M${P(a)}L${P(b)}`} stroke="rgba(86,204,242,0.95)" strokeWidth={16} strokeLinecap="round" filter="url(#close-crack-glow)" />
              <path d={`M${P(a)}L${P(b)}`} stroke="#ffffff" strokeWidth={4.5} strokeLinecap="round" />
            </g>
          );
        })}
      </svg>
    </>
  );
};

/** From the crack to the lock: the arcs curl into dots and swirl into the mark. */
const Pieces: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  if (t < p.crack || t >= p.lock) return null;
  const w = strokeW(t, p);
  // The visible half-span of each arc (radians): a hairline gap on the crack, then curling up into a ball.
  const vis = (interpolate(t, [p.crack, p.crack + 1.5, p.crack + 7], [58, 50, 0], { ...clamp, easing: inOut }) * Math.PI) / 180;
  const butt = t < p.crack + 1;
  // The ink turns to the mark's deep blue as each arc curls up, so the dots arrive blue, not teal.
  const ink = interpolateColors(t, [p.crack + 1, p.crack + 6], [ms.ink, '#1d4fd8']);
  const dotIn = interpolate(t, [p.crack + 4, p.crack + 7], [0, 1], clamp);
  const d = dotD(t, p);
  return (
    <>
      <svg width={W} height={H} viewBox={`${-C.x} ${-C.y} ${W} ${H}`} style={{ position: 'absolute', left: -C.x, top: -C.y, overflow: 'visible' }}>
        {dotIn < 1
          ? MU.map((_, k) => {
              const q = pieceAt(k, t, p);
              const half = butt ? vis : Math.max(0, vis * q.R - w / 2) / q.R;
              if (half <= 0.002) return <circle key={k} cx={q.x} cy={q.y} r={w / 2} fill={ink} />;
              return <path key={k} d={arcPath(k, t, p, half)} fill="none" stroke={ink} strokeWidth={w} strokeLinecap={butt ? 'butt' : 'round'} />;
            })
          : null}
      </svg>
      {MU.map((_, k) => {
        const q = pieceAt(k, t, p);
        // Light trails while they swirl.
        const ghosts = t > p.crack + 6
          ? Array.from({ length: 5 }, (_, j) => {
              const g = pieceAt(k, t - (j + 1) * 0.45, p);
              const gd = dotD(t - (j + 1) * 0.45, p) * (1 - 0.04 * (j + 1));
              const moved = Math.hypot(q.x - g.x, q.y - g.y);
              const o = interpolate(moved, [3, 16], [0, 0.2], clamp) * (1 - (j + 1) / 6) * dotIn;
              return o > 0.01 ? <Dot key={`g${j}`} size={gd} style={{ position: 'absolute', left: g.x - gd / 2, top: g.y - gd / 2, opacity: o, filter: `blur(${(3 + j * 1.5).toFixed(1)}px)` }} /> : null;
            })
          : null;
        return (
          <React.Fragment key={k}>
            {ghosts}
            {dotIn > 0 ? <Dot size={d} style={{ position: 'absolute', left: q.x - d / 2, top: q.y - d / 2, opacity: dotIn }} /> : null}
          </React.Fragment>
        );
      })}
    </>
  );
};

/** Everything before the lock, centred on the panel, under a slow push. */
const Hero: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  if (t >= p.lock) return null;
  // A slow push in to the 0 (exactly 1 on "zero", where `again` left it), on through its breath, back to 1 on the lock.
  const zoom = keys(t, [[0, 0.97], [p.zero, 1], [p.crack, 1.04], [p.lock, 1]]);
  const hit = shake(t, p.zero, 5, 7, 'close-land');
  return (
    <div style={{ position: 'absolute', left: C.x + hit.x, top: C.y + hit.y, width: 0, height: 0, scale: String(zoom) }}>
      <Loop p={p} />
      <Pieces p={p} />
      <Crack p={p} />
    </div>
  );
};

/** On the lock a ring in the mark's gradient leaves it. */
const LockRing: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const a = interpolate(t, [p.lock, p.lock + 15], [0, 1], clamp);
  if (a <= 0 || a >= 1) return null;
  // Where the mark locked (it stays there while the icon flies off), and never wider than the panel's height allows.
  const ic = { x: C.x, y: C.y };
  const r = lerp(S_LOCK * 0.6, H / 2 - 40, outCubic(a));
  const w = 7 - 5 * a;
  return (
    <svg width={2 * (r + w)} height={2 * (r + w)} style={{ position: 'absolute', left: ic.x - r - w, top: ic.y - r - w, overflow: 'visible', opacity: 0.85 * Math.pow(1 - a, 1.5) }}>
      <defs>
        <linearGradient id="close-lock-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={ms.logo.a} />
          <stop offset="0.52" stopColor={ms.logo.b} />
          <stop offset="1" stopColor={ms.logo.c} />
        </linearGradient>
      </defs>
      <circle cx={r + w} cy={r + w} r={r} fill="none" stroke="url(#close-lock-ring)" strokeWidth={w} />
    </svg>
  );
};

/** From the lock: the mark grows its dark tile, becomes the real app icon and flies into the lockup. */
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
  const morph = interpolate(t, [L + 2, L + 10], [0, 1], { ...clamp, easing: inOut });
  // The real icon comes in opaque under the drawn dots (whose positions it already shares), then the drawn dots
  // fade off it: no crossfade dip.
  const png = interpolate(t, [L + 5, L + 7], [0, 1], clamp);
  const real = interpolate(t, [L + 8, L + 12], [0, 1], clamp);
  const pulse = 1 + 0.1 * Math.exp(-(t - L) / 4) * Math.sin((Math.PI * (t - L)) / 6);
  const s = ic.size;
  const shadow = `0 ${(0.12 * s).toFixed(1)}px ${(0.26 * s).toFixed(1)}px rgba(14,14,18,${(0.28 * tileO).toFixed(3)}), 0 ${(0.03 * s).toFixed(1)}px ${(0.07 * s).toFixed(1)}px rgba(14,14,18,${(0.14 * tileO).toFixed(3)})`;
  return (
    <div style={{ position: 'absolute', left: ic.x - s / 2, top: ic.y - s / 2, width: s, height: s }}>
      <div style={{ position: 'absolute', inset: 0, scale: String(tileScale), borderRadius: `${radius}%`, background: ICON_BG, opacity: tileO, boxShadow: shadow }} />
      <div style={{ position: 'absolute', inset: 0, scale: String(tileScale), borderRadius: `${radius}%`, overflow: 'hidden', opacity: png }}>
        <Img src={staticFile(APP.icon)} style={{ width: '100%', height: '100%', display: 'block' }} />
      </div>
      {real < 1 ? (
        <div style={{ position: 'absolute', inset: 0, scale: String(pulse), opacity: 1 - real }}>
          {LOGO_DOTS.map((dot, k) => {
            const u = lerp(0.5 + (dot.u - 0.5) * ICON_MARK, ICON_DOTS[k].u, morph);
            const v = lerp(0.5 + (dot.v - 0.5) * ICON_MARK, ICON_DOTS[k].v, morph);
            const d = lerp(LOGO_DOT_D * ICON_MARK, ICON_DOT_D, morph) * s;
            return <Dot key={k} size={d} style={{ position: 'absolute', left: u * s - d / 2, top: v * s - d / 2 }} />;
          })}
        </div>
      ) : null}
    </div>
  );
};

/** "Search / Mysocial / on the App Store", each line rising out of its own slot. */
const Lines: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (t < p.lock + 8) return null;
  return (
    <>
      {LINES.map((l, i) => {
        const r = spring({ frame: t - (p.lock + 10 + i * 2), fps, config: { damping: 200, mass: 0.5, stiffness: 170 }, durationInFrames: 12 });
        const h = l.size * 1.32;
        return (
          <div key={l.text} style={{ position: 'absolute', left: TEXT_X - 6, top: l.top, width: W - TEXT_X + 6, height: h, overflow: 'hidden' }}>
            <div
              style={{
                paddingLeft: 6,
                fontSize: l.size,
                fontWeight: l.weight,
                letterSpacing: l.track,
                lineHeight: `${h}px`,
                color: l.color,
                whiteSpace: 'pre',
                translate: `0px ${((1 - r) * h).toFixed(2)}px`,
                opacity: interpolate(r, [0, 0.3], [0, 1], clamp),
              }}
            >
              {l.text}
            </div>
          </div>
        );
      })}
    </>
  );
};

/**
 * The morning (atmosphere): from "every" a warm sunrise rises from the bottom of
 * the panel and a band of warm light sweeps across it; the lock blooms in the
 * mark's light and settles to a soft halo behind the icon. Kept inside the panel
 * with soft edges, so nothing reaches the captions or his window; the ground
 * stays light.
 */
/** An ellipse inscribed in the panel, solid in the middle and gone at every edge, so the light never shows the panel's rectangle. */
const SOFT = 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 52%, rgba(0,0,0,0.6) 72%, transparent 100%)';

const Morning: React.FC<{ p: Plan }> = ({ p }) => {
  const t = useCurrentFrame();
  const L = p.lock;
  const sun = interpolate(t, [p.every - 6, L + 2, L + 28], [0, 1, 0.5], clamp);
  const rise = interpolate(t, [p.every - 6, L + 14], [0, 1], { ...clamp, easing: outCubic });
  const sweep = interpolate(t, [p.every - 2, L + 16], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  // The sun comes up behind the mark and stays behind the icon as it flies into the lockup.
  const ic = t >= L ? iconAt(t, L) : { x: C.x, y: C.y + G_OFF, size: I_HERO, mv: 0 };
  const halo = interpolate(t, [p.crack, L, L + 3, L + 26], [0, 0.55, 1, 0.42], clamp);
  const haloR = interpolate(t, [p.crack, L, L + 4, L + 26], [180, 300, 420, 300], clamp);
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', WebkitMaskImage: SOFT, maskImage: SOFT }}>
      <div style={{ position: 'absolute', inset: 0 }}>
        {sun > 0 ? (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: sun,
              background: `radial-gradient(ellipse 430px 380px at ${ic.x.toFixed(1)}px ${(ic.y + 300 - 270 * rise).toFixed(1)}px, rgba(255,170,100,0.5) 0%, rgba(255,192,140,0.32) 30%, rgba(255,214,180,0.15) 55%, rgba(255,236,220,0) 78%)`,
            }}
          />
        ) : null}
        {halo > 0 ? (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: halo,
              background: `radial-gradient(circle ${haloR.toFixed(1)}px at ${ic.x.toFixed(1)}px ${ic.y.toFixed(1)}px, rgba(255,255,255,0.95) 0%, rgba(214,240,255,0.7) 28%, rgba(86,204,242,0.22) 58%, rgba(255,214,170,0.12) 78%, rgba(255,236,220,0) 100%)`,
            }}
          />
        ) : null}
        <LightSweep p={sweep} angle={22} width={0.42} color="255,206,150" opacity={0.6} />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ sound */

const Sounds: React.FC<{ p: Plan }> = ({ p }) => {
  // A tick each time the light passes a station while the loop runs (as in `again`).
  const passes = STATIONS.flatMap((_, k) => passFrames(k, p.stop + BRAKE, p.stop).map((f) => ({ f, k })));
  const L = p.lock;
  return (
    <>
      {passes.map(({ f, k }, i) => <Sfx key={`p${i}`} src={asmr.tick(k)} at={f} volume={0.1} />)}
      {/* the brake */}
      <Sfx src={asmr.tap(2)} at={p.stop + 1} volume={0.34} />
      <Sfx src={asmr.thump} at={p.stop + 1} volume={0.22} />
      {/* the stations fly off */}
      <Sfx src={asmr.swishSoft} at={p.fly + 2} volume={0.16} />
      {/* the 0 lands */}
      <Sfx src={asmr.thump} at={p.zero} volume={0.5} />
      <Sfx src={asmr.tap(0)} at={p.zero} volume={0.22} />
      {/* the crack, then the dots forming (rising pops) and the swirl */}
      {[0, 1, 2].map((i) => <Sfx key={`c${i}`} src={asmr.tick(i + 1)} at={p.crack - 3 + i * 1.5} volume={0.24} />)}
      {[0, 1, 2].map((i) => <Sfx key={`d${i}`} src={asmr.pop(2 + i)} at={p.crack + 6 + i} volume={0.28} />)}
      <Sfx src={asmr.swishSoft} at={p.crack + 5} volume={0.2} />
      {/* the lock: the film's one chime, a soft thump under it */}
      <Sfx src={asmr.chime} at={L} volume={0.42} />
      <Sfx src={asmr.thump} at={L} volume={0.32} />
      {/* the icon's flight into the lockup is a camera move: an air whoosh peaking mid-flight */}
      <Sfx src={whoosh.air.src} at={Math.max(0, L + 9 - Math.round(whoosh.air.peak * 30))} volume={0.16} />
      <Sfx src={asmr.tick(3)} at={L + 14} volume={0.14} />
    </>
  );
};

/* ------------------------------------------------------------------ the scene */

export const Close: React.FC<GraphicProps> = ({ at, frames }) => {
  const p = plan(at, frames);
  return (
    <Panel drift={false} sfx={<><Sounds p={p} /><CentreSounds frames={frames} /></>}>
      <ToCentre frames={frames}>
        <Breath frames={frames}>
          <Morning p={p} />
          <Hero p={p} />
          <LockRing p={p} />
          <Icon p={p} />
          <Lines p={p} />
        </Breath>
      </ToCentre>
    </Panel>
  );
};

/**
 * After his recording ends (the take's tailMs) his window fades out and the end card glides from
 * the panel to the centre of the screen (Mustafa on cut 2: "it ends with
 * Mysocial at the top, I want it to be animated to the center").
 */
const TAIL = Math.round(((take.tailMs ?? 0) / 1000) * take.fps);
/**
 * To the centre of the platform's safe area (lib/canvas SAFE_CY 845, not the canvas's 960: the
 * button rail starts below y 900). It keeps its size: at 1.12× it reached x 55–1031, under the
 * rail; at 1× it spans x 105–975, y 707–983.
 */
const CENTRE_DY = SAFE_CY - (PANEL.top + C.y);
const CENTRE_DX = 0;
const CENTRE_SCALE = 1;
const CENTRE_MOVE = 22;
const centreStart = (frames: number) => frames - TAIL;

const ToCentre: React.FC<{ frames: number; children: React.ReactNode }> = ({ frames, children }) => {
  const t = useCurrentFrame();
  const m = TAIL > 0 ? interpolate(t, [centreStart(frames), centreStart(frames) + CENTRE_MOVE], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }) : 0;
  return (
    <div style={{ position: 'absolute', inset: 0, translate: `${(CENTRE_DX * m).toFixed(1)}px ${(CENTRE_DY * m).toFixed(1)}px`, scale: String(1 + (CENTRE_SCALE - 1) * m), transformOrigin: `${C.x}px ${C.y}px` }}>
      {children}
    </div>
  );
};

/** The glide is a camera move: a soft air whoosh peaking mid-move, a tick as it settles. */
const CentreSounds: React.FC<{ frames: number }> = ({ frames }) => {
  if (TAIL <= 0) return null;
  const s = centreStart(frames);
  return (
    <>
      <Sfx src={whoosh.air.src} at={Math.max(0, s + Math.round(CENTRE_MOVE / 2) - Math.round(whoosh.air.peak * 30))} volume={0.14} />
      <Sfx src={asmr.tick(2)} at={s + CENTRE_MOVE} volume={0.14} />
    </>
  );
};

/** A very slow push over the whole beat, so nothing is a screenshot; slow enough that the card reads as still. */
const Breath: React.FC<{ frames: number; children: React.ReactNode }> = ({ frames, children }) => {
  const t = useCurrentFrame();
  const s = interpolate(t, [0, Math.max(1, frames)], [0.99, 1.012], clamp);
  return <div style={{ position: 'absolute', inset: 0, scale: String(s), transformOrigin: `${C.x}px ${C.y}px` }}>{children}</div>;
};
