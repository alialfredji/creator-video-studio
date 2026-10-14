import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { video, cues } from "../src/story.mjs";

// Original deterministic score. No samples, credentials, or network calls.
const sampleRate = 44100;
const samples = video.seconds * sampleRate;
const left = new Float64Array(samples);
const right = new Float64Array(samples);
const tau = Math.PI * 2;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const smooth = (x) => Math.max(0, Math.min(1, x));
function add(start, duration, fn, pan = 0) {
  const first = Math.round(start * sampleRate);
  const count = Math.round(duration * sampleRate);
  for (let i = Math.max(0, -first); i < count && first + i < samples; i++) {
    const [l, r] = fn(i / sampleRate, i / count);
    left[first + i] += l * Math.sqrt((1 - pan) / 2);
    right[first + i] += r * Math.sqrt((1 + pan) / 2);
  }
}
const chords = [
  [50, 57, 60, 64, 69],
  [46, 53, 57, 60, 65],
  [41, 53, 57, 60, 67],
  [48, 55, 60, 62, 67],
  [41, 53, 57, 60, 67],
];
chords.forEach((chord, c) =>
  chord.forEach((note, n) => {
    const freq = hz(note);
    add(
      c * 6 - 0.4,
      7.1,
      (t, p) => {
        const env = smooth(t / 1.2) * smooth((7.1 - t) / 1.8) * 0.039;
        const vibrato = Math.sin(tau * 0.17 * t + n) * 0.0007;
        const wave = (offset) =>
          Math.sin(tau * freq * (1 + offset + vibrato) * t) +
          0.22 * Math.sin(tau * freq * 2 * t);
        return [
          wave(-0.0018) * env,
          wave(0.0018) * env * (0.94 + 0.06 * Math.cos(p * tau)),
        ];
      },
      (n - 2) * 0.16,
    );
  }),
);
function chime(time, note, volume = 0.12, pan = 0) {
  [0, 0.19, 0.38].forEach((delay, echo) =>
    add(
      time + delay,
      2.4,
      (t) => {
        const env =
          smooth(t / 0.008) * Math.exp(-t * 3.1) * volume * 0.43 ** echo;
        const f = hz(note);
        const sample =
          (Math.sin(tau * f * t) +
            0.25 * Math.sin(tau * f * 2.003 * t) +
            0.12 * Math.sin(tau * f * 3.98 * t)) *
          env;
        return [sample, sample];
      },
      pan,
    ),
  );
}
for (let beat = 0; beat < 51; beat++) {
  const time = (beat * 60) / 104;
  const chord = chords[Math.min(4, Math.floor(time / 6))];
  if (beat % 2 === 0)
    chime(
      time + 0.12,
      chord[2 + (beat % 3)] + 12,
      time < 9 ? 0.055 : 0.085,
      Math.sin(beat) * 0.4,
    );
  if (time >= 9 && time < 26.5) {
    add(time, 0.22, (t) => {
      const sample =
        Math.sin(tau * (48 * t + (36 * (1 - Math.exp(-t * 22))) / 22)) *
        Math.exp(-t * 18) *
        0.2;
      return [sample, sample];
    });
    add(
      time + 0.29,
      0.07,
      (t) => {
        const sample =
          Math.sin(t * 49397) * Math.sin(t * 73819) * Math.exp(-t * 70) * 0.035;
        return [sample, -sample];
      },
      0.3,
    );
  }
}
for (const cue of cues) {
  if (["connect", "done", "resolve", "arrival", "start"].includes(cue.type)) {
    chime(
      cue.time,
      cue.type === "done" ? 84 : cue.type === "resolve" ? 77 : 72,
      0.14,
    );
    if (cue.type === "resolve") {
      chime(cue.time + 0.08, 81, 0.1);
      chime(cue.time + 0.16, 84, 0.1);
    }
  } else {
    add(cue.time - 0.18, 1, (t, p) => {
      const env = Math.sin(Math.PI * p) ** 2 * 0.078;
      const carrier =
        Math.sin(tau * (120 * t + 640 * t * t)) +
        Math.sin(t * 18237) * Math.sin(t * 27433) * 0.35;
      return [carrier * env, carrier * env];
    });
  }
}
let peak = 0;
for (let i = 0; i < samples; i++)
  peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
const gain = 0.7 / peak;
const data = Buffer.alloc(samples * 4);
for (let i = 0; i < samples; i++) {
  const t = i / sampleRate;
  const envelope = smooth(t / 0.35) * smooth((video.seconds - t) / 1.5);
  data.writeInt16LE(Math.round(left[i] * gain * envelope * 32767), i * 4);
  data.writeInt16LE(Math.round(right[i] * gain * envelope * 32767), i * 4 + 2);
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
const directory = fileURLToPath(new URL("../public/audio/", import.meta.url));
await mkdir(directory, { recursive: true });
await writeFile(`${directory}/score.wav`, Buffer.concat([header, data]));
console.log(
  `Original stereo score: ${video.seconds}s, ${sampleRate}Hz. Rebuilt public/audio/score.wav.`,
);
