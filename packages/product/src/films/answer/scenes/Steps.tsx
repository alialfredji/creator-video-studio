import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { Check } from '../../../lib/icons';
import { kitTheme } from '../../../kit/theme';
import { AnswerSpec, StepsBeat, Timing, beatTiming, stepsTitle } from '../spec';
import { AnswerStage, CHAR, RiseLines, cardStyle, clamp, fitBlock, pop, settle, useLayout, wrapChars } from './stage';

/**
 * A headline and the steps in one house card. Rows arrive one at a time at reading speed
 * (spec.ts: revealFrames per row, never faster than MIN_GAP), each sliding in with a pop and
 * ticking its check; the last holds its reading time. 9:16 stacks the headline over the card;
 * 16:9 puts the headline on the left and the card on the right (the title owns one side).
 */
export const StepsScene: React.FC<{ beat: StepsBeat; spec: AnswerSpec }> = ({ beat, spec }) => {
  const L = useLayout();
  const theme = kitTheme('light');
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = beatTiming(beat, spec) as Extract<Timing, { kind: 'steps' }>;
  const k = L.k;
  const side = !L.tall;
  const headW = side ? L.box.width * 0.36 : L.textW;
  const cardW = side ? L.box.width - headW - 60 * k : L.box.width;
  const head = fitBlock(stepsTitle(beat), { maxSize: (L.tall ? 96 : 104) * k, width: headW, height: (side ? 420 : 240) * k, charW: CHAR.headline, lh: 1.08, maxLines: side ? 3 : 2 });
  const headH = head.lines.length * head.size * 1.08;
  const rowSize = (L.tall ? 54 : 52) * k;
  const pad = 44 * k;
  const check = 52 * k;
  const gap = 30 * k;
  const maxChars = Math.floor((cardW - 2 * pad - check - gap) / (CHAR.body * rowSize));
  const rows = beat.steps.map((s) => wrapChars(s, Math.max(8, maxChars)));
  const rowH = rows.map((lines) => lines.length * rowSize * 1.18 + 44 * k);
  const cardH = 2 * 22 * k + rowH.reduce((a, b) => a + b, 0);
  const blockH = side ? Math.max(headH, cardH) : headH + 44 * k + cardH;
  const top = Math.max(0, (L.box.height - blockH) / 2);
  const cardTop = side ? top + (blockH - cardH) / 2 : top + headH + 44 * k;
  const cardLeft = side ? headW + 60 * k : 0;
  // The card arrives just ahead of its first row, never empty on a cut.
  const cardIn = spring({ frame: frame - t.rows[0] + 12, fps, config: settle, durationInFrames: 12 });
  let y = 22 * k;
  return (
    <AnswerStage
      sfx={
        <>
          {head.lines.map((_, i) => (
            <Sfx key={i} src={asmr.swishSoft} at={t.titleAt - 8 + i * 2} volume={0.22} />
          ))}
          <Sfx src={asmr.tap(0)} at={t.rows[0] - 8} volume={0.26} />
          {t.rows.map((at, i) => (
            <React.Fragment key={i}>
              <Sfx src={asmr.pop(i)} at={at - 1} volume={0.38} />
              <Sfx src={asmr.tick(i)} at={at + 3} volume={0.3} />
            </React.Fragment>
          ))}
        </>
      }
    >
      <div style={{ position: 'absolute', left: 0, width: headW, top: side ? top + (blockH - headH) / 2 : top }}>
        <RiseLines lines={head.lines} size={head.size} theme={theme} at={t.titleAt - 8} lh={1.08} align={side ? 'left' : 'center'} />
      </div>
      <div style={{ position: 'absolute', left: cardLeft, top: cardTop, width: cardW, height: cardH, ...cardStyle(theme, k), boxSizing: 'border-box', padding: `${22 * k}px ${pad}px`, opacity: cardIn, scale: String(0.96 + 0.04 * cardIn) }}>
        {rows.map((lines, i) => {
          const at = t.rows[i];
          const p = spring({ frame: frame - at + 8, fps, config: settle, durationInFrames: 12 });
          const tick = spring({ frame: frame - at - 2, fps, config: { ...pop, damping: 12, stiffness: 220 }, durationInFrames: 16 });
          const rowTop = y;
          y += rowH[i];
          const last = i === rows.length - 1;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: pad,
                right: pad,
                top: rowTop,
                height: rowH[i],
                display: 'flex',
                alignItems: 'center',
                gap,
                borderBottom: last ? 'none' : `1px solid ${theme.line}`,
                opacity: p,
                translate: `${(1 - p) * -40 * k}px 0`,
              }}
            >
              <div style={{ width: check, height: check, borderRadius: '50%', border: `${3 * k}px solid ${theme.line}`, position: 'relative', flexShrink: 0 }}>
                <div style={{ position: 'absolute', inset: -3 * k, scale: String(Math.min(1.08, tick)), opacity: interpolate(tick, [0, 0.2], [0, 1], clamp) }}>
                  <Check size={check} />
                </div>
              </div>
              <div style={{ fontSize: rowSize, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.18, color: theme.ink }}>
                {lines.map((l, j) => (
                  <div key={j}>{l}</div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </AnswerStage>
  );
};
