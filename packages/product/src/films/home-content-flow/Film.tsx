import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { BrandGlyph } from '../../lib/BrandGlyph';
import { Scene } from '../../lib/Scene';
import { font, ms } from '../../theme';
import { CHANNELS, CONTENT, REPURPOSE } from './data';

const BLUE = '#2772ff';
const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = Easing.bezier(0.4, 0, 0.2, 1);
const phase = (f: number, start: number, end: number) => f <= start ? 0 : f >= end ? 1 : ease(interpolate(f, [start, end], [0, 1], CLAMP));
const out = (f: number) => 1 - phase(f, 239, 269);

const LayerIcon: React.FC<{ name: string; size: number }> = ({ name, size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={BLUE} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
    {name === 'caption' ? <><rect x="3" y="4" width="18" height="16" rx="4" /><path d="M7 9h10M7 13h10M7 17h6" /></>
      : name === 'transcript' ? <><path d="M4 9v6M8 5v14M12 8v8M16 4v16M20 9v6" /></>
        : <><rect x="3" y="4" width="18" height="16" rx="4" /><circle cx="9" cy="9" r="2" /><path d="m4 17 5-5 4 4 3-3 5 5" /></>}
  </svg>
);

const Check: React.FC<{ size?: number }> = ({ size = 26 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none"><path d="m5 12 4 4L19 6" stroke={BLUE} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /></svg>;

const Ground: React.FC = () => <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 70% at 50% 55%, rgba(226,239,255,0.50), rgba(248,250,253,0) 74%)' }} />;

const cardStyle: React.CSSProperties = { background: '#ffffff', border: '1px solid #dce5f0', borderRadius: 32, boxShadow: '0 18px 58px rgba(51,81,123,0.08)', fontFamily: font.sans };

/** Five real platform marks feed one structured context artifact. */
export const HomeContent: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const phone = width === height;
  const p = phone ? 58 : 60;
  const top = phone ? 323 : 334;
  const cardLeft = phone ? 64 : 90;
  const cardWidth = width - cardLeft * 2;
  const cardHeight = phone ? 477 : 412;
  const marksY = phone ? 152 : 171;
  const markSize = phone ? 64 : 69;
  const xs = CHANNELS.map((_, i) => phone ? 125 + i * 162.5 : 160 + i * 220);
  const gathered = phase(frame, 8, 62) * out(frame);
  const ready = phase(frame, 100, 123) * out(frame);
  const bodyStart = phone ? 112 : 122;

  return (
    <Scene blur={0} tone={ms.ice} vignette={false}>
      <Ground />
      <div style={{ position: 'absolute', top: 54, left: p, color: ms.ink, fontFamily: font.sans, fontSize: phone ? 46 : 50, fontWeight: 600, letterSpacing: '-0.04em' }}>{CONTENT.title}</div>
      <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
        {xs.map((x, i) => {
          const y0 = marksY + markSize + 40;
          const y1 = top - 17;
          const progress = phase(frame, 11 + i * 6, 41 + i * 6);
          const turn = Math.max(0, Math.min(1, (progress - 0.3) / 0.6));
          const tail = Math.max(0, Math.min(1, (progress - 0.9) / 0.1));
          const dx = progress < 0.3 ? x : progress >= 0.9 ? width / 2 : x * (1 - turn * turn) + (width / 2) * turn * turn;
          const dy = progress < 0.3 ? y0 + (y1 - 25 - y0) * (progress / 0.3)
            : progress >= 0.9 ? y1 + (top + 12 - y1) * tail
              : (1 - turn) * (1 - turn) * (y1 - 25) + 2 * (1 - turn) * turn * y1 + turn * turn * y1;
          const visible = frame > 11 + i * 6 && frame < 41 + i * 6 ? 1 : 0;
          return <g key={x}>
            <path d={`M${x} ${y0} V${y1 - 25} Q${x} ${y1} ${width / 2} ${y1} V${top + 12}`} fill="none" stroke="#d7e2f0" strokeWidth={1.7} />
            <path d={`M${x} ${y0} V${y1 - 25} Q${x} ${y1} ${width / 2} ${y1} V${top + 12}`} fill="none" stroke={BLUE} strokeWidth={2.2} strokeOpacity={gathered * 0.25} />
            <circle cx={dx} cy={dy} r={5.8} fill={BLUE} opacity={visible} />
          </g>;
        })}
      </svg>
      {CHANNELS.map((channel, i) => <div key={channel.glyph} style={{ position: 'absolute', left: xs[i], top: marksY, translate: '-50% 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 13, fontFamily: font.sans }}>
        <BrandGlyph name={channel.glyph} size={markSize} uid={`content-${channel.glyph}`} />
        <span style={{ color: '#64758b', fontSize: phone ? 29 : 29, fontWeight: 500 }}>{channel.name}</span>
      </div>)}
      <div style={{ ...cardStyle, position: 'absolute', left: cardLeft, top, width: cardWidth, height: cardHeight, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #ffffff 10%, #fcfdff 100%)' }} />
        <div style={{ position: 'relative', padding: phone ? '29px 36px' : '34px 39px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ color: ms.ink, fontSize: phone ? 43 : 46, fontWeight: 600, letterSpacing: '-0.04em' }}>{CONTENT.artifact}</span>
          <span style={{ opacity: ready, display: 'flex', alignItems: 'center', gap: 7, color: BLUE, fontSize: phone ? 26 : 28, fontWeight: 500 }}><Check size={phone ? 24 : 25} />{CONTENT.ready}</span>
        </div>
        {CONTENT.layers.map((layer, i) => {
          const learned = phase(frame, 49 + i * 15, 77 + i * 15) * out(frame);
          const placeholder = 1 - phase(frame, 41 + i * 15, 51 + i * 15) + phase(frame, 258, 269);
          const rowY = bodyStart + i * (phone ? 106 : 0);
          const rowX = phone ? 36 : 39 + i * 328;
          const rowW = phone ? cardWidth - 72 : 294;
          return <div key={layer.label} style={{ position: 'absolute', left: rowX, top: rowY, width: rowW, height: phone ? 94 : 225, borderTop: phone && i > 0 ? '1px solid #edf1f6' : undefined, paddingTop: phone && i > 0 ? 11 : 0 }}>
            <div style={{ position: 'absolute', left: 0, top: phone ? 17 : 0, width: phone ? 60 : 62, height: phone ? 60 : 62, background: '#eff5ff', border: '1px solid #e2ecfa', borderRadius: 18, display: 'grid', placeItems: 'center' }}><LayerIcon name={layer.icon} size={phone ? 35 : 36} /></div>
            <div style={{ marginLeft: phone ? 81 : 0, marginTop: phone ? 9 : 81, color: '#71829a', fontSize: phone ? 28 : 28, fontWeight: 500 }}>{layer.label}</div>
            <div style={{ marginLeft: phone ? 81 : 0, marginTop: phone ? 6 : 10, fontSize: phone ? 35 : 39, fontWeight: 500, lineHeight: 1.1, letterSpacing: '-0.032em', color: ms.ink, opacity: learned, transform: `translateY(${(1 - learned) * 8}px)` }}>{layer.value}</div>
            <div style={{ position: 'absolute', left: phone ? 81 : 0, top: phone ? 49 : 128, height: phone ? 19 : 21, width: rowW * 0.66, borderRadius: 6, background: '#e6edf5', opacity: placeholder }} />
            {!phone ? <div style={{ marginTop: 12, color: '#8a99ab', fontSize: 26, opacity: learned }}>{layer.detail}</div> : null}
          </div>;
        })}
        {frame > 42 && frame < 117 ? <div style={{ position: 'absolute', left: 0, right: 0, height: 50, top: 89 + phase(frame, 42, 117) * (cardHeight - 136), opacity: Math.sin(phase(frame, 42, 117) * Math.PI) * 0.42, background: 'linear-gradient(180deg, rgba(39,114,255,0), rgba(39,114,255,0.10))', borderBottom: '2px solid rgba(39,114,255,0.32)' }} /> : null}
      </div>
      <div style={{ position: 'absolute', left: p, right: p, bottom: phone ? 48 : 54, color: '#71829a', fontFamily: font.sans, fontSize: phone ? 28 : 29, textAlign: 'center' }}>{CONTENT.formats}</div>
    </Scene>
  );
};

/** One source becomes an editable draft, without a finished-video claim. */
export const HomeRepurpose: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const phone = width === height;
  const source = phone ? { x: 65, y: 149, w: 770, h: 123 } : { x: 66, y: 316, w: 333, h: 207 };
  const draft = phone ? { x: 65, y: 340, w: 770, h: 474 } : { x: 522, y: 196, w: 612, h: 564 };
  const typedProgress = phase(frame, 50, 121);
  const bodyOpacity = phase(frame, 43, 56) * out(frame);
  const totalChars = REPURPOSE.draftLines.reduce((sum, line) => sum + line.length, 0);
  const chars = Math.floor(typedProgress * totalChars);
  const ready = phase(frame, 129, 147) * out(frame);
  const packet = phase(frame, 19, 53);
  const arrowY = source.y + source.h / 2;
  const motionX = source.x + source.w + 22 + packet * (draft.x - source.x - source.w - 43);
  const motionY = source.y + source.h + 16 + packet * (draft.y - source.y - source.h - 31);
  const bodySize = phone ? 39 : 36;

  let used = 0;
  return (
    <Scene blur={0} tone={ms.ice} vignette={false}>
      <Ground />
      <div style={{ position: 'absolute', top: 54, left: phone ? 58 : 60, fontFamily: font.sans, fontSize: phone ? 46 : 50, fontWeight: 600, letterSpacing: '-0.04em', color: ms.ink }}>{REPURPOSE.title}</div>
      <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
        {phone ? <><path d={`M450 ${source.y + source.h} V${draft.y}`} fill="none" stroke="#d7e2f0" strokeWidth={2} /><path d={`m442 ${draft.y - 11} 8 8 8-8`} fill="none" stroke="#98b4dc" strokeWidth={2} /><circle cx={450} cy={motionY} r={6} fill={BLUE} opacity={frame > 19 && frame < 53 ? 1 : 0} /></>
          : <><path d={`M${source.x + source.w} ${arrowY} H${draft.x}`} fill="none" stroke="#d7e2f0" strokeWidth={2} /><path d={`m${draft.x - 11} ${arrowY - 8} 8 8-8 8`} fill="none" stroke="#98b4dc" strokeWidth={2} /><circle cx={motionX} cy={arrowY} r={6} fill={BLUE} opacity={frame > 19 && frame < 53 ? 1 : 0} /></>}
      </svg>
      <div style={{ ...cardStyle, position: 'absolute', left: source.x, top: source.y, width: source.w, height: source.h, padding: phone ? '24px 30px' : '30px 29px', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: phone ? 23 : 15 }}>
          <BrandGlyph name="youtube" size={phone ? 56 : 52} uid="repurpose-source" />
          <div>
            <div style={{ color: '#7d8da3', fontSize: phone ? 27 : 25, marginBottom: phone ? 6 : 0 }}>{REPURPOSE.source}</div>
            {phone ? <div style={{ fontSize: 39, fontWeight: 500, letterSpacing: '-0.03em', color: ms.ink }}>{REPURPOSE.sourceTopic}</div> : null}
          </div>
        </div>
        {!phone ? <div style={{ fontSize: 40, fontWeight: 500, letterSpacing: '-0.032em', color: ms.ink, marginTop: 24, lineHeight: 1.06 }}>{REPURPOSE.sourceTopic}</div> : null}
      </div>
      <div style={{ ...cardStyle, position: 'absolute', left: draft.x, top: draft.y, width: draft.w, height: draft.h, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #ffffff, #fcfdff)' }} />
        <div style={{ position: 'relative', padding: phone ? '29px 34px 22px' : '33px 35px 23px', borderBottom: '1px solid #edf1f6', display: 'flex', alignItems: 'center', gap: 15 }}>
          <BrandGlyph name="linkedin" size={phone ? 37 : 34} uid="repurpose-draft" />
          <span style={{ color: ms.ink, fontSize: phone ? 33 : 29, fontWeight: 500, letterSpacing: '-0.02em' }}>{REPURPOSE.draftType}</span>
        </div>
        <div style={{ position: 'absolute', top: phone ? 119 : 131, left: phone ? 35 : 36, right: phone ? 35 : 36, opacity: bodyOpacity, fontFamily: font.sans, color: ms.ink, fontSize: bodySize, fontWeight: 400, lineHeight: phone ? 1.5 : 1.48, letterSpacing: '-0.03em' }}>
          {REPURPOSE.draftLines.map((line, i) => {
            const count = Math.max(0, Math.min(line.length, chars - used));
            used += line.length;
            const active = count > 0 && chars <= used;
            return <div key={line} style={{ minHeight: bodySize * (phone ? 1.5 : 1.48), whiteSpace: 'nowrap' }}>{line.slice(0, count)}{active ? <span style={{ display: 'inline-block', marginLeft: 2, width: 2, height: bodySize * 0.95, verticalAlign: 'middle', background: BLUE }} /> : null}</div>;
          })}
        </div>
        <div style={{ position: 'absolute', left: phone ? 35 : 36, top: phone ? 139 : 148, right: 36, opacity: 1 - bodyOpacity }}>
          {[0.94, 0.80, 0.90, 0.61].map((w, i) => <div key={w} style={{ height: 19, width: `${w * 100}%`, borderRadius: 6, background: '#e6edf5', marginBottom: bodySize * (phone ? 1.5 : 1.48) - 19 }} />)}
        </div>
        <div style={{ position: 'absolute', bottom: phone ? 28 : 34, left: phone ? 34 : 36, right: phone ? 34 : 36, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: font.sans }}>
          <span style={{ color: BLUE, display: 'inline-flex', alignItems: 'center', gap: 7, background: '#eff5ff', padding: phone ? '12px 17px' : '13px 18px', borderRadius: 15, fontSize: phone ? 29 : 27, fontWeight: 500, opacity: ready }}><Check size={24} />{REPURPOSE.voice}</span>
          <span style={{ color: '#8696aa', fontSize: phone ? 27 : 26 }}>{REPURPOSE.editable}</span>
        </div>
      </div>
    </Scene>
  );
};
