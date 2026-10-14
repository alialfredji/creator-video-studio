import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseProduct, buildBeats } from '../src/product/config.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configPath = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'product.config.json');
try {
  const c = parseProduct(JSON.parse(fs.readFileSync(configPath, 'utf8')));
  for (const asset of [c.brand.logo, c.video.featureImage].filter(Boolean)) {
    if (!fs.existsSync(path.join(root, 'public', asset))) throw new Error(`Missing public/${asset}`);
  }
  const beats = buildBeats(c);
  console.log(`${c.product.name}: ${beats.length} beats, ${(beats.reduce((n, b) => n + b.frames, 0) / 30).toFixed(1)} seconds. Product config/assets valid.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
