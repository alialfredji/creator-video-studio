import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr, whoosh } from '../../lib/asmr';
import { clamp, FullStop, KitProps, KitScene, splitWord, WordRow } from '../KitScene';
import { KitTheme, fitHero, kitTheme, useStage } from '../theme';

/**
 * Split — one word is sliced along its middle: a thin accent line draws
 * through it, the top half slides left and the bottom half right, and the
 * next word rises out of the gap. `text` is the word that's cut, `to` the one
 * revealed ("Idea." → "Post.").
 */
export const SPLIT_LEN = 56;

const CUT = 14; // the line finishes drawing
const OPEN = 16;

const Word: React.FC<{ theme: KitTheme; text: string; size: number }> = ({ theme, text, size }) => {
  const { word, stop } = splitWord(text);
  return (
    <WordRow theme={theme} size={size}>
      {word}
      {stop ? <FullStop theme={theme} typeSize={size} /> : null}
    </WordRow>
  );
};

export const Split: React.FC<KitProps & { to?: string }> = ({ text = 'Idea.', to = 'Post.', theme: name }) => {
  const theme = kitTheme(name);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stage = useStage();
  const size = Math.min(fitHero(text, stage.hero, stage.safeW), fitHero(to, stage.hero, stage.safeW));
  const top = stage.cy - size * 0.55;
  const mid = size * 0.5; // the cut, measured from the line's top
  const inP = spring({ frame, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
  const line = interpolate(frame, [4, CUT], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const lineOut = interpolate(frame, [OPEN + 2, OPEN + 10], [1, 0], clamp);
  const open = interpolate(frame, [OPEN, OPEN + 9], [0, 1], { ...clamp, easing: Easing.bezier(0.5, 0, 0.3, 1) });
  const shift = open * stage.width * 0.9;
  const reveal = spring({ frame: frame - OPEN - 6, fps, config: { damping: 14, mass: 0.5, stiffness: 180 }, durationInFrames: 16 });
  const half = (upper: boolean): React.CSSProperties => ({
    position: 'absolute',
    top,
    left: stage.cx,
    translate: `calc(-50% + ${upper ? -shift : shift}px) ${upper ? -open * 20 : open * 20}px`,
    clipPath: upper ? `inset(-50% -50% ${size * 1.2 - mid}px -50%)` : `inset(${mid}px -50% -50% -50%)`,
    opacity: inP,
  });

  return (
    <KitScene
      theme={theme}
      blur={6}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={4} volume={0.3} />
          <Sfx src={whoosh.fast.src} at={Math.max(0, OPEN + 4 - Math.round(whoosh.fast.peak * 30))} volume={0.45} />
          <Sfx src={asmr.pop(3)} at={OPEN + 6} volume={0.4} />
        </>
      }
    >
      <AbsoluteFill>
        <div
          style={{
            position: 'absolute',
            top: top + size * 0.05,
            left: stage.cx,
            translate: `-50% ${(1 - reveal) * size * 0.45}px`,
            scale: String(0.8 + 0.2 * Math.min(1, reveal)),
            opacity: Math.min(1, reveal * 1.5),
          }}
        >
          <Word theme={theme} text={to} size={size} />
        </div>
        {open < 1 ? (
          <>
            <div style={{ ...half(true), height: size * 1.2 }}>
              <Word theme={theme} text={text} size={size} />
            </div>
            <div style={{ ...half(false), height: size * 1.2 }}>
              <Word theme={theme} text={text} size={size} />
            </div>
          </>
        ) : null}
        <div
          style={{
            position: 'absolute',
            top: top + mid - 2 * stage.k,
            left: stage.cx - stage.safeW / 2,
            width: stage.safeW * line,
            height: 4 * stage.k,
            borderRadius: 4,
            background: theme.name === 'electric' ? theme.accentInk : `linear-gradient(90deg, #56CCF2, #256EFF)`,
            boxShadow: theme.name === 'night' ? '0 0 18px rgba(61,155,249,0.8)' : undefined,
            opacity: lineOut,
          }}
        />
      </AbsoluteFill>
    </KitScene>
  );
};
