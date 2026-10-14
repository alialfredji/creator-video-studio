#!/usr/bin/env node
/**
 * The A-roll cut of a talking-head take: silences out, one take per line (MS-793 AC3).
 *
 *   node scripts/aroll.mjs <slug> --print        the take as utterances with exact times and words, to write aroll.json from
 *   node scripts/aroll.mjs <slug> --review       every take, silences cut, each labelled "3B" → out/<slug>-takes.mp4
 *   node scripts/aroll.mjs <slug>                the picked take of each line → public/takes/<slug>/aroll.mp4
 *
 * Mustafa records several takes of each sentence and picks the keeper himself (2026-10-12: "I wanna be
 * able to decide on which take to keep … I made multiple takes for the same sentence"). The takes live in
 * src/films/talk/<slug>/aroll.json, written by hand from --print:
 *
 *   { "lines": [ { "text": "…", "pick": 1, "takes": [ { "fromMs": 0, "toMs": 4200, "note": "false start" }, … ] } ] }
 *
 * `pick` is the 0-based take kept in the cut (null drops the line); a line's optional `pause` (ms) sets the
 * pause before it, and a take's optional `skip: [[fromMs, toMs]]` cuts a false start out of it. Silence is found
 * on the loudness envelope (10 ms frames): a quiet run longer than --gap ms is a join, and every join is cut to
 * the pause it wants (--pause ms before a new sentence, --flow ms where a line carries the sentence on), built
 * from silence with his eyes on the lens when takes/<slug>/gaze.jsonl exists; --pre and --post are the air
 * before the first word and after the last. Every cut lands on a frame boundary, and audio is cut in 1600-sample frames
 * (one video frame at 48 kHz) with the same select as the picture, so sound and picture can't drift
 * however many cuts there are. The final cut takes the picture from the original recording (full
 * resolution) and the sound from the ingested source (loudness-normalised).
 */
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : dflt; };
const has = (name) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const gapMs = Number(opt('--gap', '260'));
const preMs = Number(opt('--pre', '90'));
const postMs = Number(opt('--post', '150'));
const SENTENCE = Number(opt('--pause', '220'));
const FLOW = Number(opt('--flow', '90'));
const thrArg = opt('--thr', null);
const original = opt('--original', null);
const print = has('--print');
const review = has('--review');
const [slug] = args;
if (!slug) { console.error('usage: aroll.mjs <slug> [--print | --review] [--gap 260] [--pre 90] [--post 150] [--pause 220] [--flow 90] [--thr dB] [--original file]'); process.exit(1); }

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const film = path.join(root, 'src/films/talk', slug);
const take = JSON.parse(fs.readFileSync(path.join(film, 'take.json'), 'utf8'));
const source = path.join(root, 'public', take.source);
const FPS = 30;
const fmt = (ms) => `${Math.floor(ms / 60000)}:${((ms % 60000) / 1000).toFixed(1).padStart(4, '0')}`;

// Loudness envelope of the ingested source, 10 ms frames in dBFS.
const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', source, '-vn', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
const x = new Float32Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 4));
const db = [];
for (let i = 0; i + 160 <= x.length; i += 160) {
  let e = 0;
  for (let k = i; k < i + 160; k++) e += x[k] * x[k];
  db.push(10 * Math.log10(e / 160 + 1e-12));
}
const sorted = [...db].sort((a, b) => a - b);
const floor = sorted[Math.floor(sorted.length * 0.1)];
const speech = sorted[Math.floor(sorted.length * 0.9)];
// Speech is anything well clear of the room: 14 dB over the floor, or 32 under typical speech, whichever is higher.
const thr = thrArg != null ? Number(thrArg) : Math.max(floor + 14, speech - 32);
console.log(`envelope: floor ${floor.toFixed(1)} dB, speech ${speech.toFixed(1)} dB, threshold ${thr.toFixed(1)} dB`);

/** A run of one to eight words said twice in a row ("here's the, here's the"), or null. */
function restart(text) {
  const w = (text ?? '').toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean);
  for (let k = 8; k >= 1; k--) for (let i = 0; i + 2 * k <= w.length; i++) {
    if (w.slice(i, i + k).join(' ') === w.slice(i + k, i + 2 * k).join(' ')) return w.slice(i, i + 2 * k).join(' ');
  }
  return null;
}

/**
 * --print: the take as utterances (speech runs on the envelope, split at quiet of 300 ms or more) with
 * exact times and the words of each, for writing aroll.json by hand. Each utterance is transcribed on its
 * own: on a take full of repeated lines whisper's whole-take transcript can't be trusted for this. On
 * oct12-a its segment times drifted by up to 3.6 s ("Open Claude," 2.7 s early) and it merged repeats
 * (two of the "try it through the link in our bio" takes came out as one).
 */
if (print) {
  const utts = [];
  let u = null;
  for (let i = 0; i < db.length; i++) {
    if (db[i] <= thr) continue;
    if (u && i * 10 - u.toMs < 300) u.toMs = i * 10 + 10;
    else { u = { fromMs: i * 10, toMs: i * 10 + 10 }; utts.push(u); }
  }
  const spoken = utts.filter((s) => s.toMs - s.fromMs >= 80);
  const texts = transcribeEach(spoken);
  let prev = 0;
  spoken.forEach((s, i) => {
    console.log(`${String(s.fromMs).padStart(6)}–${String(s.toMs).padEnd(6)} ${fmt(s.fromMs)}  gap ${((s.fromMs - prev) / 1000).toFixed(2)}  ${texts[i] || '(no words)'}${restart(texts[i]) ? `   ⚠ restart: "${restart(texts[i])}"` : ''}`);
    prev = s.toMs;
  });
  process.exit(0);
}

/** whisper.cpp on each utterance alone (model loaded once), cached in takes/<slug>/utterances.json. */
function transcribeEach(utts) {
  const work = path.join(root, 'takes', slug);
  fs.mkdirSync(work, { recursive: true });
  const cacheFile = path.join(work, 'utterances.json');
  // Written like a stumbling read, so whisper keeps restarts and fillers instead of cleaning them up: with
  // "Claude, Mysocial" alone, oct12-b's "Here's the, here's the transcript" came out "Here's the transcript."
  const prompt = "Um, so, here is the, uh, here is the... I mean, here's the transcript. Like, you know, the the words.";
  const key = `${prompt}|${utts.map((s) => `${s.fromMs}-${s.toMs}`).join(',')}`;
  const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, 'utf8')) : null;
  if (cache?.key === key) return cache.texts;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `aroll-${slug}-`));
  // 300 ms of silence either side, and at least 1.2 s in all: whisper.cpp skips input under 1 s.
  const files = utts.map((s, i) => {
    const body = x.subarray(Math.floor(s.fromMs * 16 - 1600 > 0 ? s.fromMs * 16 - 1600 : 0), Math.min(x.length, s.toMs * 16 + 1600));
    const n = Math.max(body.length + 9600, 19200);
    const wav = Buffer.alloc(44 + n * 2);
    wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(16000, 24); wav.writeUInt32LE(32000, 28);
    wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
    body.forEach((v, k) => wav.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), 44 + (4800 + k) * 2));
    const f = path.join(dir, `u${String(i).padStart(4, '0')}.wav`);
    fs.writeFileSync(f, wav);
    return f;
  });
  console.log(`transcribing ${files.length} utterances one by one…`);
  execFileSync(path.join(root, 'whisper.cpp/main'), ['-m', path.join(root, 'whisper.cpp/ggml-medium.en.bin'), '-t', '8', '-np', '-nt', '-oj', '--prompt', prompt, ...files.flatMap((f) => ['-f', f])], { stdio: ['ignore', 'ignore', 'pipe'] });
  const texts = files.map((f, i) => {
    const j = JSON.parse(fs.readFileSync(`${f}.json`, 'utf8'));
    const text = j.transcription.map((t) => t.text).join('').replace(/\[BLANK_AUDIO\]|\(.*?\)/g, '').trim();
    // Whisper invents a line for a breath or a click (oct12-b: "Thank you.", "Yeah.", a website disclaimer).
    return utts[i].toMs - utts[i].fromMs < 400 && /^(thank you|thanks|yeah|you|okay|bye)\.?$/i.test(text) ? '' : text;
  });
  fs.rmSync(dir, { recursive: true, force: true });
  fs.writeFileSync(cacheFile, JSON.stringify({ key, texts }, null, 1));
  return texts;
}

const edit = JSON.parse(fs.readFileSync(path.join(film, 'aroll.json'), 'utf8'));

/**
 * A take's edges are written from whisper's word starts, which drift by up to 0.3 s. Each edge moves to
 * the quietest 30 ms within 350 ms of it, so a take never starts or ends inside a word.
 */
function snap(ms) {
  // An edge already in silence stays: moving it to the quietest point ate the pause before 13D on oct12-b.
  const at = Math.round(ms / 10);
  if (db.slice(Math.max(0, at - 3), at + 3).every((d) => d <= thr)) return ms;
  let best = ms;
  let bestDb = Infinity;
  for (let i = Math.max(1, Math.floor((ms - 350) / 10)); i <= Math.min(db.length - 2, Math.ceil((ms + 350) / 10)); i++) {
    const d = (db[i - 1] + db[i] + db[i + 1]) / 3 + Math.abs(i * 10 - ms) / 100; // ties go to the nearer frame
    if (d < bestDb) { bestDb = d; best = i * 10; }
  }
  return best;
}

/**
 * Where he is looking, per source frame, if takes/<slug>/gaze.jsonl exists (out/gaze <source.mp4>, from
 * scripts/gaze.swift): the pupils' mean position inside the eye contours and how open the eyes are.
 * He reads from a teleprompter beside the lens, and a cut that runs on past his last word shows his eyes
 * leaving for the script (2026-10-12: "at the end of the cut, I look at the screen, which essentially shows
 * the user that I'm reading from a teleprompter"). On oct12-b the glance moves the pupils 0.07–0.13 of the
 * eye's width off where they sat while he spoke, and starts within 4 frames either side of the word's end.
 */
const gazeFile = path.join(root, 'takes', slug, 'gaze.jsonl');
const gaze = fs.existsSync(gazeFile)
  ? fs.readFileSync(gazeFile, 'utf8').trim().split('\n').map((l) => {
    const r = JSON.parse(l.replace(/\bnan\b/g, 'null'));
    return r.face && r.left && r.right ? { px: (r.left.px + r.right.px) / 2, py: (r.left.py + r.right.py) / 2, open: (r.left.open + r.right.open) / 2 } : null;
  })
  : null;
const GAZE_OFF = 0.065; // pupil shift that is a glance; his eyes move up to about 0.05 while he talks to the lens
const median = (v) => { const s = [...v].sort((p, q) => p - q); return s[s.length >> 1]; };
/** Where his eyes sit while he talks to the lens, from the frames in [from, to). */
function lens(from, to) {
  const v = gaze.slice(Math.max(0, from), Math.max(0, to)).filter(Boolean);
  return v.length < 5 ? null : { px: median(v.map((g) => g.px)), py: median(v.map((g) => g.py)), open: median(v.map((g) => g.open)) };
}
/** Eyes off the lens on frame n: a blink, no face, or the pupils held off for two frames (one is noise). */
function offLens(n, at) {
  const dev = (g) => Math.max(Math.abs(g.px - at.px), Math.abs(g.py - at.py) / 2); // py is twice as noisy
  const g = gaze[n];
  if (!g || g.open < at.open * 0.6) return true;
  return dev(g) >= GAZE_OFF && (!gaze[n + 1] || dev(gaze[n + 1]) >= GAZE_OFF);
}
// The body of a word: 20 dB under typical speech. A cut may take the quiet decay after it (faded), never the body.
const bodyThr = speech - 20;

/**
 * The spoken runs of one take (speech with gaps under --gap bridged), each with the frames it may start and
 * end on: never inside a word's body, never into a neighbouring run or a `skip` range (ms, exact, not
 * snapped: a false start inside a take, "Here's the, here's the transcript"), at most EDGE frames of
 * silence either side. With gaze, `aClean`/`bClean` also keep his eyes on the lens; what that can't hide
 * goes into `flags`. Where each run actually starts and ends is set per join afterwards, from the pause
 * that join wants.
 */
const EDGE = 12; // up to 400 ms of silence either side of a run is there to build a pause from
function runsOf(fromMs, toMs, skip = [], flags = []) {
  fromMs = snap(fromMs);
  toMs = snap(toMs);
  const skipped = (ms) => skip.some(([a, b]) => ms >= a && ms < b);
  const runs = [];
  let run = null;
  for (let i = Math.floor(fromMs / 10); i < Math.min(db.length, Math.ceil(toMs / 10)); i++) {
    if (db[i] > thr && !skipped(i * 10)) { if (run && i * 10 - run.toMs <= gapMs) run.toMs = i * 10 + 10; else { run = { fromMs: i * 10, toMs: i * 10 + 10 }; runs.push(run); } }
  }
  // A blip shorter than 60 ms on its own (a click, a tap on the mic) isn't speech, nor is a run that never
  // reaches a word's loudness (a breath, a rustle).
  const spoken = runs.filter((r) => r.toMs - r.fromMs >= 60 && db.slice(r.fromMs / 10, r.toMs / 10).some((d) => d > bodyThr));
  const F = (ms) => (ms / 1000) * FPS;
  return spoken.map((r, i) => {
    let lo = Math.floor(F(fromMs));
    let hi = Math.ceil(F(toMs));
    for (const [s, e] of skip) {
      if (e <= r.fromMs) lo = Math.max(lo, Math.ceil(F(e)));
      if (s >= r.toMs) hi = Math.min(hi, Math.floor(F(s)));
    }
    // The words' edges ignore clicks and lip smacks: the first and last sound of at least 50 ms. On oct12-b a
    // click 0.13 s after "app" counted as the word's end and held 11C's join open (0.2 s on a "same sentence").
    const parts = [];
    let q = null;
    for (let k = r.fromMs / 10; k < r.toMs / 10; k++) {
      if (db[k] <= thr || skipped(k * 10)) continue;
      if (q && k * 10 - q.to <= 40) q.to = k * 10 + 10;
      else { q = { from: k * 10, to: k * 10 + 10 }; parts.push(q); }
    }
    const words = parts.filter((w) => w.to - w.from >= 50);
    const wordFrom = (words[0] ?? parts[0]).from;
    const wordTo = (words.at(-1) ?? parts.at(-1)).to;
    const onF = Math.floor(F(wordFrom));
    const offF = Math.ceil(F(wordTo));
    let bodyEndMs = wordFrom;
    for (let k = wordFrom / 10; k < wordTo / 10; k++) if (db[k] > bodyThr) bodyEndMs = k * 10 + 10;
    const body = Math.min(offF, Math.ceil(F(bodyEndMs)));
    const aMin = Math.max(lo, onF - EDGE, i > 0 ? Math.ceil(F(spoken[i - 1].toMs)) : -Infinity);
    const bMax = Math.min(hi, offF + EDGE, i + 1 < spoken.length ? Math.floor(F(spoken[i + 1].fromMs)) : Infinity);
    let aClean = aMin;
    let bClean = bMax;
    if (gaze) {
      const tail = lens(body - 25, body - 6);
      if (tail) {
        for (let n = body - 8; n < bMax; n++) {
          if (!offLens(n, tail)) continue;
          if (n < body) flags.push(`eyes leave ${body - n}f before the word ends`);
          bClean = Math.max(body, n);
          break;
        }
      }
      const head = lens(onF + 6, onF + 25);
      if (head) {
        for (let n = onF + 8; n >= aMin; n--) {
          if (!offLens(n, head)) continue;
          if (n >= onF) flags.push(`eyes reach the lens ${n - onF + 1}f into the first word`);
          aClean = Math.min(onF, n + 1);
          break;
        }
      }
    }
    return { onF, offF, body, aMin, aClean, bMax, bClean, flags };
  });
}

const letter = (i) => String.fromCharCode(65 + i);
const chosen = [];
edit.lines.forEach((line, li) => {
  line.takes.forEach((t, ti) => {
    if (!review && ti !== line.pick) return;
    const flags = [];
    chosen.push({ label: `${li + 1}${letter(ti)}`, line: li + 1, take: ti, of: line.takes.length, pick: ti === line.pick, note: t.note, flags, runs: runsOf(t.fromMs, t.toMs, t.skip, flags) });
  });
});

/**
 * The pause at every join, between his last word and his next (2026-10-12, cut 2: "some cuts … never got a
 * small pause before the next thing … and some … the pause is way too long because the sentence should be
 * and feel like one sentence"). A new sentence gets --pause ms (a breath), a line that carries the same
 * sentence on gets --flow ms; a line's `pause` (ms) overrides, and with no override a line follows on when
 * the line before it doesn't end in . ? or !. Inside a take the pause is --pause too, unless he paused for
 * less. The pause is built from silence with his eyes on the lens, the tail of the line before first; when
 * there isn't enough, the frames before the next line where his eyes come up to the lens fill it (never
 * the ones after a line where they leave), and the take is flagged.
 */
const fr = (ms) => Math.round((ms / 1000) * FPS);
const runs = chosen.flatMap((c) => c.runs.map((r) => Object.assign(r, { c })));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
runs.forEach((r, k) => {
  const prev = runs[k - 1];
  if (!prev) r.a = clamp(r.onF - fr(preMs), r.aClean, r.onF);
  const next = runs[k + 1];
  if (!next) { r.b = clamp(r.offF + fr(postMs), r.body, r.bClean); return; }
  const same = next.c === r.c;
  const line = edit.lines[next.c.line - 1];
  const before = edit.lines[r.c.line - 1];
  const ms = same || review ? SENTENCE : line.pause ?? (/[.!?]["”']?$/.test(before.text.trim()) ? SENTENCE : FLOW);
  const P = fr(ms);
  if (same && next.onF - r.offF <= P) { r.b = next.onF; next.a = next.onF; return; } // he paused for less: keep it whole
  // Tail first (half the pause, eyes on the lens), then the head, then whatever more the tail can give. A tail
  // below 0 cuts into the word's decay (his eyes left before it died away); that gives no pause.
  const tMin = r.body - r.offF;
  const tMax = r.bClean - r.offF;
  const quiet = (t) => Math.max(0, t);
  let t = clamp(Math.round(P / 2), tMin, tMax);
  let h = clamp(P - quiet(t), 0, next.onF - next.aClean);
  t = clamp(P - h, tMin, tMax);
  if (quiet(t) + h < P) {
    // At most 3 frames: that is the eyes' last move onto the lens; more shows him reading the prompter.
    const more = clamp(P - quiet(t), 0, Math.min(next.onF - next.aMin, next.onF - next.aClean + 3));
    if (more > h) next.c.flags.push(`${more - h}f of the pause before it show his eyes coming up to the lens`);
    h = more;
  }
  if (quiet(t) + h < P) next.c.flags.push(`pause before it ${Math.round(((P - quiet(t) - h) / FPS) * 1000)} ms short`);
  if (process.env.AROLL_DEBUG) console.error(`${r.c.label}→${next.c.label} P ${P} t ${t} [${tMin},${tMax}] h ${h} clean ${next.onF - next.aClean} max ${next.onF - next.aMin}`);
  r.b = r.offF + t;
  next.a = next.onF - h;
});
for (const c of chosen) {
  c.segs = [];
  for (const r of c.runs) {
    const last = c.segs[c.segs.length - 1];
    if (last && r.a <= last.b) last.b = Math.max(last.b, r.b);
    else c.segs.push({ a: r.a, b: r.b });
  }
}
// Where each take lands in the output, for "3B is at 1:12".
let outFrame = 0;
for (const c of chosen) {
  c.outMs = Math.round((outFrame / FPS) * 1000);
  outFrame += c.segs.reduce((s, g) => s + g.b - g.a, 0);
}
const srcFrames = chosen.reduce((s, c) => s + (c.segs.at(-1)?.b ?? 0) - (c.segs[0]?.a ?? 0), 0);
console.log(`${chosen.length} takes, ${chosen.reduce((s, c) => s + c.segs.length, 0)} pieces, ${fmt((outFrame / FPS) * 1000)} out of ${fmt((srcFrames / FPS) * 1000)} spoken`);

const work = path.join(root, 'takes', slug);
fs.mkdirSync(work, { recursive: true });
const font = path.join(os.homedir(), 'Library/Fonts/BRSonoma-Bold.otf');
const orig = review ? null : original ?? take.originalPath;
if (!review && (!orig || !fs.existsSync(orig))) { console.error(`the original recording is needed for the full-resolution cut: --original <file> (take.json has ${take.original})`); process.exit(2); }

/**
 * Each take is its own input, seeked to its first kept frame, and the takes are concatenated in line order.
 * One select over the whole file kept frames in recording order, so a take recorded later for an earlier
 * line played after the next line (oct12-b, 2026-10-12: 4C, recorded after 5A–5C, came out after them).
 * Inside a take the pieces are selected relative to its first frame; the seek lands on a frame boundary and
 * the sound is cut in 1600-sample frames, so picture and sound stay locked across every cut.
 */
const parts = chosen.filter((c) => c.segs.length);
const inputs = [];
const chains = [];
let nIn = 0;
parts.forEach((c, k) => {
  const a = c.segs[0].a;
  const seek = ['-ss', (a / FPS).toFixed(6), '-t', ((c.segs.at(-1).b - a + 2) / FPS).toFixed(6)];
  const sel = c.segs.map((g) => `between(n\\,${g.a - a}\\,${g.b - a - 1})`).join('+');
  // Every piece fades in over 12 ms and out over 25 ms, so a cut in a word's decay or in room tone never clicks.
  const fade = c.segs.map((g) => { const s = ((g.a - a) / FPS).toFixed(5); const e = ((g.b - a) / FPS).toFixed(5); return `between(t\\,${s}\\,${e})*min(min(1\\,(t-${s})/0.012)\\,(${e}-t)/0.025)`; }).join('+');
  const vIn = nIn++;
  inputs.push(...(review ? [] : ['-hwaccel', 'videotoolbox']), ...seek, '-i', review ? source : orig);
  const aIn = review ? vIn : nIn++;
  if (!review) inputs.push(...seek, '-i', source);
  let label = '';
  if (review) {
    const text = (s) => s.replace(/[':\\%]/g, '');
    const line = (s, y) => `,drawtext=fontfile=${font}:text='${text(s)}':fontsize=54:fontcolor=white:box=1:boxcolor=black@0.7:boxborderw=16:x=60:y=${y}`;
    // The note gets its own line: on one line with "take 4 of 6 · suggested" a long note ran off the frame.
    label = `,drawtext=fontfile=${font}:text='${c.label}':fontsize=150:fontcolor=white:box=1:boxcolor=${c.pick ? '0x0A84FF' : 'black'}@0.85:boxborderw=28:x=60:y=110` +
      line(`take ${c.take + 1} of ${c.of}${c.pick ? '  ·  suggested' : ''}`, 330) + (c.note ? line(c.note, 420) : '') + ',scale=720:-2';
  }
  chains.push(`[${vIn}:v]fps=${FPS},select='${sel}',setpts=N${label}[v${k}]`);
  chains.push(`[${aIn}:a]aresample=48000,asetnsamples=n=1600:p=0,aeval='val(0)*(${fade})':c=same,aselect='${sel}',asetpts=N[a${k}]`);
});
// Timestamps are counted, never computed: setpts truncates its result to an integer, and N/30/TB at TB 1/30
// is 122.999… for frame 123, which took the previous frame's time and left a gap (found by the oct12-8583
// session; 12 such frames in oct12-b's review, 20 in oct12-8583's cut, and the old cfr sync dropped them).
// The picture is on 1/30 s after fps, the sound on 1/48000 after aresample, so N is the exact time. Every
// take's sound is exactly as long as its picture, so the joined picture is restamped frame by frame.
// An iPhone .MOV carries a 90° display matrix; ffmpeg turns the picture upright but the joined frames still
// carried the matrix, so players turned the cut sideways (oct12-b, IMG_8581.MOV). The cut is upright; drop it.
const filter = `${chains.join(';\n')};\n${parts.map((_, k) => `[v${k}][a${k}]`).join('')}concat=n=${parts.length}:v=1:a=1[vc][a];\n` +
  `[vc]settb=1/${FPS},setpts=N,sidedata=mode=delete:type=DISPLAYMATRIX[v]`;
const outFile = review ? path.join(root, 'out', `${slug}-takes.mp4`) : path.join(root, 'public/takes', slug, 'aroll.mp4');
const encode = review
  ? ['-c:v', 'libx264', '-crf', '28', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k']
  : ['-c:v', 'libx264', '-crf', '15', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k'];
const script = path.join(work, review ? 'aroll-review.filter' : 'aroll.filter');
fs.writeFileSync(script, filter);
console.log(`rendering → ${path.relative(root, outFile)}`);
// passthrough: the default CFR sync dropped frames at the cuts (oct12-a: 5894 frames selected, 5836 encoded,
// the picture stuttering while the sound ran full length).
execFileSync('ffmpeg', ['-v', 'error', '-stats', '-y', ...inputs, '-/filter_complex', script, '-map', '[v]', '-map', '[a]', '-fps_mode', 'passthrough', ...encode, '-movflags', '+faststart', outFile], { stdio: 'inherit' });

const manifest = { slug, review, gapMs, preMs, postMs, thresholdDb: Math.round(thr * 10) / 10, takes: chosen.map(({ label, pick, note, flags, outMs, segs }) => ({ label, pick, note, flags, outMs, pieces: segs.map((g) => [g.a, g.b]) })) };
fs.writeFileSync(path.join(work, review ? 'aroll-review.json' : 'aroll-cut.json'), JSON.stringify(manifest, null, 1));
for (const c of chosen) console.log(`  ${c.label.padEnd(4)} ${fmt(c.outMs)}${c.pick ? '  *' : ''}${c.note ? `  ${c.note}` : ''}${c.flags.length ? `  ⚠ ${c.flags.join('; ')}` : ''}`);
console.log(`→ ${path.relative(root, outFile)}`);
