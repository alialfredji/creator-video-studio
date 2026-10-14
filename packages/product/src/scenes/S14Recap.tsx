import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { LogoSting } from '../lib/sting';
import { Dot, LOGO_DOT_D, LOGO_HANDOFF, logoDotCentre } from '../lib/Logo';
import { font, ms } from '../theme';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const SIZE = 110;
/** Vertically centred: the words are the whole frame now. */
const TOP = 480;
/** Baseline offset from the line's top, as a fraction of font size. Tuned on a still. */
const BASELINE = 0.8;
const STOP = Math.round(SIZE * 0.17);
const GAP = 5;

/**
 * Each word is right-aligned to a fixed edge, so its full stop sits at a KNOWN
 * position — which is where the flight to the logo starts. Word widths only
 * affect how far left each word extends. Edges tuned on a rendered still.
 */
const WORDS = [
  { text: 'Remember', right: 679, at: 2 },
  { text: 'Understand', right: 1351, at: 8 },
  { text: 'Create', right: 1777, at: 14 },
];

export const FLY = 30;

/**
 * SCENE 14 — Recap, then the signature move: the three gradient full stops lift
 * off "Remember. Understand. Create." and fly together to become the Mysocial mark.
 */
export const S14Recap: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const leave = interpolate(frame, [FLY - 2, FLY + 10], [0, 1], { ...clamp, easing: Easing.bezier(0.4, 0, 1, 1) });
  const handoffD = LOGO_HANDOFF.size * LOGO_DOT_D;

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
          {/* the reveal: a build as the stops fly, a bloom as they become the mark (lib/sting.tsx) */}
          <LogoSting at={FLY + 18} />
        </>
      }
    >
      {WORDS.map((w, i) => {
        const inP = spring({ frame: frame - w.at, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });
        const stopPop = spring({
          frame: frame - w.at - 3,
          fps,
          config: { damping: 11, mass: 0.45, stiffness: 200 },
          durationInFrames: 14,
        });

        // Flight: from the end of the word to this dot's place in the mark.
        const fly = spring({
          frame: frame - FLY - [2, 0, 4][i],
          fps,
          config: { damping: 200, mass: 0.9, stiffness: 90 },
          durationInFrames: 22,
        });
        const from = { x: w.right + GAP + STOP / 2, y: TOP + SIZE * BASELINE - STOP / 2 };
        const to = logoDotCentre(i, LOGO_HANDOFF.cx, LOGO_HANDOFF.cy, LOGO_HANDOFF.size);
        const d = interpolate(fly, [0, 1], [STOP, handoffD]);
        // Arc slightly upward mid-flight rather than travelling in a straight line.
        const lift = Math.sin(fly * Math.PI) * -60;

        return (
          <React.Fragment key={w.text}>
            <div
              style={{
                position: 'absolute',
                right: 1920 - w.right,
                top: TOP,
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
