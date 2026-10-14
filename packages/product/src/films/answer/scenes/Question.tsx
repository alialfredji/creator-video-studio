import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { kitTheme } from '../../../kit/theme';
import { logoGradient } from '../../../theme';
import { QuestionBeat } from '../spec';
import { AnswerStage, CHAR, clamp, fitBlock, useLayout } from './stage';

/**
 * The title card: the search phrase verbatim, stacked lowercase, heavy and tight (the talking-head
 * hook titles: BR Sonoma 900, -0.06em, line-height 0.86), complete on frame 0 so the first frame is
 * the thumbnail. On the house ground it is set in ink; the `accent` phrase carries the mark's
 * gradient, the frame's one accent. A slow push for the whole hold; a soft landing on frame 0 so the
 * film does not open on silence.
 */
export const QuestionScene: React.FC<{ beat: QuestionBeat }> = ({ beat }) => {
  const L = useLayout();
  const theme = kitTheme('light');
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const text = beat.words.toLowerCase();
  const { lines, size } = fitBlock(text, { maxSize: (L.tall ? 136 : 200) * L.k, width: L.textW, height: L.box.height * 0.8, charW: CHAR.hook, lh: 0.86, maxLines: 4, extra: 0.1 });
  // Which words carry the accent: the `accent` phrase, found once in the question's words.
  const words = text.split(/\s+/);
  const accent = new Set<number>();
  if (beat.accent) {
    const target = beat.accent.toLowerCase().split(/\s+/);
    for (let i = 0; i + target.length <= words.length; i++) {
      if (target.every((w, k) => words[i + k] === w)) {
        target.forEach((_, k) => accent.add(i + k));
        break;
      }
    }
  }
  const push = interpolate(frame, [0, Math.max(1, durationInFrames)], [1, 1.035], clamp);
  let index = 0;
  return (
    <AnswerStage
      sfx={
        <>
          <Sfx src={asmr.pop(1)} at={0} volume={0.24} />
          <Sfx src={asmr.tick(2)} at={1} volume={0.18} />
        </>
      }
    >
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', scale: String(push) }}>
        {lines.map((line, i) => (
          <div key={i} style={{ display: 'flex', fontSize: size, fontWeight: 900, letterSpacing: '-0.06em', lineHeight: 0.86, whiteSpace: 'pre', color: theme.ink }}>
            {line.split(' ').map((w, j, arr) => {
              const on = accent.has(index++);
              return (
                <span key={j} style={on ? { background: logoGradient, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' } : undefined}>
                  {w}
                  {j < arr.length - 1 ? ' ' : ''}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </AnswerStage>
  );
};
