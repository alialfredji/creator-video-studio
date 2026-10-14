import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";
import { palette } from "./story.mjs";

loadFont({
  family: "Studio Serif",
  url: staticFile("fonts/InstrumentSerif-Regular.ttf"),
  weight: "400",
});
loadFont({
  family: "Studio Serif",
  url: staticFile("fonts/InstrumentSerif-Italic.ttf"),
  weight: "400",
  style: "italic",
});
loadFont({
  family: "Studio Sans",
  url: staticFile("fonts/Inter.ttf"),
  weight: "100 900",
});
loadFont({
  family: "Studio Mono",
  url: staticFile("fonts/IBMMono.ttf"),
  weight: "400",
});

export const theme = {
  ...palette,
  serif: "Studio Serif, Georgia, serif",
  sans: "Studio Sans, Arial, sans-serif",
};
export type VideoProps = { brand: string; conclusion: string; audio: boolean };
