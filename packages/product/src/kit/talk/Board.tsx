import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { SimpleIcon } from 'simple-icons';
import { Sfx } from '../../lib/Sfx';
import { asmr, typingFrames } from '../../lib/asmr';
import { Check } from '../../lib/icons';
import { LogoMark } from '../../lib/Logo';
import { logoGradient, ms } from '../../theme';
import { GraphicProps } from '../../films/talk/lib';
import { PANEL, Panel, Ring, block, card, clamp, headline } from './Panel';

/**
 * Board: the product being used, drawn as UI instead of a checklist
 * (Mustafa on cut 2: "instead of just regular checklists … UI elements").
 * A Mysocial board card: on `search` the search field types the query and
 * brand rows pour in; on `contacts` a contact chip (the headshot) lands on
 * each row; on `shortlist` the rows fly one by one into the Shortlist pill
 * at the top right, whose counter ticks up.
 */
const ROW_H = 104;

export const Board: React.FC<GraphicProps & { title?: string; query: string; brands: SimpleIcon[]; photo: string; search: string; contacts: string; shortlist: string }> = ({ at, title, query, brands, photo, search, contacts, shortlist }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSearch = at(search);
  const tContacts = at(contacts);
  const tList = at(shortlist);
  const n = brands.length;
  const w = PANEL.width;
  const h = 96 + 92 + n * ROW_H + 24;
  const { head: headTop, object: top } = block(h, Boolean(title));
  const head = spring({ frame: frame - 2, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const cardIn = spring({ frame: frame - 6, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 14 });
  const typeLen = Math.max(8, Math.round(query.length * 1.6));
  const typed = interpolate(frame, [tSearch, tSearch + typeLen], [0, 1], clamp);
  const keys = typingFrames(tSearch, tSearch + typeLen, 2, 'board');
  const rowAt = (i: number) => tSearch + typeLen + 2 + i * 6;
  const chipAt = (i: number) => tContacts + i * 5;
  const flyAt = (i: number) => tList + i * 7;
  const count = brands.reduce((c, _, i) => c + (frame >= flyAt(i) + 10 ? 1 : 0), 0);
  const pillPulse = spring({ frame: frame - (count > 0 ? flyAt(count - 1) + 10 : -100), fps, config: { damping: 10, mass: 0.5, stiffness: 220 }, durationInFrames: 14 });
  const PILL_W = 236;
  const pillX = w - 44 - PILL_W;
  const pillY = 28;
  return (
    <Panel
      sfx={
        <>
          {title ? <Sfx src={asmr.swishSoft} at={2} volume={0.22} /> : null}
          {keys.map((f, i) => <Sfx key={`k${i}`} src={asmr.key(i)} at={f} volume={0.18} />)}
          {brands.map((_, i) => <Sfx key={`r${i}`} src={asmr.pop(i)} at={rowAt(i) + 4} volume={0.32} />)}
          {brands.map((_, i) => <Sfx key={`c${i}`} src={asmr.tap(i)} at={chipAt(i) + 4} volume={0.3} />)}
          {brands.map((_, i) => <Sfx key={`f${i}`} src={asmr.swishSoft} at={flyAt(i)} volume={0.22} />)}
          {brands.map((_, i) => <Sfx key={`t${i}`} src={asmr.tick(i)} at={flyAt(i) + 10} volume={0.3} />)}
          <Sfx src={asmr.chimeLow} at={flyAt(n - 1) + 14} volume={0.3} />
        </>
      }
    >
      {title ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: headTop, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, opacity: head, translate: `0 ${(1 - head) * 30}px`, transform: 'translateZ(40px)' }}>
          <LogoMark size={64} />
          <div style={headline}>{title}</div>
        </div>
      ) : null}
      <div style={{ position: 'absolute', left: 0, top, width: w, height: h, ...card, opacity: cardIn, translate: `0 ${(1 - cardIn) * 40}px`, transformStyle: 'preserve-3d' }}>
        {/* Header: product name and the Shortlist pill */}
        <div style={{ position: 'absolute', left: 44, top: 30, display: 'flex', alignItems: 'center', gap: 16, fontSize: 34, fontWeight: 600, color: ms.ink2 }}>
          <LogoMark size={36} /> Partnerships
        </div>
        <div style={{ position: 'absolute', right: 44, top: pillY, height: 60, width: PILL_W, boxSizing: 'border-box', justifyContent: 'center', padding: '0 18px', borderRadius: 999, background: count > 0 ? logoGradient : ms.fill, color: count > 0 ? ms.white : ms.ink2, display: 'flex', alignItems: 'center', gap: 12, fontSize: 30, fontWeight: 600, scale: String(1 + 0.12 * Math.sin(Math.min(1, pillPulse) * Math.PI)), transform: 'translateZ(50px)' }}>
          Shortlist
          <span style={{ display: 'inline-flex', minWidth: 36, height: 36, borderRadius: 18, background: count > 0 ? 'rgba(255,255,255,0.25)' : ms.line, alignItems: 'center', justifyContent: 'center', fontSize: 26 }}>{count}</span>
        </div>
        {/* Search field */}
        <div style={{ position: 'absolute', left: 44, right: 44, top: 108, height: 70, borderRadius: 20, background: ms.fill, display: 'flex', alignItems: 'center', gap: 16, padding: '0 24px', fontSize: 34, fontWeight: 500, color: ms.ink }}>
          <svg width={30} height={30} viewBox="0 0 24 24" fill="none"><circle cx="10.5" cy="10.5" r="6.5" stroke={ms.grey} strokeWidth={2.4} /><path d="M15.5 15.5L20 20" stroke={ms.grey} strokeWidth={2.4} strokeLinecap="round" /></svg>
          <span style={{ opacity: typed > 0 ? 1 : 0.45, color: typed > 0 ? ms.ink : ms.grey }}>{typed > 0 ? query.slice(0, Math.round(typed * query.length)) : 'Search brands'}</span>
          {typed > 0 && typed < 1 ? <span style={{ width: 3, height: 36, background: ms.ink, display: 'inline-block' }} /> : null}
        </div>
        {/* Result rows */}
        {brands.map((b, i) => {
          const rowIn = spring({ frame: frame - rowAt(i), fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
          const chip = spring({ frame: frame - chipAt(i), fps, config: { damping: 12, mass: 0.5, stiffness: 220 }, durationInFrames: 16 });
          const fly = spring({ frame: frame - flyAt(i), fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 12 });
          const y0 = 196 + i * ROW_H;
          const dx = (pillX + PILL_W / 2 - w / 2) * fly;
          const dy = (pillY + 30 - (y0 + ROW_H / 2)) * fly;
          const gone = fly > 0.98;
          return (
            <div key={i} style={{ position: 'absolute', left: 44, right: 44, top: y0, height: ROW_H, display: gone ? 'none' : 'flex', alignItems: 'center', gap: 24, borderBottom: `1px solid ${ms.line}`, opacity: rowIn * (1 - fly * 0.85), translate: `${(1 - rowIn) * -60 + dx}px ${dy}px`, scale: String(1 - fly * 0.8), transformOrigin: '50% 50%' }}>
              <div style={{ width: 64, height: 64, borderRadius: 18, background: ms.white, border: `1px solid ${ms.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width={40} height={40} viewBox="0 0 24 24"><path d={b.path} fill={`#${b.hex}`} /></svg>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 36, fontWeight: 600, color: ms.ink, letterSpacing: '-0.02em' }}>{b.title}</div>
                <div style={{ marginTop: 8, height: 14, width: `${30 + ((i * 41) % 30)}%`, borderRadius: 7, background: ms.fill }} />
              </div>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12, padding: '8px 18px 8px 8px', borderRadius: 999, background: ms.fill, scale: String(Math.min(1.08, chip)), opacity: interpolate(chip, [0, 0.2], [0, 1], clamp) }}>
                <div style={{ width: 46, height: 46, borderRadius: '50%', overflow: 'hidden' }}>
                  <Img src={staticFile(photo)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </div>
                <div style={{ height: 14, width: 90, borderRadius: 7, background: ms.line }} />
                <Check size={30} />
                <Ring p={interpolate(frame, [chipAt(i) + 2, chipAt(i) + 16], [0, 1], clamp)} radius={34} />
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
};
