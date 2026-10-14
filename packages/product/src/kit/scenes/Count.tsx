import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { font } from '../../theme';
import { clamp, FullStop, KitProps, KitScene } from '../KitScene';
import { kitTheme, useStage } from '../theme';

/**
 * Count — an odometer. Each digit is a reel of 0–9 that spins down to its
 * value, the right-most digit spinning longest, with a small overshoot as it
 * locks; separators ride along. `text` is the value exactly as it should read
 * ("2,164,673", "17×", "247"); `label` is an optional line under it.
 *
 * Truth rule (SKILL.md): a number only goes in here from a film's facts file,
 * with its source. The catalogue default is the year, not a claim.
 */
export const COUNT_LEN = 56;

const SPIN_FROM = 2;
const SPIN_TO = 30;

export const Count: React.FC<KitProps & { label?: string }> = ({ text = '2026', label, theme: name }) => {
  const theme = kitTheme(name);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stage = useStage();
  const chars = [...text];
  const digits = chars.filter((c) => /\d/.test(c)).length;
  const size = Math.min(stage.hero * 1.35, stage.safeW / (chars.length * 0.62 + 0.4));
  const labelIn = spring({ frame: frame - SPIN_TO + 4, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });
  let d = 0;

  return (
    <KitScene
      theme={theme}
      blur={6}
      sfx={
        <>
          {Array.from({ length: 12 }, (_, k) => (
            <Sfx key={k} src={asmr.tick(k)} at={SPIN_FROM + Math.round(k * k * 0.19)} volume={0.12 + k * 0.01} />
          ))}
          <Sfx src={asmr.pop(4)} at={SPIN_TO} volume={0.45} />
        </>
      }
    >
      <AbsoluteFill>
        <div
          style={{
            position: 'absolute',
            top: stage.cy - size * 0.6 - (label ? size * 0.25 : 0),
            left: stage.cx,
            translate: '-50% 0',
            display: 'flex',
            alignItems: 'baseline',
            fontFamily: font.sans,
            fontSize: size,
            fontWeight: 700,
            letterSpacing: '-0.04em',
            lineHeight: 1,
            color: theme.ink,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {chars.map((c, i) => {
            if (!/\d/.test(c)) return <span key={i}>{c}</span>;
            const k = digits - 1 - d++; // 0 = right-most
            const end = SPIN_TO - (digits - 1 - k) * 3;
            const turns = k === 0 ? 3 : 2;
            const target = Number(c);
            const p = interpolate(frame, [SPIN_FROM, end], [0, 1], { ...clamp, easing: Easing.bezier(0.2, 0.7, 0.2, 1.06) });
            const pos = p * (turns * 10 + target);
            return (
              <span key={i} style={{ position: 'relative', display: 'inline-block', height: '1em', overflow: 'hidden', maskImage: 'linear-gradient(transparent, #000 18%, #000 82%, transparent)' }}>
                <span style={{ visibility: 'hidden' }}>0</span>
                <span style={{ position: 'absolute', left: 0, right: 0, top: 0, translate: `0 ${-(pos % 10)}em`, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n, j) => (
                    <span key={j} style={{ height: '1em' }}>
                      {n}
                    </span>
                  ))}
                </span>
              </span>
            );
          })}
          <FullStop theme={theme} typeSize={size} style={{ scale: String(spring({ frame: frame - SPIN_TO, fps, config: { damping: 11, mass: 0.45, stiffness: 200 }, durationInFrames: 16 })) }} />
        </div>
        {label ? (
          <div
            style={{
              position: 'absolute',
              top: stage.cy + size * 0.55,
              left: stage.cx,
              translate: `-50% ${(1 - labelIn) * 20}px`,
              opacity: labelIn,
              width: stage.safeW,
              textAlign: 'center',
              fontFamily: font.sans,
              fontSize: 64 * stage.k,
              fontWeight: 600,
              letterSpacing: '-0.03em',
              color: theme.ink2,
            }}
          >
            {label}
          </div>
        ) : null}
      </AbsoluteFill>
    </KitScene>
  );
};
