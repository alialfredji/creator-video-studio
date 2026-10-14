import { spawnSync } from "node:child_process";
import { rename } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { styleFilms } from "../src/styles/catalog.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
for (const film of styleFilms) {
  const output = `${root}/out/styles/${film.file}`;
  const temp = output.replace(".mp4", "-audio-edit.mp4");
  const result = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-i",
      output,
      "-i",
      `${root}/public/${film.audio}`,
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "320k",
      "-af",
      "volume=0.82",
      "-t",
      String(film.seconds),
      "-movflags",
      "+faststart",
      temp,
    ],
    { stdio: "inherit" },
  );
  if (result.status !== 0)
    throw new Error(
      `Could not replace ${film.id} audio. Render its master first.`,
    );
  await rename(temp, output);
  console.log(`${film.id}: replaced soundtrack, preserved video frames`);
}
