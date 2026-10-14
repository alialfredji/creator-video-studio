import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { LOGO_DOT_D, logoDotCentre } from '../../../lib/Logo';
import { RiseText } from '../../../lib/RiseText';
import { LogoSting } from '../../../lib/sting';
import { KitDot } from '../../../kit/KitScene';
import { kitTheme } from '../../../kit/theme';
import { AnswerSpec, CloseBeat, LOCK, Timing, beatTiming, closeCta, closeLine, pageLabel } from '../spec';
import { AnswerStage, CHAR, Pill, RiseLines, clamp, fitBlock, pop, settle, useLayout } from './stage';

/**
 * The close: the outcome, then where to go. The line rises and holds its reading time; as it
 * leaves upward the three dots spiral in from off-frame (the kit's Mark) and lock into the mark on
 * the house logo sting (the choir, lib/sting), a ring leaves it, "Mysocial" rises, the page pill
 * lands, and the cta line ("Free.") under it. The card then holds still: the last frame is clean.
 */
export const CloseScene: React.FC<{ beat: CloseBeat; spec: AnswerSpec }> = ({ beat, spec }) => {
  const L = useLayout();
  const theme = kitTheme('light');
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = beatTiming(beat, spec) as Extract<Timing, { kind: 'close' }>;
  const k = L.k;
  const line = fitBlock(closeLine(beat), { maxSize: (L.tall ? 112 : 124) * k, width: L.textW, height: L.box.height * 0.8, charW: CHAR.headline, lh: 1.12, maxLines: 4 });
  const cta = closeCta(beat);
  const page = pageLabel(spec.page);

  // The end card's stack, centred in the box.
  const size = (L.tall ? 300 : 230) * k;
  const nameSize = (L.tall ? 150 : 118) * k;
  const pillSize = (L.tall ? 48 : 44) * k;
  const ctaSize = (L.tall ? 60 : 54) * k;
  const nameH = nameSize * 1.1;
  const pillH = pillSize * 1.76;
  const ctaH = ctaSize * 1.2;
  const g1 = 52 * k;
  const g2 = 56 * k;
  const g3 = 36 * k;
  const total = size + g1 + nameH + g2 + pillH + (cta ? g3 + ctaH : 0);
  const top0 = Math.max(0, (L.box.height - total) / 2);
  const cx = L.box.width / 2;
  const cy = top0 + size / 2;
  const d = size * LOGO_DOT_D;

  const lock = spring({ frame: frame - t.lock, fps, config: { damping: 9, mass: 0.5, stiffness: 220 }, durationInFrames: 22 });
  const markScale = 1 + 0.14 * Math.sin(Math.min(1, lock) * Math.PI) * (1 - Math.max(0, lock - 1));
  const ring = interpolate(frame, [t.lock, t.lock + 22], [0, 1], clamp);
  const glow = interpolate(frame, [t.lock - 4, t.lock + 16], [0, 1], clamp);
  const pill = spring({ frame: frame - t.pill, fps, config: pop, durationInFrames: 20 });
  const ctaIn = spring({ frame: frame - t.cta, fps, config: settle, durationInFrames: 12 });

  return (
    <AnswerStage
      blur={5}
      drift={false}
      sfx={
        <>
          {line.lines.map((_, i) => (
            <Sfx key={i} src={asmr.swishSoft} at={i * 2} volume={0.22} />
          ))}
          <Sfx src={asmr.pop(2)} at={t.land + 2 * (line.lines.length - 1) + 2} volume={0.4} />
          <Sfx src={asmr.swish} at={t.leave} volume={0.3} />
          <LogoSting at={t.lock} />
          {Array.from({ length: 8 }, (_, i) => (
            <Sfx key={i} src={asmr.tick(i)} at={Math.round(t.name + 1 + i * 1.4)} volume={0.18} />
          ))}
          <Sfx src={asmr.tap(1)} at={t.pill + 6} volume={0.3} />
          {cta ? <Sfx src={asmr.tick(3)} at={t.cta + 4} volume={0.22} /> : null}
        </>
      }
    >
      {/* part 1: the outcome */}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <RiseLines lines={line.lines} size={line.size} theme={theme} leaveAt={t.leave} />
      </div>

      {/* part 2: the mark, the name, the page */}
      {frame >= t.leave ? (
        <>
          <AbsoluteFill style={{ background: theme.halo((cx / L.box.width) * 100, (cy / L.box.height) * 100, 760 * k), opacity: glow }} />
          <div
            style={{
              position: 'absolute',
              left: cx - size * 0.9,
              top: cy - size * 0.9,
              width: size * 1.8,
              height: size * 1.8,
              borderRadius: '50%',
              border: `${4 * k}px solid ${theme.accentInk}`,
              scale: String(0.5 + ring * 1.5),
              opacity: ring > 0 ? 0.5 * (1 - ring) : 0,
            }}
          />
          <div style={{ position: 'absolute', inset: 0, scale: String(markScale), transformOrigin: `${cx}px ${cy}px` }}>
            {[0, 1, 2].map((i) => {
              const p = spring({ frame: frame - t.leave - i * 2, fps, config: { damping: 200, mass: 0.7, stiffness: 120 }, durationInFrames: LOCK - 2 });
              const target = logoDotCentre(i, cx, cy, size);
              const a0 = (-90 + i * 120 + 30) * (Math.PI / 180);
              const turn = (1 - p) * 1.4 * Math.PI;
              const r = (1 - p) * Math.max(L.width, L.height) * 0.6;
              const x = target.x + Math.cos(a0 + turn) * r;
              const y = target.y + Math.sin(a0 + turn) * r;
              return <KitDot key={i} theme={theme} size={d} style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, scale: String(0.6 + 0.4 * p) }} />;
            })}
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: top0 + size + g1, textAlign: 'center', lineHeight: 1.1 }}>
            <RiseText text="Mysocial" start={t.name} style={{ fontSize: nameSize, fontWeight: 700, letterSpacing: '-0.045em', color: theme.ink }} />
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: top0 + size + g1 + nameH + g2, display: 'flex', justifyContent: 'center', opacity: interpolate(pill, [0, 0.25], [0, 1], clamp), scale: String(0.86 + 0.14 * Math.min(1.06, pill)) }}>
            <Pill text={page} size={pillSize} theme={theme} k={k} />
          </div>
          {cta ? (
            <div style={{ position: 'absolute', left: 0, right: 0, top: top0 + size + g1 + nameH + g2 + pillH + g3, textAlign: 'center', fontSize: ctaSize, fontWeight: 600, letterSpacing: '-0.03em', color: theme.ink2, opacity: ctaIn, translate: `0 ${(1 - ctaIn) * 24 * k}px` }}>
              {cta}
            </div>
          ) : null}
        </>
      ) : null}
    </AnswerStage>
  );
};
