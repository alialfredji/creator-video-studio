import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const repository = path.resolve(here, '../../../../..');
const results = [];

const difference = async (a, b) => {
  const left = await sharp(a).removeAlpha().raw().toBuffer();
  const right = await sharp(b).removeAlpha().raw().toBuffer();
  if (left.length !== right.length) throw new Error('Loop proof dimensions differ');
  let total = 0;
  let max = 0;
  let changed = 0;
  for (let i = 0; i < left.length; i++) {
    const delta = Math.abs(left[i] - right[i]);
    total += delta;
    max = Math.max(max, delta);
    if (delta) changed++;
  }
  return { meanAbsoluteChannelDifference: Number((total / left.length).toFixed(6)), maxChannelDifference: max, changedChannelFraction: Number((changed / left.length).toFixed(6)) };
};

function atoms(file) {
  const data = fs.readFileSync(file);
  const list = [];
  for (let offset = 0; offset + 8 <= data.length;) {
    let size = data.readUInt32BE(offset);
    if (size === 1) size = Number(data.readBigUInt64BE(offset + 8));
    if (!size) break;
    list.push(data.toString('ascii', offset + 4, offset + 8));
    offset += size;
  }
  return list;
}

for (const film of ['performance', 'audience']) {
  const assets = path.join(repository, 'packages/assets/marketing/home-intelligence/context', film);
  const variants = [];
  for (const layout of ['desktop', 'mobile']) {
    const id = `Home-${film[0].toUpperCase() + film.slice(1)}-${layout[0].toUpperCase() + layout.slice(1)}`;
    const video = path.join(assets, `${layout}.mp4`);
    const atomNames = atoms(video);
    if (atomNames.indexOf('moov') > atomNames.indexOf('mdat')) {
      const tmp = path.join(assets, `${layout}-faststart.tmp.mp4`);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-c', 'copy', '-an', '-movflags', '+faststart', tmp]);
      fs.renameSync(tmp, video);
    }
    const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', video], { encoding: 'utf8' }));
    const stream = probe.streams.find(s => s.codec_type === 'video');
    const audioStreams = probe.streams.filter(s => s.codec_type === 'audio').length;
    const width = layout === 'desktop' ? 1200 : 900;
    const review = path.join(here, 'review', id);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', 'select=eq(n\\,0)+eq(n\\,269)', '-vsync', '0', '-frames:v', '2', path.join(review, 'decoded-loop-%d.png')]);
    const decodedLoop = await difference(path.join(review, 'decoded-loop-1.png'), path.join(review, 'decoded-loop-2.png'));
    const sourceLoop = await difference(path.join(review, 'frame-0.png'), path.join(review, 'frame-269.png'));
    const poster = await sharp(path.join(assets, `${layout}-poster.jpg`)).metadata();
    const bytes = fs.statSync(video).size;
    const valid = stream.codec_name === 'h264' && stream.width === width && stream.height === 900 && stream.pix_fmt === 'yuv420p' && stream.r_frame_rate === '30/1' && Number(stream.nb_frames) === 270 && Number(probe.format.duration) === 9 && audioStreams === 0 && bytes < 1_000_000 && poster.width === width && poster.height === 900 && sourceLoop.maxChannelDifference === 0 && decodedLoop.meanAbsoluteChannelDifference < 1;
    if (!valid) throw new Error(`Media check failed: ${id}`);
    const item = {
      composition: id, video: `${layout}.mp4`, poster: `${layout}-poster.jpg`, bytes,
      width: stream.width, height: stream.height, codec: stream.codec_name, pixelFormat: stream.pix_fmt,
      fps: 30, frames: Number(stream.nb_frames), durationSeconds: Number(probe.format.duration), audioStreams,
      fastStart: atoms(video).indexOf('moov') < atoms(video).indexOf('mdat'), posterFrame: 150,
      sourceLoop, decodedLoop, checks: 'pass',
    };
    variants.push(item);
    results.push(item);
  }
  const source = film === 'audience' ? {
    input: 'Posts + comments',
    segments: [
      { name: 'Growth-focused creators', goal: 'Grow an engaged audience', icon: 'growth/chart' },
      { name: 'Creator business builders', goal: 'Earn more from content', icon: 'briefcase' },
      { name: 'AI-powered operators', goal: 'Create faster with AI', icon: 'automation/spark' },
    ],
  } : {
    channels: ['YouTube', 'Instagram', 'TikTok', 'LinkedIn', 'Threads'],
    topics: ['Growing to 10k', 'Pricing your services', 'AI for content'],
    focus: 'Strongest topic',
    signalCells: 'Five equal cells represent five joined sources; no quantitative axis or measured value.',
  };
  fs.writeFileSync(path.join(assets, 'manifest.json'), JSON.stringify({
    ticket: 'MS-653', authored: '2026-10-04', status: 'Local review assets; no publication',
    producer: 'Remotion code-native product UI', sourceEntry: 'services/video/src/films/home-insight-flow/index.ts',
    sourceCode: 'services/video/src/films/home-insight-flow/Film.tsx',
    data: 'services/video/src/films/home-insight-flow/data.ts',
    provenance: 'Conceptual product examples explicitly authorized by the homepage visual brief; approved MS-636 business stills.',
    visualFamily: 'services/video/src/films/home-topic-map; shared Scene/BR Sonoma/BrandGlyph',
    claimBoundary: 'No named customer, quote, demographic, segment share, views, growth result, percentage or measured performance. Growing to 10k is a topic, not an achievement.',
    source, completeHold: { fromFrame: 104, throughFrame: 238, frames: 135, seconds: 4.5 },
    loop: 'Code-rendered frames 0 and 269 are pixel-identical; decoded MP4 loop boundary also checked.',
    review: `services/video/src/films/home-insight-flow/review/Home-${film[0].toUpperCase() + film.slice(1)}-{Desktop,Mobile}`,
    variants,
  }, null, 2) + '\n');
}
fs.writeFileSync(path.join(here, 'review/media-checks.json'), JSON.stringify(results, null, 2) + '\n');
console.log(JSON.stringify(results.map(r => ({ composition: r.composition, bytes: r.bytes, duration: r.durationSeconds, audioStreams: r.audioStreams, sourceLoopMax: r.sourceLoop.maxChannelDifference, decodedLoopMean: r.decodedLoop.meanAbsoluteChannelDifference, fastStart: r.fastStart })), null, 2));
