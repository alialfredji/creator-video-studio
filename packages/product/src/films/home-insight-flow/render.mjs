import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const repository = path.resolve(here, '../../../../..');
const mode = process.argv[2] ?? 'stills';
const filter = process.argv[3];
const frames = [0, 40, 80, 150, 245, 269];
const specs = [
  ['Home-Performance-Desktop', 'performance', 'desktop'],
  ['Home-Performance-Mobile', 'performance', 'mobile'],
  ['Home-Audience-Desktop', 'audience', 'desktop'],
  ['Home-Audience-Mobile', 'audience', 'mobile'],
].filter(([id]) => !filter || id.includes(filter));
const serveUrl = await bundle({ entryPoint: path.join(here, 'index.ts') });

for (const [id, film, layout] of specs) {
  const composition = await selectComposition({ serveUrl, id });
  const assets = path.join(repository, 'packages/assets/marketing/home-intelligence/context', film);
  const review = path.join(here, 'review', id);
  fs.mkdirSync(assets, { recursive: true });
  fs.mkdirSync(review, { recursive: true });
  if (mode === 'stills') {
    const tiles = [];
    const tileWidth = layout === 'mobile' ? 390 : 600;
    const tileHeight = Math.round(tileWidth * composition.height / composition.width);
    for (let index = 0; index < frames.length; index++) {
      const frame = frames[index];
      const output = path.join(review, `frame-${frame}.png`);
      await renderStill({ serveUrl, composition, frame, output, imageFormat: 'png' });
      const tile = await sharp(output).resize(tileWidth).png().toBuffer();
      tiles.push({ input: tile, left: (index % 3) * tileWidth, top: Math.floor(index / 3) * tileHeight });
    }
    await sharp({ create: { width: tileWidth * 3, height: tileHeight * 2, channels: 3, background: '#fff' } }).composite(tiles).jpeg({ quality: 92 }).toFile(path.join(review, 'sheet.jpg'));
    await sharp(path.join(review, 'frame-150.png')).resize(390).jpeg({ quality: 94 }).toFile(path.join(review, '390px.jpg'));
    console.log(`${id}: 6 frames, contact sheet and 390px proof`);
  } else if (mode === 'videos') {
    const outputLocation = path.join(assets, `${layout}.mp4`);
    await renderMedia({ serveUrl, composition, outputLocation, codec: 'h264', crf: 26, pixelFormat: 'yuv420p', concurrency: 2, muted: true, imageFormat: 'png', x264Preset: 'slow' });
    await renderStill({ serveUrl, composition, frame: 150, output: path.join(assets, `${layout}-poster.jpg`), imageFormat: 'jpeg', jpegQuality: 92 });
    console.log(`${id}: ${fs.statSync(outputLocation).size} bytes`);
  } else throw new Error(`Unknown mode: ${mode}`);
}
