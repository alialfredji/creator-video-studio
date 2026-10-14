// Integration fixture only: synthetic picture and tone, never a real presenter.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {root, readProject} from './project.mjs';
const slug = 'recording-smoke-' + process.pid;
const projectDir = path.join(root, 'projects', slug);
const mediaDir = path.join(root, 'packages/product/public/takes', slug);
function run(bin, args) {
  const r = spawnSync(bin, args, {cwd: root, stdio: 'inherit'});
  if (r.error || r.status !== 0) throw new Error(`${bin} failed: ${r.error?.message ?? r.status}`);
}
try {
  fs.mkdirSync(projectDir); fs.mkdirSync(mediaDir, {recursive: true});
  run('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=360x640:rate=30', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', path.join(mediaDir, 'source.mp4')]);
  const p = readProject('recording-starter'); p.id = slug; p.title = 'Synthetic recording integration test';
  p.config.product.name = 'SYNTHETIC TEST';
  p.recording = {src: `takes/${slug}/source.mp4`, seconds: 2, objectPosition: '50% 50%', captions: [{text: 'Synthetic picture and tone', startMs: 0, endMs: 1000}, {text: 'Not a real recording', startMs: 1000, endMs: 2000}]};
  fs.writeFileSync(path.join(projectDir, 'project.json'), JSON.stringify(p));
  run(process.execPath, ['scripts/studio.mjs', 'preview', slug]);
  run(process.execPath, ['scripts/studio.mjs', 'verify', slug, '--preview']);
  console.log(`Synthetic recording test passed. Evidence: out/${slug}/`);
} finally {
  fs.rmSync(projectDir, {recursive: true, force: true});
  fs.rmSync(mediaDir, {recursive: true, force: true});
  fs.rmSync(path.join(root, '.cache', slug + '.props.json'), {force: true});
}
