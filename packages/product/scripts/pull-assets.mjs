#!/usr/bin/env node
/**
 * Pull real post media from Mysocial content memory into public/posts/.
 *
 * Read-only. Uses the same storage layout the app writes
 * (connect-api feature-content-memory/lib/durable-media.lib.js):
 *   content-memory/{profileId}/{vendor}/{postId}/{index}-{contentHash}.{ext}
 * and your own gcloud login (`gcloud auth login`), so it only works for someone
 * with read access to the bucket. Nothing is written to the bucket or the DB.
 *
 * Talks to the GCS JSON API with `gcloud auth print-access-token` instead of
 * `gcloud storage cp`, which hangs indefinitely on this machine. The manifest's
 * `derive` entries (a video's cover frame, the avatar crop) are then cut with
 * ffmpeg, so a fresh checkout reproduces every file the film reads.
 *
 *   npm run pull-assets
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'scripts/posts.manifest.json'), 'utf8'));
const outDir = path.join(root, 'public/posts');
fs.mkdirSync(outDir, { recursive: true });

const token = execFileSync('gcloud', ['auth', 'print-access-token'], { encoding: 'utf8' }).trim();
const api = `https://storage.googleapis.com/storage/v1/b/${manifest.bucket}/o`;
const get = (url) =>
  fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(120_000) });

let pulled = 0;
for (const post of manifest.posts) {
  const prefix = `content-memory/${manifest.profileId}/${post.vendor}/${post.postId}/`;
  const list = await get(`${api}?prefix=${encodeURIComponent(prefix)}`);
  if (!list.ok) throw new Error(`list ${post.key}: HTTP ${list.status}`);
  const names = ((await list.json()).items ?? []).map((o) => o.name);
  const first = names.find((n) => path.basename(n).startsWith('0-')) ?? names[0];
  if (!first) {
    console.warn(`  skip  ${post.key}: no stored media`);
    continue;
  }
  const dest = path.join(outDir, `${post.key}${path.extname(first) || '.jpg'}`);
  if (fs.existsSync(dest)) {
    console.log(`  have  ${path.basename(dest)}`);
    continue;
  }
  const res = await get(`${api}/${encodeURIComponent(first)}?alt=media`);
  if (!res.ok) throw new Error(`get ${first}: HTTP ${res.status}`);
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  pulled++;
  console.log(`  pull  ${path.basename(dest)}`);
}

for (const d of manifest.derive ?? []) {
  const dest = path.join(outDir, d.out);
  if (fs.existsSync(dest)) {
    console.log(`  have  ${d.out}`);
    continue;
  }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(outDir, d.from), ...d.ffmpeg, dest]);
  pulled++;
  console.log(`  cut   ${d.out}`);
}
console.log(`done — ${pulled} new file(s) in public/posts/`);
