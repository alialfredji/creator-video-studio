import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseProduct, buildBeats} from '../packages/product/src/product/config.mjs';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const modernFilms = {
  ScatteredToSystem: {width: 1920, height: 1080, frames: 900},
  SketchBuild: {width: 1080, height: 1920, frames: 900},
  BlueFieldNotes: {width: 1080, height: 1920, frames: 450},
  AvatarActions: {width: 1920, height: 1080, frames: 126},
};
const fail = message => {throw new Error(message);};
const text = (value, label, max = 160) => typeof value === 'string' && value.trim() && value.length <= max || fail(`${label}: use nonempty text (max ${max} characters).`);
export function assetPath(value) {
  return typeof value === 'string' && /^(products|takes)\/[a-z0-9_-]+\/[a-zA-Z0-9_./-]+$/.test(value) && !value.split('/').some(s => s === '.' || s === '..' || !s);
}
export function validateProject(p) {
  if (!p || p.version !== 1 || typeof p.id !== 'string' || !slugPattern.test(p.id)) fail('Use manifest version 1 and a lowercase-hyphenated id.');
  text(p.title, 'title');
  if (!['product', 'explainer', 'talking-head', 'modern-builder'].includes(p.mode)) fail('Unknown project mode.');
  if (!['vertical', 'wide', 'square'].includes(p.format)) fail('Format must be vertical, wide or square.');
  if (p.mode === 'modern-builder') {
    if (!modernFilms[p.composition]) fail('Unknown Modern Builder composition.');
    const dimensions = modernFilms[p.composition];
    if (p.format !== (dimensions.width > dimensions.height ? 'wide' : 'vertical')) fail('Modern Builder films have authored formats; choose the matching format.');
  } else {
    parseProduct(p.config);
    if (p.mode === 'explainer') {
      if (!Array.isArray(p.scenes) || p.scenes.length < 1 || p.scenes.length > 20) fail('Explainers need 1–20 scenes.');
      for (const s of p.scenes) {
        text(s.headline, 'scene headline', 80); text(s.body, 'scene body', 220);
        if (!Number.isFinite(s.seconds) || s.seconds < 2 || s.seconds > 30) fail('Scene duration must be 2–30 seconds.');
        if (s.steps !== undefined && (!Array.isArray(s.steps) || s.steps.length > 4)) fail('Use up to four steps.');
        for (const step of s.steps ?? []) text(step, 'step', 60);
      }
    }
    if (p.mode === 'talking-head') {
      if (!p.recording || !assetPath(p.recording.src) || !/\.(mp4|mov|webm)$/i.test(p.recording.src)) fail('Recording must be a local video path under takes/<slug>/ or products/<slug>/.');
      if (!Number.isFinite(p.recording.seconds) || p.recording.seconds <= 0 || p.recording.seconds > 3600) fail('Supply recording duration in seconds, up to 3600.');
      if (p.recording.objectPosition !== undefined && (!/^\d{1,3}% \d{1,3}%$/.test(p.recording.objectPosition) || p.recording.objectPosition.split(' ').some(v => parseInt(v, 10) > 100))) fail('Use objectPosition like 50% 40%, with values from 0 to 100.');
      if (!Array.isArray(p.recording.captions)) fail('captions must be an array (empty is allowed).');
      let end = 0;
      for (const caption of p.recording.captions) {
        text(caption.text, 'caption text', 100);
        if (!Number.isFinite(caption.startMs) || !Number.isFinite(caption.endMs) || caption.startMs < end || caption.endMs <= caption.startMs || caption.endMs > p.recording.seconds * 1000) fail('Captions must be ordered, non-overlapping and inside the recording.');
        end = caption.endMs;
      }
    }
  }
  return p;
}
export function metadata(p) {
  if (p.mode === 'modern-builder') return {...modernFilms[p.composition], fps: 30};
  const [width, height] = {vertical: [1080, 1920], wide: [1920, 1080], square: [1080, 1080]}[p.format];
  const frames = p.mode === 'product' ? buildBeats(p.config).reduce((n, b) => n + b.frames, 0) : p.mode === 'explainer' ? p.scenes.reduce((n, s) => n + Math.round(s.seconds * 30), 0) : Math.ceil(p.recording.seconds * 30);
  return {width, height, frames, fps: 30};
}
export function readProject(slug, base = root) {
  if (!slugPattern.test(slug ?? '')) fail('Choose a project id from npm run examples.');
  const p = validateProject(JSON.parse(fs.readFileSync(path.join(base, 'projects', slug, 'project.json'), 'utf8')));
  if (p.id !== slug) fail('Project folder and manifest id must match.');
  return p;
}
export function listProjects(base = root) {
  return fs.readdirSync(path.join(base, 'projects'), {withFileTypes: true}).filter(d => d.isDirectory() && fs.existsSync(path.join(base, 'projects', d.name, 'project.json'))).map(d => readProject(d.name, base));
}
export function runtime(p) {
  const modern = p.mode === 'modern-builder';
  return {cwd: path.join(root, 'packages', modern ? 'modern-builder' : 'product'), entry: modern ? 'src/index.ts' : 'src/studio/index.ts', composition: modern ? p.composition : 'Creator-Video'};
}
export function missingAssets(p) {
  const {cwd} = runtime(p);
  const assets = p.mode === 'modern-builder' ? (p.composition === 'SketchBuild' ? ['audio/sketch-score.wav'] : p.composition === 'BlueFieldNotes' ? ['audio/blue-score.wav'] : []) : [p.config.brand.logo, p.config.video.featureImage, p.recording?.src].filter(Boolean);
  return assets.filter(a => !fs.existsSync(path.join(cwd, 'public', a)));
}
