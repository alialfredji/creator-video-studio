import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { FullStop } from '../../../kit/KitScene';
import { kitTheme } from '../../../kit/theme';
import { AnswerSpec, NumberBeat, Timing, beatTiming, numberLabel } from '../spec';
import { AnswerStage, CHAR, RiseLines, clamp, fitBlock, useLayout } from './stage';

/**
 * One sourced figure. The value's digits are odometer reels (the kit's Count): each spins down to
 * its digit with a small overshoot, the right-most longest; the unit sits beside it on the same
 * baseline and ends on the accent full stop; the label rises under it after the land. A figure
 * only comes from the spec with its source (spec.ts).
 */
const SPIN_FROM = 2;

const Digit: React.FC<{ target: number; end: number; turns: number }> = ({ target, end, turns }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [SPIN_FROM, end], [0, 1], { ...clamp, easing: Easing.bezier(0.2, 0.7, 0.2, 1.06) });
  const pos = p * (turns * 10 + target);
  return (
    <span style={{ position: 'relative', display: 'inline-block', height: '1em', overflow: 'hidden', maskImage: 'linear-gradient(transparent, #000 18%, #000 82%, transparent)' }}>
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
};

export const NumberScene: React.FC<{ beat: NumberBeat; spec: AnswerSpec }> = ({ beat, spec }) => {
  const L = useLayout();
  const theme = kitTheme('light');
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = beatTiming(beat, spec) as Extract<Timing, { kind: 'number' }>;
  const chars = [...beat.value];
  const digits = chars.filter((c) => /\d/.test(c)).length;
  const unit = beat.unit ?? '';
  // The value row: value chars at 0.62 em, a gap, the unit at 0.3 of the value's size, the full stop.
  const vs = Math.floor(Math.min((L.tall ? 340 : 360) * L.k, L.textW / (chars.length * 0.62 + (unit ? 0.25 + unit.length * CHAR.headline * 0.3 : 0) + 0.3)));
  const us = Math.round(vs * 0.3);
  const label = numberLabel(beat).replace(/\.$/, '');
  const lab = fitBlock(label, { maxSize: (L.tall ? 64 : 60) * L.k, width: L.textW, height: 240 * L.k, charW: CHAR.body, lh: 1.15, maxLines: 2, extra: 0 });
  const labelH = lab.lines.length * lab.size * 1.15;
  const gap = 40 * L.k;
  const total = vs + gap + labelH;
  const top = Math.max(0, (L.box.height - total) / 2);
  const stop = spring({ frame: frame - t.land, fps, config: { damping: 11, mass: 0.45, stiffness: 200 }, durationInFrames: 16 });
  let d = 0;
  return (
    <AnswerStage
      sfx={
        <>
          {Array.from({ length: 12 }, (_, k) => (
            <Sfx key={k} src={asmr.tick(k)} at={SPIN_FROM + Math.round(k * k * 0.19)} volume={0.12 + k * 0.01} />
          ))}
          <Sfx src={asmr.pop(4)} at={t.land} volume={0.45} />
          <Sfx src={asmr.swishSoft} at={t.labelAt} volume={0.22} />
          <Sfx src={asmr.tick(1)} at={t.labelAt + 8} volume={0.2} />
        </>
      }
    >
      <div style={{ position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', alignItems: 'baseline', fontSize: vs, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1, color: theme.ink, fontVariantNumeric: 'tabular-nums', whiteSpace: 'pre' }}>
        {chars.map((c, i) => {
          if (!/\d/.test(c)) return <span key={i}>{c}</span>;
          const k = digits - 1 - d++; // 0 = right-most
          return <Digit key={i} target={Number(c)} end={t.land - k * 3} turns={k === 0 ? 3 : 2} />;
        })}
        {unit ? <span style={{ fontSize: us, fontWeight: 700, letterSpacing: '-0.035em', marginLeft: vs * 0.12 }}>{unit}</span> : null}
        <FullStop theme={theme} typeSize={unit ? us * 1.6 : vs} style={{ scale: String(stop) }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: top + vs + gap }}>
        <RiseLines lines={lab.lines} size={lab.size} theme={theme} at={t.labelAt} lh={1.15} weight={600} tracking="-0.03em" color={theme.ink2} stop={false} />
      </div>
    </AnswerStage>
  );
};
