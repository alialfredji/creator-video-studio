import { bundle } from "@remotion/bundler";
import {
  selectComposition,
  renderMedia,
  renderStill,
} from "@remotion/renderer";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { reviewFrames } from "../src/story.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const mode = process.argv[2] ?? "final";
if (!["final", "preview", "stills"].includes(mode))
  throw new Error("Choose final, preview, or stills.");
const output = path.join(root, "out");
await mkdir(output, { recursive: true });
// Default to the source-editable props in Root.tsx. Optional JSON overrides
// let the same approved film render for another brand without changing source.
const inputProps = process.env.REMOTION_PROPS_FILE
  ? JSON.parse(
      await readFile(
        path.resolve(process.cwd(), process.env.REMOTION_PROPS_FILE),
        "utf8",
      ),
    )
  : {};
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || undefined;
console.log("Bundling the studio…");
const serveUrl = await bundle({
  entryPoint: path.join(root, "src/index.ts"),
  publicDir: path.join(root, "public"),
});
const composition = await selectComposition({
  serveUrl,
  id: "ScatteredToSystem",
  inputProps,
  browserExecutable,
});
const common = {
  serveUrl,
  composition,
  inputProps,
  browserExecutable,
  timeoutInMilliseconds: 60000,
};
if (mode === "stills") {
  await mkdir(path.join(output, "stills"), { recursive: true });
  for (const frame of reviewFrames) {
    await renderStill({
      ...common,
      frame,
      imageFormat: "png",
      output: path.join(
        output,
        "stills",
        `${String(frame).padStart(4, "0")}.png`,
      ),
    });
    console.log(
      `Reviewed frame ${frame} / ${composition.durationInFrames - 1}`,
    );
  }
} else {
  const filename = mode === "final" ? "scattered-to-system.mp4" : "preview.mp4";
  let bucket = -1;
  await renderMedia({
    ...common,
    outputLocation: path.join(output, filename),
    codec: "h264",
    audioCodec: "aac",
    crf: mode === "final" ? 17 : 24,
    pixelFormat: "yuv420p",
    imageFormat: "jpeg",
    jpegQuality: 95,
    concurrency: 4,
    scale: mode === "final" ? 1 : 0.5,
    onProgress: ({ progress }) => {
      const next = Math.floor(progress * 10);
      if (next > bucket) {
        bucket = next;
        console.log(`Rendering ${Math.round(progress * 100)}%`);
      }
    },
  });
  if (mode === "final")
    await renderStill({
      ...common,
      frame: 792,
      imageFormat: "png",
      output: path.join(output, "poster.png"),
    });
  await writeFile(
    path.join(output, `${mode}-manifest.json`),
    JSON.stringify(
      {
        composition: composition.id,
        frames: composition.durationInFrames,
        fps: composition.fps,
        width: composition.width * (mode === "final" ? 1 : 0.5),
        height: composition.height * (mode === "final" ? 1 : 0.5),
        seconds: composition.durationInFrames / composition.fps,
        inputProps: composition.props,
        file: filename,
      },
      null,
      2,
    ),
  );
  console.log(`Saved out/${filename}`);
}
