import React from 'react';
import { SAFE } from '../../lib/canvas';

/**
 * Talking-head films (ADR-005): the speech transcript is the timeline.
 *
 * A take (scripts/take.mjs) gives the film its words with times, its face
 * boxes and its source. An edit is a list of beats, each anchored to a phrase
 * Mustafa says; the resolver turns phrases into frames. Nothing in a film is
 * placed by frame number.
 */

export type Word = { text: string; startMs: number; endMs: number };

export type Face = { ms: number; face: { x: number; y: number; w: number; h: number } | null };

export type Take = {
  slug: string;
  /** Path under public/. */
  source: string;
  width: number;
  height: number;
  fps: number;
  durationMs: number;
  faces: Face[];
  captions: Word[];
  /** A stand-in take (a script's estimated timings over an older recording): the presenter plays muted. */
  muted?: boolean;
  /** A voice-over (no picture, scripts/take.mjs on an audio file): a faceless film plays it under its graphics. */
  voice?: boolean;
  /** Time past the recording's end, so the last graphic (an end card) can hold: the window freezes on the last frame and fades out. */
  tailMs?: number;
  /** Where the median face centre sits in the split window, as a share of its height (default 0.48). Lower it for a take framed close, so the hair clears the window's top. */
  faceY?: number;
};

/** What a graphic gets: where phrases fall inside its beat, and how long it runs. */
export type GraphicProps = {
  /** Frame, relative to the beat's start, on which this phrase's first word is spoken. Throws if the phrase isn't in the beat's stretch of the transcript. */
  at: (phrase: string) => number;
  /** Length of the beat in frames. */
  frames: number;
  /** The film frame the beat starts on (to place a moment on something outside the beat, like the music's beat grid). */
  start: number;
};

/**
 * How the presenter is framed during a beat (Mustafa, 2026-10-11: "sometimes I
 * want to have me fully in the frame, sometimes I want you to zoom in").
 * split: the window under the graphic. full: the take fills the canvas as
 * recorded. zoom: the take fills the canvas, pushed in on the face. The
 * camera moves between framings over FRAMING_MOVE frames instead of cutting.
 */
export type Layout = 'split' | 'full' | 'zoom' | 'none';

export type Beat = {
  id: string;
  /** The phrase the beat starts on: its first word's frame is the cut. */
  from: string;
  /** Default 'split'. A 'full' or 'zoom' beat usually has no graphic; 'none' has no presenter at all (faceless films). */
  layout?: Layout;
  graphic?: React.FC<GraphicProps>;
  /** Frames to hold when the film has no transcript yet (a faceless film before its voice-over). Ignored once `from` resolves. */
  hold?: number;
};

export type ResolvedBeat = Beat & { start: number; frames: number; wordIndex: number };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']+/g, ' ').trim();

/** Index of the first word of `phrase` in `words`, searching from `fromIndex`. -1 if absent. */
export const findPhrase = (words: Word[], phrase: string, fromIndex = 0): number => {
  const target = norm(phrase).split(' ');
  for (let i = fromIndex; i <= words.length - target.length; i++) {
    let ok = true;
    for (let k = 0; k < target.length; k++) {
      if (norm(words[i + k].text) !== target[k]) { ok = false; break; }
    }
    if (ok) return i;
  }
  return -1;
};

export const msToFrame = (ms: number, fps: number) => Math.round((ms / 1000) * fps);

/**
 * Turn the edit into frames. Beats are searched in order, each from where the
 * previous one started, so a phrase that occurs twice ("Then") resolves to the
 * next occurrence. A phrase that isn't in the transcript throws with the phrase
 * named, never a silent frame 0.
 */
export const resolveBeats = (take: Take, beats: Beat[]): ResolvedBeat[] => {
  const words = take.captions;
  const total = msToFrame(take.durationMs + (take.tailMs ?? 0), take.fps);
  const out: ResolvedBeat[] = [];
  let cursor = 0;
  if (words.length === 0) {
    // No voice yet: beats run back to back for their `hold`.
    let at = 0;
    beats.forEach((b) => {
      if (!b.hold) throw new Error(`Beat "${b.id}": no transcript and no hold`);
      out.push({ ...b, start: at, frames: b.hold, wordIndex: 0 });
      at += b.hold;
    });
    return out;
  }
  beats.forEach((b, i) => {
    const idx = findPhrase(words, b.from, cursor);
    if (idx < 0) throw new Error(`Beat "${b.id}": phrase not in the transcript after word ${cursor}: "${b.from}"`);
    const start = i === 0 ? 0 : msToFrame(words[idx].startMs, take.fps);
    out.push({ ...b, start, frames: 0, wordIndex: idx });
    cursor = idx;
  });
  out.forEach((b, i) => {
    const end = i + 1 < out.length ? out[i + 1].start : total;
    b.frames = end - b.start;
  });
  return out;
};

/** The `at()` a beat hands its graphic: phrases resolve inside this beat's stretch, relative to its start. */
export const beatAt = (take: Take, beat: ResolvedBeat) => (phrase: string) => {
  if (take.captions.length === 0) return Math.round(beat.frames * 0.35); // no voice yet: land parts a third of the way in
  const idx = findPhrase(take.captions, phrase, beat.wordIndex);
  if (idx < 0) throw new Error(`Beat "${beat.id}": phrase not in the transcript from word ${beat.wordIndex}: "${phrase}"`);
  return msToFrame(take.captions[idx].startMs, take.fps) - beat.start;
};

/**
 * Split-screen layout on 1080×1920 (Mustafa, 2026-10-11: "we start with split
 * screen"). The graphic sits in the top of the safe area, the captions in a
 * band under it, the presenter in a rounded window below; the window may run
 * into the platform's bottom zone because nothing readable is in it.
 */
export const LAYOUT = {
  panel: { left: SAFE.left, top: SAFE.top, width: SAFE.right - SAFE.left, height: 670 },
  /** The faceless ('none') panel: the whole canvas, so kit scenes (which centre on SAFE themselves) work as beats. */
  panelFull: { left: 0, top: 0, width: 1080, height: 1920 },
  caption: { cy: 985, size: 76 },
  /** Captions over a full-frame or zoomed take: at the bottom of the safe area, white, below the chin (1330 sat on his mouth in the zoom, cut 4). */
  captionOver: { cy: 1385, size: 84 },
  window: { left: SAFE.left, top: 1050, width: SAFE.right - SAFE.left, height: 760, radius: 44 },
} as const;

export const PANEL_CX = LAYOUT.panel.width / 2;
export const PANEL_CY = LAYOUT.panel.height / 2;

/**
 * Where to put the source inside the window so the head sits at a fixed
 * point: the window's width is filled, and the median face centre lands at
 * (50%, 48%) of the window (42% clipped the top of his head when he leaned in). Static for the whole film; the handheld drift in
 * the first take was ±130 px of 1080, which the window absorbs.
 */
export const medianFace = (take: Take) => {
  const faces = take.faces.filter((f) => f.face).map((f) => f.face!);
  if (faces.length === 0) throw new Error(`Take "${take.slug}" has no face samples`);
  const med = (xs: number[]) => xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  return { cx: med(faces.map((f) => f.x + f.w / 2)), cy: med(faces.map((f) => f.y + f.h / 2)), h: med(faces.map((f) => f.h)) };
};

/** A framing: the rectangle the take shows through, and where the take sits inside it. */
export type Framing = { left: number; top: number; width: number; height: number; radius: number; scale: number; x: number; y: number };

export const FRAMING_MOVE = 16;

/** Frames the camera takes to move between two framings. */
export const framing = (take: Take, layout: Layout, canvas: { width: number; height: number }): Framing => {
  if (layout === 'none') return { left: 0, top: 0, width: 0, height: 0, radius: 0, scale: 1, x: 0, y: 0 };
  const face = medianFace(take);
  if (layout === 'split') {
    const w = LAYOUT.window;
    // Fill the width, and push in just enough that centring the face leaves no edge of the take inside
    // the window: no-idea's face sat 70 px left of centre in a 1440-wide take, and a black strip showed.
    const scale = Math.max(w.width / take.width, w.width / 2 / Math.min(face.cx, take.width - face.cx));
    const x = Math.min(0, Math.max(w.width - take.width * scale, w.width / 2 - face.cx * scale));
    const y = Math.min(0, Math.max(w.height - take.height * scale, w.height * (take.faceY ?? 0.48) - face.cy * scale));
    return { left: w.left, top: w.top, width: w.width, height: w.height, radius: w.radius, scale, x, y };
  }
  if (layout === 'full') {
    const scale = Math.max(canvas.width / take.width, canvas.height / take.height);
    return { left: 0, top: 0, width: canvas.width, height: canvas.height, radius: 0, scale, x: (canvas.width - take.width * scale) / 2, y: (canvas.height - take.height * scale) / 2 };
  }
  // zoom: a push-in on the face, kept inside the source so no edge shows. 1.38 was "too zoomed in" (cut 4).
  const scale = Math.max(canvas.width / take.width, canvas.height / take.height) * 1.15;
  const x = Math.min(0, Math.max(canvas.width - take.width * scale, canvas.width / 2 - face.cx * scale));
  // The face at 54% of the height leaves the top band (safe top to about y 600) for an OverTitle; at 44%
  // the title sat on his head (cut 3).
  const y = Math.min(0, Math.max(canvas.height - take.height * scale, canvas.height * 0.54 - face.cy * scale));
  return { left: 0, top: 0, width: canvas.width, height: canvas.height, radius: 0, scale, x, y };
};

export const lerpFraming = (a: Framing, b: Framing, t: number): Framing => {
  const o = {} as Framing;
  for (const k of Object.keys(a) as Array<keyof Framing>) o[k] = a[k] + (b[k] - a[k]) * t;
  return o;
};

/** The presenterCrop of the first cut, kept for Studio props. */
export const presenterCrop = (take: Take) => framing(take, 'split', { width: 1080, height: 1920 });

/** One caption page per spoken word, held until the next word starts (capped), so the band never flickers empty mid-sentence. */
export const wordPages = (words: Word[], fps: number, maxHoldMs = 1400) =>
  words.map((w, i) => {
    const next = words[i + 1]?.startMs ?? w.endMs + 600;
    const endMs = Math.min(next, w.startMs + maxHoldMs);
    return { text: w.text, from: msToFrame(w.startMs, fps), frames: Math.max(1, msToFrame(endMs, fps) - msToFrame(w.startMs, fps)) };
  });
