import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr } from '../../lib/asmr';
import { logoGradient, ms } from '../../theme';
import { GraphicProps } from '../../films/talk/lib';
import { PANEL, Panel, Ring, block, card, clamp, headline } from './Panel';

/**
 * Contact: finding the person. A list of people scrolls past inside a frame
 * (grey rows: nobody in particular), ticking as rows pass; on `found` the
 * list stops, the focus ring locks on one row and the others fall back; on
 * `on` that row grows into the big card with a real headshot and the role,
 * and the tag pops after. The photo is a stock professional headshot
 * (`photo`, under public/; Mustafa, 2026-10-11: "a regular avatar, professional
 * talking head from the net"). No name bar on the card: he asked for the "skeleton" to go (cut 5).
 */
const ROW_H = 118;
const ROWS = 7;

export const Contact: React.FC<GraphicProps & { title: string; role: string; found: string; on: string; tag?: string; photo: string }> = ({ at, title, role, found, on, tag, photo }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tFound = at(found);
  const t = at(on);
  const w = PANEL.width;
  const h = 360;
  const { head: headTop, object: top } = block(h, true);
  const head = spring({ frame: frame - 2, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const frameIn = spring({ frame: frame - 6, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 14 });
  // The list scrolls about one row every 7 frames and decelerates onto a whole row exactly when found,
  // so the found row sits centred in the ring (cut 3 stopped on a fraction: "it doesn't even center them").
  const N = Math.max(1, Math.round((tFound - 10) / 7));
  const scrollRows = interpolate(frame, [10, tFound], [0, N], { ...clamp, easing: Easing.out(Easing.quad) });
  const lock = spring({ frame: frame - tFound, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const grow = spring({ frame: frame - t, fps, config: { damping: 18, mass: 0.7, stiffness: 150 }, durationInFrames: 22 });
  const roleIn = spring({ frame: frame - t - 6, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });
  const tagIn = spring({ frame: frame - t - 20, fps, config: { damping: 12, mass: 0.5, stiffness: 200 }, durationInFrames: 18 });
  const ring = interpolate(frame, [tFound + 2, tFound + 20], [0, 1], clamp);
  const ticks = Array.from({ length: N }, (_, i) => 10 + Math.round((tFound - 10) * (1 - Math.pow(1 - (i + 1) / N, 2))) - 1);
  const focusY = h / 2 - ROW_H / 2;
  const listTop = focusY - scrollRows * ROW_H;
  return (
    <Panel
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={2} volume={0.22} />
          {ticks.map((f, i) => <Sfx key={i} src={asmr.tick(i)} at={f} volume={0.16} />)}
          <Sfx src={asmr.pop(2)} at={tFound + 2} volume={0.36} />
          <Sfx src={asmr.pop(4)} at={t + 6} volume={0.42} />
          {tag ? <Sfx src={asmr.chimeLow} at={t + 22} volume={0.3} /> : null}
        </>
      }
    >
      <div style={{ position: 'absolute', left: 0, right: 0, top: headTop, textAlign: 'center', opacity: head, translate: `0 ${(1 - head) * 30}px`, transform: 'translateZ(40px)', ...headline }}>{title}</div>
      <div style={{ position: 'absolute', left: 0, top, width: w, height: h, ...card, overflow: 'hidden', opacity: frameIn, translate: `0 ${(1 - frameIn) * 40}px` }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: listTop, opacity: 1 - grow }}>
          {Array.from({ length: ROWS + Math.ceil(scrollRows) + 2 }, (_, i) => {
            const y = listTop + i * ROW_H;
            const dist = Math.abs(y - focusY) / ROW_H;
            const chosen = lock > 0 && dist < 0.5;
            return (
              <div key={i} style={{ height: ROW_H, display: 'flex', alignItems: 'center', gap: 28, padding: '0 40px', opacity: chosen ? 1 : 1 - lock * 0.75, filter: chosen ? 'none' : `blur(${lock * 3}px)` }}>
                <div style={{ width: 70, height: 70, borderRadius: '50%', background: 'linear-gradient(160deg, #e5e5ea, #c7c7cc)', flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ height: 20, width: `${38 + ((i * 37) % 30)}%`, borderRadius: 10, background: '#d1d1d6' }} />
                  <div style={{ marginTop: 12, height: 16, width: `${24 + ((i * 53) % 40)}%`, borderRadius: 8, background: '#e5e5ea' }} />
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ position: 'absolute', left: 16, right: 16, top: focusY - 4, height: ROW_H + 8, borderRadius: 24, border: `3px solid ${ms.logo.b}`, boxShadow: `0 0 0 6px rgba(61,155,249,0.14)`, opacity: lock * (1 - grow) }} />
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 40, padding: '0 48px', boxSizing: 'border-box', opacity: interpolate(grow, [0, 0.35], [0, 1], clamp), scale: String(0.62 + 0.38 * Math.min(1.04, grow)) }}>
          <div style={{ position: 'relative', width: 200, height: 200, flexShrink: 0 }}>
            <div style={{ width: 200, height: 200, borderRadius: '50%', overflow: 'hidden', background: ms.fill, border: `4px solid ${ms.white}`, boxShadow: `0 0 0 3px ${ms.logo.b}` }}>
              <Img src={staticFile(photo)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
            <Ring p={interpolate(frame, [t + 4, t + 24], [0, 1], clamp)} radius={100} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 52, fontWeight: 700, letterSpacing: '-0.03em', color: ms.ink, opacity: roleIn, translate: `${(1 - roleIn) * -24}px 0`, whiteSpace: 'nowrap' }}>{role}</div>
            {tag ? (
              <div style={{ marginTop: 18, display: 'inline-block', padding: '10px 22px', borderRadius: 999, background: logoGradient, color: ms.white, fontSize: 34, fontWeight: 600, letterSpacing: '-0.01em', scale: String(Math.min(1.1, tagIn)), opacity: interpolate(tagIn, [0, 0.2], [0, 1], clamp) }}>
                {tag}
              </div>
            ) : null}
          </div>
        </div>
        <Ring p={ring} radius={w * 0.3} color={ms.logo.a} width={3} />
      </div>
    </Panel>
  );
};
