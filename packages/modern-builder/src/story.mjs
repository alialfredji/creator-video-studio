export const video = { width: 1920, height: 1080, fps: 30, seconds: 30 };
export const chapters = [
  { id: "Scattered", from: 0, to: 4 },
  { id: "Friction", from: 4, to: 9 },
  { id: "Organize", from: 9, to: 16 },
  { id: "Flow", from: 16, to: 24 },
  { id: "Resolve", from: 24, to: 30 },
];
export const palette = {
  teal: "#0a424d",
  deep: "#06313d",
  ivory: "#faf7ed",
  yellow: "#f5e84b",
  pink: "#ff4ba3",
  aqua: "#80dcd9",
};
export const steps = ["CAPTURE", "DECIDE", "DO", "REVIEW", "DONE"];
export const tasks = [
  { label: "IDEA", x: 280, y: 720, rotate: -14, size: 160 },
  { label: "INBOX", x: 770, y: 775, rotate: 12, size: 190 },
  { label: "RESEARCH", x: 1240, y: 820, rotate: -9, size: 230 },
  { label: "DRAFT", x: 470, y: 940, rotate: 8, size: 185 },
  { label: "REVIEW", x: 1030, y: 960, rotate: -12, size: 190 },
  { label: "SHIP", x: 1590, y: 890, rotate: 16, size: 165 },
];
export const reviewFrames = [
  0, 45, 105, 150, 225, 270, 345, 435, 480, 555, 660, 720, 780, 855, 899,
];
export const cues = [
  { time: 0.3, type: "arrival" },
  { time: 4, type: "dive" },
  { time: 9, type: "sweep" },
  { time: 10.8, type: "connect" },
  { time: 11.2, type: "connect" },
  { time: 11.6, type: "connect" },
  { time: 12, type: "connect" },
  { time: 16.3, type: "start" },
  { time: 18.8, type: "done" },
  { time: 21.8, type: "done" },
  { time: 24, type: "surface" },
  { time: 26.3, type: "resolve" },
];
