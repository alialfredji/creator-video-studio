import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const digest = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
for (const kind of ['content', 'repurpose']) {
  const folder = path.join(project, 'packages/assets/marketing/home-intelligence/context', kind);
  const files = ['desktop', 'mobile'].map((layout) => {
    const file = path.join(folder, `${layout}.mp4`);
    const buffer = fs.readFileSync(file);
    const metadata = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]));
    const boxes = [];
    for (let offset = 0; offset + 8 <= buffer.length;) {
      const size = buffer.readUInt32BE(offset);
      if (size < 8) throw new Error('Unexpected MP4 atom');
      boxes.push({ type: buffer.toString('ascii', offset + 4, offset + 8), offset, size });
      offset += size;
    }
    const first = fs.readFileSync(path.join(folder, `${layout}-frame-0.jpg`));
    const last = fs.readFileSync(path.join(folder, `${layout}-frame-269.jpg`));
    const video = metadata.streams.find((s) => s.codec_type === 'video');
    const faststart = boxes.find((b) => b.type === 'moov').offset < boxes.find((b) => b.type === 'mdat').offset;
    const loopBoundaryEqual = first.equals(last);
    if (metadata.streams.length !== 1 || !video || video.codec_name !== 'h264' || video.width !== (layout === 'desktop' ? 1200 : 900) || video.height !== 900 || metadata.format.duration !== '9.000000' || video.avg_frame_rate !== '30/1' || !faststart || !loopBoundaryEqual || buffer.length >= 1_000_000) {
      throw new Error(`Homepage asset verification failed: ${kind}/${layout}`);
    }
    return {
      file: `${layout}.mp4`, bytes: buffer.length, sha256: digest(buffer),
      width: video.width, height: video.height, fps: video.avg_frame_rate,
      duration: metadata.format.duration, codec: video.codec_name, pixelFormat: video.pix_fmt,
      audio: false, faststart, loopBoundaryEqual, poster: `${layout}-poster.jpg`,
    };
  });
  fs.writeFileSync(path.join(folder, 'probe.json'), `${JSON.stringify(files, null, 2)}\n`);
  const manifest = {
    ticket: 'MS-652', created: '2026-10-04', kind,
    tool: 'Remotion 4.0.527', source: 'User-authorized conceptual business content, recorded in data.ts',
    sourceBoundary: 'Examples are topic context and an explicitly editable draft, not captured quotations or customer results. No people, fabricated metrics, earnings or achieved follower claims.',
    productGrounding: 'docs/design/problem-intelligence-grounding/README.md',
    storyline: kind === 'content'
      ? 'Five platform intake packets converge into one context artifact; captions, transcripts and visual-context fields resolve with a scan, then hold and reset.'
      : 'A YouTube source topic hands off to a streamed editable LinkedIn post draft, the In your voice state settles, then the editor returns to its opening state.',
    capabilityBoundary: kind === 'content'
      ? 'Combined cross-channel context. YouTube transcripts use available captions/subtitles and visual understanding is thumbnail-only; no full YouTube-footage analysis is shown.'
      : 'Editable post text from source evidence in the user’s voice; no rendered video is produced or claimed.',
    fps: 30, frames: 270, durationSeconds: 9, audio: false, posterFrame: 150,
    exports: kind === 'content' ? 'HomeContent' : 'HomeRepurpose',
    code: 'services/video/src/films/home-content-flow/Film.tsx',
    entry: 'services/video/src/films/home-content-flow/index.ts',
    handoff: 'services/video/src/films/home-content-flow/HANDOFF.md',
    outputs: files,
  };
  fs.writeFileSync(path.join(folder, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(JSON.stringify({ kind, files }, null, 2));
}
