import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { video, chapters, cues, reviewFrames } from "../src/story.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
test("the story covers exactly 30 seconds without gaps or overlaps", () => {
  assert.equal(chapters[0].from, 0);
  for (let i = 0; i < chapters.length; i++) {
    assert.ok(chapters[i].to > chapters[i].from);
    if (i > 0) assert.equal(chapters[i].from, chapters[i - 1].to);
  }
  assert.equal(chapters.at(-1).to, video.seconds);
  assert.equal(video.seconds * video.fps, 900);
});
test("review frames and sound cues stay inside the composition", () => {
  for (const frame of reviewFrames)
    assert.ok(frame >= 0 && frame < video.seconds * video.fps);
  for (const cue of cues) assert.ok(cue.time >= 0 && cue.time < video.seconds);
});
test("the score is a complete stereo PCM asset with audible, unclipped samples", async () => {
  const wav = await readFile(`${root}/public/audio/score.wav`);
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert.equal(wav.readUInt16LE(22), 2);
  assert.equal(wav.readUInt32LE(24), 44100);
  assert.equal(wav.length - 44, video.seconds * 44100 * 4);
  let peak = 0;
  let sum = 0;
  for (let offset = 44; offset < wav.length; offset += 2) {
    const sample = wav.readInt16LE(offset);
    peak = Math.max(peak, Math.abs(sample));
    sum += sample * sample;
  }
  assert.ok(peak < 32767, "Score clips");
  assert.ok(
    Math.sqrt(sum / ((wav.length - 44) / 2)) > 500,
    "Score is effectively silent",
  );
});
test("the mascot has an alpha channel and all rendering assets are local", async () => {
  const png = await readFile(`${root}/public/images/duck.png`);
  assert.equal(png.toString("ascii", 1, 4), "PNG");
  assert.equal(png[25], 6, "Mascot should be an RGBA PNG");
  for (const asset of [
    "images/water.png",
    "fonts/InstrumentSerif-Regular.ttf",
    "fonts/InstrumentSerif-Italic.ttf",
    "fonts/Inter.ttf",
  ])
    await access(`${root}/public/${asset}`);
});
