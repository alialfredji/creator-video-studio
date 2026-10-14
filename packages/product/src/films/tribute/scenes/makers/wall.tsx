import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, random, staticFile } from 'remotion';

const clampX = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/**
 * His real posts (public/posts, data/memory.ts `wall`), as a wall that explodes out of the phone's screen.
 * Only his own work: li-finalist is left out (it shows a second person) and ig-hardtofool too (a number
 * on screen; the ad shows none). The hero, on the phone and at the wall's heart, is his TikTok.
 */
export const HERO = 'posts/tt-rightperson-cover.jpg';
const POSTS = [
  'posts/ig-butterflies.jpg',
  'posts/tt-beautiful.jpg',
  'posts/ig-effort.jpg',
  'posts/ig-deepsleep.jpg',
  'posts/tt-selfcontrol-cover.jpg',
  'posts/ig-cold.jpg',
  'posts/ig-attachment.jpg',
  'posts/ig-grocery.jpg',
  'posts/tt-loneliest-cover.jpg',
  'posts/ig-empathy.jpg',
  'posts/ig-divinely.jpg',
  'posts/threads-database.jpg',
  'posts/ig-rude.jpg',
  'posts/ig-facecard.jpg',
  'posts/ig-jealous.jpg',
  'posts/ig-pray.jpg',
  'posts/threads-effort.jpg',
  'posts/ig-save.jpg',
  'posts/ig-fightback.jpg',
  'posts/ig-privacy.jpg',
  'posts/ig-secure.jpg',
  'posts/ig-pattern.jpg',
  'posts/threads-sharp.jpg',
  'posts/ig-nervous.jpg',
];

/** The wall's grid at rest: 3:4 tiles. */
export const COLS = 9;
export const ROWS = 5;
export const TILE_W = 270;
export const TILE_H = 360;
const GAP = 20;
const PX = TILE_W + GAP;
const PY = TILE_H + GAP;
const MID_C = (COLS - 1) / 2;
const MID_R = (ROWS - 1) / 2;

type Slot = { src: string; c: number; r: number; ring: number; spin: number; z: number };

/** Every slot, the hero at the centre; the others spread so no post repeats next to itself. */
const SLOTS: Slot[] = (() => {
  const out: Slot[] = [];
  let k = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const hero = c === MID_C && r === MID_R;
      const src = hero ? HERO : POSTS[(k++ * 7) % POSTS.length];
      const ring = Math.max(Math.abs(c - MID_C), Math.abs(r - MID_R));
      out.push({ src, c, r, ring, spin: hero ? 0 : (random(`spin-${c}-${r}`) - 0.5) * 22, z: hero ? 0 : (random(`z-${c}-${r}`) - 0.5) * 120 });
    }
  }
  return out;
})();

/**
 * The wall. `centre` is where the wall's heart sits on screen and
 * `scale` the camera's zoom on it (1 = the grid at rest); `burst` 0 → 1 flies every tile out from the hero
 * to its slot; `turn` tilts the wall in depth for parallax (degrees).
 */
export const Wall: React.FC<{
  centre: { x: number; y: number };
  scale: number;
  burst: number;
  turn?: { x: number; y: number };
  /** Rows from this one down sit in shadow (`shadow` 0 → 1), so a line set over them reads alone. */
  shadeFrom?: number;
  shadow?: number;
}> = ({ centre, scale, burst, turn = { x: 0, y: 0 }, shadeFrom = ROWS, shadow = 0 }) => (
  <AbsoluteFill style={{ perspective: 1600, perspectiveOrigin: `${centre.x}px ${centre.y}px` }}>
    <div
      style={{
        position: 'absolute',
        left: centre.x,
        top: centre.y,
        width: 0,
        height: 0,
        transformStyle: 'preserve-3d',
        transform: `scale(${scale}) rotateX(${turn.x}deg) rotateY(${turn.y}deg)`,
      }}
    >
      {SLOTS.map((s, i) => {
        // Inner rings leave first (ring 1 on the cut itself), so the burst reads as coming out of the hero.
        const p = s.ring === 0 ? 1 : interpolate(burst, [(s.ring - 1) * 0.07, Math.min(1, 0.5 + s.ring * 0.12)], [0, 1], { ...clampX, easing: Easing.out(Easing.quad) });
        const x = (s.c - MID_C) * PX * p;
        const y = (s.r - MID_R) * PY * p;
        const z = s.z * p - (1 - p) * 300;
        const sc = 0.55 + 0.45 * p;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: -TILE_W / 2,
              top: -TILE_H / 2,
              width: TILE_W,
              height: TILE_H,
              borderRadius: 16,
              overflow: 'hidden',
              background: '#111',
              boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
              transform: `translate3d(${x}px, ${y}px, ${z}px) rotate(${s.spin * (1 - p)}deg) scale(${sc})`,
              opacity: s.ring === 0 ? 1 : Math.min(1, 0.35 + p * 4),
              zIndex: s.ring === 0 ? 2 : 1,
            }}
          >
            <Img
              src={staticFile(s.src)}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', filter: s.r >= shadeFrom && shadow > 0 ? `brightness(${(1 - 0.72 * shadow).toFixed(3)})` : undefined }}
            />
          </div>
        );
      })}
    </div>
  </AbsoluteFill>
);
