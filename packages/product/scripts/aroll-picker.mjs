#!/usr/bin/env node
/**
 * A page for picking the keeper of each line in a talking-head take (MS-793 AC3).
 *
 *   node scripts/aroll-picker.mjs <slug>      → out/<slug>-picker.html (open it in a browser)
 *
 * Run after `aroll.mjs <slug> --review`. The page plays out/<slug>-takes.mp4: every line with its takes,
 * each take a button that plays just that take, a "keep" choice per line (the suggested pick from
 * aroll.json preselected), and "Play my cut", which plays only the kept takes back to back so the cut
 * can be heard before it is rendered. The picks come out as one line ("1G 2B 3A …") to copy back into
 * aroll.json. Choices are remembered in the browser between reloads.
 *
 *   node scripts/aroll-picker.mjs --serve [port]   serves out/ on http://localhost:5178 (the browser pane opens
 *                                                 file:// pages as snapshots, and seeking a video needs ranges)
 */
import path from 'node:path';
import fs from 'node:fs';
import http from 'node:http';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
if (process.argv[2] === '--serve') {
  const port = Number(process.argv[3] ?? 5178);
  const types = { '.html': 'text/html; charset=utf-8', '.mp4': 'video/mp4', '.json': 'application/json' };
  http.createServer((req, res) => {
    const file = path.join(root, 'out', decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(path.join(root, 'out')) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
    const size = fs.statSync(file).size;
    const head = { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
    const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');
    if (!m) { res.writeHead(200, { ...head, 'Content-Length': size }); fs.createReadStream(file).pipe(res); return; }
    const a = m[1] ? Number(m[1]) : size - Number(m[2]);
    const b = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': b - a + 1 });
    fs.createReadStream(file, { start: a, end: b }).pipe(res);
  }).listen(port, '127.0.0.1', () => console.log(`serving out/ on http://localhost:${port}/`));
} else build(process.argv[2]);

function build(slug) {
if (!slug) { console.error('usage: aroll-picker.mjs <slug> | --serve [port]'); process.exit(1); }
const edit = JSON.parse(fs.readFileSync(path.join(root, 'src/films/talk', slug, 'aroll.json'), 'utf8'));
const review = JSON.parse(fs.readFileSync(path.join(root, 'takes', slug, 'aroll-review.json'), 'utf8'));
const uttFile = path.join(root, 'takes', slug, 'utterances.json');
const utt = fs.existsSync(uttFile) ? JSON.parse(fs.readFileSync(uttFile, 'utf8')) : null;
const spans = utt ? utt.key.split('|').pop().split(',').map((k, i) => { const [a, b] = k.split('-').map(Number); return { a, b, text: utt.texts[i] }; }) : [];
const video = `${slug}-takes.mp4`;
if (!fs.existsSync(path.join(root, 'out', video))) { console.error(`out/${video} is missing: run aroll.mjs ${slug} --review first`); process.exit(2); }

// What was said in each take: the utterances that start inside it.
const said = (t) => spans.filter((s) => s.a >= t.fromMs - 50 && s.a < t.toMs).map((s) => s.text).join(' ').trim();
const byLabel = new Map(review.takes.map((t) => [t.label, t]));
const lines = edit.lines.map((line, li) => ({
  n: li + 1,
  text: line.text,
  pick: line.pick,
  takes: line.takes.map((t, ti) => {
    const label = `${li + 1}${String.fromCharCode(65 + ti)}`;
    // flags: what aroll.mjs couldn't hide in the take (eyes reaching the lens late, leaving early).
    return { label, note: t.note ?? '', flags: byLabel.get(label)?.flags ?? [], said: said(t), outMs: byLabel.get(label)?.outMs ?? null };
  }),
}));
// Each take ends where the next one in the review starts.
const order = review.takes.map((t) => t.label);
const ends = Object.fromEntries(order.map((l, i) => [l, i + 1 < order.length ? byLabel.get(order[i + 1]).outMs : null]));

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pick takes · ${slug}</title>
<style>
:root{--bg:#f6f6f4;--card:#fff;--ink:#141414;--mute:#6b6b6b;--line:#e4e4e0;--accent:#0a84ff;--keep:#14a35a;--sel:#e8f2ff}
@media (prefers-color-scheme:dark){:root{--bg:#111;--card:#1b1b1b;--ink:#f2f2f2;--mute:#9a9a9a;--line:#2c2c2c;--sel:#13263d}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 -apple-system,BlinkMacSystemFont,"Inter",sans-serif}
.wrap{display:grid;grid-template-columns:minmax(260px,400px) 1fr;gap:24px;padding:20px;max-width:1300px;margin:0 auto}
.player{position:sticky;top:20px;align-self:start}
video{width:100%;max-height:78vh;border-radius:14px;background:#000;display:block}
.now{margin-top:10px;color:var(--mute);font-size:13px;min-height:20px}
.bar{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
button{font:inherit;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:10px;padding:8px 12px;cursor:pointer}
button.primary{background:var(--accent);border-color:var(--accent);color:#fff}
.picks{margin-top:12px;font:600 14px ui-monospace,Menlo,monospace;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px;word-break:break-word}
h1{font-size:20px;margin:0 0 4px}.sub{color:var(--mute);margin:0 0 16px;font-size:13px}
.line{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-bottom:12px}
.line.on{outline:2px solid var(--accent)}
.lt{font-weight:600;margin-bottom:10px}.lt span{color:var(--mute);font-weight:500;margin-right:6px}
.take{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;padding:8px 10px;border-radius:10px;border:1px solid transparent}
.take+.take{margin-top:4px}.take.kept{background:var(--sel);border-color:var(--accent)}
.take.playing .play{background:var(--accent);color:#fff;border-color:var(--accent)}
.play{min-width:58px;font-weight:700}
.said{font-size:14px}.note{color:var(--mute);font-size:12px}.flag{color:#c27c0e;font-size:12px}
.sug{font-size:11px;color:var(--accent);font-weight:600;margin-left:6px}
label.keep{display:flex;gap:6px;align-items:center;font-size:13px;color:var(--mute);cursor:pointer;white-space:nowrap}
label.keep input{accent-color:var(--keep);width:18px;height:18px}
.drop{margin-top:6px}
@media (max-width:760px){.wrap{grid-template-columns:1fr}.player{position:static}video{max-height:60vh}}
</style></head><body>
<div class="wrap">
  <div class="player">
    <video id="v" src="${video}" controls playsinline preload="auto"></video>
    <div class="now" id="now">Click a take to hear it.</div>
    <div class="bar">
      <button class="primary" id="cut">▶ Play my cut</button>
      <button id="stop">Stop</button>
      <button id="copy">Copy picks</button>
      <button id="reset">Reset to suggested</button>
    </div>
    <div class="picks" id="picks"></div>
  </div>
  <div>
    <h1>Pick a take for each line</h1>
    <p class="sub">${lines.length} lines, ${review.takes.length} takes. Silences are already cut. The suggested take (blue) is preselected; change any of them, then copy the picks back to Claude.</p>
    <div id="lines"></div>
  </div>
</div>
<script>
const LINES = ${JSON.stringify(lines)};
const ENDS = ${JSON.stringify(ends)};
const KEY = 'aroll-picks-${slug}';
const v = document.getElementById('v');
let picks = {};
try { picks = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
for (const l of LINES) if (!(l.n in picks)) picks[l.n] = l.pick;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(picks)); } catch {} };
let queue = [], stopAt = null, playing = null;

function render() {
  const box = document.getElementById('lines');
  box.innerHTML = '';
  for (const l of LINES) {
    const el = document.createElement('div');
    el.className = 'line'; el.id = 'line' + l.n;
    el.innerHTML = '<div class="lt"><span>' + l.n + '</span>' + esc(l.text) + '</div>';
    l.takes.forEach((t, ti) => {
      const row = document.createElement('div');
      row.className = 'take' + (picks[l.n] === ti ? ' kept' : '') + (playing === t.label ? ' playing' : '');
      row.innerHTML = '<button class="play">▶ ' + t.label + '</button>' +
        '<div><div class="said">' + esc(t.said || '') + (l.pick === ti ? '<span class="sug">suggested</span>' : '') + '</div>' +
        (t.note ? '<div class="note">' + esc(t.note) + '</div>' : '') +
        t.flags.map((f) => '<div class="flag">⚠ ' + esc(f) + '</div>').join('') + '</div>' +
        '<label class="keep"><input type="radio" name="l' + l.n + '"' + (picks[l.n] === ti ? ' checked' : '') + '> keep</label>';
      row.querySelector('.play').onclick = () => playTakes([t.label]);
      row.querySelector('input').onchange = () => { picks[l.n] = ti; save(); render(); };
      el.appendChild(row);
    });
    const drop = document.createElement('label');
    drop.className = 'keep drop';
    drop.innerHTML = '<input type="radio" name="l' + l.n + '"' + (picks[l.n] === null ? ' checked' : '') + '> drop this line';
    drop.querySelector('input').onchange = () => { picks[l.n] = null; save(); render(); };
    el.appendChild(drop);
    box.appendChild(el);
  }
  document.getElementById('picks').textContent = pickString();
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const labelOf = (l) => picks[l.n] === null ? null : l.takes[picks[l.n]].label;
const pickString = () => LINES.map((l) => labelOf(l) ?? (l.n + '–')).join(' ');
const take = (label) => LINES.flatMap((l) => l.takes).find((t) => t.label === label);

function playTakes(labels) {
  queue = labels.slice();
  next();
}
function next() {
  const label = queue.shift();
  if (!label) { v.pause(); playing = null; stopAt = null; document.getElementById('now').textContent = 'Done.'; render(); return; }
  const t = take(label);
  playing = label;
  stopAt = ENDS[label] == null ? null : ENDS[label] / 1000;
  v.currentTime = t.outMs / 1000;
  v.play();
  const n = parseInt(label, 10);
  document.getElementById('now').textContent = 'Playing ' + label + (t.note ? ' · ' + t.note : '');
  document.querySelectorAll('.line').forEach((e) => e.classList.toggle('on', e.id === 'line' + n));
  document.getElementById('line' + n)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  render();
}
v.addEventListener('timeupdate', () => { if (stopAt != null && v.currentTime >= stopAt - 0.04) next(); });
v.addEventListener('ended', () => { if (playing) next(); });
document.getElementById('cut').onclick = () => playTakes(LINES.map(labelOf).filter(Boolean));
document.getElementById('stop').onclick = () => { queue = []; stopAt = null; playing = null; v.pause(); render(); };
document.getElementById('copy').onclick = async () => { try { await navigator.clipboard.writeText(pickString()); document.getElementById('now').textContent = 'Copied: ' + pickString(); } catch { document.getElementById('now').textContent = 'Select the picks below and copy them.'; } };
document.getElementById('reset').onclick = () => { for (const l of LINES) picks[l.n] = l.pick; save(); render(); };
render();
</script></body></html>`;
const out = path.join(root, 'out', `${slug}-picker.html`);
fs.writeFileSync(out, html);
console.log(`→ ${path.relative(root, out)}  (${lines.length} lines, ${review.takes.length} takes)`);
}
