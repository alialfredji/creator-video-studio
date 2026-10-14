import React from 'react';
import { AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { readFrames } from '../../../lib/read';
import { font, logoGradient, ms } from '../../../theme';
import { kit } from '../../../films/talk/media-kit/data';
import { BOX, Bloom, CANVAS, Flash, LightSweep, LinkPill, Stage, clamp } from './common';

/**
 * "One link." / "Every brand deal." Shows the idea instead of captioning it.
 *
 * The mess creators send brands today rushes at the lens in depth: a PDF, an
 * insights screenshot, a rates sheet, a stats screenshot, a long email thread,
 * and more of the same out of the haze. These are ILLUSTRATIVE props: generic
 * file-type badges, placeholder bars instead of data, no person, brand or number.
 * Everything is sucked into one point. That point (the mark's gradient dot)
 * unfurls into the kit's link pill with a flash, a ring and a kick. "One link."
 * slams in from the lens, "Every brand deal." rises under the pill word by word,
 * a light sweep crosses the pill, and the pill rushes the lens into the cut.
 *
 * The pill is the one accent (its gradient ring and its light); both full stops stay ink.
 * Real CSS 3D for the props (one perspective box, flat planes) under the Stage's camera
 * motion blur. Each plane carries only its transform; its opacity and rack-focus blur sit
 * on its 2D face (a filter on the 3D-transformed element clips its shadow into hard seams).
 */

const A = 'One link.';
const B = 'Every brand deal.';

/* ---------------------------------------------------------------- timeline */

/** The props start being pulled in. */
const SUCK = 13;
/** Everything has collapsed into the dot; the pill pops. */
const IMPACT = 24;
/** "One link." slams in from the lens and lands SLAM frames later. */
const ONE = 26;
const SLAM = 5;
const LAND = ONE + SLAM;
/** "Every brand deal." rises a word every WORD_GAP frames. */
const EVERY = 35;
const WORD_GAP = 3;
/** Frames after the last word starts until the whole line reads. */
const LEGIBLE = 4;
/** The light sweep across the pill. */
const SWEEP = 47;
/** The exit: the pill rushes the lens into the cut. */
const EXIT_LEN = 6;
/** Both lines are short one-liners: 70% of reading time (craft.md), after the second has landed. */
const HOLD = Math.ceil(0.7 * readFrames(B));

export const LEN = EVERY + (B.split(' ').length - 1) * WORD_GAP + LEGIBLE + HOLD + EXIT_LEN;
const EXIT = LEN - EXIT_LEN;
/** Its moments, for fitting it to a voice-over (lib/Warp). */
export const SYNC = { suck: SUCK, impact: IMPACT, landed: LAND, every: EVERY, sweep: SWEEP, exit: EXIT } as const;

/* ---------------------------------------------------------------- geometry */

const CX = CANVAS.width / 2;
/** Canvas y of the pill: the point everything collapses into. */
const CY = 860;
/** The same point in the safe box's coordinates (Stage children). */
const PX = CX - BOX.left;
const PY = CY - BOX.top;

const URL_SIZE = 56;
const PILL_H = 132;
const RING = 6;
const PAD_X = 46;

/** The props' lens: a short perspective so depth reads as depth. */
const LENS = 1300;
/** Where the props vanish: just behind the pill. */
const Z_SINK = -140;
/** How far the vortex turns them on the way in (radians). */
const SWIRL = 0.95;

/** BR Sonoma 700 at −0.045em measures about 0.43–0.46 em a character; 0.47 keeps a margin. */
const fit = (text: string, wanted: number, maxW: number) => Math.min(wanted, maxW / (Math.max(1, text.length) * 0.47));

/* ------------------------------------------------------------------- props */

type Kind = 'pdf' | 'png' | 'xls' | 'shot' | 'mail';
type Prop = {
  kind: Kind;
  /** A generic file name or subject line; unnamed props show a placeholder bar. */
  name?: string;
  dark?: boolean;
  w: number;
  h: number;
  /** World position at frame 0, relative to the collapse point (px; z toward the lens). */
  x: number;
  y: number;
  z: number;
  /** Speed toward the lens (px per frame). */
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  /** Extra turn while it's sucked in (deg). */
  spin: number;
};

const PROPS: Prop[] = [
  // the five you can name, mid-depth, where the eye catches them; the first is the focus
  { kind: 'pdf', name: 'media-kit-FINAL-v3.pdf', w: 480, h: 580, x: -167, y: -136, z: -80, vz: 22, rx: 4, ry: 16, rz: -7, spin: -150 },
  { kind: 'mail', name: 'Re: Re: Fwd: media kit', w: 440, h: 540, x: 281, y: 235, z: -420, vz: 34, rx: -3, ry: -14, rz: 5, spin: 130 },
  { kind: 'png', name: 'insights.png', dark: true, w: 310, h: 560, x: 323, y: -691, z: -900, vz: 58, rx: 6, ry: -10, rz: 8, spin: 170 },
  { kind: 'xls', name: 'rates.xlsx', w: 460, h: 340, x: -419, y: 570, z: -700, vz: 50, rx: -8, ry: 12, rz: -4, spin: -120 },
  { kind: 'shot', name: 'stats-screenshot.png', w: 420, h: 480, x: -630, y: -990, z: -1300, vz: 70, rx: 5, ry: 14, rz: -10, spin: 160 },
  // more of the same, filling the frame
  { kind: 'png', dark: true, w: 300, h: 540, x: 102, y: 787, z: -500, vz: 40, rx: -6, ry: -12, rz: 9, spin: -170 },
  { kind: 'pdf', w: 400, h: 500, x: 693, y: -313, z: -1000, vz: 60, rx: 4, ry: -18, rz: 6, spin: 150 },
  { kind: 'mail', w: 400, h: 480, x: -519, y: 884, z: -300, vz: 36, rx: -5, ry: 16, rz: -8, spin: 140 },
  { kind: 'xls', w: 420, h: 310, x: 790, y: 1026, z: -1500, vz: 75, rx: -6, ry: -12, rz: 7, spin: -130 },
  // rushers: start deep and fast, cross the frame and leave past the lens
  { kind: 'png', w: 340, h: 440, x: 33, y: -571, z: -1400, vz: 150, rx: 8, ry: 6, rz: -5, spin: 190 },
  { kind: 'xls', w: 440, h: 320, x: 307, y: 506, z: -1600, vz: 160, rx: -10, ry: -14, rz: 6, spin: -160 },
  { kind: 'mail', w: 400, h: 480, x: -623, y: 65, z: -1800, vz: 170, rx: 6, ry: 18, rz: -9, spin: 170 },
  // at the lens: big, soft, passing out of frame
  { kind: 'png', dark: true, w: 340, h: 600, x: 269, y: -523, z: 400, vz: 30, rx: 10, ry: -20, rz: 12, spin: 200 },
  { kind: 'pdf', w: 400, h: 500, x: -386, y: 583, z: 350, vz: 28, rx: -12, ry: 18, rz: -14, spin: -190 },
  { kind: 'mail', w: 420, h: 500, x: 441, y: 89, z: 200, vz: 30, rx: 4, ry: -24, rz: 6, spin: 140 },
  // far: small, arriving out of the haze
  { kind: 'mail', w: 380, h: 440, x: -80, y: -1140, z: -2600, vz: 100, rx: 8, ry: 10, rz: -6, spin: 150 },
  { kind: 'png', w: 300, h: 420, x: 740, y: -120, z: -2900, vz: 110, rx: -4, ry: -16, rz: 10, spin: -160 },
  { kind: 'pdf', w: 340, h: 440, x: -1200, y: 500, z: -2400, vz: 95, rx: 6, ry: 18, rz: -8, spin: 180 },
  { kind: 'xls', w: 400, h: 300, x: -200, y: 1500, z: -2700, vz: 105, rx: -10, ry: 8, rz: 5, spin: -140 },
];

/** Faint speed lines that rush into the collapse point with the props. */
const STREAKS = Array.from({ length: 30 }, (_, i) => ({
  a: (i / 30) * Math.PI * 2 + (random(`opener-st-a-${i}`) - 0.5) * 0.18,
  r0: 820 + random(`opener-st-r-${i}`) * 700,
  w: 2 + random(`opener-st-w-${i}`) * 3,
  o: 0.07 + random(`opener-st-o-${i}`) * 0.08,
}));

/** 0 → 1 pull of the vortex: slow to grab, then everything goes at once. */
const pull = (f: number) => Math.pow(interpolate(f, [SUCK, IMPACT], [0, 1], clamp), 2.6);
/** Flight time: once the pull grabs them they stop rushing the lens. */
const flightT = (f: number) => (f < SUCK ? f : SUCK + (f - SUCK) * 0.4);

const propAt = (p: Prop, f: number) => {
  const e = pull(f);
  const zf = p.z + p.vz * flightT(f);
  const th = e * SWIRL;
  const c = Math.cos(th);
  const s = Math.sin(th);
  return {
    e,
    x: (p.x * c - p.y * s) * (1 - e),
    y: (p.x * s + p.y * c) * (1 - e),
    z: zf * (1 - e) + Z_SINK * e,
    scale: 1 - 0.93 * e,
    rz: p.rz + p.spin * e,
  };
};

/** Rack focus on the hero prop: what's nearer goes soft fast (bokeh), what's farther goes soft slowly. */
const lensBlur = (z: number, focus: number) => {
  const d = z - focus;
  return d > 0 ? Math.min(9, d * 0.011) : Math.min(8, -d * 0.004);
};

/** A damped kick (camera shake as a decaying sine): smooth, so motion blur smears it like a real shake. */
const kick = (f: number, at: number, amp: number, period: number, decay: number, phase = 0) =>
  f < at ? 0 : amp * Math.exp(-(f - at) / decay) * Math.sin(((f - at) / period) * Math.PI * 2 + phase);

/** A stadium clip that is a centred circle of diameter h at q = 0 and the full pill at q = 1. */
const unfurlClip = (q: number, h: number) => {
  const k = (1 - Math.min(1, Math.max(0, q))).toFixed(4);
  return `inset(0px calc((50% - ${h / 2}px) * ${k}) 0px calc((50% - ${h / 2}px) * ${k}) round ${h / 2}px)`;
};

/* -------------------------------------------------- the props, drawn simply */

const BADGE = {
  pdf: { label: 'PDF', color: '#E5484D' },
  png: { label: 'PNG', color: '#8E4EC6' },
  shot: { label: 'PNG', color: '#8E4EC6' },
  xls: { label: 'XLS', color: '#30A46C' },
} as const;

const Bar: React.FC<{ w: number | string; h?: number; c?: string }> = ({ w, h = 12, c = '#d1d1d6' }) => (
  <div style={{ width: w, height: h, borderRadius: h / 2, background: c, flexShrink: 0 }} />
);

/** A generic file-type icon: a page with a folded corner and a coloured type label. */
const FileIcon: React.FC<{ kind: Exclude<Kind, 'mail'>; size: number }> = ({ kind, size }) => {
  const t = BADGE[kind];
  return (
    <svg width={(size * 36) / 44} height={size} viewBox="0 0 36 44" style={{ flexShrink: 0 }}>
      <path d="M6 1.5h17l11 11v26.5a3.5 3.5 0 0 1-3.5 3.5H6A3.5 3.5 0 0 1 2.5 39V5A3.5 3.5 0 0 1 6 1.5z" fill={ms.white} stroke="#c7c7cc" strokeWidth={1.5} />
      <path d="M23 1.5V9a3.5 3.5 0 0 0 3.5 3.5H34" fill="none" stroke="#c7c7cc" strokeWidth={1.5} />
      <rect x={0} y={21} width={27} height={13} rx={3} fill={t.color} />
      <text x={13.5} y={30.6} textAnchor="middle" fontSize={9} fontWeight={700} fill={ms.white} fontFamily={font.sans}>
        {t.label}
      </text>
    </svg>
  );
};

const MailIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size * 0.78} viewBox="0 0 36 28" style={{ flexShrink: 0 }}>
    <rect x={1.5} y={1.5} width={33} height={25} rx={4} fill={ms.white} stroke={ms.ink2} strokeWidth={2.2} />
    <path d="M3.5 4.5L18 15.5 32.5 4.5" fill="none" stroke={ms.ink2} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
  </svg>
);

const cardSurface: React.CSSProperties = {
  background: ms.white,
  borderRadius: 28,
  border: `1.5px solid ${ms.line}`,
  boxShadow: '0 40px 90px rgba(29,29,31,0.22), 0 10px 24px rgba(29,29,31,0.09)',
  boxSizing: 'border-box',
  overflow: 'hidden',
};

/** What each file "shows": structure only, never data. */
const Preview: React.FC<{ p: Prop; seed: number }> = ({ p, seed }) => {
  const r = (k: string) => random(`opener-${seed}-${k}`);
  if (p.kind === 'pdf') {
    return (
      <div style={{ position: 'absolute', left: '11%', right: '11%', top: '9%', bottom: 0, background: ms.white, borderRadius: '12px 12px 0 0', boxShadow: '0 2px 12px rgba(29,29,31,0.08)', padding: '9% 9% 0', display: 'flex', flexDirection: 'column', gap: 13 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#d9d9de', flexShrink: 0 }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
            <Bar w="78%" h={12} c="#bdbdc4" />
            <Bar w="52%" h={9} />
          </div>
        </div>
        <Bar w="86%" h={15} c="#48484a" />
        <div style={{ display: 'flex', gap: 8 }}>
          {[0, 1, 2].map((k) => (
            <div key={k} style={{ flex: 1, height: 56, borderRadius: 10, background: ms.fill, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 7 }}>
              <Bar w="58%" h={11} c="#c7c7cc" />
              <Bar w="38%" h={7} />
            </div>
          ))}
        </div>
        {[0, 1, 2, 3].map((k) => (
          <Bar key={k} w={`${62 + 30 * r(`l${k}`)}%`} h={9} />
        ))}
      </div>
    );
  }
  if (p.kind === 'png' && p.dark) {
    // a phone screenshot of an insights screen, dark mode, bars only
    const bars = [0.42, 0.66, 0.5, 0.82, 0.58, 0.95, 0.7];
    return (
      <div style={{ position: 'absolute', inset: 0, padding: '14% 12% 10%', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#3a3a3c' }} />
          <Bar w="50%" h={11} c="#48484a" />
        </div>
        <Bar w="70%" h={18} c="#636366" />
        <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', gap: 9, padding: '10px 0', borderBottom: '2px solid #3a3a3c' }}>
          {bars.map((v, k) => (
            <div key={k} style={{ flex: 1, height: `${v * 100}%`, borderRadius: 6, background: k === 5 ? '#8e8e93' : '#48484a' }} />
          ))}
        </div>
        <Bar w="84%" h={10} c="#3a3a3c" />
        <Bar w="60%" h={10} c="#3a3a3c" />
      </div>
    );
  }
  if (p.kind === 'png') {
    // a generic image placeholder: sun and hills
    return (
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #ececf0 0%, #dcdce2 100%)' }}>
        <div style={{ position: 'absolute', left: '62%', top: '20%', width: '18%', aspectRatio: '1', borderRadius: '50%', background: '#c7c7cc' }} />
        <svg viewBox="0 0 100 60" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: '55%' }}>
          <path d="M0 60V38l22-20 18 16 16-12 44 26v12z" fill="#c7c7cc" />
          <path d="M0 60V48l30-14 26 12 20-8 24 10v12z" fill="#b4b4bb" />
        </svg>
      </div>
    );
  }
  if (p.kind === 'xls') {
    return (
      <div style={{ position: 'absolute', inset: 0, background: ms.white, display: 'flex', flexDirection: 'column' }}>
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <div key={row} style={{ flex: 1, display: 'flex', borderBottom: `1.5px solid ${ms.line}`, background: row === 0 ? '#e6f4ec' : undefined }}>
            {[0, 1, 2].map((col) => (
              <div key={col} style={{ flex: col === 0 ? 1.4 : 1, display: 'flex', alignItems: 'center', padding: '0 10px', borderRight: col < 2 ? `1.5px solid ${ms.line}` : undefined }}>
                <Bar w={`${row === 0 ? 70 : 35 + 50 * r(`c${row}-${col}`)}%`} h={row === 0 ? 10 : 8} c={row === 0 ? '#9fd3b4' : '#d1d1d6'} />
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }
  // 'shot': a fuzzy screenshot of a stats list
  return (
    <div style={{ position: 'absolute', inset: 0, padding: '10% 9%', display: 'flex', flexDirection: 'column', gap: 18, filter: 'blur(1.4px)' }}>
      <Bar w="56%" h={16} c="#8e8e93" />
      {[0, 1, 2, 3].map((k) => (
        <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: '#d1d1d6', flexShrink: 0 }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
            <Bar w={`${50 + 30 * r(`s${k}`)}%`} h={10} c="#aeaeb2" />
            <Bar w={`${30 + 30 * r(`t${k}`)}%`} h={8} />
          </div>
          <Bar w={46} h={12} c="#c7c7cc" />
        </div>
      ))}
    </div>
  );
};

const FileCard: React.FC<{ p: Prop; seed: number }> = ({ p, seed }) => {
  if (p.kind === 'mail') {
    // a long email thread: subject, then reply after reply
    return (
      <div style={{ ...cardSurface, width: p.w, height: p.h, padding: '26px 26px 0', position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <MailIcon size={38} />
          {p.name ? (
            <div style={{ fontSize: 27, fontWeight: 700, letterSpacing: '-0.02em', color: ms.ink, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
          ) : (
            <Bar w="62%" h={16} c="#bdbdc4" />
          )}
        </div>
        <div style={{ height: 1.5, background: ms.line, margin: '20px 0 6px' }} />
        {[0, 1, 2, 3, 4].map((k) => (
          <div key={k} style={{ display: 'flex', gap: 14, padding: '12px 0', borderBottom: `1.5px solid ${ms.line}` }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'linear-gradient(160deg, #e5e5ea, #c7c7cc)', flexShrink: 0 }} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 3 }}>
              <Bar w={`${34 + 22 * random(`opener-${seed}-n${k}`)}%`} h={11} c="#bdbdc4" />
              <Bar w={`${74 + 22 * random(`opener-${seed}-a${k}`)}%`} h={8} />
              <Bar w={`${44 + 32 * random(`opener-${seed}-b${k}`)}%`} h={8} />
            </div>
          </div>
        ))}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 130, background: `linear-gradient(180deg, rgba(255,255,255,0), ${ms.white})` }} />
      </div>
    );
  }
  const nameSize = p.w >= 460 ? 33 : 27;
  return (
    <div style={{ ...cardSurface, width: p.w, height: p.h, display: 'flex', flexDirection: 'column' }}>
      <div style={{ position: 'relative', flex: 1, margin: '14px 14px 0', borderRadius: 18, background: p.dark ? '#1c1c1e' : ms.fill, overflow: 'hidden' }}>
        <Preview p={p} seed={seed} />
      </div>
      <div style={{ height: 86, display: 'flex', alignItems: 'center', gap: 14, padding: '0 24px', flexShrink: 0 }}>
        <FileIcon kind={p.kind} size={52} />
        {p.name ? (
          <div style={{ fontSize: nameSize, fontWeight: 600, letterSpacing: '-0.02em', color: ms.ink, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
        ) : (
          <Bar w="56%" h={14} c="#d1d1d6" />
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------- scene */

/*
 * Motion blur: the Stage blurs only what is computed inside a component that
 * reads the frame itself (each blur sample renders its children at a slightly
 * different frame). So every moving layer below is its own component calling
 * useCurrentFrame(); the scene component only wires them up with the sounds.
 */

/** The camera after the collapse, shared by the props layer and the shot: punch and shake on impact,
 *  a smaller kick when "One link." lands, a slow push while it reads, then the dive into the pill. */
const cameraAt = (f: number, exit: boolean) => {
  const ex = exit ? interpolate(f, [EXIT, LEN], [0, 1], { ...clamp, easing: (t) => t * t }) : 0;
  /** An exponential zoom reads as constant speed toward the pill. */
  const dive = Math.exp(Math.log(7) * ex);
  const x = kick(f, IMPACT, 16, 3.3, 3.6) + kick(f, LAND, 5, 2.9, 3, 1.1);
  const y = kick(f, IMPACT, 13, 2.7, 3.6, 1.4) + kick(f, LAND, 10, 2.5, 3);
  const r = kick(f, IMPACT, 0.7, 3.6, 4, 0.6);
  const punch = f < IMPACT ? 1 : 1 + 0.04 * Math.exp(-(f - IMPACT) / 3.2);
  // gentle, so the URL and the second line stay left of the reels rail (x 960)
  const push = interpolate(f, [IMPACT, EXIT], [1, 1.03], { ...clamp, easing: Easing.inOut(Easing.sin) });
  return { ex, dive, x, y, transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(${(punch * push * dive).toFixed(4)})` };
};

/** The pill's light: builds as the props fall in, peaks on impact, settles. */
const glowAt = (f: number) => (f < IMPACT - 4 ? 0 : interpolate(f, [IMPACT - 4, IMPACT + 1, IMPACT + 22], [0, 1, 0.6], clamp));

/** Behind the shot (full canvas): the pill's light, the props in flight and their vortex, the speed lines. */
const Mess: React.FC<{ exit: boolean }> = ({ exit }) => {
  const f = useCurrentFrame();
  const cam = cameraAt(f, exit);
  const glow = glowAt(f);
  // a dutch angle that levels out as order arrives, a lateral drift for parallax
  const roll = interpolate(f, [0, IMPACT], [-6, 0], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const camX = interpolate(f, [0, IMPACT], [50, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const camY = interpolate(f, [0, IMPACT], [30, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const focusZ = propAt(PROPS[0], f).z;
  const pullNow = pull(f);
  const streaksOn = interpolate(f, [SUCK + 2, SUCK + 6], [0, 1], clamp) * (1 - interpolate(pullNow, [0.8, 0.97], [0, 1], clamp));

  return (
    <>
      {glow > 0 ? <Bloom x={CX + cam.x} y={CY + cam.y} r={(520 + 180 * glow) * cam.dive} o={Math.min(1, glow + 0.5 * cam.ex)} /> : null}

      {f < IMPACT + 1 ? (
        <AbsoluteFill style={{ transform: cam.transform, transformOrigin: `${CX}px ${CY}px` }}>
          <AbsoluteFill style={{ perspective: LENS, perspectiveOrigin: `${CX}px ${CY}px` }}>
            <div style={{ position: 'absolute', left: CX, top: CY, width: 0, height: 0, transformStyle: 'preserve-3d', transform: `rotateZ(${roll}deg) translate3d(${camX}px, ${camY}px, 0px)` }}>
              {PROPS.map((p, i) => {
                const s = propAt(p, f);
                if (s.z > LENS - 60) return null;
                const opacity =
                  interpolate(s.z, [-3500, -2700], [0, 1], clamp) * interpolate(s.z, [LENS - 420, LENS - 170], [1, 0], clamp) * interpolate(s.e, [0.7, 0.97], [1, 0], clamp);
                if (opacity < 0.01) return null;
                const blur = lensBlur(s.z, focusZ) * (1 - s.e);
                return (
                  <div
                    key={i}
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      width: p.w,
                      height: p.h,
                      transform: `translate(-50%, -50%) translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, ${s.z.toFixed(1)}px) rotateZ(${s.rz.toFixed(2)}deg) rotateX(${p.rx}deg) rotateY(${p.ry}deg) scale(${s.scale.toFixed(4)})`,
                    }}
                  >
                    <div style={{ opacity, filter: blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : undefined }}>
                      <FileCard p={p} seed={i} />
                    </div>
                  </div>
                );
              })}
            </div>
          </AbsoluteFill>
        </AbsoluteFill>
      ) : null}

      {streaksOn > 0 ? (
        <svg width={CANVAS.width} height={CANVAS.height} style={{ position: 'absolute', inset: 0 }}>
          {STREAKS.map((st, i) => {
            const outer = st.r0 * (1 - pullNow) + 40 * pullNow;
            const inner = Math.max(30, outer - Math.min(outer - 30, 90 + 520 * pullNow));
            const th = st.a + SWIRL * 0.8 * pullNow;
            const lag = 0.1 + 0.25 * pullNow;
            return (
              <line
                key={i}
                x1={CX + Math.cos(th) * inner}
                y1={CY + Math.sin(th) * inner}
                x2={CX + Math.cos(th - lag) * outer}
                y2={CY + Math.sin(th - lag) * outer}
                stroke={ms.ink}
                strokeOpacity={st.o * streaksOn}
                strokeWidth={st.w}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      ) : null}
    </>
  );
};

/** The white flash on the impact frame (front layer). */
const ImpactFlash: React.FC = () => {
  const f = useCurrentFrame();
  return <Flash o={interpolate(f, [IMPACT - 1, IMPACT, IMPACT + 4], [0, 0.55, 0], clamp)} />;
};

/** The shot in the safe box: the dot that unfurls into the pill, "One link." slamming in, "Every brand deal." rising. */
const Shot: React.FC<{ url: string; a: string; b: string; exit: boolean }> = ({ url, a, b, exit }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cam = cameraAt(f, exit);
  const words = b ? b.split(' ') : [];
  const tiltY = interpolate(f, [IMPACT, LEN], [2.2, -1.6], clamp);
  const tiltX = interpolate(f, [IMPACT, LEN], [1.2, -0.4], clamp);

  /* -- the dot, then the pill */
  const glow = glowAt(f);
  const dot = interpolate(f, [IMPACT - 5, IMPACT], [0, 0.55], { ...clamp, easing: Easing.in(Easing.quad) });
  const pop = spring({ frame: f - IMPACT, fps, config: { damping: 10, mass: 0.5, stiffness: 240 }, durationInFrames: 18 });
  const unfurl = spring({ frame: f - IMPACT, fps, config: { damping: 16, mass: 0.5, stiffness: 240 }, durationInFrames: 11 });
  const iris = Math.min(1, spring({ frame: f - IMPACT - 2, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 }));
  const reveal = interpolate(f, [IMPACT + 3, IMPACT + 9], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const nudge = kick(f, LAND, 9, 3.4, 2.6, 0);
  const pillScale = f < IMPACT ? dot : 0.55 + 0.45 * pop;
  // the dive defocuses the pill as it passes the lens; the link fades before it does
  const pillDefocus = 7 * cam.ex * cam.ex;
  const urlOut = 1 - interpolate(cam.ex, [0.2, 0.6], [0, 1], clamp);
  const sweep = interpolate(f, [SWEEP, SWEEP + 16], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const wave = interpolate(f, [IMPACT, IMPACT + 16], [0, 1], clamp);
  const waveR = 40 + 680 * Easing.out(Easing.cubic)(wave);
  const outline = interpolate(f, [IMPACT + 3, IMPACT + 18], [0, 1], clamp);

  /* -- the lines */
  const aSize = fit(a, 190, 900);
  const aBase = PY - PILL_H / 2 - 74;
  const slamT = interpolate(f, [ONE, LAND], [0, 1], clamp);
  const recoil = spring({ frame: f - LAND, fps, config: { damping: 9, mass: 0.4, stiffness: 300 }, durationInFrames: 12 });
  const oneScale = f < LAND ? 1.9 - (1.9 - 0.96) * slamT * slamT : 0.96 + 0.04 * recoil;
  const oneIn = interpolate(f, [ONE, ONE + 2], [0, 1], clamp);
  const bSize = fit(b, 106, 830);
  const bLine = bSize * 1.2;
  // with line-height 1.2 BR Sonoma's baseline sits 0.97em down the line box; cap top sits 0.70em above it
  const bTop = PY + PILL_H / 2 + 64 + 0.7 * bSize - 0.97 * bSize;
  const linesOut = 1 - interpolate(cam.ex, [0.05, 0.45], [0, 1], clamp);
  const linesBlur = 10 * cam.ex;

  return (
    <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `${cam.transform} rotateY(${tiltY.toFixed(3)}deg) rotateX(${tiltX.toFixed(3)}deg)`, transformOrigin: `${PX}px ${PY}px` }}>
      {/* the shock wave leaving the dot */}
      {wave > 0 && wave < 1 ? (
        <div style={{ position: 'absolute', left: PX - waveR, top: PY - waveR, width: 2 * waveR, height: 2 * waveR, borderRadius: '50%', border: `3px solid ${ms.logo.b}`, opacity: 0.55 * (1 - wave) }} />
      ) : null}

      {/* the pill: a gradient dot that unfurls, a white core that opens, the link revealed from the centre */}
      {f >= IMPACT - 5 ? (
        <div style={{ position: 'absolute', left: -80, right: -80, top: PY - PILL_H / 2, height: PILL_H, display: 'flex', justifyContent: 'center', alignItems: 'center', translate: `0px ${nudge.toFixed(2)}px` }}>
          <div
            style={{
              position: 'relative',
              transform: `scale(${pillScale.toFixed(4)})`,
              filter: `drop-shadow(0px 18px 40px rgba(37,110,255,${(0.18 + 0.24 * glow).toFixed(3)})) drop-shadow(0px 0px ${(10 + 36 * glow).toFixed(1)}px rgba(86,204,242,${(0.26 + 0.4 * glow).toFixed(3)}))${pillDefocus > 0.3 ? ` blur(${pillDefocus.toFixed(1)}px)` : ''}`,
            }}
          >
            <div
              style={{
                position: 'relative',
                height: PILL_H,
                padding: `0 ${PAD_X}px`,
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 999,
                background: logoGradient,
                clipPath: unfurlClip(unfurl, PILL_H),
              }}
            >
              <div style={{ position: 'absolute', inset: RING, borderRadius: 999, background: ms.white, transform: `scale(${iris.toFixed(4)}, ${Math.min(1, iris * 6.5).toFixed(4)})` }} />
              <LinkPill
                url={url}
                size={URL_SIZE}
                style={{
                  position: 'relative',
                  padding: 0,
                  background: 'transparent',
                  border: 'none',
                  boxShadow: 'none',
                  opacity: reveal * urlOut,
                  clipPath: `inset(0% ${((1 - reveal) * 50).toFixed(2)}% 0% ${((1 - reveal) * 50).toFixed(2)}%)`,
                }}
              />
              <div style={{ position: 'absolute', inset: RING, borderRadius: 999, overflow: 'hidden' }}>
                <LightSweep p={sweep} width={0.3} opacity={0.42} />
              </div>
            </div>
            {outline > 0 && outline < 1 ? (
              <div
                style={{
                  position: 'absolute',
                  inset: -110 * Easing.out(Easing.cubic)(outline),
                  borderRadius: 999,
                  border: `2.5px solid ${ms.logo.b}`,
                  opacity: 0.6 * (1 - outline),
                }}
              />
            ) : null}
          </div>
        </div>
      ) : null}

      {/* "One link." slams in from the lens, scaling from its baseline so it never covers the pill */}
      {f >= ONE ? (
        <div
          style={{
            position: 'absolute',
            left: -120,
            right: -120,
            top: aBase - 0.87 * aSize,
            height: aSize,
            display: 'flex',
            justifyContent: 'center',
            opacity: oneIn * linesOut,
            transform: `scale(${oneScale.toFixed(4)})`,
            transformOrigin: '50% 87%',
            filter: linesBlur > 0.3 ? `blur(${linesBlur.toFixed(1)}px)` : undefined,
          }}
        >
          <div style={{ fontSize: aSize, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1, whiteSpace: 'pre', color: ms.ink }}>{a}</div>
        </div>
      ) : null}

      {/* "Every brand deal." rises under the pill, word by word */}
      {f >= EVERY && words.length > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: -120,
            right: -120,
            top: bTop,
            height: bLine,
            display: 'flex',
            justifyContent: 'center',
            gap: bSize * 0.175,
            opacity: linesOut,
            filter: linesBlur > 0.3 ? `blur(${linesBlur.toFixed(1)}px)` : undefined,
          }}
        >
          {words.map((w, i) => {
            const p = spring({ frame: f - EVERY - i * WORD_GAP, fps, config: { damping: 200, mass: 0.5, stiffness: 200 }, durationInFrames: 9 });
            return (
              <div key={i} style={{ height: bLine, overflow: 'hidden' }}>
                <div style={{ fontSize: bSize, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.2, whiteSpace: 'pre', color: ms.ink, transform: `translateY(${((1 - p) * bLine).toFixed(2)}px)` }}>{w}</div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};

/** `b=""` drops the second line (the voice-over cut: the voice says "that updates itself" there instead). */
export const Opener: React.FC<{ url?: string; a?: string; b?: string; exit?: boolean }> = ({ url = kit.url, a = A, b = B, exit = true }) => {
  const { fps } = useVideoConfig();
  const words = b ? b.split(' ') : [];
  return (
    <Stage
      drift={false}
      blur={6}
      sfx={
        <>
          <Sfx src={asmr.swishLong} at={0} volume={0.3} />
          <Sfx src={whoosh.fast.src} at={Math.max(0, IMPACT - Math.round(whoosh.fast.peak * fps))} peak={Math.round(whoosh.fast.peak * fps)} volume={0.42} />
          <Sfx src={asmr.thump} at={IMPACT} volume={0.42} />
          <Sfx src={asmr.pop(1)} at={IMPACT + 1} volume={0.34} />
          <Sfx src={asmr.tap(2)} at={LAND} volume={0.42} />
          <Sfx src={asmr.key(3)} at={LAND} volume={0.22} />
          {words.map((_, i) => (
            <Sfx key={i} src={i === words.length - 1 ? asmr.pop(4) : asmr.tick(i)} at={EVERY + i * WORD_GAP + 3} volume={i === words.length - 1 ? 0.3 : 0.22} />
          ))}
          <Sfx src={asmr.sparkle} at={SWEEP + 2} volume={0.2} />
          {exit ? <Sfx src={whoosh.air.src} at={LEN - 1 - Math.round(whoosh.air.peak * fps)} peak={Math.round(whoosh.air.peak * fps)} volume={0.36} /> : null}
        </>
      }
      back={<Mess exit={exit} />}
      front={<ImpactFlash />}
    >
      <Shot url={url} a={a} b={b} exit={exit} />
    </Stage>
  );
};
