#!/usr/bin/env node
// Build a WebVTT captions track for a talking-head film from its take
// (take.json: whisper word timings after the hand fixes) grouped by the
// film's own caption lines (lines.ts), which match the transcript word for
// word. Used for the /claude/ landing page's <track> (MS-862, 2026-10-12).
//
//   node scripts/vtt.mjs src/films/talk/<slug>/take.json src/films/talk/<slug>/lines.ts out/<slug>.vtt
//
// Cues are the film's lines merged into subtitle-sized pairs (<= 42 chars,
// never across a sentence end); a cue ends where the next starts, or 0.6 s
// after its last word, and the last one holds 1.2 s. The script throws on
// any word that does not match its line, so a stale lines.ts cannot produce
// a drifting track.
import { readFileSync, writeFileSync } from 'node:fs';

const [takePath, linesPath, outPath] = process.argv.slice(2);
if (!takePath || !linesPath || !outPath) {
  console.error('usage: node scripts/vtt.mjs <take.json> <lines.ts> <out.vtt>');
  process.exit(2);
}

const take = JSON.parse(readFileSync(takePath, 'utf8'));
const linesSrc = readFileSync(linesPath, 'utf8');
const lines = [...linesSrc.matchAll(/^\s*(['"])(.*?)\1,\s*$/gm)].map((m) => m[2]);
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9']+/g, '');
const words = take.captions;

let w = 0;
const cues = [];
for (const line of lines) {
  const parts = line.split(/\s+/).filter(Boolean);
  const startWord = words[w];
  let endWord = startWord;
  for (const part of parts) {
    const word = words[w];
    if (!word) throw new Error(`ran out of words at line "${line}"`);
    if (norm(word.text) !== norm(part)) {
      throw new Error(`mismatch at word ${w}: transcript "${word.text}" vs line "${part}" (line "${line}")`);
    }
    endWord = word;
    w += 1;
  }
  cues.push({ text: line, startMs: startWord.startMs, endMs: endWord.endMs });
}
if (w !== words.length) throw new Error(`${words.length - w} transcript words left after the last line`);

// Merge into readable cues so the track reads like subtitles rather than one
// word-burst per line.
const merged = [];
for (const cue of cues) {
  const last = merged[merged.length - 1];
  const endsSentence = /[.?!,]$/.test(last?.text ?? '');
  if (last && !endsSentence && `${last.text} ${cue.text}`.length <= 42) {
    last.text += ` ${cue.text}`;
    last.endMs = cue.endMs;
  } else {
    merged.push({ ...cue });
  }
}
for (let i = 0; i < merged.length; i += 1) {
  const next = merged[i + 1];
  merged[i].endMs = next ? Math.min(next.startMs, merged[i].endMs + 600) : merged[i].endMs + 1200;
}

const pad = (n, width) => String(n).padStart(width, '0');
const ts = (ms) => {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor(ms / 60000) % 60;
  const s = Math.floor(ms / 1000) % 60;
  return `${pad(h, 2)}:${pad(m, 2)}:${pad(s, 2)}.${pad(ms % 1000, 3)}`;
};

const vtt = ['WEBVTT', '', ...merged.flatMap((c, i) => [`${i + 1}`, `${ts(c.startMs)} --> ${ts(c.endMs)}`, c.text, ''])].join('\n');
writeFileSync(outPath, vtt);
console.log(`${merged.length} cues from ${cues.length} lines / ${words.length} words → ${outPath}`);
