import React, { useLayoutEffect, useRef } from 'react';
import { useCurrentFrame } from 'remotion';
import { H, W } from '../../look';
import { INSIDE, RADIUS, SEED, cardsAt, type Timing } from './geometry';

/**
 * Draws the machine on one canvas (a few hundred cards, each four shapes). Everything is a function of
 * the frame, so frames render in any order.
 *
 * Greys only, from the night palette's range: the card a step off the ground, its picture and caption
 * bars a step lighter. A card is stamped in with a cold flash that falls back to grey in a few frames
 * (no bounce: a press, not a pop).
 *
 * Motion blur is drawn here, not by a wrapper: the pull-back is sampled across a 180° shutter, each sample
 * drawn normally into a buffer and the buffers added at 1/n (so a card's picture block still covers its
 * card), while stamps and flashes are decided on whole frames and stay crisp.
 */
const REST = { card: [40, 42, 49], image: [56, 59, 67], bar: [60, 63, 71] } as const;
const FLASH = { card: [96, 99, 109], image: [124, 128, 138], bar: [124, 128, 138] } as const;

/** Flash left in a card `x` frames after its stamp. */
const flashAt = (x: number) => (x < 0 ? 0 : Math.exp(-x / 2.2));

const mix = (a: readonly number[], b: readonly number[], k: number) =>
  `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)})`;

const rr = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  if (r < 0.6) ctx.rect(x, y, w, h);
  else ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  ctx.fill();
};

/** The night ground's falloff on the cards: full light mid-frame, fading toward the edges and the bottom. */
const falloff = (x: number, y: number) => {
  const r = Math.hypot((x - W / 2) / (W * 0.62), (y - H * 0.47) / (H * 0.62));
  const k = Math.min(1, Math.max(0, (r - 0.42) / 0.75));
  return 1 - 0.62 * k * k * (3 - 2 * k);
};

const drawCards = (ctx: CanvasRenderingContext2D, fc: number, f: number, t: Timing) => {
  for (const c of cardsAt(fc, f, t)) {
    const k = flashAt(f - c.stamped);
    const press = 1 + 0.025 * k;
    const w = c.w * press;
    const h = c.h * press;
    const x = c.x - (w - c.w) / 2;
    const y = c.y - (h - c.h) / 2;
    const u = w / SEED.w; // world px → canvas px for the insides
    ctx.globalAlpha = falloff(x + w / 2, y + h / 2);
    ctx.fillStyle = mix(REST.card, FLASH.card, k);
    rr(ctx, x, y, w, h, RADIUS * u);
    if (w > 12) {
      const pad = INSIDE.pad * u;
      ctx.fillStyle = mix(REST.image, FLASH.image, k);
      rr(ctx, x + pad, y + INSIDE.image.y * u, w - 2 * pad, INSIDE.image.h * u, INSIDE.image.r * u);
      if (w > 26) {
        ctx.fillStyle = mix(REST.bar, FLASH.bar, k);
        for (const b of INSIDE.bars) rr(ctx, x + pad, y + b.y * u, (w - 2 * pad) * b.w, b.h * u, (b.h * u) / 2);
      }
    }
  }
  ctx.globalAlpha = 1;
};

let buffer: HTMLCanvasElement | null = null;

export const drawWall = (ctx: CanvasRenderingContext2D, f: number, t: Timing, samples: number, dpr: number) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W * dpr, H * dpr);
  if (samples <= 1) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawCards(ctx, f, f, t);
    return;
  }
  if (!buffer) buffer = document.createElement('canvas');
  if (buffer.width !== W * dpr || buffer.height !== H * dpr) {
    buffer.width = W * dpr;
    buffer.height = H * dpr;
  }
  const b = buffer.getContext('2d');
  if (!b) return;
  for (let i = 0; i < samples; i++) {
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.clearRect(0, 0, W * dpr, H * dpr);
    b.setTransform(dpr, 0, 0, dpr, 0, 0);
    // A 180° shutter centred on the frame.
    drawCards(b, f + 0.5 * ((i + 0.5) / samples - 0.5), f, t);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 / samples;
    ctx.drawImage(buffer, 0, 0);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
};

export const Wall: React.FC<{ t: Timing; samples?: number }> = ({ t, samples = 6 }) => {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  const dpr = typeof window === 'undefined' ? 1 : Math.max(1, window.devicePixelRatio || 1);
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (ctx) drawWall(ctx, frame, t, samples, dpr);
  }, [frame, t, samples, dpr]);
  return <canvas ref={ref} width={W * dpr} height={H * dpr} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }} />;
};
