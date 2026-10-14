/**
 * The tribute ad's clock is the song's. FROZEN while scene agents work.
 *
 * Track: "Majestic AMBIENT Background Music Free Download.mp3" (Mustafa, 2026-10-12; the title is not a
 * licence, so confirm the source before a paid launch). public/music is git-ignored; recreate the bed with
 *   ffmpeg -i "<source>.mp3" -ar 48000 -c:a pcm_s16le public/music/majestic-ambient.wav
 *
 * Mapped 2026-10-12 with numpy (spectral flux by band, a beat-grid fit over 46–122 s):
 * - 115.0 BPM, so a beat is 15.652 frames at 30 fps. Kick on beats 1 and 3, snare/clap on 2 and 4.
 * - The song's biggest section runs 16 bars from the kick at 88.35 s. The film starts on that kick
 *   (film frame 0 = the drop) and is never cut: the song plays straight through to its own ending.
 * - Film beats 0–63: the full section (kick on every beat). 64–71: the outro (lighter). Beat 72: the
 *   drums stop and the last chord rings out to silence about 3 s later. The logo lands on beat 72.
 *
 * Every cut lands on a beat: `beat(n)` is the film frame of beat n. Bars start on beats 0, 4, 8…;
 * the chords change every 8 beats (0, 8, 16…).
 */
export const FPS = 30;
export const BPM = 115;
/** Frames per beat (15.652). */
export const BEAT = (60 / BPM) * FPS;
/** Film frame of beat `n` (fractional beats allowed: 0.5 is the off-beat). */
export const beat = (n: number) => Math.round(n * BEAT);

/** Where the film sits in the song: song seconds at film frame 0. */
export const MUSIC = { src: 'music/majestic-ambient.wav', from: 88.345 } as const;

export type SceneKey = 'creators' | 'machines' | 'memory' | 'understood' | 'foryou' | 'next' | 'end';

/** Each scene's [first beat, end beat) on the film's clock. The end card holds 5.75 beats (90 frames) past 72. */
export const SCENE_BEATS: Record<SceneKey, readonly [number, number]> = {
  creators: [0, 16],
  machines: [16, 28],
  memory: [28, 36],
  understood: [36, 48],
  foryou: [48, 64],
  next: [64, 72],
  end: [72, 77.75],
};

export const SCENE_ORDER: SceneKey[] = ['creators', 'machines', 'memory', 'understood', 'foryou', 'next', 'end'];

/** A scene's length in frames. */
export const sceneLen = (k: SceneKey) => beat(SCENE_BEATS[k][1]) - beat(SCENE_BEATS[k][0]);

/**
 * A scene's local clock: `b(n)` is the scene-relative frame of the scene's n-th beat (b(0) = 0, the
 * scene's first frame), so a scene can place everything on the music without knowing where it sits.
 * `B(n)` takes an absolute film beat instead (the beats in script.ts).
 */
export const clock = (k: SceneKey) => {
  const start = SCENE_BEATS[k][0];
  return {
    len: sceneLen(k),
    b: (n: number) => beat(start + n) - beat(start),
    B: (n: number) => beat(n) - beat(start),
  };
};

export const FILM_FRAMES = beat(SCENE_BEATS.end[1]);
