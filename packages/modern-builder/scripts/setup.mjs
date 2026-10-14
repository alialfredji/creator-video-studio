import { mkdir, access, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = fileURLToPath(new URL("../", import.meta.url));
if (Number(process.versions.node.split(".")[0]) < 24)
  throw new Error("Use Node 24 or newer.");
const fonts = [
  [
    "IBMMono.ttf",
    "https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexmono/IBMPlexMono-Regular.ttf",
  ],
  [
    "IBMMono-OFL.txt",
    "https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexmono/OFL.txt",
  ],
  [
    "InstrumentSerif-Regular.ttf",
    "https://raw.githubusercontent.com/google/fonts/main/ofl/instrumentserif/InstrumentSerif-Regular.ttf",
  ],
  [
    "InstrumentSerif-Italic.ttf",
    "https://raw.githubusercontent.com/google/fonts/main/ofl/instrumentserif/InstrumentSerif-Italic.ttf",
  ],
  [
    "Inter.ttf",
    "https://raw.githubusercontent.com/google/fonts/main/ofl/inter/Inter%5Bopsz%2Cwght%5D.ttf",
  ],
  [
    "InstrumentSerif-OFL.txt",
    "https://raw.githubusercontent.com/google/fonts/main/ofl/instrumentserif/OFL.txt",
  ],
  [
    "Inter-OFL.txt",
    "https://raw.githubusercontent.com/google/fonts/main/ofl/inter/OFL.txt",
  ],
];
await mkdir(path.join(root, "public/fonts"), { recursive: true });
for (const [name, url] of fonts) {
  const target = path.join(root, "public/fonts", name);
  try {
    await access(target);
    continue;
  } catch {}
  const response = await fetch(url);
  if (!response.ok)
    throw new Error(`Could not download ${name}: HTTP ${response.status}`);
  await writeFile(target, Buffer.from(await response.arrayBuffer()));
  console.log(`Saved ${name}`);
}
for (const script of ["scripts/audio.mjs", "scripts/prepare-music.mjs"]) {
  const result = spawnSync(process.execPath, [script], {
    cwd: root,
    stdio: "inherit",
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log(
  "Ready. npm run dev opens Studio; npm run render produces the 30 second master.",
);
