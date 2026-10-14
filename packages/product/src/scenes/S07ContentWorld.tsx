import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { BrandGlyph } from '../lib/BrandGlyph';
import { compact } from '../lib/format';
import { contentWorld, type WorldPost } from '../data/memory';
import { font, ms } from '../theme';
import { SAFE, SAFE_CY, useTall } from '../lib/canvas';

/*
 * SCENE 7 — Content World: every post linked to the others. Three of his real
 * groups (Content World's smart lens), every post in them, drawn in the
 * product's canvas language — dotted ground, soft group envelopes, thin grey
 * links that turn blue on focus. One Instagram post lights its links,
 * including its Threads twin. Phone-first: just the world and one big line;
 * the question (S07b) and the answer (S07c) get their own frames.
 */

export const WORLD_LEN = 66;

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const CARD = { w: 80, h: 128, gap: 12 };
const PAD = { x: 24, top: 56, bottom: 24 };
const GROUP_LAYOUT = [
  { x: 150, y: 400, cols: 4 },
  { x: 614, y: 250, cols: 6 },
  { x: 1262, y: 330, cols: 5 },
];

type Placed = { g: number; i: number; post: WorldPost; x: number; y: number };
const GROUPS = contentWorld.groups.map((group, g) => {
  const { x, y, cols } = GROUP_LAYOUT[g];
  const rows = Math.ceil(group.posts.length / cols);
  const w = cols * CARD.w + (cols - 1) * CARD.gap + PAD.x * 2;
  const h = rows * CARD.h + (rows - 1) * CARD.gap + PAD.top + PAD.bottom;
  const cards: Placed[] = group.posts.map((post, i) => ({
    g,
    i,
    post,
    x: x + PAD.x + (i % cols) * (CARD.w + CARD.gap) + CARD.w / 2,
    y: y + PAD.top + Math.floor(i / cols) * (CARD.h + CARD.gap) + CARD.h / 2,
  }));
  return { label: group.label, x, y, w, h, cards, hasTikTok: group.posts.some((p) => p.vendor === 'tiktok') };
});
const ALL = GROUPS.flatMap((g) => g.cards);

/** Links: each post to two others in its family, plus a few across related families. */
type Edge = { a: Placed; b: Placed };
const EDGES: Edge[] = [];
GROUPS.forEach((group, g) => {
  group.cards.forEach((card, i) => {
    for (let k = 0; k < 2; k++) {
      const j = Math.floor(random(`e-${g}-${i}-${k}`) * group.cards.length);
      if (j !== i) EDGES.push({ a: card, b: group.cards[j] });
    }
  });
});
contentWorld.related.forEach(([ga, gb], r) => {
  for (let k = 0; k < 4; k++) {
    const a = GROUPS[ga].cards[Math.floor(random(`x-${r}-${k}-a`) * GROUPS[ga].cards.length)];
    const b = GROUPS[gb].cards[Math.floor(random(`x-${r}-${k}-b`) * GROUPS[gb].cards.length)];
    EDGES.push({ a, b });
  }
});

/** The post that shows its links: Instagram "deep sleep", with its Threads twin beside it. */
const FOCUS = GROUPS[0].cards.find((c) => c.post.vendor === 'instagram' && c.post.hook.includes('deep sleep'))!;
const FOCUS_LINKS = [
  ...GROUPS[0].cards.filter((c) => c !== FOCUS && /deep sleep|butterflies/i.test(c.post.hook)),
  GROUPS[1].cards[7],
];

const LAND = 24;
const FOCUS_AT = 30;

/** The reel's camera: where it looks (world px) as the posts land, then once the focus lights. */
const TALL_LOOK_FROM = { x: GROUPS[1].x + GROUPS[1].w / 2, y: GROUPS[1].y + GROUPS[1].h / 2 };
const TALL_LOOK_TO = {
  x: (FOCUS.x + Math.max(...FOCUS_LINKS.map((c) => c.x))) / 2,
  y: (FOCUS.y + FOCUS_LINKS[FOCUS_LINKS.length - 1].y) / 2,
};

const Card: React.FC<{ c: Placed; fly: number; state: 'normal' | 'focus' | 'dim' }> = ({ c, fly, state }) => {
  const sx = interpolate(random(`fx-${c.g}-${c.i}`), [0, 1], [-200, 2120]);
  const sy = interpolate(random(`fy-${c.g}-${c.i}`), [0, 1], [-200, 1280]);
  const x = sx + (c.x - sx) * fly;
  const y = sy + (c.y - sy) * fly;
  const { post } = c;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - CARD.w / 2,
        top: y - CARD.h / 2,
        width: CARD.w,
        height: CARD.h,
        borderRadius: 8,
        overflow: 'hidden',
        background: '#fff',
        border: `${state === 'focus' ? 2.5 : 1}px solid ${state === 'focus' ? ms.logo.c : '#C5CAD3'}`,
        boxShadow: state === 'focus' ? `0 10px 26px rgba(39,114,255,0.35)` : '0 3px 8px rgba(29,29,31,0.06)',
        opacity: Math.min(1, fly * 1.4) * (state === 'dim' ? 0.5 : 1),
        scale: state === 'focus' ? '1.12' : '1',
        zIndex: state === 'focus' ? 2 : 1,
      }}
    >
      {post.media ? (
        <Img src={staticFile(post.media)} style={{ width: '100%', height: 92, objectFit: 'cover', display: 'block' }} />
      ) : (
        // No thumbnail: the hook is the cover, as the product does.
        <div
          style={{
            height: 92,
            padding: '8px 7px',
            background: post.format === 'video' ? '#16181d' : '#fafafa',
            color: post.format === 'video' ? '#fff' : '#1d1d1f',
            fontFamily: "-apple-system, 'SF Pro Text', Arial, sans-serif",
            fontSize: 9.5,
            fontWeight: 600,
            lineHeight: 1.25,
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          {post.hook}
          {post.format === 'video' && (
            <svg width={18} height={18} viewBox="0 0 24 24" style={{ position: 'absolute', right: 6, bottom: 6 }}>
              <circle cx={12} cy={12} r={11} fill="rgba(255,255,255,0.9)" />
              <path d="M9.5 7.5v9l7-4.5z" fill="#16181d" />
            </svg>
          )}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 7px', fontFamily: font.sans, fontSize: 10.5, fontWeight: 600, color: ms.ink2 }}>
        <BrandGlyph name={post.vendor} size={16} uid={`cw-${c.g}-${c.i}`} />
        {compact(post.views)}
      </div>
    </div>
  );
};

export const S07ContentWorld: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const head = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const edgesIn = interpolate(frame, [LAND - 12, LAND + 6], [0, 1], clamp);
  const focus = interpolate(frame, [FOCUS_AT, FOCUS_AT + 8], [0, 1], clamp);
  const tall = useTall();
  const { width, height } = useVideoConfig();
  const zoom = interpolate(frame, [0, durationInFrames], [1.03, 1.1]);
  // On a vertical reel the camera is pushed in, so the posts are big on a
  // phone, and it moves: from the middle family while the posts land, across
  // to the focused post and its links as they light up.
  const tallK = interpolate(frame, [0, durationInFrames], [1.45, 1.62]);
  const panT = interpolate(frame, [6, FOCUS_AT + 6], [0, 1], { ...clamp, easing: Easing.bezier(0.45, 0, 0.25, 1) });
  const look = { x: interpolate(panT, [0, 1], [TALL_LOOK_FROM.x, TALL_LOOK_TO.x]), y: interpolate(panT, [0, 1], [TALL_LOOK_FROM.y, TALL_LOOK_TO.y]) };
  const worldStyle: React.CSSProperties = tall
    ? { transformOrigin: '0 0', transform: `translate(${540 - look.x * tallK}px, ${SAFE_CY + 110 - look.y * tallK}px) scale(${tallK})` }
    : { scale: String(zoom), translate: '0px 60px' };

  const stateOf = (c: Placed): 'normal' | 'focus' | 'dim' =>
    focus > 0.5 ? (c === FOCUS ? 'focus' : FOCUS_LINKS.includes(c) ? 'normal' : 'dim') : 'normal';

  return (
    <Scene
      blur={0}
      tone="#f6f7f9"
      vignette={false}
      sfx={
        <>
          <Sfx src={asmr.swishLong} at={0} volume={0.45} />
          {/* cards settling into their families */}
          {ALL.filter((_, k) => k % 3 === 0).map((c, k) => (
            <Sfx key={`l${k}`} src={asmr.tap(k)} at={Math.round(8 + c.g * 3 + c.i * 0.4)} volume={0.3} />
          ))}
          <Sfx src={asmr.swishSoft} at={LAND - 10} volume={0.35} />
          <Sfx src={asmr.tick(1)} at={FOCUS_AT} volume={0.55} />
          <Sfx src={asmr.pop(3)} at={FOCUS_AT + 2} volume={0.45} />
        </>
      }
    >
      {/* Content World's dotted ground */}
      <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <pattern id="cw-dots" width={28} height={28} patternUnits="userSpaceOnUse">
            <rect width={1.6} height={1.6} fill="#DADCE2" />
          </pattern>
        </defs>
        <rect width={width} height={height} fill="url(#cw-dots)" />
      </svg>

      <AbsoluteFill style={worldStyle}>
        {/* Group envelopes */}
        {GROUPS.map((g, gi) => {
          const inP = interpolate(frame, [3 + gi * 3, 15 + gi * 3], [0, 1], clamp);
          return (
            <div
              key={g.label}
              style={{
                position: 'absolute',
                left: g.x,
                top: g.y,
                width: g.w,
                height: g.h,
                borderRadius: 22,
                background: 'rgba(255,255,255,0.5)',
                border: '1px solid rgba(125,145,176,0.28)',
                opacity: inP,
              }}
            />
          );
        })}

        {/* Links */}
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {EDGES.map((e, k) => {
            const isFocus = focus > 0 && ((e.a === FOCUS && FOCUS_LINKS.includes(e.b)) || (e.b === FOCUS && FOCUS_LINKS.includes(e.a)));
            return (
              <line
                key={k}
                x1={e.a.x}
                y1={e.a.y}
                x2={e.b.x}
                y2={e.b.y}
                stroke="#9CAAC0"
                strokeWidth={1.4}
                opacity={edgesIn * 0.45 * (1 - focus * 0.6) * (isFocus ? 0 : 1)}
              />
            );
          })}
          {FOCUS_LINKS.map((b, k) => (
            <line key={`f${k}`} x1={FOCUS.x} y1={FOCUS.y} x2={b.x} y2={b.y} stroke="#2772FF" strokeWidth={4} opacity={0.9 * focus} strokeLinecap="round" />
          ))}
        </svg>

        {ALL.map((c) => {
          const fly = spring({ frame: frame - 1 - c.g * 3 - c.i * 0.4, fps, config: { damping: 200, mass: 0.7 }, durationInFrames: 8 });
          return <Card key={`${c.g}-${c.i}`} c={c} fly={fly} state={stateOf(c)} />;
        })}
      </AbsoluteFill>

      {/* One big line */}
      <div style={{ position: 'absolute', left: tall ? SAFE.left : 0, right: tall ? 1080 - SAFE.right : 0, top: tall ? SAFE.top + 10 : 64, textAlign: 'center', fontFamily: font.sans, opacity: head, translate: `0px ${(1 - head) * 20}px` }}>
        <div style={{ fontSize: tall ? 84 : 88, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.05, color: ms.ink }}>Every post, linked to the others.</div>
      </div>
    </Scene>
  );
};
