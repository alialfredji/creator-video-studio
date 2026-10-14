import React from 'react';
import { AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { HEX_SIZE, MAP, hexPaint, hexPoints, layoutUniverse, rampThresholds, type Hex } from '../lib/TopicUniverse';
import { readFrames } from '../lib/read';
import { topicMap } from '../data/memory';
import { font, ms } from '../theme';
import { SAFE_CY, useTall } from '../lib/canvas';

/*
 * SCENE 6 — Every post teaches it which words move people. His real topic
 * map, drawn the way the product draws it: every keyword a hexagon, every
 * subtopic a honeycomb, shaded by how far the keyword's posts beat his usual
 * views. Phone-first: one thing at a time. The headline while the hexes fill
 * in, then a cursor visits two words with the product's tooltip, big; the
 * camera follows it so the hexes stay large. The comparison gets its own
 * frame next (S06b).
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const easeMove = Easing.bezier(0.45, 0, 0.2, 1);

const CLUSTERS = layoutUniverse([
  'emotional and relational safety',
  'inner peace and composure',
  'faith and spirituality',
  'effort and career opportunity',
  'attractiveness and modern allure',
  'attachment styles and codependency',
]);
const THRESHOLDS = rampThresholds(CLUSTERS);
const find = (label: string) => CLUSTERS.flatMap((c) => c.hexes).find((h) => h.label === label)!;

/**
 * The headline owns the opening, alone, for its full reading time (it is
 * legible from about frame 12); the map fills in behind it meanwhile. The
 * cursor starts once it has gone.
 */
const HEADLINE = 'Every post teaches it which words move people.';
const HEAD_OUT = 8 + readFrames(HEADLINE) + 5;
/** Each tooltip is proof, not the point (S06b states it), so it gets a steady look, not a full read. */
const TIP_HOLD = 32;
const ARRIVE_1 = HEAD_OUT + 8;
const ARRIVE_2 = ARRIVE_1 + TIP_HOLD + 10;
/** The cursor's stops: arrive → leave, in scene frames. */
const STOPS: Array<{ hex: Hex; arrive: number; leave: number }> = [
  { hex: find(topicMap.pair.moves), arrive: ARRIVE_1, leave: ARRIVE_1 + TIP_HOLD },
  { hex: find(topicMap.pair.flat), arrive: ARRIVE_2, leave: Infinity },
];
export const TOPIC_LEN = ARRIVE_2 + TIP_HOLD + 4;
const START = { x: STOPS[0].hex.x + 360, y: STOPS[0].hex.y + 260 };

/** Cursor position in world units: glides between stops on a slight arc. */
const cursorWorld = (f: number) => {
  let from = START;
  let leftAt = HEAD_OUT - 4;
  for (const s of STOPS) {
    if (f < s.arrive) {
      const t = easeMove(interpolate(f, [leftAt, s.arrive], [0, 1], clamp));
      const dx = s.hex.x - from.x;
      const dy = s.hex.y - from.y;
      const arc = Math.sin(t * Math.PI) * 36;
      const len = Math.hypot(dx, dy) || 1;
      return { x: from.x + dx * t - (dy / len) * arc, y: from.y + dy * t + (dx / len) * arc };
    }
    if (f < s.leave) return { x: s.hex.x, y: s.hex.y };
    from = { x: s.hex.x, y: s.hex.y };
    leftAt = s.leave;
  }
  return from;
};
const hovered = (f: number) => STOPS.find((s) => f >= s.arrive && f < s.leave) ?? null;

/**
 * Camera: world → screen. It follows the cursor most of the way (the map
 * slides under it, so the hexes can stay big) and pushes in over the scene.
 * The cursor sits a little below centre, leaving room for the tooltip above.
 */
const MID = { x: (STOPS[0].hex.x + STOPS[1].hex.x) / 2, y: (STOPS[0].hex.y + STOPS[1].hex.y) / 2 };
const SCREEN_FOCUS = { x: 960, y: 640 };
/** On a vertical reel the cursor sits in the middle of the safe area, with room above for the tooltip. */
const SCREEN_FOCUS_TALL = { x: 540, y: SAFE_CY + 140 };
/** How far the camera is pushed in: on a phone, further, so a hex is a thumb wide. */
const ZOOM = [1.35, 1.6] as const;
const ZOOM_TALL = [2.1, 2.45] as const;
const camera = (f: number, duration: number, screen = SCREEN_FOCUS, zoom: readonly [number, number] = ZOOM) => {
  const c = cursorWorld(Math.max(f, HEAD_OUT - 4));
  const focus = { x: c.x * 0.8 + MID.x * 0.2, y: c.y * 0.8 + MID.y * 0.2 };
  const k = interpolate(f, [0, duration], [...zoom]);
  return { k, x: screen.x - focus.x * k, y: screen.y - focus.y * k };
};

/** macOS-style arrow pointer. */
const Pointer: React.FC<{ x: number; y: number; press: number; size?: number }> = ({ x, y, press, size = 64 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ position: 'absolute', left: x - (size * 10) / 64, top: y - (size * 5) / 64, scale: String(1 - press * 0.12), transformOrigin: `${(size * 10) / 64}px ${(size * 5) / 64}px`, filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.3))' }}>
    <path d="M5.5 3.2v16.2l4.3-4.1 2.7 6.2 2.9-1.3-2.7-6.1h6.1z" fill="#000" stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" />
  </svg>
);

/** The product's hex tooltip (HexTooltip.jsx, covered keyword): label, then "N posts", "Nx views". Big for a phone. */
const Tooltip: React.FC<{ hex: Hex; x: number; y: number; p: number; big?: number }> = ({ hex, x, y, p, big = 1 }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      translate: '-50% -100%',
      scale: String((0.9 + p * 0.1) * big),
      transformOrigin: '50% 100%',
      opacity: p,
      padding: '28px 40px 30px',
      borderRadius: 26,
      background: MAP.tooltipBg,
      whiteSpace: 'nowrap',
      fontFamily: font.sans,
      boxShadow: '0 20px 50px rgba(0,0,0,0.28)',
    }}
  >
    <div style={{ fontSize: 64, fontWeight: 700, letterSpacing: '-0.03em', color: '#fff' }}>{hex.label}</div>
    <div style={{ display: 'flex', gap: 28, marginTop: 8, fontSize: 42, fontWeight: 500, color: MAP.tooltipMeta }}>
      <span>{hex.posts} posts</span>
      <span>{hex.value}x views</span>
    </div>
  </div>
);

export const S06TopicMap: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  const tall = useTall();
  const cam = camera(frame, durationInFrames, tall ? SCREEN_FOCUS_TALL : SCREEN_FOCUS, tall ? ZOOM_TALL : ZOOM);
  const toScreen = (wx: number, wy: number) => ({ x: wx * cam.k + cam.x, y: wy * cam.k + cam.y });
  const headIn = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const headOut = interpolate(frame, [HEAD_OUT - 5, HEAD_OUT], [1, 0], clamp);
  const hover = hovered(frame);
  const tipIn = hover ? spring({ frame: frame - hover.arrive, fps, config: { damping: 200, mass: 0.4 }, durationInFrames: 8 }) : 0;
  const cw = cursorWorld(frame);
  const cur = toScreen(cw.x, cw.y);
  const press = hover ? interpolate(frame - hover.arrive, [0, 2, 6], [0, 1, 0], clamp) : 0;
  const pointerIn = interpolate(frame, [HEAD_OUT - 6, HEAD_OUT], [0, 1], clamp);

  // Cull whole honeycombs outside the frame, as the product does.
  const visible = CLUSTERS.filter((c) => {
    const s = toScreen(c.cx, c.cy);
    const r = c.radius * cam.k;
    return s.x + r > -40 && s.x - r < width + 40 && s.y + r > -40 && s.y - r < height + 40;
  });
  const maxDist = 1300;

  return (
    <Scene
      blur={0}
      tone="#f2f2f5"
      vignette={false}
      sfx={
        <>
          {/* hexes filling in: a light rain of ticks */}
          {Array.from({ length: 12 }, (_, k) => (
            <Sfx key={`r${k}`} src={asmr.tick(k)} at={Math.round(4 + (k * (HEAD_OUT - 24)) / 12 + random(`rain-${k}`) * 2)} volume={0.2} />
          ))}
          {/* the cursor gliding, then landing on each word */}
          {[HEAD_OUT - 4, STOPS[0].leave].map((at, k) => (
            <Sfx key={`g${k}`} src={asmr.swishSoft} at={at} volume={0.3} />
          ))}
          {STOPS.map((s, k) => (
            <React.Fragment key={`h${k}`}>
              <Sfx src={asmr.tap(k)} at={s.arrive} volume={0.55} />
              <Sfx src={asmr.pop(2 + k)} at={s.arrive + 2} volume={0.4} />
            </React.Fragment>
          ))}
        </>
      }
    >
      <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
        {visible.map((c) => {
          const s = toScreen(c.cx, c.cy);
          return (
            <g key={c.label}>
              <circle cx={s.x} cy={s.y} r={c.radius * cam.k} fill="none" stroke={MAP.ring} strokeWidth={2} />
              {c.hexes.map((h) => {
                const p = toScreen(h.x, h.y);
                const paint = hexPaint(h.value, THRESHOLDS);
                // It learns outward from the first word while the headline is read: each hex fills in once analyzed.
                const dist = Math.hypot(h.x - STOPS[0].hex.x, h.y - STOPS[0].hex.y);
                const at = 2 + (Math.min(dist, maxDist) / maxDist) * (HEAD_OUT - 30) + random(`hx-${h.label}-${c.label}`) * 8;
                const learnt = interpolate(frame, [at, at + 8], [0, 1], clamp);
                const isHover = hover && hover.hex === h;
                const size = HEX_SIZE * cam.k * (isHover ? 1.18 : 1);
                return (
                  <g key={h.label}>
                    <polygon points={hexPoints(p.x, p.y, size)} fill={MAP.gapFill} stroke={MAP.inkFaint} strokeWidth={1} />
                    {paint.fill === MAP.primary && (
                      <polygon
                        points={hexPoints(p.x, p.y, size)}
                        fill={isHover ? MAP.primaryOnDark : MAP.primary}
                        fillOpacity={(isHover ? 1 : paint.opacity) * learnt}
                        stroke={paint.stroke === 'none' ? undefined : paint.stroke}
                      />
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>

      {/* The headline, alone, while the map fills in; then it clears for the cursor. */}
      {headOut > 0 && (
        <AbsoluteFill
          style={{
            opacity: headIn * headOut,
            background: `radial-gradient(ellipse ${tall ? '75% 28%' : '60% 48%'} at 50% ${tall ? (SAFE_CY / 1920) * 100 : 50}%, rgba(242,242,245,0.96) 0%, rgba(242,242,245,0.9) 55%, rgba(242,242,245,0) 100%)`,
            justifyContent: 'center',
            alignItems: 'center',
            fontFamily: font.sans,
          }}
        >
          <div style={{ fontSize: tall ? 92 : 104, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.02, color: ms.ink, textAlign: 'center', width: tall ? 900 : 1300, translate: `0px ${(1 - headIn) * 24 + (tall ? SAFE_CY - 960 : 0)}px` }}>
            {HEADLINE}
          </div>
        </AbsoluteFill>
      )}

      {hover && (() => {
        const h = toScreen(hover.hex.x, hover.hex.y);
        return <Tooltip hex={hover.hex} x={h.x} y={h.y - HEX_SIZE * cam.k * 1.18 - 20} p={tipIn} big={tall ? 1.25 : 1} />;
      })()}
      {pointerIn > 0 && (
        <div style={{ opacity: pointerIn }}>
          <Pointer x={cur.x} y={cur.y} press={press} size={tall ? 96 : 64} />
        </div>
      )}
    </Scene>
  );
};
