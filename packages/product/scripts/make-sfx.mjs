#!/usr/bin/env node
/**
 * Synthesize the film's ASMR sound kit into public/sfx/*.wav.
 *
 * Everything here is generated from seeded noise and sine partials, so the
 * kit is reproducible and small. The character is close and quiet: fingertip
 * taps, soft key presses, paper swishes, a felt thump and a charge swell.
 * Variants of the short sounds differ in pitch and timing so repeated taps
 * never sound like a loop. The pops, the scan sweep and the success bells are
 * real recordings instead (pop-0…5, scan, bell, bell-warm, crystal; HANDOFF.md).
 *
 *   npm run make-sfx
 */
import fs from 'node:fs';
import path from 'node:path';

const RATE = 48000;
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const outDir = path.join(root, 'public/sfx');
fs.mkdirSync(outDir, { recursive: true });

/* ---------------- primitives ---------------- */

const mulberry32 = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const white = (n, seed) => {
  const r = mulberry32(seed);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = r() * 2 - 1;
  return out;
};

/** Paul Kellet's pink filter over white noise: softer, more "air". */
const pink = (n, seed) => {
  const w = white(n, seed);
  const out = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    const x = w[i];
    b0 = 0.99886 * b0 + x * 0.0555179;
    b1 = 0.99332 * b1 + x * 0.0750759;
    b2 = 0.969 * b2 + x * 0.153852;
    b3 = 0.8665 * b3 + x * 0.3104856;
    b4 = 0.55 * b4 + x * 0.5329522;
    b5 = -0.7616 * b5 - x * 0.016898;
    out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362) * 0.11;
    b6 = x * 0.115926;
  }
  return out;
};

/** RBJ biquad; `freq` may be a function of the sample index for sweeps. */
const biquad = (input, type, freq, q = 0.707) => {
  const out = new Float32Array(input.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  let b0, b1, b2, a1, a2;
  const coeffs = (f) => {
    const w0 = (2 * Math.PI * Math.min(f, RATE * 0.45)) / RATE;
    const alpha = Math.sin(w0) / (2 * q);
    const cos = Math.cos(w0);
    let nb0, nb1, nb2;
    if (type === 'lowpass') [nb0, nb1, nb2] = [(1 - cos) / 2, 1 - cos, (1 - cos) / 2];
    else if (type === 'highpass') [nb0, nb1, nb2] = [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2];
    else [nb0, nb1, nb2] = [alpha, 0, -alpha]; // bandpass, 0 dB peak
    const a0 = 1 + alpha;
    b0 = nb0 / a0; b1 = nb1 / a0; b2 = nb2 / a0; a1 = (-2 * cos) / a0; a2 = (1 - alpha) / a0;
  };
  for (let i = 0; i < input.length; i++) {
    if (i % 32 === 0) coeffs(typeof freq === 'function' ? freq(i) : freq);
    const x = input[i];
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    out[i] = y;
  }
  return out;
};

/** Exponential-decay envelope with a short linear attack. */
const env = (i, attack, tau) => {
  const t = i / RATE;
  if (t < attack) return t / attack;
  return Math.exp(-(t - attack) / tau);
};

/** Raised-cosine swell: rise, then fall. */
const swell = (i, n, rise) => {
  const t = i / n;
  if (t < rise) return 0.5 - 0.5 * Math.cos((Math.PI * t) / rise);
  return 0.5 + 0.5 * Math.cos((Math.PI * (t - rise)) / (1 - rise));
};

const mix = (target, source, gain = 1, offset = 0) => {
  const start = Math.round(offset * RATE);
  for (let i = 0; i < source.length && start + i < target.length; i++) target[start + i] += source[i] * gain;
  return target;
};

const normalize = (buf, peakDb) => {
  let peak = 0;
  for (const v of buf) peak = Math.max(peak, Math.abs(v));
  const g = peak ? 10 ** (peakDb / 20) / peak : 0;
  for (let i = 0; i < buf.length; i++) buf[i] *= g;
  // 2 ms fades so nothing clicks at the edges.
  const f = Math.round(0.002 * RATE);
  for (let i = 0; i < f; i++) {
    buf[i] *= i / f;
    buf[buf.length - 1 - i] *= i / f;
  }
  return buf;
};

const writeWav = (name, buf) => {
  const data = Buffer.alloc(buf.length * 2);
  for (let i = 0; i < buf.length; i++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i])) * 32767), i * 2);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  fs.writeFileSync(path.join(outDir, `${name}.wav`), Buffer.concat([header, data]));
  console.log(`  ${name}.wav  ${(buf.length / RATE).toFixed(2)}s`);
};

const sine = (n, freq, amp = 1, phase = 0) => {
  const out = new Float32Array(n);
  let p = phase;
  for (let i = 0; i < n; i++) {
    const f = typeof freq === 'function' ? freq(i) : freq;
    p += (2 * Math.PI * f) / RATE;
    out[i] = Math.sin(p) * amp;
  }
  return out;
};

/* ---------------- the kit ---------------- */

/** Fingertip tap on a card: a damped noise knock with a little body. */
const tap = (v) => {
  const n = Math.round(0.11 * RATE);
  const knock = biquad(white(n, 100 + v), 'bandpass', 1500 + v * 260, 0.9).map((x, i) => x * env(i, 0.0008, 0.011));
  const body = sine(n, 150 + v * 14).map((x, i) => x * 0.55 * env(i, 0.0015, 0.022));
  return normalize(biquad(mix(knock, body), 'lowpass', 5200), -10);
};

/** The smallest crisp tick: for checks, hex fills, hovers. */
const tick = (v) => {
  const n = Math.round(0.05 * RATE);
  const click = biquad(white(n, 200 + v), 'highpass', 2800).map((x, i) => x * 0.6 * env(i, 0.0003, 0.0028));
  const blip = sine(n, 2300 + v * 240).map((x, i) => x * 0.4 * env(i, 0.0006, 0.006));
  return normalize(mix(click, blip), -13);
};

/** A soft mechanical key: press, then a quieter release. */
const key = (v) => {
  const n = Math.round(0.14 * RATE);
  const r = mulberry32(300 + v);
  const press = biquad(white(n, 310 + v), 'bandpass', 2200 + r() * 900, 1.1).map((x, i) => x * env(i, 0.0005, 0.0055));
  const thock = sine(n, 260 + r() * 60).map((x, i) => x * 0.35 * env(i, 0.001, 0.012));
  const release = biquad(white(n, 330 + v), 'bandpass', 3100 + r() * 700, 1.2).map((x, i) => x * 0.42 * env(i, 0.0005, 0.004));
  const out = mix(mix(new Float32Array(n), press), thock);
  mix(out, release, 1, 0.045 + r() * 0.02);
  return normalize(biquad(out, 'lowpass', 7000), -11);
};

/** Paper-soft swish: pink noise through a rising band, swelling and settling. */
const swish = (seconds, lo, hi, seed, peak) => {
  const n = Math.round(seconds * RATE);
  const band = biquad(pink(n, seed), 'bandpass', (i) => lo * (hi / lo) ** (i / n), 0.8);
  return normalize(band.map((x, i) => x * swell(i, n, 0.35)), peak);
};

/** Felt thump for the flash: a low sine drop with a little muffled air. */
const thump = () => {
  const n = Math.round(0.6 * RATE);
  const low = sine(n, (i) => 46 + 36 * Math.exp(-i / (0.07 * RATE))).map((x, i) => x * env(i, 0.004, 0.14));
  const air = biquad(pink(n, 600), 'lowpass', 260).map((x, i) => x * 0.6 * env(i, 0.002, 0.07));
  return normalize(mix(low, air), -8);
};

/** A slow charge: filtered pink noise rising under the power-up. */
const rise = () => {
  const n = Math.round(2.2 * RATE);
  const band = biquad(pink(n, 700), 'bandpass', (i) => 280 * (8 ** (i / n)), 0.7);
  return normalize(band.map((x, i) => x * (i / n) ** 1.6 * (i > n - 2400 ? (n - i) / 2400 : 1)), -17);
};

console.log('make-sfx → public/sfx/');
for (let v = 0; v < 4; v++) writeWav(`tap-${v}`, tap(v));
for (let v = 0; v < 4; v++) writeWav(`tick-${v}`, tick(v));
for (let v = 0; v < 6; v++) writeWav(`key-${v}`, key(v));
writeWav('swish', swish(0.42, 650, 2600, 800, -14));
writeWav('swish-soft', swish(0.3, 900, 2200, 801, -18));
writeWav('swish-long', swish(0.9, 400, 2400, 802, -15));
writeWav('thump', thump());
writeWav('rise', rise());
console.log('done');
