import { access, mkdir, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = `${root}/public/audio/source/swish-swed.mp3`;
await mkdir(`${root}/public/audio/source`, { recursive: true });
try {
  await access(source);
} catch {
  const response = await fetch("https://assets.mixkit.co/music/201/201.mp3");
  if (!response.ok)
    throw new Error(`Music download failed: ${response.status}`);
  await writeFile(source, Buffer.from(await response.arrayBuffer()));
}
for (const [name, seconds] of [
  ["sketch-score", 30],
  ["blue-score", 15],
]) {
  // A downbeat-led excerpt, with a clean finish and modest headroom.
  const result = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-ss",
      "48",
      "-i",
      source,
      "-t",
      String(seconds),
      "-af",
      `volume=0.82,afade=t=in:d=0.025,afade=t=out:st=${seconds - 0.45}:d=0.45`,
      "-ar",
      "44100",
      "-ac",
      "2",
      "-c:a",
      "pcm_s16le",
      "-fflags",
      "+bitexact",
      "-flags:a",
      "+bitexact",
      "-map_metadata",
      "-1",
      `${root}/public/audio/${name}.wav`,
    ],
    { stdio: "inherit" },
  );
  if (result.status !== 0)
    throw new Error("Music preparation needs FFmpeg installed.");
  console.log(`${name}: prepared ${seconds}s electronic soundtrack`);
}
