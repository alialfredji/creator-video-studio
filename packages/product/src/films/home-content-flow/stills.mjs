import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
const dir = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(dir, '../../../../..');
const [id, ...rest] = process.argv.slice(2);
const frames = rest.map(Number);
if (!id || frames.length === 0) throw new Error('Composition ID and frames required');
const kind = id.includes('Repurpose') ? 'repurpose' : 'content';
const layout = id.endsWith('Mobile') ? 'mobile' : 'desktop';
const out = path.join(project, 'packages/assets/marketing/home-intelligence/context', kind);
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(dir, 'index.ts') });
const composition = await selectComposition({ serveUrl, id });
for (const frame of frames) {
  const output = path.join(out, `${layout}-frame-${frame}.jpg`);
  await renderStill({ serveUrl, composition, frame, output, imageFormat: 'jpeg', jpegQuality: 90 });
  console.log(`${id} frame ${frame}: ${output}`);
}
