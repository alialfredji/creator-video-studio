import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { font, ms } from '../../../theme';
import { Beat, FRAMING_MOVE, LAYOUT, Take, Word, msToFrame, resolveBeats } from '../lib';

/**
 * Subtitles (Mustafa, 2026-10-12, on cut 1's yellow highlighter: "I don't like the yellow text captions
 * … I like simple, basic captions. They don't animate so much … just easy to read. Just like … movie
 * subtitles, but no background color"). A line of his words (lines.ts, by hand, in his phrasing) appears
 * whole as he starts it and stays until the next: no word-by-word build, no highlight, no pop. Ink on
 * the band between graphic and window in the split; white with a soft shadow, low in the safe area,
 * over a full or zoomed take. Around a camera move the line fades out and back in like TalkFilm's, and
 * nothing shows past the end of the recording.
 */

const MAX_WORDS = 3;
const MAX_CHARS = 18;
/** A pause longer than this starts a new line. */
const GAP_MS = 300;
/** A line stays up at most this long after its last word starts, so nothing hangs over a long pause. */
const HOLD_MS = 1400;

type Line = { text: string; words: Array<Word & { from: number }>; from: number; to: number };

/** "transcript," → "transcript"; questions keep their mark. */
const shown = (t: string) => t.replace(/[,.;:]+$/, '');

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9']+/g, '');

/**
 * Group the words into lines. With `authored` (one string per line, his words in order) the lines
 * follow his phrasing, and a line whose words don't match the transcript throws with the line named;
 * without it, lines break at punctuation, at a pause over GAP_MS, or at MAX_WORDS / MAX_CHARS.
 */
export const captionLines = (words: Word[], fps: number, authored?: string[]): Line[] => {
  const lines: Line[] = [];
  if (authored) {
    let i = 0;
    for (const text of authored) {
      const want = text.split(/\s+/).filter(Boolean);
      const got = words.slice(i, i + want.length);
      if (got.length < want.length || want.some((w, k) => norm(w) !== norm(got[k].text))) {
        throw new Error(`Caption line "${text}" doesn't match the transcript at word ${i}: "${got.map((w) => w.text).join(' ')}"`);
      }
      lines.push({ text, words: got.map((w) => ({ ...w, from: msToFrame(w.startMs, fps) })), from: msToFrame(got[0].startMs, fps), to: 0 });
      i += want.length;
    }
    if (i !== words.length) throw new Error(`Caption lines end at word ${i} of ${words.length}: "${words.slice(i).map((w) => w.text).join(' ')}" has no line`);
  } else {
    let cur: Line | null = null;
    words.forEach((w, i) => {
      const prev = words[i - 1];
      const chars = cur ? cur.words.reduce((n, x) => n + shown(x.text).length + 1, 0) + shown(w.text).length : 0;
      const breakHere =
        !cur ||
        cur.words.length >= MAX_WORDS ||
        chars > MAX_CHARS ||
        (prev && /[.,?!]$/.test(prev.text)) ||
        (prev && w.startMs - prev.endMs > GAP_MS);
      if (breakHere) {
        cur = { text: '', words: [], from: msToFrame(w.startMs, fps), to: 0 };
        lines.push(cur);
      }
      cur!.words.push({ ...w, from: msToFrame(w.startMs, fps) });
      cur!.text = cur!.words.map((x) => x.text).join(' ');
    });
  }
  lines.forEach((l, i) => {
    const next = lines[i + 1];
    const last = l.words[l.words.length - 1];
    const cap = msToFrame(last.startMs + HOLD_MS, fps);
    l.to = Math.min(next ? next.from : msToFrame(last.endMs + 600, fps), cap);
  });
  return lines;
};

/** Which framing the camera is in on this frame, as TalkFilm's useCamera decides it. */
const useOver = (take: Take, beats: Beat[]) => {
  const frame = useCurrentFrame();
  const resolved = React.useMemo(() => resolveBeats(take, beats), [take, beats]);
  const i = Math.max(0, resolved.findIndex((b, k) => frame >= b.start && (k === resolved.length - 1 || frame < resolved[k + 1].start)));
  const cur = resolved[i];
  const prev = resolved[i - 1];
  const isOver = (l?: string) => (l ?? 'split') !== 'split' && l !== 'none';
  const to = isOver(cur?.layout);
  if (!prev || (prev.layout ?? 'split') === (cur.layout ?? 'split')) return { over: to ? 1 : 0, opacity: 1 };
  const t = interpolate(frame - cur.start, [0, FRAMING_MOVE], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  if (t >= 1) return { over: to ? 1 : 0, opacity: 1 };
  const from = isOver(prev.layout);
  // Out over the first 30% of the move, back over the last 20% (TalkFilm, cut 6 of "Stay consistent").
  const opacity = t < 0.3 ? 1 - t / 0.3 : t > 0.8 ? (t - 0.8) / 0.2 : 0;
  return { over: (t < 0.5 ? from : to) ? 1 : 0, opacity };
};

export const PhraseCaptions: React.FC<{ take: Take; beats: Beat[]; lines?: string[] }> = ({ take, beats, lines: authored }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = React.useMemo(() => captionLines(take.captions, fps, authored), [take, fps, authored]);
  const { over, opacity } = useOver(take, beats);
  const line = lines.find((l) => frame >= l.from && frame < l.to);
  if (!line || frame >= Math.floor((take.durationMs / 1000) * take.fps)) return null;
  const white = over > 0.5;
  const size = white ? 66 : 62;
  const cy = white ? LAYOUT.captionOver.cy : LAYOUT.caption.cy;
  return (
    <div
      style={{
        position: 'absolute',
        left: 60,
        right: 60,
        top: cy - size * 0.66,
        textAlign: 'center',
        fontFamily: font.sans,
        fontSize: size,
        fontWeight: 600,
        letterSpacing: '-0.02em',
        lineHeight: 1.2,
        color: white ? ms.white : ms.ink,
        textShadow: white ? '0 2px 4px rgba(0,0,0,0.55), 0 4px 18px rgba(0,0,0,0.35)' : 'none',
        opacity,
      }}
    >
      {line.text}
    </div>
  );
};
