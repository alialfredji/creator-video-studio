import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { video } from "../src/story.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const file = `${root}/out/scattered-to-system.mp4`;
await readFile(file);
const probe = spawnSync(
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
if (probe.error)
  throw new Error(
    "Install FFmpeg to enable export verification, then rerun npm run verify.",
  );
if (probe.status !== 0) throw new Error(probe.stderr);
const metadata = JSON.parse(probe.stdout);
const visual = metadata.streams.find((s) => s.codec_type === "video");
const sound = metadata.streams.find((s) => s.codec_type === "audio");
const checks = {
  duration: Math.abs(Number(metadata.format.duration) - video.seconds) < 0.05,
  dimensions: visual.width === video.width && visual.height === video.height,
  frames: Number(visual.nb_read_frames) === video.seconds * video.fps,
  frameRate: visual.avg_frame_rate === `${video.fps}/1`,
  codec: visual.codec_name === "h264" && visual.pix_fmt === "yuv420p",
  audio: sound?.codec_name === "aac" && sound?.channels === 2,
};
const decode = spawnSync(
  "ffmpeg",
  ["-v", "error", "-i", file, "-f", "null", "-"],
  { encoding: "utf8" },
);
checks.fullDecode = decode.status === 0 && decode.stderr.trim() === "";
const report = {
  checks,
  duration: metadata.format.duration,
  frames: visual.nb_read_frames,
  width: visual.width,
  height: visual.height,
  videoCodec: visual.codec_name,
  audioCodec: sound?.codec_name,
};
await writeFile(
  `${root}/out/verification.json`,
  JSON.stringify(report, null, 2),
);
for (const [name, ok] of Object.entries(checks))
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
if (Object.values(checks).includes(false)) process.exit(1);
