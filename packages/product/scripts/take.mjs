#!/usr/bin/env node
/**
 * Ingest a talking-head recording (ADR-005, stage 1 + 2).
 *
 *   npm run take -- <recording.mov|mp4> <slug> [--model medium.en] [--no-transcribe] [--enhance]
 *   npm run take -- <voice-over.mp3|wav> <slug>      a voice-over (no picture) for a faceless film
 *
 * Writes
 *   public/takes/<slug>/source.mp4       h264 30 fps, loudness-normalised AAC 48 kHz (git-ignored)
 *   takes/<slug>/sheet.jpg               a frame every 2 s, for looking at the take
 *   src/films/talk/<slug>/take.json      the manifest the film reads: size, duration, faces
 *                                        sampled twice a second, silences, loudness, captions
 *
 * --enhance [--atten 12] runs the speech through DeepFilterNet 3 (open source, on-device; scripts/setup-enhance.sh
 * makes the virtualenv once) and a light finishing chain, and writes source-enhanced.mp4 next to
 * source.mp4 with the same picture. On the first take it cut the ambient in quiet stretches by
 * 6–12 dB per band. The film picks which source to play.
 *
 * A file with no video stream is a voice-over (the media-kit film, 2026-10-11: an ElevenLabs read
 * over the kit scenes). It is normalised the same way into public/takes/<slug>/voice.wav (PCM, so
 * no encoder delay moves the words off their times), transcribed, and written with no faces; the
 * film's beats then re-time to its words. No sheet, no faces, no enhancement.
 *
 * The face boxes come from scripts/facebox.swift (Apple Vision, on-device). The film
 * derives the presenter window's crop from them, so the head sits at a fixed point.
 * A take with no detectable face in most samples fails loudly.
 */
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { execFileSync, execSync } from 'node:child_process';
import { installWhisperCpp, downloadWhisperModel, transcribe, toCaptions } from '@remotion/install-whisper-cpp';

const args = process.argv.slice(2);
const flag = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? (args.splice(i, 2)[1] ?? dflt) : dflt; };
const model = flag('--model', 'medium.en');
const noTranscribe = args.includes('--no-transcribe'); if (noTranscribe) args.splice(args.indexOf('--no-transcribe'), 1);
const enhance = args.includes('--enhance'); if (enhance) args.splice(args.indexOf('--enhance'), 1);
// How much ambient DeepFilterNet may remove, in dB. Cut 3 used its default (everything) and Mustafa heard
// his voice go flat: "it removed way too much of the background". 12 keeps the room under the voice.
const atten = Number(flag('--atten', '12'));
const [input, slug] = args;
if (!input || !slug) { console.error('usage: take.mjs <recording> <slug> [--model medium.en] [--no-transcribe]'); process.exit(1); }

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pub = path.join(root, 'public/takes', slug);
const work = path.join(root, 'takes', slug);
const film = path.join(root, 'src/films/talk', slug);
for (const d of [pub, work, film, path.join(root, 'out')]) fs.mkdirSync(d, { recursive: true });
const sh = (cmd) => execSync(cmd, { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
const probe = (f) => JSON.parse(sh(`ffprobe -v error -show_entries format=duration:stream=codec_type,width,height,r_frame_rate -of json "${f}"`));

// 1. Loudness of the original, then normalise to -16 LUFS (speech is the loudest layer; SFX sit under it).
const loud = JSON.parse(sh(`ffmpeg -v info -i "${input}" -map 0:a -af loudnorm=print_format=json -f null /dev/null 2>&1`).match(/\{[\s\S]*\}/)[0]);
const voice = !probe(input).streams.some((s) => s.codec_type === 'video');
const norm = `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${loud.input_i}:measured_TP=${loud.input_tp}:measured_LRA=${loud.input_lra}:measured_thresh=${loud.input_thresh}:linear=true`;
const source = path.join(pub, voice ? 'voice.wav' : 'source.mp4');
console.log(`normalising ${voice ? 'voice-over ' : ''}→ ${path.relative(root, source)} (input ${loud.input_i} LUFS)`);
if (voice) sh(`ffmpeg -v error -y -i "${input}" -af "${norm}" -ac 1 -ar 48000 -c:a pcm_s16le "${source}"`);
else sh(`ffmpeg -v error -y -i "${input}" -r 30 -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -af "${norm}" -ar 48000 -c:a aac -b:a 192k -movflags +faststart "${source}"`);
const meta = probe(source);
// A voice-over has no picture: it plays under a faceless film on the 1080×1920 canvas.
const v = meta.streams.find((s) => s.codec_type === 'video') ?? { width: 1080, height: 1920 };
const durationMs = Math.round(parseFloat(meta.format.duration) * 1000);

// 1b. Optional speech enhancement: DeepFilterNet 3, then de-ess, gentle compression, presence, loudness.
if (enhance && !voice) {
  const py = process.env.DFN_PYTHON ?? path.join(root, '.venv-dfn/bin/python');
  if (!fs.existsSync(py)) { console.error(`DeepFilterNet venv missing at ${py}; run scripts/setup-enhance.sh`); process.exit(3); }
  const dfnDir = path.join(work, 'dfn');
  const wav = path.join(work, 'speech.wav');
  sh(`ffmpeg -v error -y -i "${source}" -vn -ac 1 -ar 48000 -c:a pcm_s16le "${wav}"`);
  execFileSync(py, ['-m', 'df.enhance', '--atten-lim', String(atten), '-o', dfnDir, wav], { stdio: 'inherit' });
  const clean = path.join(dfnDir, 'speech_DeepFilterNet3.wav');
  const finished = path.join(work, 'speech-enhanced.wav');
  sh(`ffmpeg -v error -y -i "${clean}" -af "highpass=f=60,deesser=i=0.2,equalizer=f=3000:t=q:w=1.2:g=1,loudnorm=I=-16:TP=-1.5:LRA=11" -ar 48000 "${finished}"`);
  sh(`ffmpeg -v error -y -i "${source}" -i "${finished}" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart "${path.join(pub, 'source-enhanced.mp4')}"`);
  console.log(`enhanced → ${path.relative(root, path.join(pub, 'source-enhanced.mp4'))}`);
}

// 2. Contact sheet.
if (!voice) sh(`ffmpeg -v error -y -i "${source}" -vf "fps=1/2,scale=240:-1,tile=8x4" -frames:v 1 -update 1 "${path.join(work, 'sheet.jpg')}"`);

// 3. Silences, with the adaptive threshold from loudnorm.
const sil = sh(`ffmpeg -v info -i "${source}" -map 0:a -af "silencedetect=noise=${Math.round(parseFloat(loud.input_thresh) - 8)}dB:d=0.35" -f null /dev/null 2>&1`);
const silences = [];
for (const m of sil.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)) silences.push({ fromMs: Math.round(+m[1] * 1000), toMs: Math.round(+m[2] * 1000) });

// 4. Faces, twice a second (a voice-over has none).
const faces = voice ? [] : findFaces();
function findFaces() {
  const faceTool = path.join(root, 'out/facebox');
  if (!fs.existsSync(faceTool)) sh(`xcrun swiftc -O "${path.join(root, 'scripts/facebox.swift')}" -o "${faceTool}"`);
  const frames = path.join(os.tmpdir(), `take-${slug}-${process.pid}`);
  fs.mkdirSync(frames, { recursive: true });
  sh(`ffmpeg -v error -y -i "${source}" -vf "fps=2,scale=540:-1" "${frames}/f%04d.png"`);
  const files = fs.readdirSync(frames).filter((f) => f.endsWith('.png')).sort().map((f) => path.join(frames, f));
  const lines = execFileSync(faceTool, files).toString().trim().split('\n').map((l) => JSON.parse(l));
  const scale = v.width / 540;
  const faces = lines.map((l, i) => ({ ms: i * 500, face: l.face ? { x: Math.round(l.face.x * scale), y: Math.round(l.face.y * scale), w: Math.round(l.face.w * scale), h: Math.round(l.face.h * scale) } : null }));
  fs.rmSync(frames, { recursive: true, force: true });
  const found = faces.filter((f) => f.face).length;
  if (found < faces.length * 0.6) {
    console.error(`face found in only ${found} of ${faces.length} samples; missing at: ${faces.filter((f) => !f.face).map((f) => `${f.ms} ms`).join(', ')}`);
    process.exit(2);
  }
  console.log(`faces: ${found}/${faces.length} samples`);
  return faces;
}

// 5. Transcript, word-level, in the @remotion/captions shape.
let captions = [];
if (!noTranscribe) {
  const to = path.join(root, 'whisper.cpp');
  const version = '1.5.5';
  await installWhisperCpp({ to, version });
  await downloadWhisperModel({ model, folder: to });
  const wav = path.join(os.tmpdir(), `take-${slug}-${process.pid}.wav`);
  sh(`ffmpeg -v error -y -i "${source}" -vn -ac 1 -ar 16000 -c:a pcm_s16le "${wav}"`);
  const whisperCppOutput = await transcribe({ model, whisperPath: to, whisperCppVersion: version, inputPath: wav, tokenLevelTimestamps: true });
  captions = snapToOnsets(mergeWords(toCaptions({ whisperCppOutput }).captions), wav);
  fs.unlinkSync(wav);
  console.log(`captions: ${captions.length} tokens`);
}

/**
 * whisper.cpp tokens are subwords (" My" + "Social") and punctuation ("." as its own token).
 * The film wants one token per spoken word, punctuation attached, brand names spelled the
 * house way. A token that starts with a space starts a word; anything else joins the word before.
 */
// A function declaration, so step 5 above can call it (a const here was used before it was initialised).
export function mergeWords(tokens) {
  const words = [];
  for (const t of tokens) {
    const startsWord = t.text.startsWith(' ') || words.length === 0;
    if (startsWord) words.push({ text: t.text.trim(), startMs: t.startMs, endMs: t.endMs, timestampMs: t.timestampMs, confidence: t.confidence });
    else { const w = words[words.length - 1]; w.text += t.text; w.endMs = Math.max(w.endMs, t.endMs); w.confidence = Math.min(w.confidence ?? 1, t.confidence ?? 1); }
  }
  return words.filter((w) => w.text);
}

/**
 * whisper.cpp's word times drift by up to about 0.2 s: on the media-kit voice-over (2026-10-11) it put
 * "And" 0.2 s and "Every" 0.1 s before they're spoken, and a second run put "It" 0.13 s early. A beat
 * cuts on its phrase's first word, so that word has to be right. A phrase spoken after a pause starts
 * where the voice comes back, which the loudness envelope shows to 10 ms: at least 100 ms below
 * -50 dBFS, then the first 10 ms above -35 dBFS (the take is normalised to -16 LUFS, so speech sits
 * around -10 to -25; the gaps of stop consonants inside a phrase are shorter). Each such onset is the
 * start of the first word whisper put after the pause began (a word can't start in silence), if that
 * word is within 0.3 s of it; nearest-word matching gave "It" 18.13 s to the "tells" after it. Every
 * other word keeps its time.
 */
export function snapToOnsets(words, wav) {
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', wav, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  const x = new Float32Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 4));
  const db = [];
  for (let i = 0; i + 160 <= x.length; i += 160) {
    let e = 0;
    for (let k = i; k < i + 160; k++) e += x[k] * x[k];
    db.push(10 * Math.log10(e / 160 + 1e-12));
  }
  const pauses = [];
  let quiet = 0;
  db.forEach((d, i) => {
    if (d < -50) quiet++;
    else if (d > -35) {
      if (quiet >= 10) pauses.push({ fromMs: (i - quiet) * 10, onsetMs: i * 10 });
      quiet = 0;
    }
  });
  const out = words.map((w) => ({ ...w }));
  for (const p of pauses) {
    const i = out.findIndex((w) => w.startMs >= p.fromMs - 100);
    if (i < 0 || Math.abs(out[i].startMs - p.onsetMs) > 300 || out[i].startMs === p.onsetMs) continue;
    console.log(`  "${out[i].text}" ${out[i].startMs} → ${p.onsetMs} ms`);
    out[i].startMs = p.onsetMs;
  }
  return out.map((w, i) => (out[i + 1] && w.endMs > out[i + 1].startMs ? { ...w, endMs: out[i + 1].startMs } : w));
}

const take = {
  slug,
  source: `takes/${slug}/${voice ? 'voice.wav' : 'source.mp4'}`,
  ...(voice ? { voice: true } : {}),
  enhanced: enhance ? `takes/${slug}/source-enhanced.mp4` : null,
  original: path.basename(input),
  ingested: new Date().toISOString().slice(0, 10),
  width: v.width,
  height: v.height,
  fps: 30,
  durationMs,
  loudness: { inputLufs: parseFloat(loud.input_i), inputTruePeak: parseFloat(loud.input_tp), targetLufs: -16 },
  silences,
  faces,
  captions,
};
fs.writeFileSync(path.join(film, 'take.json'), JSON.stringify(take, null, 2));
console.log(`→ ${path.relative(root, path.join(film, 'take.json'))}  (${(durationMs / 1000).toFixed(1)} s, ${v.width}×${v.height}, ${silences.length} silences)`);
