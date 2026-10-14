import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { full } from '../../../lib/format';
import { kitTheme } from '../../../kit/theme';
import { ms } from '../../../theme';
import { AnswerSpec, BAR_GROW, BarsBeat, Timing, barsTitle, beatTiming } from '../spec';
import { AnswerStage, CHAR, RiseLines, cardStyle, fitBlock, settle, useLayout } from './stage';

/**
 * A headline over horizontal bars, one sourced value each. Bars grow one after another at reading
 * speed (spec.ts), their values counting up with Math.floor so nothing ever reads higher than the
 * truth; the largest bar carries the accent gradient, the others stay grey. Same side-by-side /
 * stacked layouts as Steps.
 */
export const BarsScene: React.FC<{ beat: BarsBeat; spec: AnswerSpec }> = ({ beat, spec }) => {
  const L = useLayout();
  const theme = kitTheme('light');
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = beatTiming(beat, spec) as Extract<Timing, { kind: 'bars' }>;
  const k = L.k;
  const side = !L.tall;
  const headW = side ? L.box.width * 0.36 : L.textW;
  const cardW = side ? L.box.width - headW - 60 * k : L.box.width;
  const head = fitBlock(barsTitle(beat), { maxSize: (L.tall ? 96 : 104) * k, width: headW, height: (side ? 420 : 240) * k, charW: CHAR.headline, lh: 1.08, maxLines: side ? 3 : 2 });
  const headH = head.lines.length * head.size * 1.08;
  const max = Math.max(...beat.bars.map((b) => b.value));
  const size = (L.tall ? 46 : 44) * k;
  const pad = 44 * k;
  const rowH = 88 * k;
  // The label column never truncates: sized for the longest label with room to spare (mixed-case SemiBold
  // runs wider than CHAR.body); the value's room is reserved at the end of the track so the longest bar's
  // figure stays inside the card (the first bars still, 2026-10-13, had it over the edge).
  const labelW = Math.min(cardW * 0.42, Math.max(...beat.bars.map((b) => b.label.length)) * 0.56 * size + 24 * k);
  const valueW = Math.max(...beat.bars.map((b) => (b.text ?? full(b.value)).length)) * 0.62 * size * 0.9 + 18 * k;
  const trackW = cardW - 2 * pad - labelW - 30 * k;
  const fillW = trackW - valueW;
  const cardH = 2 * 26 * k + beat.bars.length * rowH;
  const blockH = side ? Math.max(headH, cardH) : headH + 44 * k + cardH;
  const top = Math.max(0, (L.box.height - blockH) / 2);
  const cardTop = side ? top + (blockH - cardH) / 2 : top + headH + 44 * k;
  const cardLeft = side ? headW + 60 * k : 0;
  const biggest = beat.bars.findIndex((b) => b.value === max);
  return (
    <AnswerStage
      sfx={
        <>
          {head.lines.map((_, i) => (
            <Sfx key={i} src={asmr.swishSoft} at={t.titleAt - 8 + i * 2} volume={0.22} />
          ))}
          {t.bars.map((at, i) => (
            <React.Fragment key={i}>
              <Sfx src={asmr.tick(i)} at={at} volume={0.26} />
              <Sfx src={asmr.pop(Math.min(5, i + 1))} at={at + BAR_GROW - 2} volume={0.36} />
            </React.Fragment>
          ))}
        </>
      }
    >
      <div style={{ position: 'absolute', left: 0, width: headW, top: side ? top + (blockH - headH) / 2 : top }}>
        <RiseLines lines={head.lines} size={head.size} theme={theme} at={t.titleAt - 8} lh={1.08} align={side ? 'left' : 'center'} />
      </div>
      <div style={{ position: 'absolute', left: cardLeft, top: cardTop, width: cardW, height: cardH, ...cardStyle(theme, k), boxSizing: 'border-box', padding: `${26 * k}px ${pad}px` }}>
        {beat.bars.map((bar, i) => {
          const at = t.bars[i];
          const inP = spring({ frame: frame - at + 6, fps, config: settle, durationInFrames: 10 });
          const grow = spring({ frame: frame - at, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: BAR_GROW });
          const w = Math.max(6 * k, (bar.value / max) * fillW * grow);
          const text = bar.text && grow > 0.98 ? bar.text : full(Math.floor(bar.value * grow));
          return (
            <div key={i} style={{ height: rowH, display: 'flex', alignItems: 'center', gap: 30 * k, opacity: inP, translate: `${(1 - inP) * -30 * k}px 0` }}>
              <div style={{ width: labelW, flexShrink: 0, fontSize: size, fontWeight: 600, letterSpacing: '-0.03em', color: theme.ink, whiteSpace: 'nowrap' }}>{bar.label}</div>
              <div style={{ position: 'relative', width: trackW, flexShrink: 0, height: 34 * k, borderRadius: 999, background: ms.fill }}>
                <div style={{ position: 'absolute', left: 0, top: 0, height: '100%', width: w, borderRadius: 999, background: i === biggest ? `linear-gradient(90deg, ${ms.logo.a}, ${ms.logo.b}, ${ms.logo.c})` : 'rgba(29,29,31,0.22)' }} />
                <div style={{ position: 'absolute', left: w + 18 * k, top: '50%', translate: '0 -50%', fontSize: size * 0.9, fontWeight: 700, letterSpacing: '-0.03em', color: theme.ink, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{text}</div>
              </div>
            </div>
          );
        })}
      </div>
    </AnswerStage>
  );
};
