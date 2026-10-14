import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { BrandGlyph, GlyphName } from '../../../lib/BrandGlyph';
import { Dot } from '../../../lib/Logo';
import { ms } from '../../../theme';
import { audience as KIT_AUDIENCE, topPosts } from '../../../films/talk/media-kit/data';
import { BOX, Bloom, CANVAS, Flash, LightSweep, Stage, clamp, springs } from './common';

/**
 * "A media kit / that updates itself." Scene 3 of the media-kit film (rebuilt
 * from scratch 2026-10-11 on Mustafa's note: show new posts landing in the kit
 * and the audience changing, not followers).
 *
 * The line is the header for the whole scene; under it, his kit's page (two of
 * its cards) seen through a window that scrolls:
 * 1. Landing (0–12). The cut comes out of the dive into his link: the camera is
 *    still travelling forward and settles on the line over the kit's Posts card
 *    (two of his posts). The line reads from ~7 and stays until the exit.
 * 2. New posts land (36–69). His Instagram post swoops in from beside the lens
 *    and hovers over the first slot, deep shadow under it, while the grid makes
 *    room underneath (the first post slides over, the second dips into a new
 *    row, the card grows); it drops into place and "New post added" pops. Then
 *    a TikTok post, quicker, same move, and the chip pops again.
 * 3. The scroll (79–90). The page whips down to the kit's Audience card, still
 *    unmeasured: an empty ring, no figures.
 * 4. The audience refreshes (89–113). A band of the mark's light runs down the
 *    card: "Updated just now" pops, the gender ring assembles in place the way
 *    the kit draws it while its lead share counts up (60% Women; Men 18%, Other
 *    22%), then each country's share rises in and its change ticks in (+1.8%,
 *    −22%, +7.7%).
 * 5. The exit (last 9 frames). A whip pan left, accelerating, motion-blurred,
 *    with speed lines and a fast whoosh peaking on the last frame, into the hard
 *    cut to the numbers scene (which tours its figures with whip pans too).
 *
 * Truth: post images, views and platforms are data.ts `topPosts` (only posts
 * with a usable thumb); gender and country figures are data.ts `audience`,
 * verbatim. Gender only fills up to today's values (no earlier snapshot
 * exists); country changes are the page's own figures, with no period added.
 * No follower count or hero figure appears (scene 4 owns them).
 *
 * ILLUSTRATIVE (say so in HANDOFF): the two posts being "published" and landing
 * in the kit (real posts with their real views; the moment is staged), the
 * chips "New post added" and "Updated just now" (the page said "Updated 10m
 * ago"), and the Audience card's empty state before it re-measures. The kit
 * draws posts as rows inside each channel's card; here they are one grid of
 * tiles so they read on a phone. Three of the page's five countries are shown
 * (United States, Sweden, United Kingdom), in the page's order.
 *
 * Motion blur: three layers (the page, the line, the post in flight) each sit
 * in their own CameraMotionBlur and compute their motion inside it, at 1, 5 or
 * 15 samples (counts whose 8-bit opacities sum to exactly 100%), all at a 180°
 * shutter so they sample the same instants. One sample when a layer is calm, so
 * the cards' soft shadows never band; the light (blooms, speed lines) stays
 * outside the blur, in the Stage's back layer.
 */

type Post = { readonly title: string; readonly views: string; readonly vendor: string; readonly thumb: string | null };
type Share = { readonly label: string; readonly pct: number };
type Country = { readonly name: string; readonly pct: number; readonly delta: string; readonly up: boolean };

const TITLE = 'A media kit\nthat updates itself.';
/** Product-style chips (illustrative wording). */
const ADDED = 'New post added';
const STAMP = 'Updated just now';
/** The kit's own words for its sections. */
const POSTS_LABEL = 'Posts';
const AUDIENCE_LABEL = 'Audience';

const imaged: Post[] = topPosts.filter((p) => p.thumb !== null);
const pick = (id: string, i: number): Post => imaged.find((p) => (p.thumb ?? '').includes(id)) ?? imaged[i % imaged.length];
/**
 * [already in the kit, already in the kit, published first, published second].
 * The first arrival is his one Instagram post (468K): another platform, and the
 * sharpest image. The second is a TikTok (347K).
 */
const DEFAULT_POSTS: readonly [Post, Post, Post, Post] = [
  pick('7630840222187621654', 0),
  pick('7640662762200337686', 1),
  pick('18150120508468059', 2),
  pick('7640686022329634070', 3),
];
/** Three of the page's top five, in the page's order: the biggest share, the biggest fall, the biggest rise. */
const DEFAULT_COUNTRIES: readonly Country[] = ['United States', 'Sweden', 'United Kingdom'].flatMap((name) => KIT_AUDIENCE.countries.filter((c) => c.name === name));
const DEFAULT_GENDER: readonly Share[] = KIT_AUDIENCE.gender;

/* ---------------------------------------------------------------- timeline */

/** The camera has landed (it arrives still moving from the previous scene's dive). */
const LAND = 12;
/**
 * Each new post: it enters at `from`, hovers over the first slot from `hover`,
 * drops from `drop` and sits in the slot at `land`. The second is quicker.
 */
type Flight = { readonly from: number; readonly hover: number; readonly drop: number; readonly land: number };
const A: Flight = { from: 36, hover: 42, drop: 46, land: 50 };
const B: Flight = { from: 58, hover: 63, drop: 66, land: 69 };
/** The grid makes room under the hovering post, starting just before it arrives over the slot. */
const REFLOW = 7;
const reflowAt = (fl: Flight) => fl.hover - 2;
/** The whip-scroll down to the Audience card. */
const SCROLL = { from: 79, to: 90 } as const;
/** The light runs down the Audience card. */
const SWEEP = { from: 89, len: 24 } as const;
/** After the light has left the card, the frame holds for reading. */
const HOLD = 18;
const EXIT_LEN = 9;
export const LEN = SWEEP.from + SWEEP.len + HOLD + EXIT_LEN; // 140
const EXIT = LEN - EXIT_LEN;
/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = { landed: LAND, postA: A.from, postALands: A.land, postB: B.from, postBLands: B.land, scroll: SCROLL.from, scrolled: SCROLL.to, swept: SWEEP.from + SWEEP.len, exit: EXIT } as const;

/* ------------------------------------------------------------------ layout */

// Box coordinates: the safe box (940 × 1190). Page coordinates: the kit's page, PAGE_W wide.
const W = BOX.width;
const H = BOX.height;
const PAGE_W = 880;
const PAD = 40;
const INNER = PAGE_W - 2 * PAD;
const KIT_BLUE = '#2772ff';
const UP = '#34c759';
const DOWN = '#ff3b30';

/** A card's header row: its eyebrow, and the chip when it pops. */
const HEAD = { top: 34, h: 96 } as const;
/** The Posts card: a two-column grid of 3:4 tiles under the header. */
const GRID_TOP = 146;
const TILE_GAP = 20;
const TILE_W = (INNER - TILE_GAP) / 2;
const TILE_H = Math.round((TILE_W * 4) / 3);
const POSTS_H1 = GRID_TOP + TILE_H + PAD;
const POSTS_H2 = GRID_TOP + 2 * TILE_H + TILE_GAP + PAD;
const slotXY = (i: number) => ({ x: PAD + (i % 2) * (TILE_W + TILE_GAP), y: GRID_TOP + Math.floor(i / 2) * (TILE_H + TILE_GAP) });

/** The Audience card, further down the page (far enough that no sliver of the Posts card shows once it is framed). */
const AUD_Y = POSTS_H2 + 110;
const AUD = {
  gender: { top: 156, size: 290, thick: 42 },
  legendX: 388,
  legendGap: 84,
  divider: 482,
  rows: { top: 500, h: 100 },
  pctRight: 616,
  bottom: 34,
} as const;
const audH = (rows: number) => AUD.rows.top + rows * AUD.rows.h + AUD.bottom;

/** The line: fitted to TITLE_W from BR Sonoma Bold's real advance widths. */
const TITLE_TOP = 8;
const TITLE_W = 880;
const TITLE_MAX = 112;

// BR Sonoma Bold advance widths (per 1000 em, from BRSonoma-Bold.otf).
const GLYPHS = [...' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~’…×−–—'];
const ADV = [
  220, 307, 437, 724, 546, 874, 664, 233, 370, 370, 503, 610, 283, 401, 283, 529, 632, 411, 561, 577, 605, 574, 595, 521, 589, 595, 283, 283, 610, 610, 610, 488, 959, 711, 663,
  756, 701, 597, 585, 772, 727, 294, 624, 693, 553, 925, 743, 783, 644, 783, 669, 618, 589, 697, 688, 1018, 670, 637, 607, 370, 529, 370, 571, 443, 600, 595, 648, 607, 648, 612,
  409, 646, 626, 268, 268, 597, 268, 944, 626, 617, 648, 648, 425, 521, 418, 619, 578, 870, 568, 573, 523, 370, 310, 370, 610, 285, 816, 610, 610, 500, 1000,
];
const HEAD_TRACK = -0.045;
const adv = (ch: string) => {
  const i = GLYPHS.indexOf(ch);
  return (i >= 0 ? ADV[i] : 640) / 1000;
};
const em = (s: string) => [...s].reduce((w, ch) => w + adv(ch) + HEAD_TRACK, 0);
/** A last line ending in "." gets the gradient full stop (0.2 em dot + 0.06 em gap) in place of the period. */
const lineEm = (line: string) => (line.endsWith('.') ? em(line.slice(0, -1)) + 0.26 : em(line));

/** Everything that follows from the line: its size, and the window the page shows through under it. */
const geoOf = (title: string, rows: number) => {
  const lines = title.split('\n');
  const size = Math.floor(Math.min(TITLE_MAX, TITLE_W / Math.max(...lines.map(lineEm))));
  const lh = Math.round(size * 1.04);
  const viewTop = TITLE_TOP + lines.length * lh + 36;
  const viewH = H - viewTop;
  return {
    lines,
    size,
    lh,
    viewTop,
    viewH,
    /** The page camera's pivot: the middle of the window. */
    cy: viewTop + viewH / 2,
    /** Page y at the window's top: the Posts card a little way down, then the Audience card centred. */
    vPosts: -70,
    vAud: AUD_Y - (viewH - audH(rows)) / 2,
  };
};
type Geo = ReturnType<typeof geoOf>;

/* ------------------------------------------------------------------ motion */

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const WHIP = Easing.bezier(0.62, 0, 0.32, 1);
/** A quick rise to 1 over `up` frames, then a fall over `down`. */
const bump = (x: number, up = 2, down = 10) => (x <= 0 ? 0 : x < up ? x / up : Math.max(0, 1 - (x - up) / down) ** 2);
/** A damped kick: smooth, so motion blur smears it like a real jolt. */
const kick = (f: number, at: number, amp: number, period: number, decay: number) =>
  f < at ? 0 : amp * Math.exp(-(f - at) / decay) * Math.sin(((f - at) / period) * Math.PI * 2);

/**
 * The frame camera, over the line and the page together: the landing (still
 * moving forward out of the previous scene's dive), a slow push, a jolt on each
 * landing, and the exit whip (accelerating left; extrapolated past the last
 * frame so the blur's sub-frame samples keep moving).
 */
const frameCam = (f: number) => {
  const land = interpolate(f, [0, LAND], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const push = interpolate(f, [LAND, EXIT], [0, 1], clamp);
  const u = Math.max(0, (f - EXIT) / EXIT_LEN);
  const e = Math.pow(u, 3);
  const jolt = kick(f, A.land, 7, 7, 3.4) + kick(f, B.land, 6, 7, 3.2) + kick(f, SCROLL.to - 1, 5, 8, 3.2);
  return {
    x: -900 * e,
    y: 70 * (1 - land) + jolt,
    s: (0.8 + 0.2 * land) * (1 + 0.02 * push) * (1 - 0.05 * Math.min(1, e)),
    ry: 7 * Math.min(1.2, e),
    /** Exit progress, for the speed lines. */
    u,
  };
};

/** The page camera inside the window: where it is scrolled to, its tilt and turn, a dip in the whip. */
const pageCam = (f: number, g: Geo) => {
  const land = interpolate(f, [0, LAND], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const sc = WHIP(interpolate(f, [SCROLL.from, SCROLL.to], [0, 1], clamp));
  const bell = Math.sin(Math.PI * sc);
  const drift = interpolate(f, [LAND, SCROLL.from], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const after = interpolate(f, [SCROLL.to, EXIT], [0, 1], clamp);
  const vPosts = g.vPosts + 30 * drift;
  return {
    V: lerp(vPosts, g.vAud, sc),
    rx: lerp(lerp(13, 6, land) - 2 * drift, 3 - 1.5 * after, sc) + 7 * bell,
    ry: lerp(lerp(-7, -3, land) + 6 * drift, -1 + 2 * after, sc),
    ps: 1 - 0.07 * bell,
  };
};

/**
 * A new post's flight, relative to the first slot: from beside the lens (off
 * the left of the frame, turned, out of focus), braking to hover just above the
 * slot, drifting there while the grid makes room, then dropping in.
 */
const FLY = {
  start: { x: -470, y: 40, z: 720, rx: 8, ry: -26, rz: -9 },
  hover: { x: -16, y: 16, z: 170, rx: 2, ry: -4, rz: -2.5 },
  held: { x: -8, y: 10, z: 150, rx: 1.5, ry: -2.5, rz: -1.5 },
} as const;
type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number };
const flyerPose = (fl: Flight, f: number) => {
  const a = interpolate(f, [fl.from, fl.hover], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const h = interpolate(f, [fl.hover, fl.drop], [0, 1], clamp);
  const d = interpolate(f, [fl.drop, fl.land], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const s0 = slotXY(0);
  const at = (k: keyof Pose) => lerp(lerp(lerp(FLY.start[k], FLY.hover[k], a), FLY.held[k], h), 0, d);
  const z = at('z');
  return {
    x: s0.x + at('x'),
    y: s0.y + at('y'),
    z,
    rx: at('rx'),
    ry: at('ry'),
    rz: at('rz'),
    blur: 6 * (1 - a),
    o: interpolate(f, [fl.from, fl.from + 2], [0, 1], clamp),
    lift: z / FLY.start.z,
  };
};

/**
 * The grid making room. Tiles 0 and 1 are already in the kit; 2 and 3 are the
 * new posts, landing in slot 0. A move within a row slides; a move to the next
 * row dips (scales down) and passes under the others.
 */
const MOVES: Array<{ tile: number; from: number; to: number; at: number }> = [
  { tile: 0, from: 0, to: 1, at: reflowAt(A) },
  { tile: 1, from: 1, to: 2, at: reflowAt(A) },
  { tile: 2, from: 0, to: 1, at: reflowAt(B) },
  { tile: 0, from: 1, to: 2, at: reflowAt(B) },
  { tile: 1, from: 2, to: 3, at: reflowAt(B) },
];
const START_SLOT = [0, 1, 0, 0];
const tilePose = (tile: number, f: number) => {
  let { x, y } = slotXY(START_SLOT[tile]);
  let scale = 1;
  let wrapping = false;
  for (const m of MOVES) {
    if (m.tile !== tile || f < m.at) continue;
    const t = interpolate(f, [m.at, m.at + REFLOW], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
    const a = slotXY(m.from);
    const b = slotXY(m.to);
    const wrap = Math.floor(m.from / 2) !== Math.floor(m.to / 2);
    x = lerp(a.x, b.x, t);
    y = lerp(a.y, b.y, t);
    scale = wrap ? 1 - 0.14 * Math.sin(Math.PI * t) : 1;
    wrapping = wrap && t > 0 && t < 1;
  }
  return { x, y, scale, wrapping };
};

/* ------------------------------------------------- the audience, re-measured */

/** The band of light: card y of its core line. */
const sweepY = (f: number, h: number) => lerp(-90, h + 90, Easing.inOut(Easing.sin)(interpolate(f, [SWEEP.from, SWEEP.from + SWEEP.len], [0, 1], clamp)));
/** The frame the band's core reaches card y. */
const passAt = (y: number, h: number) => {
  for (let f = SWEEP.from; f <= SWEEP.from + SWEEP.len; f += 0.25) if (sweepY(f, h) >= y) return f;
  return SWEEP.from + SWEEP.len;
};
const legendY = (k: number) => AUD.gender.top + AUD.gender.size / 2 + (k - 1) * AUD.legendGap;
/** When each part of the Audience card updates, from where the band is (rows at least 4 frames apart, so each change ticks in on its own). */
const audienceTimes = (rows: number) => {
  const h = audH(rows);
  const head = Math.round(passAt(HEAD.top + HEAD.h / 2, h));
  const ring = Math.round(passAt(AUD.gender.top + 20, h));
  const legend = [0, 1, 2].map((k) => Math.round(passAt(legendY(k), h)));
  const row: number[] = [];
  for (let i = 0; i < rows; i++) {
    const at = Math.round(passAt(AUD.rows.top + AUD.rows.h * (i + 0.5), h));
    row.push(i === 0 ? at : Math.max(at, row[i - 1] + 4));
  }
  return { h, head, ring, legend, row };
};

/* ------------------------------------------------------------------ pieces */

const CARD: React.CSSProperties = {
  position: 'absolute',
  background: ms.white,
  borderRadius: 36,
  border: `1.5px solid ${ms.line}`,
  boxShadow: '0 40px 90px rgba(29,29,31,0.10), 0 10px 24px rgba(29,29,31,0.05)',
  boxSizing: 'border-box',
};
const EYEBROW: React.CSSProperties = { fontSize: 44, fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1, color: ms.ink2, whiteSpace: 'nowrap' };
const TILE_SHADOW = '0 10px 26px rgba(29,29,31,0.12), 0 2px 6px rgba(29,29,31,0.06)';
const flyShadow = (lift: number) =>
  `0 ${(10 + 70 * lift).toFixed(1)}px ${(26 + 100 * lift).toFixed(1)}px rgba(29,29,31,${(0.12 + 0.16 * lift).toFixed(3)}), 0 ${(2 + 16 * lift).toFixed(1)}px ${(6 + 26 * lift).toFixed(1)}px rgba(29,29,31,0.07)`;

/** The line, set big, the gradient full stop on its last line. */
const Title: React.FC<{ g: Geo }> = ({ g }) => (
  <div style={{ position: 'absolute', left: -60, width: W + 120, top: TITLE_TOP }}>
    {g.lines.map((line, i) => {
      const stop = i === g.lines.length - 1 && line.endsWith('.');
      return (
        <div key={i} style={{ height: g.lh, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', fontSize: g.size, fontWeight: 700, letterSpacing: `${HEAD_TRACK}em`, lineHeight: 1, whiteSpace: 'pre', color: ms.ink }}>
            {stop ? line.slice(0, -1) : line}
            {stop ? <Dot size={g.size * 0.2} style={{ marginLeft: g.size * 0.06 }} /> : null}
          </div>
        </div>
      );
    })}
  </div>
);

/** His post as a tile: the image, the platform's mark and the views on a scrim. */
const Tile: React.FC<{ post: Post; uid: string; shadow: string; sweep?: number }> = ({ post, uid, shadow, sweep = 0 }) => (
  <div style={{ position: 'relative', width: TILE_W, height: TILE_H, borderRadius: 26, overflow: 'hidden', background: '#0e0e10', boxShadow: shadow }}>
    {post.thumb ? <Img src={staticFile(post.thumb)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 30%', display: 'block' }} /> : null}
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '36%', background: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.66) 100%)' }} />
    <div style={{ position: 'absolute', left: 22, right: 22, bottom: 22, display: 'flex', alignItems: 'center', gap: 12, color: ms.white }}>
      <BrandGlyph name={post.vendor as GlyphName} size={50} uid={uid} style={{ boxShadow: '0 0 0 2px rgba(255,255,255,0.7)' }} />
      <span style={{ fontSize: 44, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1, whiteSpace: 'nowrap' }}>{post.views} views</span>
    </div>
    <LightSweep p={sweep} color="255,255,255" opacity={0.3} />
  </div>
);

/** A product-style chip: a check badge or a live dot, then a few words. Pops in (`pop` 0 → 1) and can pop again (`again`). */
const Chip: React.FC<{ text: string; icon: 'check' | 'live'; pop: number; again?: number; pulse?: number }> = ({ text, icon, pop, again = 0, pulse = 0 }) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 14,
      height: 92,
      padding: icon === 'check' ? '0 32px 0 18px' : '0 32px 0 28px',
      boxSizing: 'border-box',
      borderRadius: 999,
      background: ms.white,
      border: `1.5px solid ${ms.line}`,
      boxShadow: '0 16px 36px rgba(29,29,31,0.10), 0 3px 8px rgba(29,29,31,0.05)',
      transformOrigin: '0% 50%',
      scale: ((0.7 + 0.3 * pop) * (1 + 0.07 * again)).toFixed(4),
      opacity: Math.min(1, pop * 2),
      whiteSpace: 'nowrap',
    }}
  >
    {icon === 'check' ? (
      <div style={{ width: 56, height: 56, borderRadius: '50%', background: KIT_BLUE, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <svg width={32} height={32} viewBox="0 0 24 24" fill="none">
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke={ms.white} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    ) : (
      <div style={{ position: 'relative', width: 24, height: 24, flexShrink: 0 }}>
        {pulse > 0 && pulse < 1 ? <div style={{ position: 'absolute', inset: -16 * pulse, borderRadius: '50%', border: `3px solid ${KIT_BLUE}`, opacity: 0.5 * (1 - pulse) }} /> : null}
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: KIT_BLUE }} />
      </div>
    )}
    <span style={{ fontSize: 56, fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1, color: ms.ink }}>{text}</span>
  </div>
);

/** The kit's Posts card: the grid making room, each new post dropping into the first slot, the chip. */
const PostsCard: React.FC<{ f: number; posts: readonly Post[]; label: string; added: string }> = ({ f, posts, label, added }) => {
  const { fps } = useVideoConfig();
  const grow = interpolate(f, [reflowAt(A), reflowAt(A) + REFLOW], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const chipPop = spring({ frame: f - A.land, fps, config: springs.pop, durationInFrames: 18 });
  const landedAt = [0, 0, A.land, B.land];
  const shown = [0, 1, 2, 3].filter((i) => i < 2 || f >= landedAt[i]);
  const poses = shown.map((i) => ({ i, ...tilePose(i, f) })).sort((a, b) => Number(b.wrapping) - Number(a.wrapping));
  return (
    <div style={{ ...CARD, left: 0, top: 0, width: PAGE_W, height: lerp(POSTS_H1, POSTS_H2, grow) }}>
      <div style={{ position: 'absolute', left: PAD, top: HEAD.top, height: HEAD.h, display: 'flex', alignItems: 'center', gap: 24 }}>
        <span style={EYEBROW}>{label}</span>
        {chipPop > 0.01 ? <Chip text={added} icon="check" pop={chipPop} again={bump(f - B.land, 2, 9)} /> : null}
      </div>
      {poses.map(({ i, x, y, scale }) => {
        const at = landedAt[i];
        const fresh = i >= 2;
        // the landing: a small squash as it meets the page, a ring while it's the newest, light across it
        const squash = fresh ? 1 - 0.035 * bump(f - at, 1, 8) : 1;
        const ringOut = i === 2 ? reflowAt(B) : SCROLL.from;
        const ring = fresh ? interpolate(f, [at, at + 2], [0, 1], clamp) * interpolate(f, [ringOut - 4, ringOut + 2], [1, 0], clamp) : 0;
        const sweep = fresh ? interpolate(f, [at + 1, at + 15], [0, 1], clamp) : 0;
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: y, width: TILE_W, height: TILE_H, scale: (scale * squash).toFixed(4) }}>
            {ring > 0.01 ? <div style={{ position: 'absolute', inset: -11, borderRadius: 36, border: `5px solid ${KIT_BLUE}`, opacity: ring }} /> : null}
            <Tile post={posts[i]} uid={`kp-grid-${i}`} shadow={TILE_SHADOW} sweep={sweep} />
          </div>
        );
      })}
    </div>
  );
};

/** The kit's donut colours: brand, soft brand (the kit's 38% mix), neutral (a touch darker than the kit's, to hold on video). */
const ARC = [KIT_BLUE, '#adc9ff', '#e2e5eb'];
const ARC_LEN = 12;
const ARC_STAGGER = 3;
/** How far arc i has grown (0 → 1), each from its own start, as the page draws them. */
const arcP = (f: number, at: number, i: number) => interpolate(f, [at + i * ARC_STAGGER, at + i * ARC_STAGGER + ARC_LEN], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

const Donut: React.FC<{ shares: readonly Share[]; f: number; at: number }> = ({ shares, f, at }) => {
  const { size, thick } = AUD.gender;
  const r = (size - thick) / 2;
  const C = 2 * Math.PI * r;
  const total = shares.reduce((s, x) => s + x.pct, 0) || 1;
  let offset = 0;
  const arcs = shares.map((s, i) => {
    const len = (s.pct / total) * C;
    const arc = { dash: len * arcP(f, at, i), off: offset, color: ARC[i] ?? ARC[ARC.length - 1] };
    offset += len;
    return arc;
  });
  const c = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: 'block' }}>
      <g transform={`rotate(-90 ${c} ${c})`}>
        <circle cx={c} cy={c} r={r} fill="none" stroke={ms.fill} strokeWidth={thick} />
        {arcs.map((a, i) =>
          a.dash > 0.5 ? (
            <circle key={i} cx={c} cy={c} r={r} fill="none" stroke={a.color} strokeWidth={thick} strokeDasharray={`${a.dash.toFixed(2)} ${(C - a.dash).toFixed(2)}`} strokeDashoffset={(-a.off).toFixed(2)} />
          ) : null,
        )}
      </g>
    </svg>
  );
};

/** The band of light running down the card (behind the type). */
const Band: React.FC<{ y: number; o: number }> = ({ y, o }) => {
  const trail = 230;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y - trail, height: trail + 46, opacity: o }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: trail, background: 'linear-gradient(180deg, rgba(86,204,242,0) 0%, rgba(86,204,242,0.08) 45%, rgba(61,155,249,0.2) 90%, rgba(61,155,249,0.28) 100%)' }} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: trail - 2,
          height: 4,
          background: `linear-gradient(90deg, rgba(86,204,242,0) 0%, ${ms.logo.a} 14%, ${ms.logo.b} 50%, ${ms.logo.a} 86%, rgba(86,204,242,0) 100%)`,
          boxShadow: '0 0 22px 5px rgba(61,155,249,0.4)',
        }}
      />
      <div style={{ position: 'absolute', left: 0, right: 0, top: trail + 2, height: 44, background: 'linear-gradient(180deg, rgba(61,155,249,0.12), rgba(61,155,249,0))' }} />
    </div>
  );
};

/** A change chip as the kit tints them: green for a rise, red for a fall. */
const Delta: React.FC<{ text: string; up: boolean; pop: number }> = ({ text, up, pop }) => (
  <div
    style={{
      height: 70,
      padding: '0 20px',
      boxSizing: 'border-box',
      display: 'flex',
      alignItems: 'center',
      borderRadius: 999,
      background: up ? 'rgba(52,199,89,0.14)' : 'rgba(255,59,48,0.12)',
      color: up ? UP : DOWN,
      fontSize: 52,
      fontWeight: 700,
      letterSpacing: '-0.02em',
      lineHeight: 1,
      fontVariantNumeric: 'tabular-nums',
      whiteSpace: 'nowrap',
      transformOrigin: '100% 50%',
      scale: (0.6 + 0.4 * pop).toFixed(4),
      opacity: Math.min(1, pop * 2),
    }}
  >
    {text}
  </div>
);

/** The kit's Audience card: unmeasured until the light runs down it, then gender and countries settle on today's values. */
const AudienceCard: React.FC<{ f: number; gender: readonly Share[]; countries: readonly Country[]; label: string; stamp: string }> = ({ f, gender, countries, label, stamp }) => {
  const { fps } = useVideoConfig();
  const T = audienceTimes(countries.length);
  const bandO = interpolate(f, [SWEEP.from, SWEEP.from + 3, SWEEP.from + SWEEP.len - 4, SWEEP.from + SWEEP.len], [0, 1, 1, 0], clamp);
  const stampPop = spring({ frame: f - T.head, fps, config: springs.pop, durationInFrames: 18 });
  const pulse = f > T.head + 4 ? ((f - T.head - 4) % 26) / 26 : 0;
  // the lead share counts up with its own arc: it only ever fills to today's value
  const leadI = gender.reduce((best, s, i) => (s.pct > gender[best].pct ? i : best), 0);
  const lead: Share = gender[leadI] ?? { label: '', pct: 0 };
  const leadNow = Math.floor(lead.pct * arcP(f, T.ring, leadI) + 1e-6);
  const centerO = interpolate(f, [T.ring, T.ring + 3], [0, 1], clamp);
  const rise = (at: number) => interpolate(f, [at, at + 6], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const cx = PAD + AUD.gender.size / 2;
  const cy = AUD.gender.top + AUD.gender.size / 2;
  return (
    <div style={{ ...CARD, left: 0, top: 0, width: PAGE_W, height: T.h }}>
      {/* the light, clipped to the card, under the type */}
      <div style={{ position: 'absolute', inset: 0, borderRadius: 36, overflow: 'hidden' }}>{bandO > 0 ? <Band y={sweepY(f, T.h)} o={bandO} /> : null}</div>

      <div style={{ position: 'absolute', left: PAD, top: HEAD.top, height: HEAD.h, display: 'flex', alignItems: 'center', gap: 22 }}>
        <span style={EYEBROW}>{label}</span>
        {stampPop > 0.01 ? <Chip text={stamp} icon="live" pop={stampPop} pulse={pulse} /> : null}
      </div>

      {/* gender: the ring assembles and its lead share counts up at the centre */}
      <div style={{ position: 'absolute', left: PAD, top: AUD.gender.top }}>
        <Donut shares={gender} f={f} at={T.ring} />
      </div>
      <div style={{ position: 'absolute', left: cx - 130, width: 260, top: cy - 70, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: centerO }}>
        <div style={{ fontSize: 90, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1, color: ms.ink, fontVariantNumeric: 'tabular-nums' }}>{leadNow}%</div>
        <div style={{ marginTop: 8, fontSize: 42, fontWeight: 500, letterSpacing: '-0.01em', lineHeight: 1.1, color: ms.ink2 }}>{lead.label}</div>
      </div>
      {gender.slice(0, 3).map((s, k) => {
        const r = rise(T.legend[k]);
        return (
          <div key={s.label} style={{ position: 'absolute', left: AUD.legendX, width: PAGE_W - PAD - AUD.legendX, top: legendY(k) - 32, height: 64, display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ width: 24, height: 24, borderRadius: '50%', background: ARC[k] ?? ARC[2], boxShadow: k === 2 ? `inset 0 0 0 1.5px ${ms.line}` : undefined, flexShrink: 0 }} />
            <span style={{ fontSize: 54, fontWeight: 500, letterSpacing: '-0.025em', lineHeight: 1, color: ms.ink2, whiteSpace: 'nowrap' }}>{s.label}</span>
            <span style={{ marginLeft: 'auto', fontSize: 54, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1, color: ms.ink, fontVariantNumeric: 'tabular-nums', opacity: r, translate: `0 ${((1 - r) * 18).toFixed(2)}px` }}>
              {s.pct}%
            </span>
          </div>
        );
      })}

      <div style={{ position: 'absolute', left: PAD, right: PAD, top: AUD.divider, height: 2, background: ms.line }} />

      {/* where they are: each share rises in, then its change ticks in */}
      {countries.map((c, i) => {
        const top = AUD.rows.top + AUD.rows.h * i;
        const at = T.row[i];
        const r = rise(at - 3);
        const pop = spring({ frame: f - at, fps, config: springs.pop, durationInFrames: 18 });
        return (
          <div key={c.name} style={{ position: 'absolute', left: PAD, width: INNER, top, height: AUD.rows.h, borderTop: i > 0 ? `2px solid ${ms.fill}` : undefined, boxSizing: 'border-box' }}>
            <div style={{ position: 'absolute', left: 0, top: 0, height: AUD.rows.h, display: 'flex', alignItems: 'center', fontSize: 58, fontWeight: i === 0 ? 600 : 500, letterSpacing: '-0.025em', lineHeight: 1, color: i === 0 ? ms.ink : ms.ink2, whiteSpace: 'nowrap' }}>
              {c.name}
            </div>
            <div
              style={{
                position: 'absolute',
                right: INNER - (AUD.pctRight - PAD),
                top: 0,
                height: AUD.rows.h,
                display: 'flex',
                alignItems: 'center',
                fontSize: 58,
                fontWeight: 700,
                letterSpacing: '-0.03em',
                lineHeight: 1,
                color: ms.ink,
                fontVariantNumeric: 'tabular-nums',
                opacity: r,
                translate: `0 ${((1 - r) * 18).toFixed(2)}px`,
              }}
            >
              {c.pct}%
            </div>
            <div style={{ position: 'absolute', right: 0, top: (AUD.rows.h - 70) / 2 }}>{pop > 0.01 ? <Delta text={c.delta} up={c.up} pop={pop} /> : null}</div>
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------- rigs */

/** The frame camera over a layer (box coordinates). */
const FrameRig: React.FC<{ f: number; children: React.ReactNode }> = ({ f, children }) => {
  const c = frameCam(f);
  return (
    <div style={{ position: 'absolute', inset: 0, perspective: 2400, perspectiveOrigin: `${W / 2}px ${H / 2}px` }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformStyle: 'preserve-3d',
          transformOrigin: `${W / 2}px ${H / 2}px`,
          transform: `translate3d(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px, 0px) rotateY(${c.ry.toFixed(3)}deg) scale(${c.s.toFixed(5)})`,
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** The page camera: page coordinates in, the window's middle as the pivot, a real perspective for what comes off the page. */
const PageRig: React.FC<{ f: number; g: Geo; children: React.ReactNode }> = ({ f, g, children }) => {
  const c = pageCam(f, g);
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, perspective: 2200, perspectiveOrigin: `${W / 2}px ${g.cy}px` }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 0,
          height: 0,
          transformStyle: 'preserve-3d',
          transform: `translate(${W / 2}px, ${g.cy}px) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) scale(${c.ps.toFixed(5)}) translate(${-PAGE_W / 2}px, ${(-(c.V + g.viewH / 2)).toFixed(2)}px)`,
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** Motion blur for one layer: 15 samples in whips, 5 for flights and the landing, 1 when calm (shutter 180° throughout). */
const Blur: React.FC<{ samples: (f: number) => number; children: React.ReactNode }> = ({ samples, children }) => {
  const f = useCurrentFrame();
  return (
    <CameraMotionBlur samples={samples(f)} shutterAngle={180}>
      {children}
    </CameraMotionBlur>
  );
};
const titleSamples = (f: number) => (f < LAND - 5 ? 5 : f >= EXIT ? 15 : 1);
const pageSamples = (f: number) => (f < LAND - 5 ? 5 : (f > SCROLL.from && f < SCROLL.to - 1) || f >= EXIT ? 15 : 1);
const flyerSamples = (f: number) => ((f >= A.from && f < A.hover) || (f >= B.from && f < B.hover) ? 5 : 1);

/* ------------------------------------------------------------------ layers */

type Copy = { added: string; stamp: string; posts: readonly Post[]; gender: readonly Share[]; countries: readonly Country[] };

/** The kit's page through its window: soft edges under the line and at the bottom of the safe box. */
const PageLayer: React.FC<{ g: Geo; copy: Copy }> = ({ g, copy }) => {
  const f = useCurrentFrame();
  const top = BOX.top + g.viewTop;
  const bottom = BOX.top + H;
  const mask = `linear-gradient(180deg, transparent ${top - 30}px, #000 ${top + 28}px, #000 ${bottom - 14}px, transparent ${bottom + 50}px)`;
  return (
    <FrameRig f={f}>
      <div style={{ position: 'absolute', left: -BOX.left, top: -BOX.top, width: CANVAS.width, height: CANVAS.height, WebkitMaskImage: mask, maskImage: mask, WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' }}>
        <div style={{ position: 'absolute', left: BOX.left, top: BOX.top, width: W, height: H }}>
          <PageRig f={f} g={g}>
            <PostsCard f={f} posts={copy.posts} label={POSTS_LABEL} added={copy.added} />
            <div style={{ position: 'absolute', left: 0, top: AUD_Y }}>
              <AudienceCard f={f} gender={copy.gender} countries={copy.countries} label={AUDIENCE_LABEL} stamp={copy.stamp} />
            </div>
          </PageRig>
        </div>
      </div>
    </FrameRig>
  );
};

const TitleLayer: React.FC<{ g: Geo }> = ({ g }) => {
  const f = useCurrentFrame();
  return (
    <FrameRig f={f}>
      <Title g={g} />
    </FrameRig>
  );
};

/** A new post in flight, above the window (it comes from beside the lens), in the page's own perspective so it lands exactly in its slot. */
const FlyerLayer: React.FC<{ g: Geo; posts: readonly Post[] }> = ({ g, posts }) => {
  const f = useCurrentFrame();
  const flights = [
    { post: posts[2], fl: A, uid: 'kp-fly-a' },
    { post: posts[3], fl: B, uid: 'kp-fly-b' },
  ];
  const live = flights.find(({ fl }) => f >= fl.from && f < fl.land);
  if (!live) return null;
  const q = flyerPose(live.fl, f);
  return (
    <FrameRig f={f}>
      <PageRig f={f} g={g}>
        <div
          style={{
            position: 'absolute',
            left: q.x,
            top: q.y,
            width: TILE_W,
            height: TILE_H,
            transform: `translate3d(0px, 0px, ${q.z.toFixed(2)}px) rotateX(${q.rx.toFixed(3)}deg) rotateY(${q.ry.toFixed(3)}deg) rotateZ(${q.rz.toFixed(3)}deg)`,
          }}
        >
          <div style={{ opacity: q.o, filter: q.blur > 0.3 ? `blur(${q.blur.toFixed(2)}px)` : undefined }}>
            <Tile post={live.post} uid={live.uid} shadow={flyShadow(q.lift)} />
          </div>
        </div>
      </PageRig>
    </FrameRig>
  );
};

/* ------------------------------------------------------------------- light */

/** Where a page point lands on the canvas (the tilt is ignored: it's for soft light). */
const toCanvas = (px: number, py: number, f: number, g: Geo) => {
  const pc = pageCam(f, g);
  const fc = frameCam(f);
  const bx = W / 2 + (px - PAGE_W / 2) * pc.ps;
  const by = g.cy + (py - (pc.V + g.viewH / 2)) * pc.ps;
  return { x: BOX.left + W / 2 + (bx - W / 2) * fc.s + fc.x, y: BOX.top + H / 2 + (by - H / 2) * fc.s + fc.y };
};

const STREAKS = Array.from({ length: 18 }, (_, k) => ({
  y: random(`kp-st-y-${k}`),
  x: random(`kp-st-x-${k}`),
  w: 2 + 3 * random(`kp-st-w-${k}`),
  d: 0.35 + 0.65 * random(`kp-st-d-${k}`),
}));

/** Behind everything (outside the blur, so soft light never bands): the glow out of the dive, a flare on each landing, light behind the audience, speed lines in the exit. */
const Light: React.FC<{ g: Geo; rows: number }> = ({ g, rows }) => {
  const f = useCurrentFrame();
  const enter = interpolate(f, [0, 10], [0.9, 0], clamp);
  const flare = 0.75 * (bump(f - A.land, 2, 16) + bump(f - B.land, 2, 16));
  const slot = toCanvas(slotXY(0).x + TILE_W / 2, slotXY(0).y + TILE_H / 2, f, g);
  const aud = interpolate(f, [SWEEP.from - 2, SWEEP.from + 6, SWEEP.from + SWEEP.len + 6, EXIT], [0, 0.55, 0.32, 0.22], clamp);
  const audC = toCanvas(PAGE_W / 2, AUD_Y + audH(rows) / 2, f, g);
  const fc = frameCam(f);
  const speed = (2700 * Math.pow(fc.u, 2)) / EXIT_LEN;
  const k = Math.min(1, fc.u * 1.4);
  const span = CANVAS.width + 900;
  return (
    <AbsoluteFill>
      {enter > 0 ? <Bloom x={CANVAS.width / 2} y={BOX.top + H / 2} r={760} o={enter} /> : null}
      {flare > 0.003 ? <Bloom x={slot.x} y={slot.y} r={520} o={flare} /> : null}
      {aud > 0.003 ? <Bloom x={audC.x} y={audC.y} r={900} o={aud} /> : null}
      {k > 0.01 ? (
        <svg width={CANVAS.width} height={CANVAS.height} style={{ position: 'absolute', inset: 0 }}>
          {STREAKS.map((s, i) => {
            const len = Math.min(1100, speed * (0.6 + s.d));
            const x = ((((s.x * span + fc.x * s.d * 1.6) % span) + span) % span) - 300;
            const y = 180 + s.y * (CANVAS.height - 520);
            return <line key={i} x1={x} y1={y} x2={x + len} y2={y} stroke={ms.ink} strokeWidth={s.w} strokeLinecap="round" strokeOpacity={k * (0.04 + 0.08 * s.d)} />;
          })}
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};

/** A light flash on the cut in, carrying the white of the dive. */
const Front: React.FC = () => {
  const f = useCurrentFrame();
  return <Flash o={interpolate(f, [0, 4], [0.32, 0], clamp)} />;
};

/* ------------------------------------------------------------------- scene */

export const KitPage: React.FC<{
  title?: string;
  added?: string;
  stamp?: string;
  /** [already in the kit ×2, published first, published second]. */
  posts?: readonly [Post, Post, Post, Post];
  gender?: readonly Share[];
  countries?: readonly Country[];
}> = ({ title = TITLE, added = ADDED, stamp = STAMP, posts = DEFAULT_POSTS, gender = DEFAULT_GENDER, countries = DEFAULT_COUNTRIES }) => {
  const g = geoOf(title, countries.length);
  const copy: Copy = { added, stamp, posts, gender, countries };
  const T = audienceTimes(countries.length);
  const sfx = (
    <>
      {/* the landing out of the dive */}
      <Sfx src={asmr.swishSoft} at={0} volume={0.22} />
      <Sfx src={asmr.tap(1)} at={LAND - 3} volume={0.24} />
      {/* new posts: the swoop, the grid making room, the drop, the chip */}
      <Sfx src={asmr.swishSoft} at={A.from} volume={0.26} />
      <Sfx src={asmr.tick(0)} at={reflowAt(A) + 1} volume={0.14} />
      <Sfx src={asmr.pop(2)} at={A.land} volume={0.38} />
      <Sfx src={asmr.tick(1)} at={A.land + 2} volume={0.22} />
      <Sfx src={asmr.swishSoft} at={B.from} volume={0.22} />
      <Sfx src={asmr.tick(2)} at={reflowAt(B) + 1} volume={0.14} />
      <Sfx src={asmr.pop(4)} at={B.land} volume={0.4} />
      <Sfx src={asmr.tick(3)} at={B.land + 2} volume={0.2} />
      {/* the scroll down to the audience */}
      <Sfx src={asmr.swish} at={SCROLL.from} volume={0.28} />
      <Sfx src={asmr.tap(2)} at={SCROLL.to - 1} volume={0.22} />
      {/* the audience re-measures */}
      <Sfx src={asmr.beam} at={SWEEP.from + 1} volume={0.32} />
      <Sfx src={asmr.pop(1)} at={T.head} volume={0.26} />
      {T.row.map((at, i) => (
        <Sfx key={`row-${i}`} src={asmr.tick(i + 1)} at={at} volume={0.22} />
      ))}
      <Sfx src={asmr.chimeLow} at={(T.row.length ? T.row[T.row.length - 1] : T.ring + ARC_LEN) + 1} volume={0.24} />
      {/* the exit whip, peaking on the last frame */}
      <Sfx src={whoosh.fast.src} at={LEN - 1 - Math.round(whoosh.fast.peak * 30)} peak={Math.round(whoosh.fast.peak * 30)} volume={0.42} />
    </>
  );
  return (
    <Stage drift={false} sfx={sfx} back={<Light g={g} rows={countries.length} />} front={<Front />}>
      <Blur samples={pageSamples}>
        <PageLayer g={g} copy={copy} />
      </Blur>
      <Blur samples={titleSamples}>
        <TitleLayer g={g} />
      </Blur>
      <Blur samples={flyerSamples}>
        <FlyerLayer g={g} posts={posts} />
      </Blur>
    </Stage>
  );
};
