import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';

/**
 * Letters rise into place one at a time. With the scene's camera motion blur
 * each letter smears vertically as it arrives — the reference edit's title
 * move, rebuilt.
 */
export const RiseText: React.FC<{
  text: string;
  start?: number;
  /** Frames between letters. */
  stagger?: number;
  style?: React.CSSProperties;
}> = ({ text, start = 0, stagger = 1.4, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <span style={{ display: 'inline-block', whiteSpace: 'pre', ...style }}>
      {[...text].map((ch, i) => {
        const p = spring({
          frame: frame - start - i * stagger,
          fps,
          config: { damping: 200, mass: 0.5, stiffness: 180 },
          durationInFrames: 14,
        });
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              opacity: p,
              translate: `0px ${(1 - p) * 0.5}em`,
            }}
          >
            {ch}
          </span>
        );
      })}
    </span>
  );
};

/** Whole words appearing one after another — used for type-on lines. */
export const WordsIn: React.FC<{
  text: string;
  start?: number;
  /** Frames between words. */
  every?: number;
  style?: React.CSSProperties;
}> = ({ text, start = 0, every = 3, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(' ');

  return (
    <span style={style}>
      {words.map((w, i) => {
        const p = spring({
          frame: frame - start - i * every,
          fps,
          config: { damping: 200, mass: 0.5 },
          durationInFrames: 10,
        });
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              opacity: p,
              translate: `0px ${(1 - p) * 0.3}em`,
              marginRight: i < words.length - 1 ? '0.26em' : 0,
            }}
          >
            {w}
          </span>
        );
      })}
    </span>
  );
};
