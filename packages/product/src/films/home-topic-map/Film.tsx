import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../../lib/Scene';
import { HEX_SIZE, MAP, RAMP_OPACITIES, hexPoints, type Cluster, type Hex } from '../../lib/TopicUniverse';
import { font, ms } from '../../theme';
import { COPY, FOCUS_HEXES, TOPIC_CLUSTERS, coveragePaint } from './data';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = Easing.bezier(0.4, 0, 0.2, 1);
const mix = (from: number, to: number, t: number) => from + (to - from) * t;
const smooth = (frame: number, start: number, end: number) =>
  frame <= start ? 0 : frame >= end ? 1 : ease(interpolate(frame, [start, end], [0, 1], clamp));
const displayKeyword = (keyword: string) => keyword === 'ai content' ? 'AI content' : keyword.charAt(0).toUpperCase() + keyword.slice(1);

/**
 * A quiet, silent product canvas. Keyword cells gather into their actual
 * topic honeycombs, then the product's real coverage ramp fills the cells.
 * The phone crop is re-laid around one large cluster, not a tiny overview.
 */
export const HomeTopicMap: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const phone = width === height;
  // Start and end in the same state, with the complete map held for five seconds.
  const gather = smooth(frame, 12, 72) * (1 - smooth(frame, 240, 269));
  const labelOpacity = gather;
  const focusOpacity = smooth(frame, 105, 125) * (1 - smooth(frame, 224, 239));
  const chosen = FOCUS_HEXES[0];
  const main = TOPIC_CLUSTERS[0];
  const positions = phone
    ? [{ x: width / 2, y: height * 0.445, k: 1.82 }]
    : [
        { x: width * 0.22, y: height * 0.47, k: 1.35 },
        { x: width * 0.57, y: height * 0.61, k: 0.77 },
        { x: width * 0.83, y: height * 0.40, k: 0.93 },
      ];
  const rendered = phone ? [main] : TOPIC_CLUSTERS;
  const toScreen = (cluster: Cluster, hex: Hex, index: number) => {
    const p = positions[index];
    return { x: p.x + (hex.x - cluster.cx) * p.k, y: p.y + (hex.y - cluster.cy) * p.k };
  };
  const focus = toScreen(main, chosen, 0);
  const focusSize = phone ? 56 : 44;
  const titleSize = phone ? 54 : 50;

  return (
    <Scene blur={0} tone={ms.ice} vignette={false}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 75% at 45% 56%, rgba(226,239,255,0.55), rgba(248,250,253,0) 74%)' }} />
      <div style={{ position: 'absolute', inset: phone ? '56px 58px auto' : '54px 60px auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: font.sans }}>
        <span style={{ fontSize: titleSize, fontWeight: 600, letterSpacing: '-0.04em', color: ms.ink }}>{COPY.title}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 14, padding: phone ? '17px 23px' : '15px 23px', fontSize: phone ? 33 : 29, fontWeight: 500, border: '1px solid #dae4f0', borderRadius: 22, background: '#ffffff', color: ms.ink }}>
          <span style={{ width: 13, height: 13, borderRadius: 5, background: MAP.primary }} />
          {COPY.mode}
        </span>
      </div>
      <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
        {rendered.map((cluster, index) => {
          const p = positions[index];
          const radius = cluster.radius * p.k;
          return (
            <g key={cluster.label}>
              <circle cx={p.x} cy={p.y} r={radius} fill="rgba(255,255,255,0.54)" stroke="#d4dfed" strokeWidth={1.6} opacity={0.35 + gather * 0.65} />
              {cluster.hexes.map((hex, i) => {
                const end = toScreen(cluster, hex, index);
                const angle = i * 2.39996323;
                const scatter = phone ? 88 : 62;
                const startX = end.x + Math.cos(angle) * scatter;
                const startY = end.y + Math.sin(angle) * scatter;
                const x = mix(startX, end.x, gather);
                const y = mix(startY, end.y, gather);
                const paint = coveragePaint(hex.posts);
                const learnt = smooth(frame, 58 + i * 0.9, 89 + i * 0.9) * (1 - smooth(frame, 240, 269));
                const highlight = hex === chosen ? focusOpacity : 0;
                const size = HEX_SIZE * p.k;
                return (
                  <g key={hex.label}>
                    <polygon points={hexPoints(x, y, size)} fill={MAP.gapFill} stroke="#d4dfed" strokeWidth={1} />
                    {hex.posts ? <polygon points={hexPoints(x, y, size)} fill={paint.fill} fillOpacity={paint.opacity * learnt} /> : null}
                    {highlight > 0 ? <polygon points={hexPoints(x, y, size + 7)} fill="none" stroke={MAP.primary} strokeWidth={3} opacity={highlight} /> : null}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      {/* The actual subtopic names are deliberately large and split for mobile. */}
      {rendered.map((cluster, index) => {
        const p = positions[index];
        const label = phone
          ? ['AI tools', 'and workflows']
          : cluster.label === main.label ? ['AI tools', 'and workflows']
            : cluster.label === TOPIC_CLUSTERS[1].label ? ['Content strategy', 'and growth']
              : ['Creator economy', 'and content creation'];
        return (
          <div key={cluster.label} style={{ position: 'absolute', left: p.x, top: p.y + cluster.radius * p.k + (phone ? 16 : 13), translate: '-50% 0', opacity: labelOpacity, color: '#64758b', fontFamily: font.sans, fontSize: phone ? 41 : 29, lineHeight: 1.15, fontWeight: 500, textAlign: 'center', whiteSpace: 'nowrap', letterSpacing: '-0.025em' }}>
            {label.map((line) => <div key={line}>{line}</div>)}
          </div>
        );
      })}
      {/* Three real keyword labels become their keyword cells, then clear. */}
      {(phone ? FOCUS_HEXES.slice(0, 1) : FOCUS_HEXES).map((hex, index) => {
        const p = toScreen(rendered[index], hex, index);
        const out = 1 - smooth(frame, 48, 76) + smooth(frame, 240, 269);
        return <div key={hex.label} style={{ position: 'absolute', left: p.x, top: p.y - (phone ? 70 : 54) * (1 - gather), translate: '-50% -50%', padding: phone ? '20px 30px' : '15px 24px', borderRadius: 22, background: '#ffffff', boxShadow: '0 8px 30px rgba(43,71,108,0.09)', border: '1px solid #e2eaf3', color: ms.ink, fontFamily: font.sans, fontSize: phone ? 47 : 35, fontWeight: 500, letterSpacing: '-0.03em', whiteSpace: 'nowrap', opacity: out }}>{displayKeyword(hex.label)}</div>;
      })}
      <div style={{ position: 'absolute', left: focus.x, top: focus.y - (phone ? 84 : 62), translate: '-50% -100%', opacity: focusOpacity, padding: phone ? '25px 36px 26px' : '22px 29px 23px', borderRadius: 24, background: '#ffffff', border: '1px solid #d9e5f4', boxShadow: '0 14px 45px rgba(43,71,108,0.13)', fontFamily: font.sans, whiteSpace: 'nowrap' }}>
        <div style={{ fontSize: focusSize, fontWeight: 600, letterSpacing: '-0.035em', color: ms.ink }}>{displayKeyword(chosen.label)}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 7, fontSize: phone ? 37 : 29, fontWeight: 400, color: '#61748d' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: phone ? 23 : 18, height: phone ? 23 : 18, background: MAP.primary, borderRadius: 5, opacity: coveragePaint(chosen.posts).opacity }} />
          <span>{COPY.covered}</span>
        </div>
        <div style={{ width: 20, height: 20, position: 'absolute', bottom: -11, left: '50%', marginLeft: -10, transform: 'rotate(45deg)', borderBottom: '1px solid #d9e5f4', borderRight: '1px solid #d9e5f4', background: '#ffffff' }} />
      </div>
      <div style={{ position: 'absolute', bottom: phone ? 58 : 48, left: phone ? 58 : 60, right: phone ? 58 : 60, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: font.sans, color: '#687b93', fontSize: phone ? 29 : 25, fontWeight: 400 }}>
        <span>{COPY.lighter}</span>
        <div style={{ display: 'flex', gap: 8 }}>
          {RAMP_OPACITIES.map((opacity) => <div key={opacity} style={{ width: phone ? 36 : 32, height: phone ? 24 : 21, borderRadius: 5, background: MAP.primary, opacity }} />)}
        </div>
        <span>{COPY.deeper}</span>
      </div>
    </Scene>
  );
};
