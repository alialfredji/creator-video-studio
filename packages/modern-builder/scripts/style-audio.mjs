import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { styleFilms } from "../src/styles/catalog.mjs";

const sampleRate = 44100,
  tau = Math.PI * 2;
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const clamp = (n) => Math.max(0, Math.min(1, n));
const root = fileURLToPath(new URL("../", import.meta.url));
await mkdir(`${root}/public/audio`, { recursive: true });

for (const film of styleFilms) {
  const sketch = film.id === "SketchBuild";
  const count = film.seconds * sampleRate;
  const l = new Float64Array(count),
    r = new Float64Array(count);
  let seed = sketch ? 5147 : 7183;
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  const add = (start, duration, fn, pan = 0) => {
    const offset = Math.round(start * sampleRate),
      total = Math.round(duration * sampleRate);
    for (let i = Math.max(0, -offset); i < total && offset + i < count; i++) {
      const sample = fn(i / sampleRate, i / total);
      l[offset + i] += sample * Math.sqrt((1 - pan) / 2);
      r[offset + i] += sample * Math.sqrt((1 + pan) / 2);
    }
  };
  const pluck = (start, note, volume = 0.1, pan = 0) => {
    [0, 0.17, 0.34].forEach((delay, echo) =>
      add(
        start + delay,
        1.7,
        (t) => {
          const f = hz(note),
            env =
              clamp(t / 0.005) *
              Math.exp(-t * (sketch ? 5 : 3.8)) *
              volume *
              0.37 ** echo;
          return (
            (Math.sin(tau * f * t) +
              0.29 * Math.sin(tau * f * 2.007 * t) +
              0.12 * Math.sin(tau * f * 3.01 * t)) *
            env
          );
        },
        pan,
      ),
    );
  };
  const chordNotes = sketch
    ? [
        [55, 62, 67, 71],
        [52, 59, 64, 67],
        [48, 55, 60, 64],
        [50, 57, 62, 66],
        [55, 62, 67, 71],
      ]
    : [
        [45, 52, 57, 61],
        [42, 49, 54, 57],
        [50, 57, 62, 66],
        [52, 59, 64, 68],
      ];
  const chordLength = sketch ? 6 : 3.75;
  chordNotes.forEach((chord, c) =>
    chord.forEach((note, n) =>
      add(
        c * chordLength - 0.25,
        chordLength + 1.1,
        (t) => {
          const f = hz(note),
            env =
              clamp(t / 0.55) * clamp((chordLength + 1.1 - t) / 0.9) * 0.023;
          return (
            (Math.sin(tau * f * t) +
              0.15 * Math.sin(tau * f * 2 * t) +
              0.08 * Math.sin(tau * f * 3 * t)) *
            env
          );
        },
        (n - 1.5) * 0.22,
      ),
    ),
  );
  const bpm = sketch ? 100 : 126;
  for (let beat = 0; beat < (film.seconds * bpm) / 60; beat++) {
    const start = (beat * 60) / bpm;
    const chord =
      chordNotes[
        Math.min(chordNotes.length - 1, Math.floor(start / chordLength))
      ];
    pluck(
      start + 0.035,
      chord[2 + (beat % 2)] + 12,
      beat % 2 === 0 ? 0.065 : 0.045,
      Math.sin(beat) * 0.3,
    );
    if (start > 1.5 && start < film.seconds - 1.3) {
      add(
        start,
        0.25,
        (t) =>
          Math.sin(tau * (48 * t + (40 * (1 - Math.exp(-t * 24))) / 24)) *
          Math.exp(-t * 20) *
          (sketch ? 0.095 : 0.23),
      );
      if (beat % 2 === 1)
        add(
          start + 0.012,
          0.15,
          (t) => noise() * Math.exp(-t * 35) * (sketch ? 0.03 : 0.067),
          0.15,
        );
      add(
        start + 30 / bpm,
        0.07,
        (t) => noise() * Math.exp(-t * 80) * (sketch ? 0.015 : 0.025),
        -0.3,
      );
    }
  }
  for (const [i, time] of film.cues.entries()) {
    pluck(time, sketch ? 74 + (i % 4) * 2 : 81 + (i % 3) * 2, 0.13);
    if (i % 3 === 0)
      add(
        Math.max(0, time - 0.17),
        0.46,
        (t, p) => {
          const env = Math.sin(p * Math.PI) ** 2 * 0.055;
          return (
            (noise() * 0.65 + Math.sin(tau * (170 * t + 700 * t * t)) * 0.35) *
            env
          );
        },
        i % 2 === 0 ? -0.12 : 0.12,
      );
  }
  let peak = 0;
  for (let i = 0; i < count; i++)
    peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
  const gain = 0.8 / peak,
    data = Buffer.alloc(count * 4);
  for (let i = 0; i < count; i++) {
    const t = i / sampleRate,
      fade = clamp(t / 0.08) * clamp((film.seconds - t) / 0.6);
    data.writeInt16LE(Math.round(l[i] * gain * fade * 32767), i * 4);
    data.writeInt16LE(Math.round(r[i] * gain * fade * 32767), i * 4 + 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF");
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  await writeFile(
    `${root}/public/${film.audio}`,
    Buffer.concat([header, data]),
  );
  console.log(`${film.id}: original ${film.seconds}s stereo score saved.`);
}
