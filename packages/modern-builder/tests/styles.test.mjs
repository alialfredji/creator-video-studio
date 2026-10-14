import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { styleFilms, publication } from "../src/styles/catalog.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
for (const film of styleFilms) {
  test(`${film.id} has contiguous vertical-video timing and valid review positions`, () => {
    assert.equal(film.width, 1080);
    assert.equal(film.height, 1920);
    assert.equal(film.chapters[0].from, 0);
    for (let i = 0; i < film.chapters.length; i++) {
      assert.ok(film.chapters[i].to > film.chapters[i].from);
      if (i) assert.equal(film.chapters[i].from, film.chapters[i - 1].to);
    }
    assert.equal(film.chapters.at(-1).to, film.seconds);
    for (const frame of film.reviewFrames)
      assert.ok(frame >= 0 && frame < film.seconds * film.fps);
    for (const cue of film.cues) assert.ok(cue >= 0 && cue < film.seconds);
  });
  test(`${film.id} ships a complete, unclipped stereo score`, async () => {
    const wav = await readFile(`${root}/public/${film.audio}`);
    assert.equal(wav.toString("ascii", 0, 4), "RIFF");
    assert.equal(wav.readUInt16LE(22), 2);
    assert.equal(wav.readUInt32LE(24), 44100);
    assert.equal(wav.length - 44, film.seconds * 44100 * 4);
    let peak = 0,
      sum = 0;
    for (let i = 44; i < wav.length; i += 2) {
      const s = wav.readInt16LE(i);
      peak = Math.max(peak, Math.abs(s));
      sum += s * s;
    }
    assert.ok(peak < 32767);
    assert.ok(Math.sqrt(sum / ((wav.length - 44) / 2)) > 500);
  });
}
test("publication cards point to the actual Modern Builder publication", () => {
  for (const article of publication.articles)
    assert.equal(new URL(article.url).hostname, publication.url);
});
