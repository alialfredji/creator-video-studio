#!/usr/bin/env node
// Transcribe a talking-head clip to word-level captions (Remotion `Caption[]`).
//
//   node scripts/transcribe.mjs <input.mp4|wav> [out.json] [--model medium.en]
//
// Installs whisper.cpp + the model into services/video/whisper.cpp (git-ignored)
// on first run. Output is the @remotion/captions `Caption` shape, one token per
// word, with startMs/endMs, ready for createTikTokStyleCaptions().
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { installWhisperCpp, downloadWhisperModel, transcribe, toCaptions } from '@remotion/install-whisper-cpp';

const args = process.argv.slice(2);
const mi = args.indexOf('--model');
const model = mi >= 0 ? args.splice(mi, 2)[1] : 'medium.en';
const [input, outArg] = args;
if (!input) { console.error('usage: transcribe.mjs <input> [out.json] [--model medium.en]'); process.exit(1); }
const out = outArg ?? input.replace(/\.[^.]+$/, '') + '.captions.json';

const to = path.join(process.cwd(), 'whisper.cpp');
const version = '1.5.5';
await installWhisperCpp({ to, version });
await downloadWhisperModel({ model, folder: to });

// whisper.cpp wants 16 kHz mono wav.
const wav = path.join(os.tmpdir(), `transcribe-${process.pid}.wav`);
execSync(`ffmpeg -v error -y -i "${input}" -vn -ac 1 -ar 16000 -c:a pcm_s16le "${wav}"`);

const whisperCppOutput = await transcribe({
  model, whisperPath: to, whisperCppVersion: version, inputPath: wav, tokenLevelTimestamps: true,
});
const { captions } = toCaptions({ whisperCppOutput });
fs.writeFileSync(out, JSON.stringify(captions, null, 2));
fs.unlinkSync(wav);
console.log(`${captions.length} tokens → ${out}`);
