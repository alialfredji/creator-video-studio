#!/usr/bin/env node
/**
 * A voice-over for an answer film (src/films/answer) through ElevenLabs.
 *
 *   node scripts/tts.mjs <spec-id> [--voice Lara] [--model eleven_multilingual_v2] [--out takes/<spec-id>-vo.mp3] [--print]
 *
 * Reads the spec's beats (`say`, falling back to the on-screen `words`), joins them with short
 * pauses, resolves the voice by name (GET /v1/voices) and writes the read as an mp3
 * (POST /v1/text-to-speech/{voice_id}). Then:
 *
 *   npm run take -- takes/<spec-id>-vo.mp3 <spec-id>     # ingest: word times the film can align its beats to
 *
 * The key is only ever read from the environment (ELEVENLABS_API_KEY); without it the script
 * prints the lines and what to set, makes no network call and exits 0. The films render without
 * a voice, so nothing depends on this step. Specs are found by id among src/films/answer/*.ts
 * (data files with type-only imports, loaded with Node's own type stripping; Node 22.6+); spec.ts
 * and specs.ts are the type and the list, not specs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const flag = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 ? (args.splice(i, 2)[1] ?? dflt) : dflt;
};
const printOnly = args.includes('--print');
if (printOnly) args.splice(args.indexOf('--print'), 1);
const voiceName = flag('--voice', 'Lara');
const model = flag('--model', 'eleven_multilingual_v2');
const outArg = flag('--out', null);
const [specId] = args;
if (!specId) {
  console.error('usage: node scripts/tts.mjs <spec-id> [--voice Lara] [--model eleven_multilingual_v2] [--out takes/<spec-id>-vo.mp3] [--print]');
  process.exit(1);
}

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const answerDir = path.join(root, 'src/films/answer');

/** The spec with this id, from any data file in src/films/answer (not the components or spec.ts). */
const findSpec = async (id) => {
  const files = fs.readdirSync(answerDir).filter((f) => f.endsWith('.ts') && f !== 'spec.ts' && f !== 'specs.ts');
  for (const f of files) {
    let mod;
    try {
      mod = await import(pathToFileURL(path.join(answerDir, f)).href);
    } catch (e) {
      console.error(`skipping ${f}: ${e.message.split('\n')[0]}`);
      continue;
    }
    for (const v of Object.values(mod)) {
      if (v && typeof v === 'object' && v.id === id && Array.isArray(v.beats)) return { spec: v, file: f };
    }
  }
  return null;
};

/** What the voice says on a beat (the same fallback as spec.ts sayLine, kept here so this script has no TS runtime imports). */
const sayLine = (b, spec) => {
  if (b.say) return b.say;
  const page = spec.page.replace(/^https?:\/\//, '').replace(/\/$/, '');
  switch (b.kind) {
    case 'number':
      return `${b.value} ${b.unit ?? ''}, ${b.label ?? b.words}`.replace(/\s+,/g, ',').trim();
    case 'steps':
      return [b.title ?? b.words, ...b.steps].map((s) => s.replace(/[.:]$/, '')).join('. ') + '.';
    case 'bars':
      return [b.title ?? b.words, ...b.bars.map((bar) => `${bar.label}: ${bar.text ?? bar.value}`)].join('. ') + '.';
    case 'close': {
      const cta = b.cta === 'the page' ? '' : b.cta === 'free' ? 'Free.' : b.cta;
      return `${b.line ?? b.words} ${cta} ${page}.`.replace(/\s+/g, ' ').trim();
    }
    default:
      return b.words;
  }
};

const found = await findSpec(specId);
if (!found) {
  console.error(`no spec with id "${specId}" in ${path.relative(root, answerDir)}/*.ts`);
  process.exit(1);
}
const { spec, file } = found;
const lines = spec.beats.map((b) => sayLine(b, spec));
// A short pause between beats; ElevenLabs reads <break time="…s" /> as silence (up to 3 s).
const text = lines.join(' <break time="0.5s" /> ');
const out = path.resolve(root, outArg ?? path.join('takes', `${spec.id}-vo.mp3`));

console.log(`${spec.id} (${file}): ${lines.length} lines, ${lines.join(' ').length} characters, voice "${voiceName}", model ${model}`);
lines.forEach((l, i) => console.log(`  ${String(i + 1).padStart(2, '0')}  ${l}`));

const key = process.env.ELEVENLABS_API_KEY;
if (printOnly || !key) {
  if (!key) {
    console.log('\nNo ELEVENLABS_API_KEY in the environment, so no voice was made and nothing was sent.');
    console.log('Set it for this shell only (never in a file):  export ELEVENLABS_API_KEY=<your key from elevenlabs.io/app/settings/api-keys>');
    console.log(`Then:  node scripts/tts.mjs ${spec.id} --voice ${voiceName}`);
  }
  process.exit(0);
}

const headers = { 'xi-api-key': key };
const voicesRes = await fetch('https://api.elevenlabs.io/v1/voices', { headers });
if (!voicesRes.ok) {
  console.error(`GET /v1/voices failed: ${voicesRes.status} ${await voicesRes.text()}`);
  process.exit(2);
}
const { voices = [] } = await voicesRes.json();
const voice = voices.find((v) => v.name?.toLowerCase() === voiceName.toLowerCase());
if (!voice) {
  console.error(`no voice named "${voiceName}". Voices on this account: ${voices.map((v) => v.name).join(', ') || '(none)'}`);
  process.exit(2);
}

const ttsRes = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice.voice_id}?output_format=mp3_44100_128`, {
  method: 'POST',
  headers: { ...headers, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
  body: JSON.stringify({ text, model_id: model, voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.2, use_speaker_boost: true } }),
});
if (!ttsRes.ok) {
  console.error(`POST /v1/text-to-speech failed: ${ttsRes.status} ${await ttsRes.text()}`);
  process.exit(2);
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.from(await ttsRes.arrayBuffer()));
const kb = Math.round(fs.statSync(out).size / 1024);
console.log(`\nvoice → ${path.relative(root, out)} (${kb} KB, "${voice.name}")`);
console.log(`next:  npm run take -- ${path.relative(root, out)} ${spec.id}`);
