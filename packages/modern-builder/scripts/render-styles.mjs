import { bundle } from "@remotion/bundler";
import {
  selectComposition,
  renderMedia,
  renderStill,
} from "@remotion/renderer";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { styleFilms } from "../src/styles/catalog.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const mode = process.argv[2] ?? "final";
const selected = process.argv[3];
if (!["final", "preview", "stills"].includes(mode))
  throw new Error("Use final, preview, or stills.");
const films = selected
  ? styleFilms.filter((f) => f.id === selected)
  : styleFilms;
if (!films.length) throw new Error(`Unknown film: ${selected}`);
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || undefined;
const output = `${root}/out/styles`;
await mkdir(output, { recursive: true });
console.log("Bundling Modern Builder styles…");
const serveUrl = await bundle({
  entryPoint: `${root}/src/index.ts`,
  publicDir: `${root}/public`,
});
for (const film of films) {
  const composition = await selectComposition({
    serveUrl,
    id: film.id,
    inputProps: {},
    browserExecutable,
  });
  const common = {
    serveUrl,
    composition,
    inputProps: {},
    browserExecutable,
    timeoutInMilliseconds: 60000,
  };
  if (mode === "stills") {
    await mkdir(`${output}/${film.id}-stills`, { recursive: true });
    for (const frame of film.reviewFrames) {
      await renderStill({
        ...common,
        frame,
        imageFormat: "png",
        output: `${output}/${film.id}-stills/${String(frame).padStart(4, "0")}.png`,
      });
      console.log(`${film.id}: frame ${frame}`);
    }
  } else {
    const file =
      mode === "final" ? film.file : film.file.replace(".mp4", "-preview.mp4");
    let last = -1;
    await renderMedia({
      ...common,
      outputLocation: `${output}/${file}`,
      codec: "h264",
      audioCodec: "aac",
      crf: mode === "final" ? 17 : 25,
      pixelFormat: "yuv420p",
      imageFormat: "jpeg",
      jpegQuality: 96,
      concurrency: 4,
      scale: mode === "final" ? 1 : 0.5,
      onProgress: ({ progress }) => {
        const next = Math.floor(progress * 10);
        if (next > last) {
          last = next;
          console.log(`${film.id}: ${Math.round(progress * 100)}%`);
        }
      },
    });
    if (mode === "final")
      await renderStill({
        ...common,
        frame: film.posterFrame,
        imageFormat: "png",
        output: `${output}/${film.id}-poster.png`,
      });
    await writeFile(
      `${output}/${film.id}-${mode}.json`,
      JSON.stringify(
        {
          id: film.id,
          file,
          frames: composition.durationInFrames,
          fps: composition.fps,
          width: composition.width * (mode === "final" ? 1 : 0.5),
          height: composition.height * (mode === "final" ? 1 : 0.5),
          seconds: composition.durationInFrames / composition.fps,
          props: composition.props,
        },
        null,
        2,
      ),
    );
    console.log(`Saved out/styles/${file}`);
  }
}
