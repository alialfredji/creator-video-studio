import { random } from 'remotion';
import { clock } from '../../grid';
import { STOP_D, TYPE, fitSize } from '../../look';
import { linesOf } from '../../script';

/**
 * The river: every post Mustafa has made, flowing toward the lens out of the dark behind the line.
 *
 * Pure geometry, no React. The camera flies forward down one axis; every post is a flat card facing it,
 * placed in the world around that axis (above or below the line, never level with it). A card at depth d
 * draws at scale P / d about the vanishing point, so it streams outward and grows as the camera travels.
 * The travel surges on the kicks of the first bar and glides through the second (speed ramping: fast on
 * the beat, slow while reading). On the third downbeat everything pours into one point: the full stop of
 * "Remembered.", the memory.
 */

const C = clock('memory');
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** t mapped from [a, b] to [0, 1], clamped. */
const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));

/** The scene's beats (frames on the scene's own clock). */
export const BEAT = {
  /** Bar 1 downbeat: "Every idea you've posted." and the posts arrive. */
  arrive: C.b(0),
  kicks: [C.b(1), C.b(2), C.b(3)],
  /** Bar 2 downbeat: "Everything that moved people." The river dims. */
  moved: C.b(4),
  /** The kicks on which the posts that moved people light up, two at a time. */
  alive: [C.b(5), C.b(6), C.b(7)],
  /** Bar 3 downbeat: everything pours into the dot. */
  pour: C.b(8),
  /** The hat half a beat later: the last post is in, and "Remembered" arrives. */
  land: C.b(8.5),
} as const;

/** The lens (CSS perspective, px) and the vanishing point, behind the middle of the line. */
export const P = 1600;
export const VP = { x: 960, y: 540 } as const;

/* ------------------------------------------------------------------ travel */

/** A surge: the camera kicks forward by `d` px and eases out with time constant `tau` frames. */
const SURGES = [
  // the arrival: on the downbeat his posts burst out from behind the line
  { at: BEAT.arrive, d: 1500, tau: 5 },
  ...BEAT.kicks.map((at) => ({ at, d: 480, tau: 4 })),
];
/** Between kicks the camera glides at v1 px/frame; through the second bar it slows to v2. */
const GLIDE = { v1: 4, v2: 2, from: BEAT.moved, to: BEAT.alive[1] };

const glide = (f: number) => {
  const { v1, v2, from, to } = GLIDE;
  if (f <= from) return v1 * f;
  const ramp = Math.min(f, to) - from;
  const len = to - from;
  let t = v1 * from + v1 * ramp - ((v1 - v2) / len) * ramp * ramp * 0.5;
  if (f > to) t += v2 * (f - to);
  return t;
};

/** How far the camera has flown at frame f (continuous, so motion-blur sub-frames are smooth). */
export const travel = (f: number) => {
  let t = glide(Math.max(0, f));
  for (const s of SURGES) if (f > s.at) t += s.d * (1 - Math.exp(-(f - s.at) / s.tau));
  return t;
};

/**
 * The flight is a diagonal: for every px forward the camera also trucks left by DRIFT px, so the river
 * streams left to right across the frame, toward the side the memory is on, and the kicks push it along.
 */
const DRIFT = 0.5;
export const drift = (f: number) => DRIFT * travel(f);

/* ------------------------------------------------------------------- posts */

export type Kind = 'image' | 'li-text' | 'li-photo' | 'threads-text';
export type Vendor = 'instagram' | 'tiktok' | 'threads' | 'linkedin';

export type RiverPost = {
  key: string;
  kind: Kind;
  vendor: Vendor;
  /** World size (px at scale 1). */
  w: number;
  h: number;
  /** World centre relative to the axis (y < 0 above the line). */
  x: number;
  y: number;
  /** Depth from the camera at frame 0. */
  d0: number;
  /** Resting tilt, degrees. */
  rz: number;
  ry: number;
  rx: number;
  /** For the posts that moved people: the frame they light up. */
  alive?: number;
  /** How much brighter it draws once lit (a dark selfie needs more light to come alive). */
  glow: number;
};

type Spec = {
  key: string;
  kind?: Kind;
  vendor: Vendor;
  /** World width; height follows the aspect. */
  w: number;
  aspect: number;
  /** Where the card's centre is on screen, and how tall it draws, at frame f. */
  at: { f: number; x: number; y: number; h: number };
  alive?: number;
  glow?: number;
};

/** A post that moved people rises out of the dark toward the lens on its beat: its depth halves. */
const LIFT = 0.5;
/** Everything else recedes through the second line: its depth grows by this much. */
const RECEDE = 0.7;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** How far a post that moved people has risen at frame f, 0 → 1 (eased out over 16 frames from its beat). */
export const liftOf = (alive: number | undefined, f: number) => (alive === undefined ? 0 : easeOut(span(f, alive, alive + 16)));

/** How far the rest has fallen back, 0 → 1 from the second line's downbeat. */
const recedeOf = (f: number) => easeOut(span(f, BEAT.moved, BEAT.moved + 16));

/** The second line's hush: what didn't light up falls into shadow; everything relights as it pours in. */
export const hushOf = (f: number) => span(f, BEAT.moved, BEAT.moved + 14) * (1 - span(f, BEAT.pour, BEAT.pour + 3));

/** The posts that moved people light up: 0 → 1 from their beat. */
export const litOf = (p: { alive?: number }, f: number) => (p.alive === undefined ? 0 : span(f, p.alive, p.alive + 10));

/** A post's depth multiplier at frame f: rising (the ones that moved people) or receding (the rest). */
const depthK = (alive: number | undefined, f: number) => (alive === undefined ? 1 + RECEDE * recedeOf(f) : 1 - LIFT * liftOf(alive, f));

/** Place a card by where it should be on screen at one moment (the inverse of the projection). */
const place = (s: Spec): RiverPost => {
  const h = s.w / s.aspect;
  const scale = s.at.h / h;
  const r = (k: string) => random(`memory-${s.key}-${k}`) * 2 - 1;
  // the depth it draws at then, without the rise or the fall it has at that moment
  const raw = P / scale / depthK(s.alive, s.at.f);
  return {
    key: s.key,
    kind: s.kind ?? 'image',
    vendor: s.vendor,
    w: s.w,
    h,
    x: (s.at.x - VP.x) / scale - drift(s.at.f),
    y: (s.at.y - VP.y) / scale,
    d0: raw + travel(s.at.f),
    rz: r('rz') * 2.2,
    ry: r('ry') * 7,
    rx: r('rx') * 4,
    alive: s.alive,
    glow: s.glow ?? 0.1,
  };
};

/** Aspect ratios of the stored media (public/posts), and of the drawn chrome cards. */
const A = { ig: 3 / 4, tiktok: 576 / 1024, database: 880 / 1168, sharp: 2048 / 682, liText: 760 / 330, liPhoto: 860 / 800, threadsText: 640 / 300 } as const;

const [A1, A2, A3] = BEAT.alive;

/**
 * His posts, each one looked at (2026-10-12): text cards, his illustrations, his TikTok covers, the
 * LinkedIn finalist photo with his co-founder. Left out: ig-hardtofool (a numeral, "She's a 10"),
 * ig-facecard, tt-rightperson (a blue sky: the dot is the only blue), threads-effort (the same image as
 * ig-effort), ig-deepsleep (the same words as the Threads post), ig-nervous, and the heavy black text
 * cards ig-pray and ig-fightback (cropped at the frame's edge they leave stray words).
 *
 * The six with `alive` are the ones that moved the most people, each his biggest on its platform by
 * data/memory.ts (`wall` views; LinkedIn by reactions): ig-effort 2.16M views, ig-butterflies 1.37M,
 * threads-deepsleep 1.18M, ig-grocery 1.08M, tt-selfcontrol 806K, li-finalist (his top LinkedIn post).
 * Through the first line they wait deep in the dark; on their kick they rise to the front. No number is
 * drawn: they light up instead.
 */
const SPECS: Spec[] = [
  // the first wave: whole on the cut, then rushing past
  { key: 'ig-jealous', vendor: 'instagram', w: 525, aspect: A.ig, at: { f: 4, x: 360, y: 160, h: 330 } },
  { key: 'ig-save', vendor: 'instagram', w: 525, aspect: A.ig, at: { f: 4, x: 1670, y: 195, h: 350 } },
  { key: 'tt-loneliest', vendor: 'tiktok', w: 440, aspect: A.tiktok, at: { f: 4, x: 1260, y: 880, h: 440 } },

  // the second wave: the field of the first line
  { key: 'li-artist', kind: 'li-text', vendor: 'linkedin', w: 760, aspect: A.liText, at: { f: 30, x: 760, y: 215, h: 255 } },
  { key: 'ig-rude', vendor: 'instagram', w: 525, aspect: A.ig, at: { f: 32, x: 1390, y: 225, h: 330 } },
  { key: 'ig-attachment', vendor: 'instagram', w: 525, aspect: A.ig, at: { f: 32, x: 190, y: 235, h: 350 } },
  { key: 'threads-database', vendor: 'threads', w: 525, aspect: A.database, at: { f: 32, x: 470, y: 870, h: 340 } },
  { key: 'tt-beautiful', vendor: 'tiktok', w: 525, aspect: A.ig, at: { f: 32, x: 1080, y: 880, h: 370 } },
  { key: 'ig-cold', vendor: 'instagram', w: 525, aspect: A.ig, at: { f: 32, x: 1690, y: 860, h: 310 } },
  { key: 'ig-empathy', vendor: 'instagram', w: 525, aspect: A.ig, at: { f: 26, x: 1690, y: 225, h: 300 } },

  // the third wave: arriving through the end of the first line
  { key: 'ig-secure', vendor: 'instagram', w: 525, aspect: A.ig, at: { f: 58, x: 1750, y: 235, h: 330 } },
  { key: 'ig-pattern', vendor: 'instagram', w: 525, aspect: A.ig, at: { f: 58, x: 1130, y: 290, h: 240 } },
  { key: 'ig-divinely', vendor: 'instagram', w: 525, aspect: A.ig, at: { f: 58, x: 250, y: 860, h: 330 } },
  { key: 'threads-sharp', vendor: 'threads', w: 980, aspect: A.sharp, at: { f: 58, x: 860, y: 780, h: 140 } },
  { key: 'ig-privacy', vendor: 'instagram', w: 525, aspect: A.ig, at: { f: 62, x: 1560, y: 800, h: 240 } },

  // the posts that moved people, where they stand once risen
  { key: 'ig-effort', vendor: 'instagram', w: 525, aspect: A.ig, at: { f: 118, x: 400, y: 220, h: 400 }, alive: A1 },
  { key: 'tt-selfcontrol', vendor: 'tiktok', w: 440, aspect: A.tiktok, at: { f: 118, x: 1300, y: 885, h: 400 }, alive: A1, glow: 0.45 },
  { key: 'li-finalist', kind: 'li-photo', vendor: 'linkedin', w: 860, aspect: A.liPhoto, at: { f: 118, x: 1440, y: 235, h: 380 }, alive: A2 },
  { key: 'ig-butterflies', vendor: 'instagram', w: 525, aspect: A.ig, at: { f: 118, x: 620, y: 890, h: 410 }, alive: A2 },
  { key: 'threads-deepsleep', kind: 'threads-text', vendor: 'threads', w: 640, aspect: A.threadsText, at: { f: 118, x: 920, y: 305, h: 200 }, alive: A3 },
  { key: 'ig-grocery', vendor: 'instagram', w: 525, aspect: A.ig, at: { f: 118, x: 1700, y: 845, h: 330 }, alive: A3 },
];

export const POSTS: RiverPost[] = SPECS.map(place);

/* ------------------------------------------------------------- the moment */

export type Placed = { s: number; x: number; y: number; d: number };

/** Where a post is on the river at frame f (before the pour). */
export const onRiver = (p: RiverPost, f: number): Placed => {
  const d = Math.max(60, (p.d0 - travel(f)) * depthK(p.alive, f));
  const s = P / d;
  return { s, d, x: VP.x + (p.x + drift(f)) * s, y: VP.y + p.y * s };
};

/**
 * Passing the lens: a card darkens as it comes too close, then goes, so nothing near smears across the
 * frame and nothing turns see-through while it is still in view (`dark` multiplies its brightness, `gone`
 * its opacity). Measured on the forward flight alone, so a card that has passed stays gone when the rest
 * recedes.
 */
export const nearOf = (p: RiverPost, f: number) => {
  const flying = P / Math.max(60, (p.d0 - travel(f)) * (p.alive === undefined ? 1 : 1 - LIFT * liftOf(p.alive, f)));
  return { dark: 1 - span(flying, 0.84, 1.08), gone: 1 - span(flying, 0.98, 1.16) };
};

/** A heartbeat: once a post that moved people is lit, it swells a little on every kick after. */
export const pulseOf = (p: RiverPost, f: number) => {
  if (p.alive === undefined || f >= BEAT.pour) return 0;
  let k = 0;
  for (const at of BEAT.alive) if (at > p.alive && f >= at) k += 0.022 * Math.exp(-(f - at) / 5);
  return k;
};

/* ---------------------------------------------------------------- the pour */

/** The full stop of "Remembered." at TYPE.super, measured from a still (2026-10-12): its centre sits
 * (3.1965 em, 0.2702 em) from the line's anchor at scale 1, within 1 px of the line's own dot. */
export const STOP_EM = { x: 3.1965, y: 0.2702 } as const;
export const REMEMBERED_SIZE = TYPE.super;
export const DOT = { x: VP.x + STOP_EM.x * REMEMBERED_SIZE, y: VP.y + STOP_EM.y * REMEMBERED_SIZE } as const;

/** "Everything that moved people." at its fitted size, and its slow push. */
export const MOVED_SIZE = fitSize(linesOf('memory')[1].text, TYPE.line);
export const MOVED_PUSH = 0.03;
/**
 * Its full stop, measured from stills (2026-10-12): (7.072 em, 0.2657 em) from the line's anchor at scale
 * 1 (frame 124: 1716.9, 568.1 at 104 px with its push). On the third downbeat the line cuts away and its
 * full stop stays: it is the memory. It glides home to the full stop of "Remembered." as everything pours
 * into it.
 */
const STOP2_EM = { x: 7.072, y: 0.2657 } as const;
const DOT_FROM = { x: VP.x + STOP2_EM.x * MOVED_SIZE * (1 + MOVED_PUSH), y: VP.y + STOP2_EM.y * MOVED_SIZE * (1 + MOVED_PUSH) } as const;
export const DOT_FROM_SIZE = MOVED_SIZE * STOP_D * (1 + MOVED_PUSH);
/** The glide home, in frames from the downbeat. */
export const DOT_GLIDE = 5;
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Where the memory is at frame f (from the downbeat on). */
export const dotAt = (f: number) => {
  const t = smooth(span(f, BEAT.pour, BEAT.pour + DOT_GLIDE));
  return { x: lerp(DOT_FROM.x, DOT.x, t), y: lerp(DOT_FROM.y, DOT.y, t) };
};

/** Each post's arrival in the dot: the nearest first, the last on the hat (BEAT.land). */
const arrivals = (() => {
  const ref = BEAT.pour - 1;
  const dist = POSTS.map((p) => {
    const at = onRiver(p, ref);
    return Math.hypot(at.x - DOT.x, at.y - DOT.y);
  });
  const order = [...dist.keys()].sort((a, b) => dist[a] - dist[b]);
  const out = new Array<number>(POSTS.length);
  order.forEach((i, rank) => {
    out[i] = lerp(BEAT.pour + 4, BEAT.land, rank / Math.max(1, order.length - 1));
  });
  return out;
})();

/** How far into its pour post i is at frame f, 0 → 1, linear (the curves are in `poured`). */
export const pourOf = (i: number, f: number) => span(f, BEAT.pour, arrivals[i]);

/** The pour accelerates into the dot, like water into a drain. */
export const pourEase = (t: number) => Math.pow(t, 2.4);

/** The swirl of the pour, degrees: everything turns a little as it drains into the point. */
export const SWIRL = 38;

/** The fraction of everything that has arrived in the dot by frame f (smooth). */
export const absorbed = (f: number) => {
  let n = 0;
  for (let i = 0; i < POSTS.length; i++) n += span(f, arrivals[i] - 2, arrivals[i]);
  return n / POSTS.length;
};

/** Where a card of world height h draws at pour progress t: from its place on the river into the dot
 * (wherever the dot is then), turning as it goes, arriving about the dot's size. */
export const poured = (from: Placed, t: number, h: number, dot: { x: number; y: number }): Placed => {
  const e = pourEase(t);
  const dx = from.x - dot.x;
  const dy = from.y - dot.y;
  const a = (SWIRL * e * Math.PI) / 180;
  const k = 1 - e;
  const sEnd = 36 / h;
  return {
    d: from.d,
    s: sEnd + (from.s - sEnd) * (1 - Math.pow(t, 1.6)),
    x: dot.x + (dx * Math.cos(a) - dy * Math.sin(a)) * k,
    y: dot.y + (dx * Math.sin(a) + dy * Math.cos(a)) * k,
  };
};

/* ----------------------------------------------------------- light and lens */

/** Rack focus: the scale that is sharp. On the downbeat it rides the burst, from the cards arriving out
 * of the dark to the middle of the river; through the second line it racks to the posts that moved
 * people as they come forward. */
export const focusScale = (f: number) =>
  f < BEAT.moved ? lerp(0.42, 0.72, easeOut(span(f, BEAT.arrive, BEAT.arrive + 12))) : lerp(0.72, 0.86, span(f, BEAT.moved, BEAT.alive[0] + 8));

/** Depth of field: blur in px for a card at scale s. */
export const dofBlur = (s: number, f: number) => Math.min(14, 13 * Math.abs(s - focusScale(f)));

/** Out of the dark: far cards are dim and come up to full as they near. */
export const fogOf = (s: number) => span(s, 0.16, 0.34);
