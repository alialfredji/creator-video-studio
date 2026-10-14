import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { kitTheme } from '../../../kit/theme';
import { AnswerSpec, LineBeat, Timing, beatTiming } from '../spec';
import { AnswerStage, CHAR, RiseLines, fitBlock, useLayout } from './stage';

/**
 * One sentence, kinetic type: balanced lines rise out of their masks (8 frames, 2 apart), the
 * full stop lands the accent, the line holds its headline reading time (spec.ts), hard cut.
 * `night` is the film's one dark beat, the escalation: it slams in a touch larger with a thump.
 */
export const LineScene: React.FC<{ beat: LineBeat; spec: AnswerSpec }> = ({ beat, spec }) => {
  const L = useLayout();
  const theme = kitTheme(beat.night ? 'night' : 'light');
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = beatTiming(beat, spec) as Extract<Timing, { kind: 'line' }>;
  const { lines, size } = fitBlock(beat.words, { maxSize: (L.tall ? 112 : 124) * L.k, width: L.textW, height: L.box.height * 0.8, charW: CHAR.headline, lh: 1.12, maxLines: 4 });
  const landed = t.land + 2 * (lines.length - 1);
  const slam = beat.night ? spring({ frame, fps, config: { damping: 18, mass: 0.9, stiffness: 320 }, durationInFrames: 12 }) : 1;
  return (
    <AnswerStage
      theme={theme.name}
      sfx={
        <>
          {lines.map((_, i) => (
            <Sfx key={i} src={asmr.swishSoft} at={i * 2} volume={0.22} />
          ))}
          {beat.night ? <Sfx src={asmr.thump} at={t.land - 2} volume={0.42} /> : null}
          <Sfx src={asmr.pop(beat.night ? 5 : 2)} at={landed + 2} volume={beat.night ? 0.5 : 0.4} />
        </>
      }
    >
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', scale: String(beat.night ? 1.12 - 0.12 * slam : 1) }}>
        <RiseLines lines={lines} size={size} theme={theme} />
      </div>
    </AnswerStage>
  );
};
