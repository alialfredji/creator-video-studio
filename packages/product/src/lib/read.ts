/**
 * Reading time. Mustafa (2026-09-24): think about how long a sentence takes to
 * read for it to land. Every line the viewer must read stays fully legible for
 * at least 0.4 s plus 1 s per 20 characters (about 3 words a second), and
 * never less than 1.5 s. Text meant to be read as it types or streams reveals
 * no faster than READ_CPS. If a frame's text doesn't fit its time, cut words,
 * not time.
 */
export const READ_CPS = 20;

/** Frames `text` must stay fully legible (after it has finished arriving). */
export const readFrames = (text: string, fps = 30) => Math.ceil(Math.max(1.5, 0.4 + text.length / READ_CPS) * fps);

/** Frames to type or stream `text` at reading speed. */
export const revealFrames = (text: string, fps = 30) => Math.ceil((text.length / READ_CPS) * fps);
