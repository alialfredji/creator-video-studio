import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr, whoosh } from '../../lib/asmr';
import { LOGO_DOT_D, logoDotCentre } from '../../lib/Logo';
import { RiseText } from '../../lib/RiseText';
import { font } from '../../theme';
import { clamp, KitDot, KitProps, KitScene } from '../KitScene';
import { kitTheme, useStage } from '../theme';

/**
 * Mark — the resolve. Three dots spiral in from off-frame, a third of a turn
 * apart, and lock into the Mysocial mark; it pops, a ring leaves it, and the
 * name rises underneath. `text` is the name line (default "Mysocial"); pass
 * "" for the mark alone. Ends clean: nothing else on the card.
 */
export const MARK_LEN = 68;

const LOCK = 21;

export const Mark: React.FC<KitProps> = ({ text = 'Mysocial', theme: name }) => {
  const theme = kitTheme(name);
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const stage = useStage();
  const size = 300 * stage.k;
  const cx = stage.cx;
  const cy = stage.cy - (text ? 110 : 0) * stage.k;
  const d = size * LOGO_DOT_D;
  const pop = spring({ frame: frame - LOCK, fps, config: { damping: 9, mass: 0.5, stiffness: 220 }, durationInFrames: 22 });
  const markScale = 1 + 0.14 * Math.sin(Math.min(1, pop) * Math.PI) * (1 - Math.max(0, pop - 1));
  const ring = interpolate(frame, [LOCK, LOCK + 22], [0, 1], clamp);
  const glow = interpolate(frame, [LOCK - 4, LOCK + 16], [0, 1], clamp);
  const drift = interpolate(frame, [LOCK, Math.max(LOCK + 1, durationInFrames)], [1, 1.035], clamp);

  return (
    <KitScene
      theme={theme}
      blur={8}
      sfx={
        <>
          <Sfx src={whoosh.sparkle.src} at={LOCK - Math.round(whoosh.sparkle.peak * 30)} volume={0.4} />
          <Sfx src={asmr.chime} at={LOCK} volume={0.45} />
          {text
            ? Array.from({ length: Math.min(10, text.length) }, (_, k) => <Sfx key={k} src={asmr.tick(k)} at={Math.round(LOCK + 9 + k * 1.4)} volume={0.2} />)
            : null}
        </>
      }
    >
      <AbsoluteFill style={{ background: theme.halo((cx / stage.width) * 100, (cy / stage.height) * 100, 840 * stage.k), opacity: glow }} />

      <div
        style={{
          position: 'absolute',
          left: cx - size * 0.9,
          top: cy - size * 0.9,
          width: size * 1.8,
          height: size * 1.8,
          borderRadius: '50%',
          border: `${4 * stage.k}px solid ${theme.accentInk}`,
          scale: String(0.5 + ring * 1.5),
          opacity: ring > 0 ? 0.5 * (1 - ring) : 0,
        }}
      />

      <AbsoluteFill style={{ scale: String(markScale * drift), transformOrigin: `${cx}px ${cy}px` }}>
        {[0, 1, 2].map((i) => {
          const p = spring({ frame: frame - i * 2, fps, config: { damping: 200, mass: 0.7, stiffness: 120 }, durationInFrames: LOCK - 2 });
          const target = logoDotCentre(i, cx, cy, size);
          const a0 = (-90 + i * 120 + 30) * (Math.PI / 180);
          const turn = (1 - p) * 1.4 * Math.PI;
          const r = (1 - p) * Math.max(stage.width, stage.height) * 0.6;
          const x = target.x + Math.cos(a0 + turn) * r;
          const y = target.y + Math.sin(a0 + turn) * r;
          return <KitDot key={i} theme={theme} size={d} style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, scale: String(0.6 + 0.4 * p) }} />;
        })}
      </AbsoluteFill>

      {text ? (
        <div style={{ position: 'absolute', top: cy + size / 2 + 70 * stage.k, left: cx, translate: '-50% 0', fontFamily: font.sans }}>
          <RiseText text={text} start={LOCK + 8} style={{ fontSize: 168 * stage.k, fontWeight: 700, letterSpacing: '-0.045em', color: theme.ink }} />
        </div>
      ) : null}
    </KitScene>
  );
};
