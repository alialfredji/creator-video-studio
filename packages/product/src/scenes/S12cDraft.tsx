import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { nextIdea } from '../data/memory';
import { font, ms } from '../theme';
import { SAFE, SAFE_CY, useTall } from '../lib/canvas';

/**
 * SCENE 12c — What to post next, as its own frame: only the next step, the
 * draft set off as a quote, big. Mustafa (2026-09-25) cut the how-to line and
 * the two source pills: "just show the actual next step so it's much much
 * clearer". From data/memory.ts → nextIdea.
 */

const QUOTE = `“${nextIdea.hook}”`;
/**
 * 2.5 s. Mustafa (2026-09-25): "it's four seconds when it could be two and a
 * half". A quote he has just watched being asked for reads faster than the
 * general rule (lib/read.ts) assumes.
 */
export const DRAFT_LEN = Math.round(2.5 * 30);

export const S12cDraft: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tall = useTall();
  const at = (f: number) => spring({ frame: frame - f, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const label = at(0);
  const quote = at(1);

  return (
    <Scene
      blur={0}
      tone={ms.ice}
      vignette={false}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={2} volume={0.35} />
          <Sfx src={asmr.chimeLow} at={6} volume={0.35} />
        </>
      }
    >
      <AbsoluteFill style={{ justifyContent: 'center', padding: tall ? `0 ${1080 - SAFE.right + 40}px 0 ${SAFE.left + 40}px` : '0 200px', translate: tall ? `0px ${SAFE_CY - 960}px` : undefined, fontFamily: font.sans, color: ms.ink }}>
        <div style={{ fontSize: tall ? 54 : 52, fontWeight: 600, color: ms.grey, opacity: label }}>Post this next:</div>
        <div
          style={{
            marginTop: 28,
            borderLeft: `10px solid ${ms.logo.c}`,
            paddingLeft: tall ? 36 : 48,
            fontSize: tall ? 86 : 108,
            fontWeight: 700,
            letterSpacing: '-0.045em',
            lineHeight: 1.06,
            opacity: quote,
            translate: `0px ${(1 - quote) * 24}px`,
          }}
        >
          {QUOTE}
        </div>
      </AbsoluteFill>
    </Scene>
  );
};
