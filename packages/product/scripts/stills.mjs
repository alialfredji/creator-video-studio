#!/usr/bin/env node
/**
 * Render single frames of a composition for review, without a full render.
 * One bundle, then one JPEG per frame, then (with several frames) a labelled
 * contact sheet so a whole scene can be judged in one image.
 *
 *   npm run stills -- MySocialLaunch 120 480 900
 *   npm run stills -- MySocial-05-Scan 12 72 132 200
 *   node scripts/stills.mjs MK-Hero 0 30 60 --entry src/films/talk/media-kit/preview/Hero.tsx
 *
 * --entry bundles another entry point (one scene on its own) with webpack
 * caching off, so several agents can run stills at once without sharing a
 * cache or tripping over each other's half-written files.
 *
 * Frames are composition frames (a scene's own composition counts from 0).
 * Output: out/stills/<composition>/f0120.jpg … and sheet.jpg.
 *
 * --clip <file.mp4> [--scale 0.5] [--crf 23] renders the whole composition as a clip from the same
 * bundle instead of stills, to judge motion and sound (--scale 1 --crf 16 for a master).
 *
 * The bundle (about 200 MB, a copy of public/) is deleted when the run ends. Left behind, they
 * filled the temp folder: 341 of them, 36 GB, by 2026-10-12.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';

const argv = process.argv.slice(2);
const ei = argv.indexOf('--entry');
const entryArg = ei >= 0 ? argv.splice(ei, 2)[1] : null;
const ci = argv.indexOf('--clip');
const clipArg = ci >= 0 ? argv.splice(ci, 2)[1] : null;
const si = argv.indexOf('--scale');
const scale = si >= 0 ? Number(argv.splice(si, 2)[1]) : 0.5;
const ki = argv.indexOf('--crf');
const crf = ki >= 0 ? Number(argv.splice(ki, 2)[1]) : 23;
const [id, ...rest] = argv;
const frames = rest.map(Number).filter(Number.isFinite);
if (!id || (frames.length === 0 && !clipArg)) {
  console.error('usage: npm run stills -- <compositionId> <frame> [frame …] | --clip <file.mp4> [--scale 0.5]  [--entry <file>]');
  process.exit(1);
}

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const outDir = path.join(root, 'out/stills', id);
fs.mkdirSync(outDir, { recursive: true });

const serveUrl = await bundle({
  entryPoint: entryArg ? path.resolve(root, entryArg) : path.join(root, 'src/index.ts'),
  ...(entryArg ? { enableCaching: false } : {}),
});
// Delete the bundle however the run ends (it is a temp copy of the whole public folder).
const cleanup = () => { if (path.resolve(serveUrl).startsWith(fs.realpathSync(os.tmpdir())) || path.resolve(serveUrl).startsWith(os.tmpdir())) fs.rmSync(serveUrl, { recursive: true, force: true }); };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(130));
const composition = await selectComposition({ serveUrl, id });

if (clipArg) {
  const output = path.resolve(root, clipArg);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  await renderMedia({ serveUrl, composition, codec: 'h264', crf, scale, outputLocation: output });
  console.log(`clip → ${path.relative(root, output)}`);
  process.exit(0);
}

const files = [];
for (const frame of frames) {
  const output = path.join(outDir, `f${String(frame).padStart(4, '0')}.jpg`);
  await renderStill({ serveUrl, composition, frame, output, imageFormat: 'jpeg', jpegQuality: 85 });
  files.push({ frame, output });
  console.log(`still ${frame} → ${path.relative(root, output)}`);
}

if (files.length > 1) {
  // Labelled tiles: three across at 640 wide; a vertical composition goes six
  // across at 360 wide, about the size a phone shows it, to judge type sizes.
  const tall = composition.height > composition.width;
  const tileW = tall ? 360 : 640;
  const cols = Math.min(tall ? 6 : 3, files.length);
  const rows = Math.ceil(files.length / cols);
  const inputs = files.flatMap((f) => ['-i', f.output]);
  const labelled = files
    .map((f, i) => `[${i}:v]scale=${tileW}:-1,drawtext=text='${f.frame}':x=12:y=12:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.6[t${i}]`)
    .join(';');
  const pads = Array.from({ length: rows * cols - files.length }, (_, k) => `color=white:s=${tileW}x${Math.round((tileW * composition.height) / composition.width)}:d=1[p${k}]`);
  const tiles = [...files.map((_, i) => `[t${i}]`), ...pads.map((_, k) => `[p${k}]`)].join('');
  const graph = [labelled, ...pads, `${tiles}xstack=inputs=${rows * cols}:layout=${layout(cols, rows)}:fill=white[out]`].join(';');
  const sheet = path.join(outDir, 'sheet.jpg');
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', graph, '-map', '[out]', '-frames:v', '1', sheet]);
  console.log(`sheet → ${path.relative(root, sheet)}`);
}

function layout(cols, rows) {
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c === 0 ? '0' : Array.from({ length: c }, () => 'w0').join('+');
      const y = r === 0 ? '0' : Array.from({ length: r }, () => 'h0').join('+');
      cells.push(`${x}_${y}`);
    }
  }
  return cells.join('|');
}
