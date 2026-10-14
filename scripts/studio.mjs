import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createInterface} from 'node:readline/promises';
import {root, slugPattern, readProject, listProjects, runtime, metadata, missingAssets} from './project.mjs';

const args = process.argv.slice(2);
const command = args.shift() ?? 'browse';
const value = flag => {const i = args.indexOf(flag); return i < 0 ? undefined : args[i + 1];};
const run = (bin, argv, options = {}) => {
  const result = spawnSync(bin, argv, {stdio: 'inherit', ...options});
  if (result.error) throw new Error(`${bin}: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`${path.basename(bin)} failed (${result.status ?? result.signal}).`);
};
function catalog() {
  const projects = listProjects();
  console.log('\nCreator Video Studio — choose a starting point\n');
  projects.forEach((p, i) => console.log(`${i + 1}. ${p.id} — ${p.title} [${p.mode}, ${p.format}]${missingAssets(p).length ? ' · needs assets/setup' : ''}`));
  console.log('\nOpen: npm run studio -- <id>\nCopy: npm run create -- my-video --from <id>\nGuide: docs/GETTING_STARTED.md\n');
  return projects;
}
function propsFile(p) {
  const target = path.join(root, '.cache', p.id + '.props.json');
  fs.mkdirSync(path.dirname(target), {recursive: true});
  fs.writeFileSync(target, JSON.stringify({project: p}, null, 2));
  return target;
}
function launch(p, action) {
  const absent = missingAssets(p);
  if (absent.length) throw new Error(`Missing assets: ${absent.join(', ')}. ${p.mode === 'modern-builder' ? 'Run npm run setup:modern-builder.' : 'See docs/RECORDINGS.md and the project BRIEF.md.'}`);
  const r = runtime(p);
  const output = path.join(root, 'out', p.id);
  fs.mkdirSync(output, {recursive: true});
  const remotion = path.join(root, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
  const props = p.mode === 'modern-builder' ? [] : [`--props=${propsFile(p)}`];
  const common = ['--concurrency=2'];
  if (action === 'studio') {
    console.log('Edit projects/' + p.id + '/project.json, then restart this command to reload its settings.');
    run(process.execPath, [remotion, 'studio', r.entry, ...props], {cwd: r.cwd});
  } else if (action === 'still') {
    const frame = Number(value('--frame') ?? 30);
    if (!Number.isInteger(frame) || frame < 0 || frame >= metadata(p).frames) throw new Error('Frame must be inside the project timeline.');
    run(process.execPath, [remotion, 'still', r.entry, r.composition, path.join(output, `frame-${frame}.png`), `--frame=${frame}`, ...props], {cwd: r.cwd});
  } else {
    const preview = action === 'preview';
    run(process.execPath, [remotion, 'render', r.entry, r.composition, path.join(output, preview ? 'preview.mp4' : 'final.mp4'), '--codec=h264', '--pixel-format=yuv420p', '--overwrite', ...(preview ? ['--scale=0.5', '--crf=26'] : ['--crf=18']), ...common, ...props], {cwd: r.cwd});
  }
}
function verify(p) {
  const preview = args.includes('--preview');
  const file = path.join(root, 'out', p.id, preview ? 'preview.mp4' : 'final.mp4');
  const probe = spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], {encoding: 'utf8'});
  if (probe.error || probe.status !== 0) throw new Error(`Could not inspect ${file}. Render it first and install FFmpeg.`);
  const data = JSON.parse(probe.stdout), video = data.streams.find(s => s.codec_type === 'video');
  const m = metadata(p), scale = preview ? 0.5 : 1;
  const checks = {dimensions: video?.width === m.width * scale && video?.height === m.height * scale, codec: video?.codec_name === 'h264', duration: Math.abs(Number(data.format.duration) - m.frames / m.fps) < 0.15, frames: Number(video?.nb_frames) === m.frames, fps: video?.avg_frame_rate === '30/1', audio: p.mode === 'talking-head' || (p.mode === 'modern-builder' && p.composition !== 'AvatarActions') ? data.streams.some(s => s.codec_type === 'audio') : true};
  run('ffmpeg', ['-v', 'error', '-xerror', '-i', file, '-f', 'null', '-']);
  const report = {file, checkedAt: new Date().toISOString(), checks, decode: true, note: 'Media checks do not replace visual or listening review.'};
  fs.writeFileSync(path.join(path.dirname(file), preview ? 'preview-checks.json' : 'final-checks.json'), JSON.stringify(report, null, 2));
  if (Object.values(checks).some(v => !v)) throw new Error('Media check failed: ' + JSON.stringify(checks));
  console.log('Passed dimensions, codec, duration, frames, frame rate, expected audio and full decoding.');
}
try {
  if (Number(process.versions.node.split('.')[0]) < 24) throw new Error('Use Node 24 or newer. With nvm: nvm install && nvm use.');
  if (command === 'list') catalog();
  else if (command === 'doctor') {
    const checks = {node: process.version, dependencies: fs.existsSync(path.join(root, 'node_modules', '@remotion', 'cli', 'remotion-cli.js'))};
    for (const bin of ['ffmpeg', 'ffprobe']) checks[bin] = spawnSync(bin, ['-version'], {stdio: 'ignore'}).status === 0;
    console.log(checks);
    for (const p of listProjects()) console.log(p.id + ': ' + (missingAssets(p).length ? 'needs ' + missingAssets(p).join(', ') : 'assets ready'));
    if (!checks.dependencies || !checks.ffmpeg || !checks.ffprobe) process.exitCode = 1;
  } else if (command === 'create') {
    const slug = args[0], source = value('--from') ?? 'software-launch';
    if (!slugPattern.test(slug ?? '')) throw new Error('Use a new lowercase project id, e.g. my-first-video.');
    const p = readProject(source), folder = path.join(root, 'projects', slug);
    if (fs.existsSync(folder)) throw new Error('Project already exists; choose another id.');
    p.id = slug; p.title = slug.split('-').join(' '); p.example = false;
    // mkdir without recursive intentionally refuses races/overwrites.
    fs.mkdirSync(folder);
    fs.writeFileSync(path.join(folder, 'project.json'), JSON.stringify(p, null, 2) + '\n');
    fs.writeFileSync(path.join(folder, 'BRIEF.md'), `# ${p.title}\n\nCopied from ${source}. Replace demonstration copy before publication.\n\n- Audience:\n- One outcome:\n- Call to action:\n- Real facts and sources:\n- Supplied assets and permissions:\n- Voice/audio:\n- Review notes:\n\n${p.mode === 'modern-builder' ? 'This project selects a shared authored composition. Duplicate its source composition before making project-specific scene edits; changing the shared composition changes other projects selecting it.' : 'Settings are isolated in project.json. Referenced media files remain shared until copied.'}\n`);
    console.log(`Created projects/${slug}. Open with npm run studio -- ${slug}`);
  } else if (command === 'browse') {
    const projects = catalog();
    if (process.stdin.isTTY) {
      const rl = createInterface({input: process.stdin, output: process.stdout});
      const answer = await rl.question('Number to open (Enter to exit): '); rl.close();
      if (answer.trim()) {const p = projects[Number(answer) - 1]; if (!p) throw new Error('Choose a number from the list.'); launch(p, 'studio');}
    }
  } else if (['studio', 'still', 'preview', 'render', 'verify'].includes(command)) {
    const p = readProject(args[0]);
    if (command === 'verify') verify(p); else launch(p, command);
  } else throw new Error('Unknown command. Run npm start for the catalog.');
} catch (error) {console.error('\n' + error.message); process.exitCode = 1;}
