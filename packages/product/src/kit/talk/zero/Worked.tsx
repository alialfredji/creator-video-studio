import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { ScanBeam, passProgress } from '../../../lib/Scan';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { logoGradient, ms } from '../../../theme';
import { LightSweep, shake } from '../mk/common';
import { PANEL, Panel, Ring, clamp } from '../Panel';
import { WINNERS, wall } from './data';

/**
 * "and it helps you understand what worked," (split beat).
 *
 * Proof, not a promise: a wall of his own Instagram image posts flies in from
 * depth, grey ("not yet"). On "understand" the app's scan beam (lib/Scan, the
 * mobile import beam) sweeps the wall and each post comes into colour behind
 * the line; the three posts that worked best light up as it passes them. On
 * "what" the wall racks out of focus and falls back while those three lift out
 * of it toward the lens, and on "worked" their multiples land: 52× typical on
 * the hero, 37× and 16× on the two beside it.
 *
 * Truth:
 * - Every image is his post (public/posts, looked at: text cards, no people).
 * - The multiples are Hit DNA's (data.ts WINNERS: views over the channel's
 *   median for Instagram images, get_hit_dna 2026-09-21), truncated, never
 *   rounded up. "typical" is the product's word for that median ("views on a
 *   typical post", web Hit DNA panel; the media kit's "×typical").
 * - The top three are picked from WINNERS by multiple, not typed.
 * - ig-effort is left off the wall on purpose: it has more views than the
 *   lifted posts but no Hit DNA multiple, and a bigger post sitting unlifted in
 *   the background would contradict "what worked".
 * ILLUSTRATIVE (staged for the film): the wall itself (his posts arranged in a
 * grid for the shot, not a product screen), the wall-wide scan pass, the grey →
 * colour reveal and the lift. The product scans posts and finds the hits; this
 * is that idea drawn, not a recording.
 */

const PW = PANEL.width;
const PH = PANEL.height;
const CX = PW / 2;
const CY = PH / 2;
const PERSPECTIVE = 1800;

/* ------------------------------------------------------------------ posts */

const MEDIA: Record<string, string> = {};
for (const t of Object.values(wall)) if (t.vendor === 'instagram' && t.media) MEDIA[t.key] = t.media;
for (const w of WINNERS) MEDIA[w.key] = w.media;

const RANKED = [...WINNERS].sort((a, b) => b.multiple - a.multiple);
const [HERO, SECOND, THIRD] = RANKED;

/** 52.73 → "52×": truncated (data.ts rule). */
const times = (m: number) => `${Math.floor(m)}×`;

/**
 * The wall, row by row. #HERO / #SECOND / #THIRD are the top three multiples;
 * the rest are his other Instagram image posts, arranged light / dark like a
 * checkerboard so the grid reads at phone size.
 */
const GRID: string[][] = [
  ['ig-rude', '#SECOND', 'ig-cold', 'ig-pray', 'ig-jealous', 'ig-facecard'],
  ['ig-deepsleep', 'ig-empathy', 'ig-nervous', '#HERO', 'ig-fightback', 'ig-save'],
  ['ig-secure', 'ig-attachment', 'ig-hardtofool', 'ig-divinely', '#THIRD', 'ig-privacy'],
];
const ROLE = { '#HERO': HERO, '#SECOND': SECOND, '#THIRD': THIRD } as const;

const TW = 156;
const TH = 208;
const GAP = 18;
const COLS = GRID[0].length;
const ROWS = GRID.length;
const WALL_H = ROWS * TH + (ROWS - 1) * GAP;
/** The scan beam's height in a base tile. */
const BH = 170;

type Cell = { key: string; media: string; c: number; r: number; x: number; y: number; top: number; role?: keyof typeof ROLE };
const CELLS: Cell[] = GRID.flatMap((row, r) =>
  row.map((id, c) => {
    const role = id.startsWith('#') ? (id as keyof typeof ROLE) : undefined;
    const key = role ? ROLE[role].key : id;
    const media = MEDIA[key];
    if (!media) throw new Error(`Worked: no image for "${key}" in data.ts`);
    const x = (c - (COLS - 1) / 2) * (TW + GAP);
    const y = (r - (ROWS - 1) / 2) * (TH + GAP);
    return { key, media, c, r, x, y, top: y - TH / 2 + WALL_H / 2, role };
  }),
);
const cellOf = (role: keyof typeof ROLE) => CELLS.find((c) => c.role === role)!;

/** Where the three land in front of the wall: the hero centred and nearest, the other two turned in beside it. */
const LIFTED = [
  { role: '#SECOND' as const, post: SECOND, w: 220, front: { x: -306, y: -24, z: -30, ry: 13 }, delay: 2, chipAt: 3, side: 'left' as const },
  { role: '#THIRD' as const, post: THIRD, w: 220, front: { x: 306, y: -24, z: -30, ry: -13 }, delay: 3, chipAt: 5, side: 'right' as const },
  { role: '#HERO' as const, post: HERO, w: 300, front: { x: 0, y: -56, z: 120, ry: 0 }, delay: 0, chipAt: 0, side: 'centre' as const },
];

/* ----------------------------------------------------------------- timing */

const useTimes = (at: GraphicProps['at']) => {
  const understand = at('understand');
  const what = at('what');
  const worked = at('worked');
  // The beam crosses the wall between "understand" and "what", never faster than 14 frames or slower than 26.
  const scanDur = Math.round(Math.max(14, Math.min(26, what - understand + 2)));
  /** Global beam bottom (wall px from the wall's top) on a frame. */
  const beamY = (f: number) => passProgress(f, understand, scanDur) * (WALL_H + BH);
  /** Px of a cell already behind the beam's core line (coloured). */
  const revealed = (f: number, cell: Cell) => Math.max(0, Math.min(TH, beamY(f) - cell.top - BH * 0.09));
  const tileScan = (f: number, cell: Cell) => (beamY(f) - cell.top) / (TH + BH);
  const found: Record<string, number> = {};
  for (const l of LIFTED) {
    const cell = cellOf(l.role);
    let f = understand;
    while (f < understand + scanDur && revealed(f, cell) < TH * 0.55) f++;
    found[l.role] = f;
  }
  const lift = Math.max(what, ...Object.values(found).map((f) => f + 3));
  const land = Math.max(worked, lift + 9);
  return { understand, scanDur, revealed, tileScan, found, lift, land };
};

/* ------------------------------------------------------------------ pieces */

const cover: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' };

/**
 * One post: the grey "not yet" layer, the colour layer revealed down to the
 * beam's core line, and the beam itself. `k` scales a base tile (156×208) so a
 * lifted card is drawn at its real size and stays sharp.
 */
const Tile: React.FC<{ media: string; k?: number; reveal: number; scan: number; blur?: number; opacity?: number; children?: React.ReactNode }> = ({
  media,
  k = 1,
  reveal,
  scan,
  blur = 0,
  opacity = 1,
  children,
}) => {
  const w = TW * k;
  const h = TH * k;
  return (
    <div
      style={{
        position: 'relative',
        width: w,
        height: h,
        borderRadius: 14 * k,
        overflow: 'hidden',
        background: ms.white,
        opacity,
        filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined,
        boxShadow: `0 ${12 * k}px ${30 * k}px rgba(29,29,31,0.14), 0 ${2 * k}px ${6 * k}px rgba(29,29,31,0.06)`,
      }}
    >
      <Img src={staticFile(media)} style={{ ...cover, filter: 'grayscale(1)', opacity: 0.4 }} />
      <Img src={staticFile(media)} style={{ ...cover, clipPath: `inset(0px 0px ${Math.max(0, h - reveal * k).toFixed(1)}px 0px)` }} />
      <ScanBeam progress={scan} height={h} beamHeight={BH * k} />
      {children}
    </div>
  );
};

const GradientNumber: React.FC<{ text: string; size: number }> = ({ text, size }) => (
  <span
    style={{
      display: 'inline-block',
      fontSize: size,
      fontWeight: 700,
      letterSpacing: '-0.05em',
      lineHeight: 1,
      paddingRight: size * 0.05,
      backgroundImage: logoGradient,
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      color: 'transparent',
      whiteSpace: 'nowrap',
    }}
  >
    {text}
  </span>
);

/** The wall rig's pose on a frame: a slow truck and push across the beat; it falls back as the winners lift. */
const rigPose = (frame: number, frames: number, fall: number) => {
  const t = interpolate(frame, [0, Math.max(1, frames)], [0, 1], clamp);
  return {
    x: interpolate(t, [0, 1], [-6, -40]),
    y: 6,
    z: interpolate(t, [0, 1], [-110, -50]) - 190 * fall,
    rx: interpolate(t, [0, 1], [13, 10]),
    ry: interpolate(t, [0, 1], [-15, -9]),
  };
};

/** Tiles fly in from depth in a ripple from the centre (where the previous beat left the Mysocial core). */
const entryDelay = (cell: Cell) => Math.hypot(cell.x, cell.y) / 100;

/* ------------------------------------------------------------------- scene */

export const Worked: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const T = useTimes(at);

  // The wall racks out of focus and falls back on "what".
  const fall = spring({ frame: frame - T.lift, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 16 });
  const rig = rigPose(frame, frames, fall);
  const rigT = `translate3d(${rig.x}px, ${rig.y}px, ${rig.z}px) rotateX(${rig.rx}deg) rotateY(${rig.ry}deg)`;

  // The whole shot pushes in a touch over the beat.
  const push = interpolate(frame, [0, Math.max(1, frames)], [0.99, 1.03], clamp);

  // Light: the core's glow fading as the wall arrives, then the hero's bloom when its multiple lands.
  const coreGlow = interpolate(frame, [0, 16], [0.8, 0], clamp);
  const heroGlow = interpolate(frame, [T.land - 1, T.land + 6], [0, 1], clamp) * (0.92 + 0.08 * Math.sin((frame - T.land) / 8));

  const EDGE = 60;
  const mask = `linear-gradient(90deg, transparent 0px, #000 ${EDGE}px, #000 ${PW - EDGE}px, transparent ${PW}px), linear-gradient(180deg, transparent 0px, #000 ${EDGE}px, #000 ${PH - EDGE}px, transparent ${PH}px)`;

  return (
    <Panel
      drift={false}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.2} />
          {[5, 8, 11].map((f, i) => (
            <Sfx key={f} src={asmr.tap(i)} at={f} volume={0.15} />
          ))}
          <Sfx src={asmr.beam} at={T.understand} volume={0.3} />
          {LIFTED.map((l, i) => (
            <Sfx key={l.role} src={asmr.tick(i)} at={T.found[l.role]} volume={0.3} />
          ))}
          <Sfx src={asmr.swish} at={T.lift} volume={0.22} />
          <Sfx src={asmr.pop(5)} at={T.land} volume={0.42} />
          <Sfx src={asmr.thump} at={T.land} volume={0.2} />
          <Sfx src={asmr.pop(3)} at={T.land + LIFTED[0].chipAt} volume={0.3} />
          <Sfx src={asmr.pop(2)} at={T.land + LIFTED[1].chipAt} volume={0.28} />
        </>
      }
    >
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${push})` }}>
        {/* light behind the wall */}
        {coreGlow > 0 ? (
          <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle 300px at ${CX}px ${CY}px, rgba(86,204,242,${0.32 * coreGlow}) 0%, rgba(61,155,249,${0.16 * coreGlow}) 40%, rgba(37,110,255,0) 72%)` }} />
        ) : null}

        {/* the wall: masked at the panel's edges so it reads as endless, never past the panel */}
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', WebkitMaskImage: mask, WebkitMaskComposite: 'source-in', maskImage: mask, maskComposite: 'intersect' }}>
          <div style={{ position: 'absolute', inset: 0, perspective: PERSPECTIVE, perspectiveOrigin: '50% 50%' }}>
            <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: rigT }}>
              {CELLS.filter((c) => !c.role).map((cell) => {
                const p = spring({ frame: frame - entryDelay(cell), fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 16 });
                return (
                  <div
                    key={cell.key}
                    style={{
                      position: 'absolute',
                      left: CX - TW / 2,
                      top: CY - TH / 2,
                      width: TW,
                      height: TH,
                      transform: `translate3d(${cell.x}px, ${cell.y}px, 0px) translateZ(${(-(1 - p) * 700).toFixed(1)}px) rotateX(${((1 - p) * 24).toFixed(2)}deg)`,
                    }}
                  >
                    <Tile
                      media={cell.media}
                      reveal={T.revealed(frame, cell)}
                      scan={T.tileScan(frame, cell)}
                      blur={fall * 7}
                      opacity={interpolate(p, [0, 0.35], [0, 1], clamp) * (1 - 0.5 * fall)}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* the hero's bloom, between the fallen wall and the lifted posts */}
        {heroGlow > 0 ? (
          <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle 330px at ${CX}px ${CY - 40}px, rgba(86,204,242,${0.3 * heroGlow}) 0%, rgba(61,155,249,${0.14 * heroGlow}) 42%, rgba(37,110,255,0) 74%)` }} />
        ) : null}

        {/* the three that worked: they start as wall tiles and lift toward the lens */}
        <div style={{ position: 'absolute', inset: 0, perspective: PERSPECTIVE, perspectiveOrigin: '50% 50%' }}>
          {LIFTED.map((l) => (
            <Lifted key={l.role} l={l} T={T} rig={rig} frames={frames} />
          ))}
        </div>
      </div>
    </Panel>
  );
};

/* ------------------------------------------------------------- the lifted */

type Times = ReturnType<typeof useTimes>;
type Rig = ReturnType<typeof rigPose>;

const Lifted: React.FC<{ l: (typeof LIFTED)[number]; T: Times; rig: Rig; frames: number }> = ({ l, T, rig, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cell = cellOf(l.role);
  const k = l.w / TW;
  const w = TW * k;
  const h = TH * k;
  const hero = l.role === '#HERO';

  // In the wall: the same ripple entrance as its neighbours.
  const enter = spring({ frame: frame - entryDelay(cell), fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 16 });
  // The lift: no overshoot on a large surface; an arc toward the lens on the way.
  const p = spring({ frame: frame - T.lift - l.delay, fps, config: { damping: 200, mass: 0.8, stiffness: 120 }, durationInFrames: 16 });
  const arc = Math.sin(Math.PI * p) * 90;
  const lerp = (a: number, b: number) => a + (b - a) * p;
  const settled = interpolate(frame, [T.lift + 16, Math.max(T.lift + 17, frames)], [0, 1], clamp);
  const bob = Math.sin((frame + cell.c * 11) / 15) * 3 * settled;
  const jolt = hero ? shake(frame, T.land + 1, 5, 8, 'worked-hero') : { x: 0, y: 0 };

  const A = { x: lerp(rig.x, l.front.x) + jolt.x, y: lerp(rig.y, l.front.y + bob) + jolt.y, z: lerp(rig.z, l.front.z + (hero ? 24 * settled : 0)) + arc };
  const transform =
    `translate3d(${A.x.toFixed(2)}px, ${A.y.toFixed(2)}px, ${A.z.toFixed(2)}px) ` +
    `rotateX(${lerp(rig.rx, 0).toFixed(3)}deg) rotateY(${lerp(rig.ry, l.front.ry).toFixed(3)}deg) ` +
    `translate3d(${lerp(cell.x, 0).toFixed(2)}px, ${lerp(cell.y, 0).toFixed(2)}px, 0px) ` +
    `translateZ(${(-(1 - enter) * 700).toFixed(1)}px) rotateX(${((1 - enter) * 24).toFixed(2)}deg) ` +
    `scale(${lerp(1 / k, 1).toFixed(4)})`;

  // Colour: behind the beam like the rest, and complete once it lifts whatever the beam's timing.
  const reveal = Math.max(T.revealed(frame, cell), p * TH);
  // Found: a blue edge and a ring as the beam passes it, gone as it lifts (the multiple carries the accent).
  const found = T.found[l.role];
  const edge = interpolate(frame, [found, found + 4], [0, 1], clamp) * (1 - p);
  const ring = interpolate(frame, [found, found + 12], [0, 1], clamp);

  // The multiple lands on "worked" (the hero) and just after (the other two).
  const landAt = T.land + l.chipAt;
  const slam = spring({ frame: frame - landAt, fps, config: { damping: 18, mass: 0.9, stiffness: 320 }, durationInFrames: 14 });
  const shown = interpolate(frame, [landAt, landAt + 2], [0, 1], clamp);
  const sweep = interpolate(frame, [T.land + 2, T.land + 18], [0, 1], clamp);
  const glyph = interpolate(p, [0.5, 1], [0, 1], clamp);

  return (
    <div style={{ position: 'absolute', left: CX - w / 2, top: CY - h / 2, width: w, height: h, transformStyle: 'preserve-3d', transform }}>
      <Tile media={cell.media} k={k} reveal={reveal} scan={T.tileScan(frame, cell)} opacity={interpolate(enter, [0, 0.35], [0, 1], clamp)}>
        {edge > 0 ? <div style={{ position: 'absolute', inset: 0, borderRadius: 14 * k, boxShadow: `inset 0 0 0 ${6 * k * 0.5 + 3}px ${ms.logo.b}`, opacity: edge }} /> : null}
        {hero ? <LightSweep p={sweep} color="255,255,255" opacity={0.4} /> : null}
        {hero && glyph > 0 ? (
          <div style={{ position: 'absolute', left: 18, top: 18, opacity: glyph }}>
            <BrandGlyph name="instagram" size={50} uid="worked-hero" style={{ boxShadow: '0 4px 12px rgba(29,29,31,0.12), inset 0 0 0 1px #e9edf4' }} />
          </div>
        ) : null}
      </Tile>
      {p < 0.3 ? <div style={{ position: 'absolute', inset: 0, opacity: 1 - p / 0.3 }}><Ring p={ring} radius={Math.max(w, h) * 0.42} width={4 * k} /></div> : null}
      {shown > 0 ? (
        hero ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: h - 52,
              translate: '-50% 0',
              opacity: shown,
              transform: `translateZ(${(90 + (1 - slam) * 220).toFixed(1)}px) scale(${(1 + (1 - slam) * 0.28).toFixed(4)})`,
              display: 'flex',
              alignItems: 'baseline',
              gap: 14,
              padding: '14px 36px 18px 32px',
              borderRadius: 999,
              background: ms.white,
              border: `1px solid ${ms.line}`,
              boxShadow: '0 26px 60px rgba(37,110,255,0.20), 0 6px 16px rgba(29,29,31,0.10)',
              whiteSpace: 'nowrap',
            }}
          >
            <GradientNumber text={times(l.post.multiple)} size={112} />
            <span style={{ fontSize: 42, fontWeight: 600, letterSpacing: '-0.02em', color: ms.ink2 }}>typical</span>
          </div>
        ) : (
          <div
            style={{
              position: 'absolute',
              // on the card's outer bottom corner, half over its edge, so the post's own words stay clear
              ...(l.side === 'left' ? { left: -12 } : { right: -12 }),
              top: h - 40,
              opacity: shown,
              transform: `translateZ(${(60 + (1 - slam) * 160).toFixed(1)}px) scale(${(1 + (1 - slam) * 0.3).toFixed(4)})`,
              transformOrigin: l.side === 'left' ? '0% 50%' : '100% 50%',
              padding: '6px 20px 10px',
              borderRadius: 999,
              background: ms.white,
              boxShadow: '0 14px 34px rgba(29,29,31,0.22), 0 3px 8px rgba(29,29,31,0.10)',
              fontSize: 58,
              fontWeight: 700,
              letterSpacing: '-0.045em',
              lineHeight: 1,
              color: ms.ink,
              whiteSpace: 'nowrap',
            }}
          >
            {times(l.post.multiple)}
          </div>
        )
      ) : null}
    </div>
  );
};

