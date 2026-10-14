import { spawnSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { styleFilms } from "../src/styles/catalog.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
let failed = false;
for (const film of styleFilms) {
  const file = `${root}/out/styles/${film.file}`;
  const result = spawnSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-count_frames",
      "-show_streams",
      "-show_format",
      "-of",
      "json",
      file,
    ],
    { encoding: "utf8" },
  );
  if (result.status !== 0)
    throw new Error(
      result.stderr || "Install FFmpeg and ffprobe to verify exports.",
    );
  const metadata = JSON.parse(result.stdout);
  const video = metadata.streams.find((s) => s.codec_type === "video");
  const audio = metadata.streams.find((s) => s.codec_type === "audio");
  const decode = spawnSync(
    "ffmpeg",
    ["-v", "error", "-i", file, "-f", "null", "-"],
    { encoding: "utf8" },
  );
  const checks = {
    duration: Math.abs(Number(metadata.format.duration) - film.seconds) < 0.05,
    dimensions: video.width === film.width && video.height === film.height,
    frames: Number(video.nb_read_frames) === film.seconds * film.fps,
    frameRate: video.avg_frame_rate === `${film.fps}/1`,
    codec: video.codec_name === "h264" && video.pix_fmt === "yuv420p",
    audio: audio?.codec_name === "aac" && audio?.channels === 2,
    decode: decode.status === 0 && !decode.stderr.trim(),
  };
  for (const [name, pass] of Object.entries(checks)) {
    console.log(`${film.id}: ${pass ? "PASS" : "FAIL"} ${name}`);
    if (!pass) failed = true;
  }
  await writeFile(
    `${root}/out/styles/${film.id}-verification.json`,
    JSON.stringify(
      {
        checks,
        seconds: metadata.format.duration,
        frames: video.nb_read_frames,
      },
      null,
      2,
    ),
  );
}
if (failed) process.exit(1);
