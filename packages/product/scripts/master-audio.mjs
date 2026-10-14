#!/usr/bin/env node
/**
 * Master a rendered film's sound for social: one gain to -14 LUFS integrated
 * (what Reels and TikTok play back at), then a peak limiter at -2 dB that
 * only catches the few transients (pops, the flash's thump) that would clip.
 * The picture is copied untouched.
 *
 *   node scripts/master-audio.mjs out/in.mp4 out/out.mp4
 *
 * Not ffmpeg's loudnorm: when the lift pushes peaks past the ceiling it falls
 * back to dynamic mode and flattens the mix (the music reel's drops came out
 * quieter than the builds). A single gain keeps every drop, stop and build
 * exactly as rendered.
 */
import { execFileSync, spawnSync } from 'node:child_process';

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error('usage: node scripts/master-audio.mjs <in.mp4> <out.mp4>');
  process.exit(1);
}
const TARGET = -14;
// -2 dB, not -1.5: AAC encoding overshoots the limiter by about half a dB.
const CEILING = 10 ** (-2 / 20);

const integrated = (file, filter = 'anull') => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', `${filter},ebur128=peak=true`, '-f', 'null', '-'], { encoding: 'utf8' });
  const summary = r.stderr.slice(r.stderr.lastIndexOf('Summary:'));
  return { i: Number(summary.match(/I:\s+(-?[\d.]+) LUFS/)[1]), peak: Number(summary.match(/Peak:\s+(-?[\d.]+) dBFS/)[1]) };
};
const chain = (gain) => `volume=${gain.toFixed(2)}dB,alimiter=limit=${CEILING.toFixed(4)}:attack=4:release=60:level=0`;

const before = integrated(input);
// The limiter shaves a little loudness off the peaks; measure through it and correct once.
let gain = TARGET - before.i;
const trial = integrated(input, chain(gain));
gain += TARGET - trial.i;
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-c:v', 'copy', '-af', chain(gain), '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', output]);
const after = integrated(output);
console.log(`${input}: ${before.i} LUFS, peak ${before.peak} dBFS → +${gain.toFixed(1)} dB, limited at -2 → ${output}: ${after.i} LUFS, peak ${after.peak} dBFS`);
