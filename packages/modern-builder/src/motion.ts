import { Easing, interpolate } from "remotion";

export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const progress = (time: number, from: number, to: number) =>
  clamp((time - from) / (to - from));
export const ease = (time: number, from: number, to: number) =>
  Easing.bezier(0.22, 1, 0.36, 1)(progress(time, from, to));
export const smooth = (time: number, from: number, to: number) =>
  Easing.inOut(Easing.cubic)(progress(time, from, to));
export const key = (time: number, points: number[], values: number[]) =>
  interpolate(time, points, values, {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
