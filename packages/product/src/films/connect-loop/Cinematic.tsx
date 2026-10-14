import React from 'react';
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from 'remotion';
import { BrandGlyph } from '../../lib/BrandGlyph';
import { LogoMark } from '../../lib/Logo';
import { bez, curvePath, type Pt } from '../../lib/connect';
import { loadMySocialFonts } from '../../fonts';
import { font, ms } from '../../theme';
import { AIS, FINDINGS, FRAMES, SOURCES, STEP } from './data';

loadMySocialFonts();

/*
 * The cinematic cut of the connect loop (Mustafa, 2026-10-11: "much more
 * cinematic"). Same board and words as Film.tsx, at night: a 3D camera that
 * orbits once per loop with depth of field, light-trail rails with comet
 * packets, a volumetric bloom and an anamorphic flare in the core on every
 * hit, bokeh drifting through depth, grain and a vignette.
 *
 * Seamless: the orbit, the ring, the bokeh drift (whole screens per loop),
 * the packets (every 30 frames) and the findings (every 45) are all periodic
 * in FRAMES. Opacity and filters sit on leaves only, never on the 3D group.
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const PERIOD = 30;
const TAU = Math.PI * 2;
const wrap = (x: number) => ((x % 1) + 1) % 1;
const ease = Easing.bezier(0.45, 0, 0.55, 1);

const NIGHT = '#05070d';
const CYAN = '#56CCF2';
const BLUE = '#256EFF';

// World layout (the plane the camera looks at), 1920×1080.
const SRC = { x: 110, w: 400, h: 108, gap: 24 };
const SRC_TOP = (1080 - (SOURCES.length * SRC.h + (SOURCES.length - 1) * SRC.gap)) / 2;
const srcY = (i: number) => SRC_TOP + i * (SRC.h + SRC.gap);
const CORE = { w: 560, h: 500 };
const CORE_X = (1920 - CORE.w) / 2;
const CORE_Y = (1080 - CORE.h) / 2;
const AI = { w: 470, h: 200, gap: 70 };
const AI_X = 1920 - 110 - AI.w;
const AI_TOP = (1080 - (2 * AI.h + AI.gap)) / 2;
const aiY = (j: number) => AI_TOP + j * (AI.h + AI.gap);

const inCurve = (i: number): [Pt, Pt, Pt, Pt] => {
  const y = srcY(i) + SRC.h / 2;
  const x0 = SRC.x + SRC.w;
  return [[x0, y], [x0 + 120, y], [CORE_X - 120, 540], [CORE_X, 540]];
};
const outCurve = (j: number): [Pt, Pt, Pt, Pt] => {
  const y = aiY(j) + AI.h / 2;
  const x0 = CORE_X + CORE.w;
  return [[x0, 540], [x0 + 100, 540], [AI_X - 100, y], [AI_X, y]];
};

const packetT = (frame: number, off: number) => wrap((frame - off) / PERIOD);
const landPulse = (frame: number, off: number) => Math.exp(-(wrap((frame - off) / PERIOD) * PERIOD) / 6);
const IN_OFF = (i: number) => i * 5;
const OUT_OFF = (j: number) => 12 + j * 8;

/** The camera, periodic in FRAMES. */
const camera = (frame: number) => {
  const th = (frame / FRAMES) * TAU;
  return {
    ry: 8 * Math.sin(th), // orbit left ↔ right
    rx: 13 + 4 * Math.cos(th), // looking down at the board
    dolly: -70 + 60 * (0.5 - 0.5 * Math.cos(th * 2)), // breathes in twice per loop
    lift: 18 * Math.sin(th * 2),
  };
};

/** Depth of field: blur from how far a world point sits from the focal plane after the orbit. */
const dof = (x: number, z: number, ry: number, max: number) => {
  const r = (ry * Math.PI) / 180;
  const depth = -(x - 960) * Math.sin(r) + z * Math.cos(r);
  return Math.min(max, Math.abs(depth) / 90);
};

/** A comet: head plus a fading tail sampled back along the rail. */
const Comet: React.FC<{ curve: [Pt, Pt, Pt, Pt]; t: number; r: number; color: string; id: string }> = ({ curve, t, r, color, id }) => {
  const vis = Math.sin(t * Math.PI) ** 0.5;
  return (
    <g>
      {Array.from({ length: 10 }, (_, s) => {
        const tt = t - s * 0.022;
        if (tt < 0) return null;
        const [x, y] = bez(...curve, ease(tt));
        const k = 1 - s / 10;
        return <circle key={`${id}-${s}`} cx={x} cy={y} r={r * (0.35 + 0.65 * k)} fill={s === 0 ? '#ffffff' : color} opacity={vis * k * (s === 0 ? 1 : 0.55)} />;
      })}
    </g>
  );
};

const BOKEH = Array.from({ length: 46 }, (_, i) => ({
  x: random(`bx${i}`) * 2400 - 240,
  y: random(`by${i}`) * 1300 - 110,
  z: random(`bz${i}`) * 1400 - 700,
  r: 3 + random(`br${i}`) * 14,
  // whole screens per loop, so drift wraps without a seam
  laps: random(`bl${i}`) < 0.5 ? 1 : 2,
  phase: random(`bp${i}`),
  tint: random(`bt${i}`) < 0.6 ? CYAN : '#9fb8ff',
}));

const Card: React.FC<{
  x: number; y: number; w: number; h: number; z: number; ry: number; fire: number; radius: number; children: React.ReactNode;
}> = ({ x, y, w, h, z, ry, fire, radius, children }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      transform: `translateZ(${z}px)`,
      filter: `blur(${dof(x + w / 2, z, ry, 1.6).toFixed(2)}px)`,
      borderRadius: radius,
      background: `linear-gradient(160deg, rgba(255,255,255,${0.11 + fire * 0.06}), rgba(255,255,255,0.03))`,
      border: `1.5px solid rgba(140,190,255,${0.16 + fire * 0.5})`,
      boxShadow: `0 0 ${20 + fire * 50}px rgba(61,155,249,${0.08 + fire * 0.4}), inset 0 1px 0 rgba(255,255,255,0.12)`,
      boxSizing: 'border-box',
    }}
  >
    {children}
  </div>
);

export const ConnectLoopCinematic: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = camera(frame);
  const coreGlow = SOURCES.reduce((m, _, i) => Math.max(m, landPulse(frame, IN_OFF(i) + PERIOD)), 0);
  const ring = (frame / FRAMES) * 360;

  const k = Math.floor(frame / STEP) % FINDINGS.length;
  const p = frame % STEP;
  const enter = interpolate(p, [0, 9], [0, 1], { ...clamp, easing: Easing.bezier(0.2, 0.8, 0.2, 1) });
  const exit = interpolate(p, [STEP - 7, STEP], [0, 1], { ...clamp, easing: Easing.bezier(0.6, 0, 0.8, 0.2) });

  const CORE_Z = 110;
  // A flash each time Mysocial lands a finding.
  const flash = Math.exp(-p / 7);

  return (
    <AbsoluteFill style={{ background: NIGHT, fontFamily: font.sans, color: '#fff', overflow: 'hidden' }}>
      {/* Volumetric bloom behind the core */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 55% 60% at 50% 50%, rgba(37,110,255,${0.32 + coreGlow * 0.12}) 0%, rgba(8,192,230,0.08) 38%, transparent 70%)`,
        }}
      />
      {/* Slow god-rays */}
      <AbsoluteFill
        style={{
          background: `repeating-conic-gradient(from ${ring}deg at 50% 50%, rgba(86,204,242,0.07) 0deg 4deg, transparent 4deg 18deg)`,
          maskImage: 'radial-gradient(circle at 50% 50%, black 0%, transparent 55%)',
          WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 0%, transparent 55%)',
          mixBlendMode: 'screen',
        }}
      />

      {/* The 3D camera rig */}
      <AbsoluteFill style={{ perspective: 1900, perspectiveOrigin: '50% 42%' }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformStyle: 'preserve-3d',
            transform: `translateY(${cam.lift}px) translateZ(${cam.dolly}px) rotateX(${cam.rx}deg) rotateY(${cam.ry}deg)`,
          }}
        >
          {/* Bokeh drifting through depth */}
          {BOKEH.map((b, i) => {
            const drift = wrap(frame / FRAMES * b.laps + b.phase);
            const y = b.y - drift * 1300;
            const yy = y < -110 ? y + 1300 : y;
            const blur = Math.min(14, Math.abs(b.z) / 50 + 1);
            return (
              <div
                key={`b${i}`}
                style={{
                  position: 'absolute',
                  left: b.x,
                  top: yy,
                  width: b.r * 2,
                  height: b.r * 2,
                  borderRadius: '50%',
                  background: b.tint,
                  transform: `translateZ(${b.z}px)`,
                  filter: `blur(${blur}px)`,
                  opacity: 0.18 + 0.3 * (1 - Math.abs(b.z) / 700),
                }}
              />
            );
          })}

          {/* Light rails and comets */}
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible', filter: `blur(${dof(960, 0, cam.ry, 1.2)}px)` }}>
            <defs>
              <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="7" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <linearGradient id="railIn" x1="0" x2="1">
                <stop offset="0" stopColor="#7d8fb5" stopOpacity="0.15" />
                <stop offset="1" stopColor={CYAN} stopOpacity="0.55" />
              </linearGradient>
              <linearGradient id="railOut" x1="0" x2="1">
                <stop offset="0" stopColor={CYAN} stopOpacity="0.8" />
                <stop offset="1" stopColor={BLUE} stopOpacity="0.5" />
              </linearGradient>
            </defs>
            <g filter="url(#glow)">
              {SOURCES.map((_, i) => (
                <path key={`r${i}`} d={curvePath(inCurve(i))} fill="none" stroke="url(#railIn)" strokeWidth={2.5} />
              ))}
              {AIS.map((_, j) => (
                <path key={`o${j}`} d={curvePath(outCurve(j))} fill="none" stroke="url(#railOut)" strokeWidth={4} />
              ))}
              {SOURCES.map((_, i) => (
                <Comet key={`ci${i}`} id={`ci${i}`} curve={inCurve(i)} t={packetT(frame, IN_OFF(i))} r={8} color={CYAN} />
              ))}
              {AIS.flatMap((_, j) =>
                [0, 0.5].map((half) => (
                  <Comet key={`co${j}${half}`} id={`co${j}${half}`} curve={outCurve(j)} t={packetT(frame, OUT_OFF(j) + half * PERIOD)} r={10} color="#5b8cff" />
                )),
              )}
            </g>
          </svg>

          {/* Sources */}
          {SOURCES.map((s, i) => {
            const fire = landPulse(frame, IN_OFF(i));
            return (
              <Card key={s.name} x={SRC.x} y={srcY(i)} w={SRC.w} h={SRC.h} z={40} ry={cam.ry} fire={fire} radius={26}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 26, height: '100%', padding: '0 32px' }}>
                  <BrandGlyph name={s.glyph} size={62} uid={`cc-s${i}`} />
                  <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: '-0.03em' }}>{s.name}</div>
                </div>
              </Card>
            );
          })}

          {/* Mysocial */}
          <Card x={CORE_X} y={CORE_Y} w={CORE.w} h={CORE.h} z={CORE_Z} ry={cam.ry} fire={0.35 + coreGlow * 0.65} radius={44}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
              {/* Anamorphic flare across the logo, once per finding */}
              <div
                style={{
                  position: 'absolute',
                  left: -520,
                  right: -520,
                  top: 167 - 4,
                  height: 8,
                  borderRadius: 8,
                  background: `linear-gradient(90deg, transparent 0%, rgba(86,204,242,${flash * 0.5}) 30%, rgba(235,248,255,${flash}) 50%, rgba(86,204,242,${flash * 0.5}) 70%, transparent 100%)`,
                  filter: 'blur(3px)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: CORE.w / 2 - 260,
                  top: 167 - 260,
                  width: 520,
                  height: 520,
                  borderRadius: '50%',
                  background: `radial-gradient(circle, rgba(140,210,255,${flash * 0.55}) 0%, transparent 60%)`,
                }}
              />
              <div style={{ position: 'relative', width: 210, height: 210, display: 'grid', placeItems: 'center' }}>
                <div
                  style={{
                    position: 'absolute',
                    inset: -30,
                    borderRadius: '50%',
                    background: `radial-gradient(circle, rgba(86,204,242,${0.25 + coreGlow * 0.35}) 0%, transparent 65%)`,
                  }}
                />
                <svg width={210} height={210} style={{ position: 'absolute', inset: 0, transform: `rotate(${ring}deg)`, overflow: 'visible' }}>
                  <defs>
                    <linearGradient id="cc-ring" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#08C0E6" />
                      <stop offset="1" stopColor="#2968FF" />
                    </linearGradient>
                  </defs>
                  <circle cx={105} cy={105} r={96} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={3} />
                  <circle cx={105} cy={105} r={96} fill="none" stroke="url(#cc-ring)" strokeWidth={6} strokeLinecap="round" strokeDasharray={`${TAU * 96 * 0.3} ${TAU * 96}`} filter="url(#glow)" />
                </svg>
                <LogoMark size={112} style={{ scale: String(1 + coreGlow * 0.05), filter: `drop-shadow(0 0 ${14 + coreGlow * 20}px rgba(86,204,242,0.8))` }} />
              </div>
              <div style={{ fontSize: 64, fontWeight: 600, letterSpacing: '-0.035em', marginTop: 16 }}>mysocial</div>
              <div style={{ height: 70, marginTop: 10, position: 'relative', width: '100%' }}>
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    fontSize: 50,
                    fontWeight: 700,
                    letterSpacing: '-0.03em',
                    whiteSpace: 'nowrap',
                    translate: `0px ${(1 - enter) * 26 - exit * 20}px`,
                    scale: String(0.94 + enter * 0.06),
                    opacity: enter * (1 - exit),
                    filter: `blur(${(1 - enter) * 12 + exit * 10}px)`,
                    background: `linear-gradient(90deg, ${CYAN}, #7fb2ff)`,
                    WebkitBackgroundClip: 'text',
                    backgroundClip: 'text',
                    color: 'transparent',
                  }}
                >
                  {FINDINGS[k]}
                </div>
              </div>
            </div>
          </Card>

          {/* Your AI */}
          {AIS.map((a, j) => {
            const fire = Math.max(landPulse(frame, OUT_OFF(j)), landPulse(frame, OUT_OFF(j) + PERIOD / 2));
            return (
              <Card key={a.name} x={AI_X} y={aiY(j)} w={AI.w} h={AI.h} z={60} ry={cam.ry} fire={fire} radius={34}>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 16, height: '100%', padding: '0 38px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                    <BrandGlyph name={a.glyph} size={84} uid={`cc-a${j}`} style={{ filter: `drop-shadow(0 0 ${fire * 18}px rgba(120,170,255,0.9))` }} />
                    <div style={{ fontSize: 58, fontWeight: 700, letterSpacing: '-0.035em' }}>{a.name}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 34, fontWeight: 500, color: 'rgba(235,240,255,0.72)', whiteSpace: 'nowrap' }}>
                    <div style={{ width: 15, height: 15, borderRadius: '50%', background: ms.green, boxShadow: `0 0 12px ${ms.green}` }} />
                    Knows your content
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </AbsoluteFill>

      {/* Grade: vignette, then grain */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 75% 70% at 50% 50%, transparent 55%, rgba(0,0,0,0.75) 100%)' }} />
      <AbsoluteFill style={{ opacity: 0.09, mixBlendMode: 'overlay' }}>
        <svg width={1920} height={1080}>
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={frame % 24} />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width={1920} height={1080} filter="url(#grain)" />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
