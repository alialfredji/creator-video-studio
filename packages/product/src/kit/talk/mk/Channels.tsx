import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { BrandGlyph, GlyphName } from '../../../lib/BrandGlyph';
import { readFrames } from '../../../lib/read';
import { ms } from '../../../theme';
import { channels as KIT_CHANNELS } from '../../../films/talk/media-kit/data';
import { BOX, Bloom, Headline, LightSweep, Odometer, Stage, avatarStyle, clamp, headlineHeight } from './common';

/**
 * Every channel.
 *
 * His three channels arrive out of deep space, one beat each, smallest to
 * biggest (Threads 5.3K, TikTok 20K, Instagram 35K) so the scene climbs. Each
 * platform mark rushes at the lens, lands big, and opens into its channel card
 * the way an app icon opens into its app: the card grows out from behind the
 * mark while the mark settles into the card's corner, and the follower count
 * rolls up. The cards ride a drum (a vertical carousel): each new one lands on
 * top and turns the ones before it down and away. Then the drum unrolls flat,
 * into the kit's own order (Instagram on top), under "Every channel.", which
 * then holds for its full reading time.
 *
 * Handles, follower counts, deltas and avatars are data.ts `channels`,
 * verbatim. The three are never added up (they don't sum to the kit's 61K).
 * One accent at a time: the landing card's ring and glow, then the full stop.
 *
 * CSS 3D: one perspective box, a camera rig, flat planes (a card, its mark);
 * opacity and blur only on the planes. Everything animated reads its own frame
 * inside the Stage, so the camera motion blur sees the sub-frame motion.
 */

type Channel = { vendor: string; handle: string; followers: string; delta: string; avatar: string };

const TITLE = 'Every channel.';
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const GLIDE = Easing.bezier(0.65, 0, 0.35, 1);

/* ------------------------------------------------------------------ timing */

/** Frames between landings, and where the first mark lands (it is already in flight on frame 0). */
const STEP = 18;
const FIRST_HIT = 8;
/** Deep space to the lens; the mark opening into its card; the drum turning the last card away. */
const FLIGHT = 11;
const UNFOLD = 10;
const TURN = 7;
/** The follower count rolls from two frames after the landing to here; its last digit (at 70% of the roll) settles a frame before the drum turns. */
const ROLL = 12;
const hitAt = (k: number) => FIRST_HIT + k * STEP;
const LAST_HIT = hitAt(KIT_CHANNELS.length - 1); // 44
/** The drum unrolls into the stack, the line rises above it, and the frame holds for the line. */
const FLAT_AT = LAST_HIT + 10; // 54
const SETTLED = FLAT_AT + 14; // 68
const HEAD_AT = FLAT_AT + 2; // 56
/** The line is fully legible from here. */
const HEAD_READ = HEAD_AT + 8; // 64
export const LEN = HEAD_READ + readFrames(TITLE); // 109
/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = { hits: KIT_CHANNELS.map((_, k) => hitAt(k)), flat: FLAT_AT, head: HEAD_AT, settled: SETTLED } as const;

/* ------------------------------------------------------------------- space */

/** The lens. World origin = the safe box's centre; z > 0 is toward the viewer. */
const P = 1800;
const CARD = { w: 920, h: 290, gap: 28, r: 34, pad: 36 };
/** The mark inside a card, and the size it flies at (it lands at FLY × the lens, about 350 px). */
const TILE = 150;
const FLY = 300;
const Z_HIT = 240;
const TILE_X = -CARD.w / 2 + CARD.pad + TILE / 2;
const TEXT_X = CARD.pad + TILE + 38;
/** Where the marks land: a touch above the safe box's centre. */
const FRONT_Y = -130;
/** The drum: one step per card, its radius set so one step's chord is a card plus its gap. */
const PHI = (26 * Math.PI) / 180;
const RADIUS = (CARD.h + CARD.gap) / Math.sin(PHI);
const HEAD_SIZE = 104;
const HEAD_GAP = 50;

const RING = `linear-gradient(120deg, ${ms.logo.a} 0%, ${ms.logo.b} 50%, ${ms.logo.c} 100%)`;
const CARD_SHADOW = '0 30px 70px rgba(29,29,31,0.10), 0 6px 16px rgba(29,29,31,0.05)';

/**
 * Where each mark waits, in arrival order, as the camera sees it on frame 0:
 * a screen offset from the safe box's centre and a depth in front of the lens.
 * (The first one is already on its way at frame 0.)
 */
const DEEP = [
  { sx: 20, sy: -300, zc: -6400, ry: 40, rz: -12 },
  { sx: 250, sy: -480, zc: -5000, ry: -46, rz: 14 },
  { sx: -230, sy: -330, zc: -5600, ry: 38, rz: 10 },
];

/**
 * The camera's height at each landing (rig px): it cranes down with the stack
 * as the stack grows, so each landing sits near the eye line and the frame
 * stays balanced, then rises back for the composed frame.
 */
const CRANE = [105, 25, -55];

/** The composed frame: the line, then the cards in the kit's order, centred in the safe box. */
const layout = (title: string, count: number) => {
  const headH = headlineHeight(title, HEAD_SIZE);
  const stackH = count * CARD.h + (count - 1) * CARD.gap;
  const headTop = Math.max(0, (BOX.height - headH - HEAD_GAP - stackH) / 2);
  const first = headTop + headH + HEAD_GAP + CARD.h / 2 - BOX.height / 2;
  return { headTop, slotY: (i: number) => first + i * (CARD.h + CARD.gap) };
};

/** How far the drum's k-th turn has gone (0 → 1): it ends just before the k-th mark lands. */
const turnP = (f: number, k: number) => interpolate(f, [hitAt(k) - 1 - TURN, hitAt(k) - 1], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });

/** The camera: a slow push, a slight turn and a crane down the growing stack while the marks land, then square-on for the composed frame. */
const camera = (f: number) => {
  const push = interpolate(f, [0, LAST_HIT + 6], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const settle = interpolate(f, [FLAT_AT, SETTLED], [0, 1], { ...clamp, easing: GLIDE });
  let kick = 0;
  let y = CRANE[0];
  for (let k = 0; k < KIT_CHANNELS.length; k++) {
    kick += interpolate(f, [hitAt(k), hitAt(k) + 2, hitAt(k) + 10], [0, 1, 0], clamp);
    if (k > 0) y += ((CRANE[k] ?? CRANE[CRANE.length - 1]) - (CRANE[k - 1] ?? CRANE[CRANE.length - 1])) * turnP(f, k);
  }
  const hold = interpolate(f, [SETTLED, LEN], [0, 1], clamp);
  return { y: y * (1 - settle), z: (24 + 86 * push + 14 * kick) * (1 - settle) + 22 * hold, ry: (-4 + 2.8 * push) * (1 - settle) };
};

/** Where the camera at frame f sees a rig point: its screen offset from the box centre and its depth in front of the lens. */
const toScreen = (q: { x: number; y: number; z: number }, f: number) => {
  const c = camera(f);
  const t = (c.ry * Math.PI) / 180;
  const x1 = q.x * Math.cos(t) + q.z * Math.sin(t);
  const zc = -q.x * Math.sin(t) + q.z * Math.cos(t) + c.z;
  const k = P / (P - zc);
  return { sx: x1 * k, sy: (q.y + c.y) * k, zc };
};

/** The rig point that shows at screen offset (sx, sy) from the box centre, at camera depth zc, under the camera at frame f. */
const fromScreen = (sx: number, sy: number, zc: number, f: number) => {
  const c = camera(f);
  const k = (P - zc) / P;
  const x1 = sx * k;
  const z1 = zc - c.z;
  const t = (-c.ry * Math.PI) / 180;
  return { x: x1 * Math.cos(t) + z1 * Math.sin(t), y: sy * k - c.y, z: -x1 * Math.sin(t) + z1 * Math.cos(t) };
};

/** How many drum steps have turned by frame f: each turn ends just before the next mark lands. */
const turned = (f: number, count: number) => {
  let n = 0;
  for (let k = 1; k < count; k++) n += turnP(f, k);
  return n;
};

/** A blur of `screenPx` on screen for a plane at depth z (a filter applies before the lens scales the plane). */
const depthBlur = (z: number, screenPx: number) => (screenPx > 0.15 ? `blur(${(screenPx * ((P - z) / P)).toFixed(2)}px)` : undefined);

/* ------------------------------------------------------------------- marks */

/**
 * A mark in flight. It waits far out (fixed in the world, so it drifts as the
 * camera turns), easing toward the lens, then rushes in. The flight runs in
 * what the camera sees: depth eases out (it launches and brakes at the lens)
 * while its place on screen eases in and out (it grows up high, then swoops
 * into the landing spot), so the path stays on screen by construction. It
 * lands exactly where its card's mark starts.
 */
const flyerPose = (k: number, f: number) => {
  const d = DEEP[k % DEEP.length];
  const home = fromScreen(d.sx, d.sy, d.zc, 0);
  const launch = hitAt(k) - FLIGHT;
  const waited = Math.max(0, Math.min(f, launch));
  const from = toScreen({ x: home.x, y: home.y, z: home.z + waited * 26 }, f);
  const to = toScreen({ x: 0, y: FRONT_Y, z: Z_HIT }, f);
  const t = interpolate(f, [launch, hitAt(k)], [0, 1], clamp);
  const pz = Easing.out(Easing.cubic)(t);
  const pxy = Easing.inOut(Easing.cubic)(t);
  const zc = lerp(from.zc, to.zc, pz);
  const q = fromScreen(lerp(from.sx, to.sx, pxy), lerp(from.sy, to.sy, pxy), zc, f);
  const ry = lerp(d.ry + Math.sin(waited / 10 + k * 2) * 7, 0, pz);
  return { ...q, zc, ry, rz: lerp(d.rz, 0, pz) };
};

const Flyer: React.FC<{ c: Channel; k: number; f: number }> = ({ c, k, f }) => {
  if (f >= hitAt(k)) return null;
  const q = flyerPose(k, f);
  return (
    <div
      style={{
        position: 'absolute',
        left: -FLY / 2,
        top: -FLY / 2,
        width: FLY,
        height: FLY,
        transform: `translate3d(${q.x}px, ${q.y}px, ${q.z}px) rotateY(${q.ry}deg) rotateZ(${q.rz}deg)`,
        filter: depthBlur(q.zc, Math.min(2, Math.max(0, -q.zc) * 0.0003)),
      }}
    >
      <BrandGlyph name={c.vendor as GlyphName} size={FLY} uid={`mk-ch-fly-${k}`} style={{ boxShadow: '0 40px 80px rgba(29,29,31,0.18), 0 10px 24px rgba(29,29,31,0.10)' }} />
    </div>
  );
};

/* ------------------------------------------------------------------- cards */

/**
 * A channel card: the platform mark, his avatar and handle, the follower
 * count rolling up, the kit's 30-day delta. From its landing it rides the
 * drum (turned `n - k` steps down and away), then unrolls into its slot.
 */
const ChannelCard: React.FC<{ c: Channel; k: number; slot: number; count: number; f: number; n: number; flat: number; slotY: number }> = ({ c, k, slot, count, f, n, flat, slotY }) => {
  const { fps } = useVideoConfig();
  const hit = hitAt(k);
  if (f < hit) return null;

  // Pose: on the drum, then unrolled flat into its slot.
  const a = Math.max(0, n - k) * PHI;
  const y = lerp(FRONT_Y + RADIUS * Math.sin(a), slotY, flat);
  const z = lerp(RADIUS * (Math.cos(a) - 1), 0, flat);
  const rx = lerp((-a * 180) / Math.PI, 0, flat);
  const soft = depthBlur(z, (1 - flat) * Math.min(2.4, ((a * 180) / Math.PI) * 0.055));

  // The mark opens into the card: the white surface grows out from behind it as it settles into the corner.
  const u = spring({ frame: f - hit, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: UNFOLD });
  const sw = lerp(220, CARD.w, u);
  const sh = lerp(220, CARD.h, u);
  const sl = (CARD.w - sw) / 2;
  const st = (CARD.h - sh) / 2;
  const sr = lerp(64, CARD.r, u);
  const row = (d: number) => interpolate(f, [hit + d, hit + d + 6], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const roll = interpolate(f, [hit + 2, hit + ROLL], [0, 1], clamp);

  // The one accent: a ring and glow while this card is the one landing; light across it as it opens, and once more when the stack settles.
  const ringOutAt = k < count - 1 ? hitAt(k + 1) - 1 - TURN : FLAT_AT;
  const ring = interpolate(f, [hit + 1, hit + 5], [0, 1], clamp) * interpolate(f, [ringOutAt, ringOutAt + 4], [1, 0], clamp);
  const sweep = interpolate(f, [hit + 3, hit + 15], [0, 1], clamp);
  const shine = interpolate(f, [FLAT_AT + 8 + 3 * slot, FLAT_AT + 22 + 3 * slot], [0, 1], clamp);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: CARD.w,
        height: CARD.h,
        transformStyle: 'preserve-3d',
        transform: `translate(-50%, -50%) translate3d(0px, ${y}px, ${z}px) rotateX(${rx}deg)`,
      }}
    >
      <div style={{ position: 'absolute', inset: 0, filter: soft }}>
        {ring > 0.01 ? (
          <div
            style={{
              position: 'absolute',
              left: sl - 4,
              top: st - 4,
              width: sw + 8,
              height: sh + 8,
              borderRadius: sr + 4,
              background: RING,
              opacity: ring,
              boxShadow: `0 26px 80px rgba(61,155,249,${(0.34 * ring).toFixed(3)})`,
            }}
          />
        ) : null}
        <div style={{ position: 'absolute', left: sl, top: st, width: sw, height: sh, borderRadius: sr, background: ms.white, border: `1px solid ${ms.line}`, boxShadow: CARD_SHADOW, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: -sl - 1, top: -st - 1, width: CARD.w, height: CARD.h }}>
            <div style={{ position: 'absolute', left: TEXT_X, top: 30, height: 66, display: 'flex', alignItems: 'center', gap: 16, opacity: row(3), translate: `0 ${(1 - row(3)) * 16}px` }}>
              <Img src={staticFile(c.avatar)} style={avatarStyle(60)} />
              <span style={{ fontSize: 52, fontWeight: 600, letterSpacing: '-0.02em', color: ms.ink2, whiteSpace: 'nowrap' }}>{c.handle}</span>
            </div>
            <div style={{ position: 'absolute', left: TEXT_X, top: 110, height: 148, display: 'flex', alignItems: 'center', gap: 26, opacity: row(4), translate: `0 ${(1 - row(4)) * 20}px` }}>
              <Odometer text={c.followers} p={roll} style={{ fontSize: 148, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1, color: ms.ink }} />
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
                <span style={{ fontSize: 44, fontWeight: 500, letterSpacing: '-0.01em', lineHeight: 1.05, color: ms.ink2 }}>Followers</span>
                <span style={{ fontSize: 40, fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1, padding: '9px 16px', borderRadius: 999, background: 'rgba(52,199,89,0.13)', color: ms.green, whiteSpace: 'nowrap', opacity: row(6) }}>
                  {c.delta}
                </span>
              </div>
            </div>
          </div>
          <LightSweep p={sweep} opacity={0.24} />
          <LightSweep p={shine} opacity={0.18} />
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: CARD.w / 2 - FLY / 2,
          top: CARD.h / 2 - FLY / 2,
          width: FLY,
          height: FLY,
          transform: `translate3d(${lerp(0, TILE_X, u)}px, 0px, ${lerp(Z_HIT, 1, u)}px) scale(${lerp(1, TILE / FLY, u)})`,
          filter: soft,
        }}
      >
        <BrandGlyph
          name={c.vendor as GlyphName}
          size={FLY}
          uid={`mk-ch-card-${k}`}
          style={{ boxShadow: `0 40px 80px rgba(29,29,31,${lerp(0.18, 0.08, u).toFixed(3)}), 0 10px 24px rgba(29,29,31,${lerp(0.1, 0.06, u).toFixed(3)})` }}
        />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------- scene */

/** The light behind the landing spot: it breathes up as each mark lands and goes out when the stack settles. */
const Glow: React.FC<{ count: number }> = ({ count }) => {
  const f = useCurrentFrame();
  let pulse = 0;
  for (let k = 0; k < count; k++) pulse = Math.max(pulse, interpolate(f, [hitAt(k) - 3, hitAt(k) + 1, hitAt(k) + 16], [0, 1, 0], clamp));
  const o = (0.4 + 0.5 * pulse) * interpolate(f, [FLAT_AT, FLAT_AT + 8], [1, 0], clamp);
  const spot = toScreen({ x: 0, y: FRONT_Y, z: 0 }, f);
  return o > 0.004 ? <Bloom x={BOX.left + BOX.width / 2 + spot.sx} y={BOX.top + BOX.height / 2 + spot.sy} r={620} o={o} /> : null;
};

const World: React.FC<{ list: readonly Channel[]; title: string }> = ({ list, title }) => {
  const f = useCurrentFrame();
  const count = list.length;
  const L = layout(title, count);
  const cam = camera(f);
  const n = turned(f, count);
  const flat = interpolate(f, [FLAT_AT, SETTLED], [0, 1], { ...clamp, easing: GLIDE });
  // The hold: a slow push-in and a breath of turn on the composed frame.
  const push = interpolate(f, [SETTLED, LEN], [1, 1.025], clamp);
  const sway = interpolate(f, [SETTLED, LEN], [0, -1.2], clamp);
  // Arrival order is the kit's order reversed: smallest first, so the beat climbs to his biggest channel, which lands on top.
  const arrival = (slot: number) => count - 1 - slot;
  // One camera over two layers: the drum, and above it the marks in flight, so a mark crossing a card that is leaving is never cut by it.
  const rig = (children: React.ReactNode) => (
    <div style={{ position: 'absolute', inset: 0, perspective: P, perspectiveOrigin: '50% 50%' }}>
      <div
        style={{
          position: 'absolute',
          left: BOX.width / 2,
          top: BOX.height / 2,
          width: 0,
          height: 0,
          transformStyle: 'preserve-3d',
          transform: `translate3d(0px, ${cam.y}px, ${cam.z}px) rotateY(${cam.ry}deg)`,
        }}
      >
        {children}
      </div>
    </div>
  );
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `rotateY(${sway}deg) scale(${push})` }}>
      {rig(list.map((c, slot) => <ChannelCard key={`card-${slot}`} c={c} k={arrival(slot)} slot={slot} count={count} f={f} n={n} flat={flat} slotY={L.slotY(slot)} />))}
      {rig(list.map((c, slot) => <Flyer key={`fly-${slot}`} c={c} k={arrival(slot)} f={f} />))}
      <Headline text={title} at={HEAD_AT} size={HEAD_SIZE} top={L.headTop} />
    </div>
  );
};

export const Channels: React.FC<{ title?: string; channels?: readonly Channel[] }> = ({ title = TITLE, channels = KIT_CHANNELS }) => {
  const frame = useCurrentFrame();
  const count = channels.length;
  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={0} volume={0.3} />
      {channels.map((_, k) => (
        <React.Fragment key={k}>
          {k > 0 ? <Sfx src={asmr.swishSoft} at={hitAt(k) - FLIGHT} volume={0.24} /> : null}
          <Sfx src={asmr.pop(Math.min(5, 1 + 2 * k))} at={hitAt(k)} volume={0.34 + 0.05 * k} />
          <Sfx src={asmr.tick(k)} at={hitAt(k) + 9} volume={0.2} />
        </React.Fragment>
      ))}
      <Sfx src={asmr.swishLong} at={FLAT_AT} volume={0.22} />
      <Sfx src={asmr.chimeLow} at={HEAD_READ} volume={0.28} />
    </>
  );
  // Motion blur while things fly; off for the still hold (it costs a render per sample).
  return (
    <Stage drift={false} blur={frame <= SETTLED ? 6 : 0} back={<Glow count={count} />} sfx={sfx}>
      <World list={channels} title={title} />
    </Stage>
  );
};
