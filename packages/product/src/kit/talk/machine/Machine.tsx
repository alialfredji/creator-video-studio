import React from 'react';
import { Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { BrandGlyph, GlyphName } from '../../../lib/BrandGlyph';
import { LogoMark } from '../../../lib/Logo';
import { logoGradient, ms } from '../../../theme';
import { PANEL, Panel, clamp } from '../Panel';
import { ClaudeMark } from './common';
import { NICHE, VIDEO } from './data';

/**
 * "Claude social media machine", beat 2 (machine, split): "into a social media machine."
 *
 * Cut 3 (2026-10-12). Mustafa on cut 2's turbine: "I don't want the machine to look like a fan … really
 * make it into a machine, something powerful, but still simple powerful … our audience is marketing
 * managers and CEOs and GTM teams." So the machine is now a production line, drawn like a product film:
 *
 *   Concepts weighed:
 *   1. (built) THE LINE: a white precision unit straddling an indexing line. Real videos from the niche
 *      queue on the infeed and ride into its intake on the left, Claude's mark sits behind a glass window
 *      as its core, and finished cards for the platforms (real marks, a product label) step out onto the
 *      outfeed on the right, each one locking into place. Read in one second on a phone: videos in,
 *      Claude, posts out. (The window is a rounded square, Claude's own tile shape: a round porthole on a
 *      white cube read as a washing machine.)
 *   2. THE APPLIANCE: a printer-like unit, videos dropped into a top slot, post cards sliding into a
 *      front tray and stacking. (Simple, but it reads as an office printer, not as power.)
 *   3. THE TRACK: three modules on a rail (research, Claude, platforms) with light running between
 *      them. (A diagram, not a machine.)
 *
 * The film holds this graphic back 16 frames while the camera pulls out of the full-frame hook, so it
 * has 55 frames, and "social" is already being said on its first frame ("media" ≈ 16, "machine." ≈ 30).
 *
 *   frame 0     close on the core: Claude's mark behind the glass, its light ring running once round to
 *               full (a click). The camera pulls back and round to the product angle: the unit, the
 *               line, a video waiting at the intake.
 *   "media"     the line's first step lands: the video goes in, the first finished card steps out
 *               (LinkedIn, "Post") and locks (click); the next (TikTok, "Script") follows 9 frames later.
 *   "machine."  full speed: from here a 5-frame step every 6 frames (the line is almost never still),
 *               each card locking with a click, the rail's light carrying each one through the core,
 *               a soft silhouette trail behind whatever moves. It runs on through the cut.
 *
 * Calm on purpose (cut 3: "explosives, yes, but to a degree"): no spin, no sparks, no shake, one
 * gradient accent (the light in the ring and the rail). The power is the timing.
 *
 * `ContentMachine` (the drawing), `Cartridge` (the Mysocial module Connect seats into its top bay),
 * `MACHINE` (its geometry), `Stage3D`/`Cam` (the camera) and `indexRun` (the line's motion) are exported
 * so `connect` draws the same machine.
 *
 * Truth: the machine is a metaphor (illustrative, all of it: its form, its motion, which video goes in
 * and which card comes out). Real: Claude's mark (ClaudeMark = BrandGlyph "claude"), the platform marks
 * (BrandGlyph), the videos' covers (data.ts VIDEO and NICHE: real creator-niche TikToks, his call in cut
 * 2). The cards carry product labels only ("Post", "Script", "Idea"), never a caption or a number.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670

/* ================================================================== the machine's geometry */

/**
 * Machine space (px): origin on the line's top surface at the unit's centre; x right, y down (CSS),
 * z toward the camera. The unit straddles the line; items stand on the line at z = 0.
 */
export const MACHINE = {
  unit: { x0: -190, x1: 190, top: -320, bottom: 56, z0: -130, z1: 130, r: 42 },
  bench: { top: 0, bottom: 56, z0: -84, z1: 84, x0: -1400, x1: 1400 },
  /** The window onto the core: a rounded square (Claude's own tile shape, not a porthole), its bezel round it. */
  core: { y: -184, size: 196, r: 56, bezel: 232, bezelR: 70 },
  /** The light rail across the front, just over the line: it carries each item through the core. */
  rail: { y: -40, x0: -158, x1: 158, h: 9 },
  /** The intake: an opening in the unit's left wall, over the line. */
  mouth: { z0: -64, z1: 64, top: -220 },
  /** The bay on the unit's top that the Mysocial cartridge seats into (connect). */
  bay: { x0: -116, x1: 116, z0: -40, z1: 50 },
  /** The cartridge: its front face, its depth, how much of it stands above the unit once seated. */
  cart: { w: 212, h: 196, d: 80, r: 32, visible: 120, cz: 5 },
  cover: { w: 112, h: 199, r: 14 },
  card: { w: 204, h: 244, r: 28 },
  /** The infeed: a video waits at the intake (its centre), and the queue behind it steps this far each time. */
  inFirst: -190 - 30 - 56,
  inPitch: 172,
  /** The outfeed: a card starts hidden in the unit, and steps out this far each time (to rest clear of the unit). */
  outFirst: 190 - 6 - 102,
  outPitch: 270,
} as const;

/** Where the cartridge's front face sits once seated (machine space): its centre and its z. */
export const CART_SEAT = {
  x: 0,
  cy: MACHINE.unit.top - MACHINE.cart.visible + MACHINE.cart.h / 2,
  z: MACHINE.cart.cz + MACHINE.cart.d / 2,
};

/** What comes in: real videos from the creator niche (VIDEO first, then NICHE). Illustrative: the order. */
const COVERS = [VIDEO.thumb, ...NICHE.map((n) => n.thumb)];
/**
 * What comes out: a card per platform with a product label. Illustrative: which platform gets which
 * label, and the order (LinkedIn first: his audience is marketing managers, CEOs and GTM teams).
 */
const OUT: Array<{ platform: GlyphName; label: string }> = [
  { platform: 'linkedin', label: 'Post' },
  { platform: 'tiktok', label: 'Script' },
  { platform: 'instagram', label: 'Post' },
  { platform: 'threads', label: 'Idea' },
];
const mod = (n: number, m: number) => ((n % m) + m) % m;

/* ================================================================== the line's motion */

const STEP_EASE = Easing.bezier(0.42, 0, 0.2, 1);

/**
 * The line's position, in pitches, at frame f: item k is centred in the unit when it reads k. A step
 * lands on each frame in `ends` (ascending); it takes `move` frames (a number, or one per step),
 * lands a hair past its mark and settles back over 2 frames: a part locking into place.
 */
export const indexRun = (f: number, ends: number[], move: number | number[] = 4, over = 0.022) =>
  ends.reduce((run, e, i) => {
    const m = typeof move === 'number' ? move : move[Math.min(i, move.length - 1)];
    const s = e - m;
    if (f <= s) return run;
    if (f < e) return run + (1 + over) * STEP_EASE((f - s) / m);
    const u = Math.min(1, (f - e) / 2);
    return run + 1 + over * (1 - u) * (1 - u);
  }, 0);

/** 0–1 through the step in progress at frame f (the rail's light rides it), or -1 between steps. */
export const stepAt = (f: number, ends: number[], move: number | number[] = 4) => {
  for (let i = 0; i < ends.length; i++) {
    const m = typeof move === 'number' ? move : move[Math.min(i, move.length - 1)];
    if (f > ends[i] - m && f < ends[i] + 1) return Math.min(1, (f - (ends[i] - m)) / m);
  }
  return -1;
};

/** Frames since the most recent landing (Infinity before the first). */
export const sinceLand = (f: number, ends: number[]) => {
  let best = Infinity;
  for (const e of ends) if (f >= e) best = f - e;
  return best;
};

/* ================================================================== the camera */

/** A camera over machine space: the point (x, y, z) at the panel's centre, scaled s, pitched rx (negative looks down) and yawed ry. */
export type Cam = { x: number; y: number; z?: number; s: number; rx: number; ry: number };

export const camTransform = (c: Cam, w = W, h = H) =>
  `translate3d(${(w / 2).toFixed(2)}px, ${(h / 2).toFixed(2)}px, 0) scale3d(${c.s.toFixed(4)}, ${c.s.toFixed(4)}, ${c.s.toFixed(4)}) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) translate3d(${(-c.x).toFixed(2)}px, ${(-c.y).toFixed(2)}px, ${(-(c.z ?? 0)).toFixed(2)}px)`;

/** Keyframes that tolerate a faster read squeezing them together (a later key at or before an earlier one replaces it). */
export const kf = (frame: number, pts: Array<[number, number]>, easing: (t: number) => number = Easing.inOut(Easing.cubic)) => {
  const out: Array<[number, number]> = [];
  for (const p of pts) {
    if (out.length && p[0] <= out[out.length - 1][0]) out[out.length - 1] = [out[out.length - 1][0], p[1]];
    else out.push(p);
  }
  if (out.length === 1) return out[0][1];
  return interpolate(frame, out.map((p) => p[0]), out.map((p) => p[1]), { ...clamp, easing });
};

const EDGE_Y = 'linear-gradient(to bottom, transparent 0px, #000 18px, #000 652px, transparent 670px)';
const EDGE_X = 'linear-gradient(to right, transparent 0px, #000 18px, #000 922px, transparent 940px)';

/**
 * The panel as a 3D stage: a long lens (perspective 2200) over machine space, soft edges so the line
 * runs out of frame cleanly. Opacity and filters only on leaves inside it (a preserve-3d group with
 * opacity flattens).
 */
export const Stage3D: React.FC<{ cam: Cam; perspective?: number; children: React.ReactNode }> = ({ cam, perspective = 2200, children }) => (
  <div
    style={{
      position: 'absolute', left: 0, top: 0, width: W, height: H, overflow: 'hidden',
      WebkitMaskImage: `${EDGE_Y}, ${EDGE_X}`, WebkitMaskComposite: 'source-in', maskImage: `${EDGE_Y}, ${EDGE_X}`, maskComposite: 'intersect',
    }}
  >
    <div style={{ position: 'absolute', inset: 0, perspective, perspectiveOrigin: `${W / 2}px ${H / 2}px` }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformStyle: 'preserve-3d', transformOrigin: '0 0', transform: camTransform(cam) }}>
        {children}
      </div>
    </div>
  </div>
);

/* ================================================================== planes */

type Box = { x0: number; x1: number };
/** A plane facing the camera (+z) from (x0, y0) to (x1, y1) at depth z. */
const VPlane: React.FC<Box & { y0: number; y1: number; z: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ x0, x1, y0, y1, z, style, children }) => (
  <div style={{ position: 'absolute', left: x0, top: y0, width: x1 - x0, height: y1 - y0, transform: `translateZ(${z.toFixed(2)}px)`, ...style }}>{children}</div>
);
/** A plane facing up at height y, from x0 to x1 and from z0 (its top edge in CSS) to z1 (its bottom edge). */
const HPlane: React.FC<Box & { z0: number; z1: number; y: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ x0, x1, z0, z1, y, style, children }) => {
  const d = z1 - z0;
  return (
    <div style={{ position: 'absolute', left: x0, top: y - d / 2, width: x1 - x0, height: d, transform: `translateZ(${((z0 + z1) / 2).toFixed(2)}px) rotateX(90deg)`, ...style }}>
      {children}
    </div>
  );
};
/** A plane facing left at x, from z0 (its left edge in CSS) to z1, and from y0 to y1. */
const LPlane: React.FC<{ x: number; z0: number; z1: number; y0: number; y1: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ x, z0, z1, y0, y1, style, children }) => {
  const d = z1 - z0;
  return (
    <div style={{ position: 'absolute', left: x - d / 2, top: y0, width: d, height: y1 - y0, transform: `translateZ(${((z0 + z1) / 2).toFixed(2)}px) rotateY(-90deg)`, ...style }}>
      {children}
    </div>
  );
};

/** A rounded solid seen from the front and above: stacked slices of its front shape (walls) under its front face. */
const SLICE_STEP = 18;
const slices = (z0: number, z1: number, step = SLICE_STEP) => {
  const out: number[] = [];
  for (let z = z0; z < z1 - step * 0.75; z += step) out.push(z);
  return out;
};

/* ================================================================== the items */

const Cover: React.FC<{ src: string; x: number }> = ({ src, x }) => {
  const c = MACHINE.cover;
  return (
    <>
      <HPlane x0={x - c.w * 0.62} x1={x + c.w * 0.62} z0={-22} z1={22} y={-0.6} style={{ background: 'radial-gradient(closest-side, rgba(0,0,0,0.42), rgba(0,0,0,0))' }} />
      <VPlane x0={x - c.w / 2} x1={x + c.w / 2} y0={-c.h} y1={-0.5} z={0} style={{ borderRadius: c.r, overflow: 'hidden', background: '#2b2e35', boxShadow: '0 0 0 2px rgba(255,255,255,0.9)' }}>
        <Img src={staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      </VPlane>
    </>
  );
};

/** A finished card: the platform's mark and a product label (≥ 56 px on the canvas at the hero framing). */
const OutCard: React.FC<{ k: number; x: number; uid: string }> = ({ k, x, uid }) => {
  const c = MACHINE.card;
  const o = OUT[mod(k, OUT.length)];
  return (
    <>
      <HPlane x0={x - c.w * 0.6} x1={x + c.w * 0.6} z0={-24} z1={24} y={-0.6} style={{ background: 'radial-gradient(closest-side, rgba(0,0,0,0.4), rgba(0,0,0,0))' }} />
      <VPlane
        x0={x - c.w / 2}
        x1={x + c.w / 2}
        y0={-c.h}
        y1={-0.5}
        z={0}
        style={{
          borderRadius: c.r,
          background: 'linear-gradient(180deg, #ffffff 0%, #fbfbfd 100%)',
          boxShadow: 'inset 0 0 0 1.5px rgba(29,29,31,0.07), inset 0 -3px 0 rgba(29,29,31,0.04)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
        }}
      >
        <BrandGlyph name={o.platform} size={98} uid={`${uid}-o${k}`} />
        <div style={{ fontSize: 62, lineHeight: 1, fontWeight: 700, letterSpacing: '-0.035em', color: ms.ink }}>{o.label}</div>
      </VPlane>
    </>
  );
};

/* ================================================================== the machine */

/** The cartridge's front face (the Mysocial module, as connect seats it): white, the mark, the contacts at its foot. */
export const CartridgeFace: React.FC<{ glow?: number }> = ({ glow = 0 }) => {
  const c = MACHINE.cart;
  return (
    <div
      style={{
        position: 'absolute', inset: 0, borderRadius: c.r, overflow: 'hidden',
        background: 'linear-gradient(180deg, #ffffff 0%, #f7f8fa 62%, #eceef2 100%)',
        boxShadow: 'inset 0 1.5px 0 #ffffff, inset 0 0 0 1.5px rgba(29,29,31,0.07)',
      }}
    >
      <div style={{ position: 'absolute', left: (c.w - 92) / 2, top: 16, width: 92, height: 92 }}>
        <LogoMark size={92} />
      </div>
      {/* the contacts: the plug's end, lit once it is seated */}
      <div style={{ position: 'absolute', left: 38, right: 38, bottom: 18, height: 14, borderRadius: 7, background: '#d9dde4', boxShadow: 'inset 0 1px 2px rgba(29,29,31,0.18)' }} />
      <div style={{ position: 'absolute', left: 38, right: 38, bottom: 18, height: 14, borderRadius: 7, background: logoGradient, opacity: 0.35 + 0.65 * glow }} />
    </div>
  );
};

/**
 * The Mysocial cartridge as a solid, its front face centred on (x, cy) at depth z (front face), in the
 * parent's 3D space. `depth` (0–1) grows its body behind the face (0 = a flat card).
 */
export const Cartridge: React.FC<{ x: number; cy: number; z: number; depth?: number; glow?: number }> = ({ x, cy, z, depth = 1, glow = 0 }) => {
  const c = MACHINE.cart;
  const d = c.d * depth;
  const n = depth <= 0.02 ? 0 : 5;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const zz = z - d + (d * i) / n;
        return (
          <VPlane
            key={i}
            x0={x - c.w / 2}
            x1={x + c.w / 2}
            y0={cy - c.h / 2}
            y1={cy + c.h / 2}
            z={zz}
            style={{ borderRadius: c.r, background: i < 2 ? '#dcdfe5' : '#e3e6eb', boxShadow: 'inset 0 6px 0 #f6f7f9, inset 5px 0 0 #d6dae0' }}
          />
        );
      })}
      <VPlane x0={x - c.w / 2} x1={x + c.w / 2} y0={cy - c.h / 2} y1={cy + c.h / 2} z={z}>
        <CartridgeFace glow={glow} />
      </VPlane>
    </>
  );
};

export type MachineProps = {
  /** The line's position in pitches (indexRun). Item k sits in the unit at run = k. */
  run: number;
  /** 0 = off (the porthole's glass dark, no light), 1 = on. */
  power: number;
  /** 0–1: how far round the core's light ring has charged (from twelve o'clock, clockwise). */
  charge: number;
  /** 0–1 through the step in progress (stepAt), -1 between steps: the rail's light rides it. */
  step: number;
  /** Frames since the last card locked (sinceLand): the ring brightens a little each time. */
  since?: number;
  /** Lowest item index on the line (items before it are not drawn): an empty output side before the first step. */
  first?: number;
  /** The line's position a fraction of a frame earlier (newest first): a moving item leaves a soft trail of its silhouette (a shutter's blur, without doubled text). */
  trail?: number[];
  uid: string;
};

/**
 * The machine, drawn in machine space inside a parent preserve-3d context (Stage3D, or connect's
 * world). A white unit with a glass window (Claude's mark inside, its light ring around it) straddles
 * two graphite belts on a white bench (infeed, outfeed); an intake opens in its left wall; a bay waits
 * on its top for the Mysocial cartridge. Items stand on the belts: a video while it is before the unit,
 * a finished card once it is past (itemAt). Usage: <ContentMachine run={indexRun(f, ends)} power={1}
 * charge={1} step={stepAt(f, ends)} uid="…" /> inside <Stage3D cam={HERO}>.
 */
/** A rounded-rect hole cut through a w × h box (an SVG mask image, for the front face's window). */
const holeMask = (w: number, h: number, x: number, y: number, s: number, r: number) => {
  const d = `M0 0H${w}V${h}H0Z M${x + r} ${y}H${x + s - r}A${r} ${r} 0 0 1 ${x + s} ${y + r}V${y + s - r}A${r} ${r} 0 0 1 ${x + s - r} ${y + s}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + s - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><path fill-rule='evenodd' fill='black' d='${d}'/></svg>`)}")`;
};
/** A rounded ring `t` px thick following an element's own border-radius (padding + exclude, as VideoCard's edge). */
const ringStyle = (t: number): React.CSSProperties => ({
  padding: t,
  boxSizing: 'border-box',
  WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
  WebkitMaskComposite: 'xor',
  maskComposite: 'exclude',
});

/** Where item k stands at line position `run` (machine x), and whether it is still a video (before the unit) or a card (after). */
export const itemAt = (k: number, run: number) => {
  const p = run - k;
  if (p < 0) return { x: MACHINE.inFirst + (p + 1) * MACHINE.inPitch, card: false };
  return { x: MACHINE.outFirst + p * MACHINE.outPitch, card: true };
};

export const ContentMachine: React.FC<MachineProps> = ({ run, power, charge, step, since = Infinity, first = -Infinity, trail = [], uid }) => {
  const { unit: U, bench: B, core: C, rail: R, mouth: M, bay: Y } = MACHINE;
  const coreX = -U.x0; // the window's centre inside the unit's front face box
  const coreY = C.y - U.top;
  const FW = U.x1 - U.x0;
  const FH = U.bottom - U.top;
  const inShift = mod(run * MACHINE.inPitch, 28);
  const outShift = mod(run * MACHINE.outPitch, 28);

  // The items on the line around the unit: videos queued on the infeed, cards stepping off the outfeed.
  const items: Array<{ k: number; x: number; card: boolean }> = [];
  for (let k = Math.floor(run) - 4; k <= Math.floor(run) + 6; k++) {
    if (k < first) continue;
    const it = itemAt(k, run);
    if (it.x < -1000 || it.x > 1000) continue;
    items.push({ k, ...it });
  }

  // The light: the ring charged from twelve o'clock, a little brighter as each card locks.
  const lock = Number.isFinite(since) ? Math.exp(-since / 4) : 0;
  const ringLevel = power * (0.82 + 0.18 * lock);
  const pulseX = step >= 0 ? R.x0 + (R.x1 - R.x0) * step : null;
  const deg = Math.max(0, Math.min(1, charge)) * 360;
  const belt = (shift: number): React.CSSProperties => ({
    backgroundColor: '#3a3e46',
    backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 28px), linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(255,255,255,0.05) 50%, rgba(0,0,0,0.12) 100%)',
    backgroundPosition: `${shift.toFixed(2)}px 0, 0 0`,
    boxShadow: 'inset 0 2px 3px rgba(0,0,0,0.35)',
  });

  // The window's rings (front-face px): the light ring just outside the glass, the raised bezel round both.
  const ringBox = C.size + 18;
  const ringR = C.r + 9;

  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformStyle: 'preserve-3d' }}>
      {/* the ground: a soft contact shadow under the unit and along the bench */}
      <HPlane
        x0={-900}
        x1={900}
        z0={-200}
        z1={320}
        y={B.bottom + 0.5}
        style={{
          background: [
            'radial-gradient(ellipse 24% 34% at 50% 44%, rgba(29,29,31,0.22) 0%, rgba(29,29,31,0.07) 55%, rgba(29,29,31,0) 100%)',
            'linear-gradient(180deg, rgba(29,29,31,0) 18%, rgba(29,29,31,0.08) 34%, rgba(29,29,31,0.10) 60%, rgba(29,29,31,0) 82%)',
          ].join(', '),
        }}
      />

      {/* the bench: its front, then its top (white rails either side of two graphite belts, infeed and outfeed) */}
      <VPlane
        x0={B.x0}
        x1={B.x1}
        y0={B.top}
        y1={B.bottom}
        z={B.z1}
        style={{ background: 'linear-gradient(180deg, #f9fafb 0%, #eef0f3 30%, #e3e6eb 100%)', boxShadow: 'inset 0 1.5px 0 #ffffff' }}
      />
      <HPlane x0={B.x0} x1={B.x1} z0={B.z0} z1={B.z1} y={B.top} style={{ background: 'linear-gradient(180deg, #e9ebef 0%, #f6f7f9 100%)' }}>
        <div style={{ position: 'absolute', left: 0, width: -B.x0 - 2, top: 16, bottom: 16, ...belt(inShift) }} />
        <div style={{ position: 'absolute', left: -B.x0 + 2, right: 0, top: 16, bottom: 16, ...belt(outShift) }} />
      </HPlane>

      {/* the items' motion trails (silhouettes only), then the items, standing on the belts */}
      {items.map(({ k, x, card }) =>
        trail.map((r, j) => {
          const g = itemAt(k, r);
          if (g.card !== card || Math.abs(g.x - x) < 6) return null;
          const it = card ? MACHINE.card : MACHINE.cover;
          return (
            <VPlane
              key={`t${k}-${j}`}
              x0={g.x - it.w / 2}
              x1={g.x + it.w / 2}
              y0={-it.h}
              y1={-0.5}
              z={-0.6 * (j + 1)}
              style={{ borderRadius: it.r, background: card ? '#ffffff' : '#b9bdc5', opacity: (card ? [0.42, 0.26, 0.13] : [0.26, 0.15, 0.07])[j] ?? 0.05 }}
            />
          );
        }),
      )}
      {items.map(({ k, x, card }) => (card ? <OutCard key={`o${k}`} k={k} x={x} uid={uid} /> : <Cover key={`c${k}`} src={COVERS[mod(k, COVERS.length)]} x={x} />))}

      {/* THE UNIT: its walls (slices), the intake in its left wall, the bay on its top */}
      {slices(U.z0, U.z1 - 8).map((z, i, all) => {
        const t = i / Math.max(1, all.length - 1);
        return (
          <VPlane
            key={`s${i}`}
            x0={U.x0}
            x1={U.x1}
            y0={U.top}
            y1={U.bottom}
            z={z}
            style={{
              borderRadius: U.r,
              background: `rgb(${Math.round(222 + 9 * t)}, ${Math.round(225 + 9 * t)}, ${Math.round(231 + 8 * t)})`,
              boxShadow: `inset 0 8px 0 rgb(${Math.round(244 + 6 * t)}, ${Math.round(245 + 6 * t)}, ${Math.round(248 + 5 * t)}), inset 0 -10px 0 rgba(29,29,31,0.05)`,
            }}
          />
        );
      })}
      <LPlane
        x={U.x0 - 1}
        z0={M.z0}
        z1={M.z1}
        y0={M.top}
        y1={-0.5}
        style={{
          borderRadius: '22px 22px 4px 4px',
          background: 'linear-gradient(90deg, #1b1d22 0%, #2a2d34 70%, #3a3e46 100%)',
          boxShadow: 'inset 0 0 0 3px #f4f5f7, inset 0 10px 18px rgba(0,0,0,0.5)',
        }}
      />
      <HPlane
        x0={Y.x0}
        x1={Y.x1}
        z0={Y.z0}
        z1={Y.z1}
        y={U.top - 0.6}
        style={{ borderRadius: 20, background: 'linear-gradient(180deg, #cfd3da 0%, #e1e4e9 100%)', boxShadow: 'inset 0 6px 10px rgba(29,29,31,0.22), inset 0 0 0 1.5px rgba(29,29,31,0.08)' }}
      />

      {/* THE CORE, behind the front face: the chamber with Claude's mark, then its glass */}
      <VPlane
        x0={-C.size / 2 - 10}
        x1={C.size / 2 + 10}
        y0={C.y - C.size / 2 - 10}
        y1={C.y + C.size / 2 + 10}
        z={U.z1 - 14}
        style={{ borderRadius: C.r + 10, overflow: 'hidden', background: 'radial-gradient(circle at 50% 36%, #fbfbfc 0%, #eef0f4 55%, #d6dae2 100%)' }}
      >
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 50%, rgba(217,119,87,${(0.24 * power).toFixed(3)}) 0%, rgba(217,119,87,0) 62%)` }} />
        <ClaudeMark size={124} uid={`${uid}-core`} style={{ position: 'absolute', left: C.size / 2 + 10 - 62, top: C.size / 2 + 10 - 62, filter: 'drop-shadow(0 8px 12px rgba(29,29,31,0.22))' }} />
      </VPlane>
      <VPlane
        x0={-C.size / 2}
        x1={C.size / 2}
        y0={C.y - C.size / 2}
        y1={C.y + C.size / 2}
        z={U.z1 - 3}
        style={{
          borderRadius: C.r,
          background: [
            'linear-gradient(140deg, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0.15) 28%, rgba(255,255,255,0) 44%, rgba(255,255,255,0) 80%, rgba(255,255,255,0.12) 100%)',
            `linear-gradient(180deg, rgba(22,24,30,${(0.64 * (1 - power)).toFixed(3)}) 0%, rgba(22,24,30,${(0.74 * (1 - power)).toFixed(3)}) 100%)`,
          ].join(', '),
          boxShadow: 'inset 0 10px 18px rgba(29,29,31,0.16), inset 0 0 0 1.5px rgba(255,255,255,0.75)',
        }}
      />

      {/* THE FRONT FACE: white, the window cut through it, the bezel, the light ring, the rail */}
      <VPlane
        x0={U.x0}
        x1={U.x1}
        y0={U.top}
        y1={U.bottom}
        z={U.z1}
        style={{
          borderRadius: U.r,
          background: 'linear-gradient(180deg, #ffffff 0%, #fbfbfc 45%, #f1f3f6 86%, #e8eaee 100%)',
          boxShadow: 'inset 0 2px 0 #ffffff, inset 0 0 0 1.5px rgba(29,29,31,0.05)',
          WebkitMaskImage: holeMask(FW, FH, coreX - C.size / 2, coreY - C.size / 2, C.size, C.r),
          maskImage: holeMask(FW, FH, coreX - C.size / 2, coreY - C.size / 2, C.size, C.r),
          WebkitMaskSize: '100% 100%',
          maskSize: '100% 100%',
        }}
      >
        {/* the bezel round the window: a raised rim, lit from the top left */}
        <div style={{ position: 'absolute', left: coreX - C.bezel / 2, top: coreY - C.bezel / 2, width: C.bezel, height: C.bezel, borderRadius: C.bezelR, boxShadow: '0 0 0 1px rgba(29,29,31,0.05), 0 12px 24px rgba(29,29,31,0.08)' }} />
        <div
          style={{
            position: 'absolute', left: coreX - C.bezel / 2, top: coreY - C.bezel / 2, width: C.bezel, height: C.bezel, borderRadius: C.bezelR,
            background: 'linear-gradient(150deg, #ffffff 0%, #f4f5f8 45%, #dde0e6 100%)',
            ...ringStyle((C.bezel - C.size) / 2),
          }}
        />
        {/* the light ring's groove, and its light (the accent): charged from twelve o'clock */}
        <div style={{ position: 'absolute', left: coreX - ringBox / 2, top: coreY - ringBox / 2, width: ringBox, height: ringBox, borderRadius: ringR, background: '#d9dde4', ...ringStyle(6) }} />
        {deg > 0.5 && ringLevel > 0.01 ? (
          <div
            style={{
              position: 'absolute', left: coreX - ringBox / 2, top: coreY - ringBox / 2, width: ringBox, height: ringBox, borderRadius: ringR,
              background: `conic-gradient(from 0deg at 50% 50%, ${ms.logo.a} 0deg, ${ms.logo.b} ${(deg * 0.5).toFixed(1)}deg, ${ms.logo.c} ${deg.toFixed(1)}deg, rgba(37,110,255,0) ${Math.min(360, deg + 0.5).toFixed(1)}deg)`,
              opacity: ringLevel,
              ...ringStyle(6),
            }}
          />
        ) : null}
        {/* the rail: a groove over the line; lit when the machine is on; light rides it with each step */}
        <div style={{ position: 'absolute', left: R.x0 - U.x0, top: R.y - U.top, width: R.x1 - R.x0, height: R.h, borderRadius: R.h / 2, background: '#e2e5ea', boxShadow: 'inset 0 1.5px 2px rgba(29,29,31,0.18)', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg, ${ms.logo.a}, ${ms.logo.b} 50%, ${ms.logo.c})`, opacity: 0.22 * power }} />
          {pulseX !== null && power > 0.05 ? (
            <div
              style={{
                position: 'absolute', top: 0, bottom: 0, left: pulseX - R.x0 - 80, width: 160,
                background: `linear-gradient(90deg, rgba(86,204,242,0) 0%, ${ms.logo.b} 55%, #ffffff 84%, rgba(255,255,255,0) 100%)`,
                opacity: power,
              }}
            />
          ) : null}
        </div>
        {/* a fine seam where the body meets its base, over the line */}
        <div style={{ position: 'absolute', left: 18, right: 18, top: -U.top - 1, height: 1.5, background: 'rgba(29,29,31,0.07)' }} />
      </VPlane>
    </div>
  );
};

/* ================================================================== the scene */

/** The product angle: a little above and to the left, the outfeed given the room (connect ends on it too). */
export const HERO: Cam = { x: 40, y: -112, s: 1.1, rx: -12, ry: 13 };

export const Machine: React.FC<GraphicProps> = ({ at, frames }) => {
  const f = useCurrentFrame();
  const F = frames;
  const within = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const MEDIA = within(at('media machine'), 8, F - 22);
  const MACH = within(at('machine'), MEDIA + 9, F - 12);

  // The steps: the first lands on "media" (slow off the mark), then the cadence tightens until, from
  // "machine.", the line is almost never still: a 5-frame step every 6 frames, each landing with a lock.
  const ends: number[] = [MEDIA, Math.round((MEDIA + MACH) / 2) + 2, MACH + 1];
  while (ends[ends.length - 1] + 6 < F + 6) ends.push(ends[ends.length - 1] + 6);
  const moves = [6, 6, 5];
  const run = indexRun(f, ends, moves);
  const trail = [0.25, 0.5, 0.75].map((d) => indexRun(f - d, ends, moves));
  const step = stepAt(f, ends, moves);
  const since = sinceLand(f, ends);

  // The ring runs once round to full as the camera leaves it (a click when it closes).
  const RING = 7;
  const charge = interpolate(f, [-3, RING], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });

  // The camera: close on the porthole, then back and round to the product angle by "media"; a slow push to the cut.
  const PULL = MEDIA - 1;
  const ease = Easing.inOut(Easing.cubic);
  const cam: Cam = {
    x: kf(f, [[-2, 0], [PULL, HERO.x], [F, HERO.x - 4]], ease),
    y: kf(f, [[-2, MACHINE.core.y], [PULL, HERO.y], [F, HERO.y - 2]], ease),
    z: kf(f, [[-2, MACHINE.unit.z1], [PULL, 0]], ease),
    s: kf(f, [[-2, 1.95], [PULL, HERO.s], [F, HERO.s * 1.04]], ease),
    rx: kf(f, [[-2, -2], [PULL, HERO.rx], [F, HERO.rx - 1]], ease),
    ry: kf(f, [[-2, 3], [PULL, HERO.ry], [F, HERO.ry + 2]], ease),
  };

  const sfx = (
    <>
      {/* the core's ring closes: a click */}
      <Sfx src={asmr.tick(2)} at={RING} volume={0.34} />
      {/* the line engages */}
      <Sfx src={asmr.tap(0)} at={MEDIA - moves[0]} volume={0.18} />
      {/* each card locking into place (the machine's rhythm); a firmer seat on "media" and on "machine." */}
      {ends
        .filter((e) => e < F)
        .map((e, i) => (
          <React.Fragment key={e}>
            <Sfx src={i % 2 === 0 ? asmr.tap(1 + (i % 3)) : asmr.tick(i % 4)} at={e} volume={i === 0 || i === 2 ? 0.4 : 0.26} />
            {i === 0 ? <Sfx src={asmr.tick(1)} at={e + 1} volume={0.18} /> : null}
          </React.Fragment>
        ))}
      <Sfx src={asmr.thump} at={MACH + 1} volume={0.3} />
    </>
  );

  return (
    <Panel sfx={sfx} drift={false}>
      <Stage3D cam={cam}>
        <ContentMachine run={run} power={1} charge={charge} step={step} since={since} first={0} trail={trail} uid="zm" />
      </Stage3D>
    </Panel>
  );
};
