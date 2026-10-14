import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { BrandGlyph } from '../lib/BrandGlyph';
import { Check } from '../lib/icons';
import { passProgress, ScanBeam } from '../lib/Scan';
import { wall } from '../data/memory';
import { ms } from '../theme';

/*
 * SCENE 5 — The scan, and nothing else. His posts from every channel as a
 * big masonry wall, close enough to read as posts on a phone; the mobile
 * app's scanning beam sweeps across them in a diagonal wave and each one
 * comes into colour with a check. No labels, no panel, no findings: those
 * each get their own full frame next (S05b Found, S05c Analyzing).
 */

const COL_W = 440;
const GAP = 32;
const COLUMNS: Array<{ offset: number; keys: string[] }> = [
  { offset: 0, keys: ['ig-pray', 'tt-loneliest', 'ig-secure', 'ig-jealous'] },
  { offset: -170, keys: ['ig-butterflies', 'threads-deepsleep', 'ig-rude', 'ig-hardtofool'] },
  { offset: 90, keys: ['tt-selfcontrol', 'ig-grocery', 'ig-cold', 'ig-privacy'] },
  { offset: -90, keys: ['ig-deepsleep', 'ig-effort', 'threads-effort', 'ig-empathy', 'ig-attachment'] },
  { offset: 210, keys: ['threads-database', 'li-finalist', 'li-artist', 'ig-save'] },
  { offset: -230, keys: ['ig-facecard', 'ig-pattern', 'tt-beautiful', 'ig-nervous', 'ig-fightback'] },
];
/** One beam pass per post, in frames. */
const PASS = 15;
/** The wave crosses the wall in this many frames. */
const WAVE = 36;
export const SCAN_LEN = 4 + WAVE + PASS + 8;

type Placed = { key: string; x: number; y: number; w: number; h: number };

const placed: Placed[] = COLUMNS.flatMap((c, col) => {
  let y = c.offset;
  return c.keys.map((key) => {
    const h = Math.round(COL_W / wall[key].aspect);
    const p = { key, x: col * (COL_W + GAP), y, w: COL_W, h };
    y += h + GAP;
    return p;
  });
});
const WALL_W = COLUMNS.length * COL_W + (COLUMNS.length - 1) * GAP;

/** A diagonal wave, top-left to bottom-right. */
const waveKey = (p: Placed) => p.x + (p.y + p.h / 2) * 0.7;
const maxKey = Math.max(...placed.map(waveKey));
const scanStart = (p: Placed) => 4 + (waveKey(p) / maxKey) * WAVE;

const Tile: React.FC<{ p: Placed }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = scanStart(p);
  const pass = passProgress(frame, start, PASS);
  const done = frame >= start + PASS;
  const check = spring({ frame: frame - start - PASS, fps, config: { damping: 14, mass: 0.4, stiffness: 200 }, durationInFrames: 14 });
  const tile = wall[p.key];

  return (
    <div
      style={{
        position: 'absolute',
        left: p.x,
        top: p.y,
        width: p.w,
        height: p.h,
        borderRadius: 30,
        overflow: 'hidden',
        background: ms.white,
        boxShadow: '0 24px 54px rgba(29,29,31,0.12), 0 6px 16px rgba(29,29,31,0.06)',
        // Not yet analyzed: back in grey. Analyzed: full colour.
        filter: done ? undefined : `grayscale(${pass > 0 ? 0.4 : 0.85})`,
        opacity: done || pass > 0 ? 1 : 0.62,
      }}
    >
      {tile.media ? (
        <Img src={staticFile(tile.media)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <div
          style={{
            position: 'absolute',
            left: 34,
            right: 34,
            top: 100,
            bottom: 30,
            overflow: 'hidden',
            fontFamily: "-apple-system, 'SF Pro Text', 'Helvetica Neue', Arial, sans-serif",
            fontSize: 34,
            fontWeight: 500,
            lineHeight: 1.3,
            color: '#101010',
            whiteSpace: 'pre-line',
            maskImage: 'linear-gradient(180deg, #000 76%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(180deg, #000 76%, transparent 100%)',
          }}
        >
          {tile.text}
        </div>
      )}
      <BrandGlyph name={tile.vendor} size={54} uid={`wall-${p.key}`} style={{ position: 'absolute', left: 20, top: 20, boxShadow: '0 2px 10px rgba(0,0,0,0.2)' }} />
      <div style={{ position: 'absolute', right: 18, top: 20, scale: String(check), opacity: Math.min(1, check * 1.5) }}>
        <Check size={48} />
      </div>
      <ScanBeam progress={pass} height={p.h} beamHeight={COL_W * 0.46} />
    </div>
  );
};

export const S05Scan: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, width } = useVideoConfig();
  const t = frame / durationInFrames;

  return (
    <Scene
      blur={0}
      sfx={
        <>
          <Sfx src={asmr.swishLong} at={0} volume={0.5} />
          <Sfx src={asmr.beam} at={2} volume={0.6} />
          <Sfx src={asmr.beam} at={22} volume={0.45} />
          {/* a faint tick as each post's check lands */}
          {placed.map((p, k) => (
            <Sfx key={p.key} src={asmr.tick(k)} at={Math.round(scanStart(p) + PASS)} volume={0.22} />
          ))}
        </>
      }
    >
      <AbsoluteFill style={{ perspective: 2600, overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            left: (width - WALL_W) / 2 + 60,
            top: -60,
            width: WALL_W,
            height: 3400,
            transformStyle: 'preserve-3d',
            transformOrigin: '50% 30%',
            transform: [
              `translateY(${interpolate(t, [0, 1], [60, -160])}px)`,
              'rotateX(20deg)',
              `rotateY(${interpolate(t, [0, 1], [-8, -5])}deg)`,
              'rotateZ(-5deg)',
            ].join(' '),
          }}
        >
          {placed.map((p) => (
            <Tile key={p.key} p={p} />
          ))}
        </div>
      </AbsoluteFill>
    </Scene>
  );
};
