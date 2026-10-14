import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../../../lib/Scene';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { LogoSting } from '../../../lib/sting';
import { Dot, LOGO_DOT_D, logoDotCentre } from '../../../lib/Logo';
import { font, ms } from '../../../theme';
import { FLY } from '../../../scenes/S14Recap';
import { REEL_HANDOFF, SAFE_CY } from '../layout';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/*
 * REEL 14 — Recap, vertically: "Remember. Understand. Create." stacked, each
 * word right-aligned to one edge so the three full stops sit in a column;
 * then the stops fly together and become the mark, with the choir reveal.
 * Same timing as the film (S14Recap).
 */

const SIZE = 146;
const LINE = 172;
/** The right edge every word ends on, so the stops line up. */
const RIGHT = 900;
const BASELINE = 0.8;
const STOP = Math.round(SIZE * 0.17);
const GAP = 6;
const TOP0 = SAFE_CY - (3 * LINE) / 2;
const WORDS = [
  { text: 'Remember', at: 2 },
  { text: 'Understand', at: 8 },
  { text: 'Create', at: 14 },
];

export const R14Recap: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const leave = interpolate(frame, [FLY - 2, FLY + 10], [0, 1], { ...clamp, easing: Easing.bezier(0.4, 0, 1, 1) });
  const handoffD = REEL_HANDOFF.size * LOGO_DOT_D;

  return (
    <Scene
      sfx={
        <>
          {WORDS.map((w, i) => (
            <React.Fragment key={w.text}>
              <Sfx src={asmr.tap(i)} at={w.at} volume={0.45} />
              <Sfx src={asmr.pop(1 + i)} at={w.at + 3} volume={0.55} />
            </React.Fragment>
          ))}
          <LogoSting at={FLY + 18} />
        </>
      }
    >
      {WORDS.map((w, i) => {
        const top = TOP0 + i * LINE;
        const inP = spring({ frame: frame - w.at, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });
        const stopPop = spring({ frame: frame - w.at - 3, fps, config: { damping: 11, mass: 0.45, stiffness: 200 }, durationInFrames: 14 });
        const fly = spring({ frame: frame - FLY - [2, 0, 4][i], fps, config: { damping: 200, mass: 0.9, stiffness: 90 }, durationInFrames: 22 });
        const from = { x: RIGHT + GAP + STOP / 2, y: top + SIZE * BASELINE - STOP / 2 };
        const to = logoDotCentre(i, REEL_HANDOFF.cx, REEL_HANDOFF.cy, REEL_HANDOFF.size);
        const d = interpolate(fly, [0, 1], [STOP, handoffD]);
        const lift = Math.sin(fly * Math.PI) * -60;
        return (
          <React.Fragment key={w.text}>
            <div
              style={{
                position: 'absolute',
                right: 1080 - RIGHT,
                top,
                fontFamily: font.sans,
                fontWeight: 700,
                fontSize: SIZE,
                lineHeight: 1,
                letterSpacing: '-0.045em',
                color: ms.ink,
                whiteSpace: 'nowrap',
                opacity: inP * (1 - leave),
                translate: `0px ${(1 - inP) * 30 - leave * 30}px`,
                filter: leave > 0 ? `blur(${leave * 12}px)` : undefined,
              }}
            >
              {w.text}
            </div>
            <Dot
              size={d}
              style={{
                position: 'absolute',
                left: interpolate(fly, [0, 1], [from.x, to.x]) - d / 2,
                top: interpolate(fly, [0, 1], [from.y, to.y]) - d / 2 + lift,
                scale: String(stopPop),
              }}
            />
          </React.Fragment>
        );
      })}
    </Scene>
  );
};
