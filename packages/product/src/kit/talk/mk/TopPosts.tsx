import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { BrandGlyph, GlyphName } from '../../../lib/BrandGlyph';
import { Dot } from '../../../lib/Logo';
import { logoGradient, ms } from '../../../theme';
import { topPosts } from '../../../films/talk/media-kit/data';
import { BOX, Bloom, Flash, LightSweep, Stage, card, clamp, headlineSize, shake, springs } from './common';

/**
 * "Your best posts, with the proof." Scene 7 of the media-kit film: off the charts.
 *
 * Act 1: the camera pushes through two of his own posts in depth, 225× then 670× his typical
 * post (each about 3× the last), each multiple slamming in under its post.
 * Act 2, the payoff: the camera dives to one small dot on a floor, "Typical post". A tower
 * erupts beside it and the camera pulls back hard: his strongest post, 2013× typical, runs off
 * the top of the frame. The giant multiple stamps in the gradient, then the post itself lands
 * (text only: its image isn't usable in an ad).
 *
 * Truth: titles, views and multiples are verbatim from data.ts. The tower is to scale with the
 * dot (2013 dot-heights tall), which is why it never fits; no "typical" view count is drawn.
 */

type Post = { readonly title: string; readonly views: string; readonly multiple: string; readonly vendor: string; readonly thumb: string | null };

const times = (p: Post) => parseFloat(p.multiple.replace(/[^\d.]/g, '')) || 0;
const ranked: Post[] = [...topPosts].sort((a, b) => times(b) - times(a));
const strongest = ranked[0];
const imaged = ranked.filter((p) => p.thumb !== null && p !== strongest);
const byImage = (id: string, fallback: number): Post => topPosts.find((p) => p.thumb !== null && p.thumb.includes(id)) ?? imaged[Math.min(fallback, imaged.length - 1)];
/** 225× (daylight, outdoors) then 670× (a night selfie): different looks, each about 3× the last; then the strongest post. */
const [flyA, flyB] = [byImage('7630840222187621654', 1), byImage('7640662762200337686', 0)].sort((a, b) => times(a) - times(b));
const DEFAULT_POSTS: readonly [Post, Post, Post] = [flyA, flyB, strongest];

const TITLE = 'Your best posts,\nwith the proof.';
const TYPICAL = 'Typical post';
/** The smallest readable type in the scene. */
const TYPE = 56;
const W = BOX.width;

/** The timeline, in frames. */
const F = {
  titleIn: 0,
  titleOut: 55,
  aStamp: 7,
  push: [26, 37] as const,
  bStamp: 37,
  dive: [54, 63] as const,
  erupt: 67,
  pull: [69, 89] as const,
  pStamp: 80,
  pCard: 84,
};
export const LEN = 140;

const OUT = Easing.out(Easing.cubic);
const IN = Easing.in(Easing.cubic);
const IO = Easing.inOut(Easing.cubic);
const LIN = (t: number) => t;
const PULL = Easing.bezier(0.33, 0, 0.12, 1);

/** Keyframes with an easing per segment (the easing of the segment that ends on that key). */
type K = [number, number, ((t: number) => number)?];
const track = (f: number, ks: K[]) => {
  if (f <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    if (f <= ks[i][0]) return interpolate(f, [ks[i - 1][0], ks[i][0]], [ks[i - 1][1], ks[i][1]], { ...clamp, easing: ks[i][2] ?? IO });
  }
  return ks[ks.length - 1][1];
};

/* ------------------------------------------------------------- act 1: the push */

const PERSPECTIVE = 1800;
/** Post A at the lens, post B waiting deeper and to the right (it peeks out, out of focus). */
const PLANES = [
  { x: 0, y: 0, z: 0 },
  { x: 520, y: -40, z: -1500 },
] as const;
const CARD = { w: 450, h: 600, top: 250 };
const STAMP_TOP = 880;

const cam = (f: number) => ({
  x: track(f, [[F.push[0], 0], [F.push[1], -PLANES[1].x, IO], [F.dive[0], -PLANES[1].x], [F.dive[1], -1250, IN]]),
  y: track(f, [[F.push[0], 0], [F.push[1], -PLANES[1].y, IO]]),
  z: track(f, [[0, -320], [16, 0, OUT], [F.push[0], 50, LIN], [F.push[1], 1500, IO], [F.dive[0], 1555, LIN], [F.dive[1], 2600, IN]]),
  ry: track(f, [[0, 4], [16, 0, OUT]]) - 6 * Math.sin(Math.PI * interpolate(f, [F.push[0], F.push[1]], [0, 1], clamp)),
});

/** How a plane looks at its depth: dim and soft far away, gone as it passes the lens. */
const planeLook = (zEff: number) => {
  const far = interpolate(zEff, [-1500, -650], [0.55, 1], clamp);
  const gone = interpolate(zEff, [450, 1000], [1, 0], clamp);
  const blur = zEff < 0 ? Math.min(9, -zEff * 0.006) : interpolate(zEff, [300, 1000], [0, 16], clamp);
  return { opacity: far * gone, filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined };
};

const Multiple: React.FC<{ text: string; size: number }> = ({ text, size }) => (
  <span
    style={{
      display: 'inline-block',
      fontSize: size,
      fontWeight: 700,
      letterSpacing: '-0.05em',
      lineHeight: 1,
      paddingRight: size * 0.06,
      backgroundImage: logoGradient,
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      color: 'transparent',
      whiteSpace: 'nowrap',
    }}
  >
    {text}
  </span>
);

/** His post as the feed shows it: the image, the views on a scrim. Text only when the post has no usable image. */
const ImageCard: React.FC<{ post: Post; sweep: number; uid: string }> = ({ post, sweep, uid }) => (
  <div style={{ position: 'relative', width: CARD.w, height: CARD.h, borderRadius: 34, overflow: 'hidden', background: '#0e0e10', boxShadow: '0 44px 90px rgba(29,29,31,0.26), 0 10px 24px rgba(29,29,31,0.12)' }}>
    {post.thumb ? (
      <Img src={staticFile(post.thumb)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
    ) : (
      <div style={{ position: 'absolute', left: 34, right: 34, top: 40, fontSize: TYPE, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.14, color: ms.white }}>{post.title}</div>
    )}
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '34%', background: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.66) 100%)' }} />
    <div style={{ position: 'absolute', left: 26, right: 26, bottom: 24, display: 'flex', alignItems: 'center', gap: 14, color: ms.white }}>
      <BrandGlyph name={post.vendor as GlyphName} size={54} uid={uid} style={{ boxShadow: '0 0 0 2px rgba(255,255,255,0.7)' }} />
      <span style={{ fontSize: TYPE, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1, whiteSpace: 'nowrap' }}>{post.views} views</span>
    </div>
    <LightSweep p={sweep} color="255,255,255" opacity={0.3} />
  </div>
);

const Plane: React.FC<{ post: Post; at: { x: number; y: number; z: number }; zEff: number; stampAt: number; uid: string }> = ({ post, at, zEff, stampAt, uid }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const look = planeLook(zEff);
  if (look.opacity < 0.003) return null;
  const slam = spring({ frame: frame - stampAt, fps, config: springs.slam, durationInFrames: 14 });
  const shown = interpolate(frame, [stampAt, stampAt + 3], [0, 1], clamp);
  const sweep = interpolate(frame, [stampAt + 2, stampAt + 20], [0, 1], clamp);
  const jolt = shake(frame, stampAt + 2, 5, 7, `tp-${uid}`);
  return (
    <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `translate3d(${at.x}px, ${at.y}px, ${at.z}px)` }}>
      <div style={{ position: 'absolute', left: (W - CARD.w) / 2 + jolt.x, top: CARD.top + jolt.y, opacity: look.opacity, filter: look.filter }}>
        <ImageCard post={post} sweep={sweep} uid={uid} />
      </div>
      {shown > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: STAMP_TOP,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'baseline',
            gap: 18,
            opacity: look.opacity * shown,
            filter: look.filter,
            transform: `translateZ(${40 + (1 - slam) * 260}px) scale(${1 + (1 - slam) * 0.25})`,
          }}
        >
          <Multiple text={post.multiple} size={180} />
          <span style={{ fontSize: TYPE, fontWeight: 600, letterSpacing: '-0.02em', color: ms.ink2 }}>typical</span>
        </div>
      ) : null}
    </div>
  );
};

const Act1: React.FC<{ posts: readonly Post[] }> = ({ posts }) => {
  const frame = useCurrentFrame();
  if (frame > F.dive[1] + 1) return null;
  const c = cam(frame);
  return (
    <div style={{ position: 'absolute', inset: 0, perspective: PERSPECTIVE, perspectiveOrigin: '50% 50%' }}>
      <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `translate3d(${c.x}px, ${c.y}px, ${c.z}px) rotateY(${c.ry}deg)` }}>
        {[1, 0].map((i) => (
          <Plane key={i} post={posts[i]} at={PLANES[i]} zEff={PLANES[i].z + c.z} stampAt={i === 0 ? F.aStamp : F.bStamp} uid={`tp-${i}`} />
        ))}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------ act 2: the proof */

/** The floor world, in box px at camera scale 1: the typical post is one dot; the tower is 2013 dots tall. */
const DOT = { x: 640, y: 1029, r: 11 };
const FLOOR = DOT.y + DOT.r;
const TOWER = { x0: 700, x1: 930 };
/** The payoff's multiple and post card, in box px (screen space, they don't scale with the camera). */
const NUM = { top: 150, size: 230 };
const PCARD = { top: 515, w: 620 };
/** Where the dot sits in the close-up the dive lands on: at scale 3 the tower erupts right beside it. */
const CLOSE = { x: 400, y: 650, s: 3 };

const payoffCam = (f: number) => {
  const ls = track(f, [[F.dive[0] + 2, Math.log(4.2)], [F.dive[1], Math.log(CLOSE.s), OUT], [F.pull[0], Math.log(CLOSE.s * 0.975), LIN], [F.pull[1], 0, PULL], [LEN, Math.log(0.965), LIN]]);
  const p = track(f, [[F.pull[0], 0], [F.pull[1], 1, PULL]]);
  // the world arrives from the right: the camera is still trucking right as the dive lands
  const arrive = track(f, [[F.dive[0] + 2, 320], [F.dive[1], 0, OUT]]);
  return { s: Math.exp(ls), x: CLOSE.x + (DOT.x - CLOSE.x) * p + arrive, y: CLOSE.y + (DOT.y - CLOSE.y) * p };
};

const PayoffWorld: React.FC<{ typical: string }> = ({ typical }) => {
  const frame = useCurrentFrame();
  const appear = interpolate(frame, [F.dive[0] + 3, F.dive[1] - 2], [0, 1], clamp);
  if (appear <= 0) return null;
  const c = payoffCam(frame);
  const focus = interpolate(frame, [F.dive[0] + 3, F.dive[1]], [12, 0], clamp);
  const rise = interpolate(frame, [F.erupt, F.erupt + 7], [0, 1], { ...clamp, easing: Easing.bezier(0.12, 0.75, 0.2, 1) });
  const a = shake(frame, F.erupt, 10, 12, 'tp-erupt');
  const b = shake(frame, F.pStamp, 6, 9, 'tp-stamp');
  const X = (wx: number) => c.x + c.s * (wx - DOT.x) + a.x + b.x;
  const Y = (wy: number) => c.y + c.s * (wy - DOT.y) + a.y + b.y;
  const floor = Y(FLOOR);
  const x0 = X(TOWER.x0);
  const x1 = X(TOWER.x1);
  // To scale it would be 2013 dot-heights; it leaves the top of the canvas either way.
  const top = Math.max(floor - DOT.r * 2 * 2013 * c.s, floor - rise * (floor + BOX.top + 160));
  const r = DOT.r * c.s;
  const gleam = interpolate(frame, [94, 120], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const tall = floor - top;
  const rim = interpolate(frame, [F.pStamp - 1, F.pStamp + 8], [0, 1], clamp);
  const rimY = NUM.top + NUM.size * 0.55 - top;
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: appear, filter: focus > 0.05 ? `blur(${focus.toFixed(2)}px)` : undefined }}>
      <div style={{ position: 'absolute', left: -BOX.left, width: 1080, top: floor - 1, height: 2, background: 'linear-gradient(90deg, rgba(29,29,31,0) 0%, rgba(29,29,31,0.16) 14%, rgba(29,29,31,0.16) 86%, rgba(29,29,31,0) 100%)' }} />
      {rise > 0 ? (
        <>
          <div style={{ position: 'absolute', left: x0 - (x1 - x0) * 0.3, width: (x1 - x0) * 1.6, top: floor - 16 * Math.min(2, c.s), height: 32 * Math.min(2, c.s), background: 'radial-gradient(closest-side, rgba(29,29,31,0.3), rgba(29,29,31,0))', opacity: rise }} />
          <div style={{ position: 'absolute', left: x0, width: x1 - x0, top, height: tall, overflow: 'hidden', borderRadius: `${12 * c.s}px ${12 * c.s}px 0 0`, background: 'linear-gradient(90deg, #3a3a3d 0%, #1d1d1f 42%, #121214 100%)' }}>
            {rim > 0 ? (
              <div style={{ position: 'absolute', inset: 0, opacity: rim * 0.9, background: `radial-gradient(${Math.round((x1 - x0) * 0.55)}px 460px at 0px ${rimY.toFixed(1)}px, rgba(86,204,242,0.30) 0%, rgba(61,155,249,0.12) 45%, rgba(37,110,255,0) 100%)` }} />
            ) : null}
            {gleam > 0 && gleam < 1 ? (
              <div style={{ position: 'absolute', left: 0, right: 0, height: 360, top: tall - gleam * (tall + 360), background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.16) 50%, rgba(255,255,255,0) 100%)' }} />
            ) : null}
          </div>
        </>
      ) : null}
      <div style={{ position: 'absolute', left: X(DOT.x) - r, top: Y(DOT.y) - r, width: r * 2, height: r * 2, borderRadius: '50%', background: ms.grey }} />
      {/* the label annotates the dot from above-left, like a chart callout, ending clear of the tower */}
      <div style={{ position: 'absolute', left: X(DOT.x) - 1, top: Y(DOT.y) - r - 28, width: 2, height: 22, borderRadius: 1, background: ms.grey }} />
      <div style={{ position: 'absolute', right: W - (X(DOT.x) + 14), top: Y(DOT.y) - r - 34 - TYPE * 1.2, textAlign: 'right', fontSize: TYPE, fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1.2, color: ms.ink2, whiteSpace: 'nowrap' }}>
        {typical}
      </div>
    </div>
  );
};

const TextCard: React.FC<{ post: Post; sweep: number; uid: string }> = ({ post, sweep, uid }) => (
  <div style={{ ...card, position: 'relative', overflow: 'hidden', borderRadius: 32, padding: '34px 38px 38px', boxSizing: 'border-box' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <BrandGlyph name={post.vendor as GlyphName} size={56} uid={uid} />
      <span style={{ fontSize: TYPE, fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1, whiteSpace: 'nowrap' }}>{post.views} views</span>
    </div>
    <div style={{ marginTop: 22, fontSize: TYPE, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.14, color: ms.ink }}>{post.title}</div>
    <LightSweep p={sweep} />
  </div>
);

const PayoffText: React.FC<{ post: Post }> = ({ post }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < F.pStamp) return null;
  const slam = spring({ frame: frame - F.pStamp, fps, config: springs.slam, durationInFrames: 16 });
  const shown = interpolate(frame, [F.pStamp, F.pStamp + 3], [0, 1], clamp);
  const sub = spring({ frame: frame - F.pStamp - 4, fps, config: springs.settle, durationInFrames: 9 });
  const cardIn = spring({ frame: frame - F.pCard, fps, config: springs.settle, durationInFrames: 9 });
  const drift = interpolate(frame, [F.pCard, LEN], [0, -8], clamp);
  const sweep = interpolate(frame, [F.pCard + 8, F.pCard + 26], [0, 1], clamp);
  return (
    <>
      <div style={{ position: 'absolute', left: 0, top: NUM.top + drift, opacity: shown, transformOrigin: '12% 60%', scale: String(1 + (1 - slam) * 0.4) }}>
        <Multiple text={post.multiple} size={NUM.size} />
      </div>
      <div style={{ position: 'absolute', left: 8, top: NUM.top + NUM.size + 6 + drift, opacity: sub, translate: `0 ${(1 - sub) * 20}px`, fontSize: TYPE, fontWeight: 600, letterSpacing: '-0.02em', color: ms.ink2 }}>typical</div>
      <div style={{ position: 'absolute', left: 0, top: PCARD.top + drift, width: PCARD.w, opacity: cardIn, translate: `0 ${(1 - cardIn) * 44}px` }}>
        <TextCard post={post} sweep={sweep} uid="tp-pay" />
      </div>
    </>
  );
};

/* -------------------------------------------------------------------- title */

/** The line, rising in line by line (8-frame springs) and rising out before the payoff so the proof stands alone. */
const Title: React.FC<{ text: string; size: number; at: number; out: number }> = ({ text, size: wanted, at, out }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = text.split('\n');
  const size = headlineSize(text, wanted);
  const lh = size * 1.18;
  if (frame > out + lines.length * 2 + 8) return null;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0 }}>
      {lines.map((line, i) => {
        const pin = spring({ frame: frame - at - i * 3, fps, config: { damping: 200, mass: 0.5, stiffness: 170 }, durationInFrames: 9 });
        const pout = interpolate(frame, [out + i * 2, out + i * 2 + 7], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
        const stop = i === lines.length - 1 && line.endsWith('.');
        return (
          <div key={i} style={{ height: lh, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', translate: `0 ${(1 - pin) * lh - pout * lh}px`, fontSize: size, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.18, whiteSpace: 'pre', color: ms.ink }}>
              {stop ? line.slice(0, -1) : line}
              {stop ? <Dot size={size * 0.2} style={{ marginLeft: size * 0.06 }} /> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* -------------------------------------------------------------- light, sound */

const Back: React.FC = () => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [F.pStamp - 1, F.pStamp + 6], [0, 1], clamp) * (0.9 + 0.1 * Math.sin((frame - F.pStamp) / 9));
  return o > 0 ? <Bloom x={BOX.left + 300} y={BOX.top + NUM.top + NUM.size * 0.55} r={620} o={o} /> : null;
};

const Front: React.FC = () => {
  const frame = useCurrentFrame();
  return <Flash o={interpolate(frame, [F.pStamp, F.pStamp + 1, F.pStamp + 5], [0, 0.3, 0], clamp)} />;
};

const Sounds: React.FC = () => (
  <>
    <Sfx src={asmr.swishSoft} at={0} volume={0.22} />
    {/* 2.2 s riser under the escalation, ending on the eruption */}
    <Sfx src={asmr.rise} at={F.erupt - 66} volume={0.34} />
    <Sfx src={asmr.pop(2)} at={F.aStamp} volume={0.36} />
    <Sfx src={asmr.swish} at={F.push[0]} volume={0.22} />
    <Sfx src={asmr.pop(3)} at={F.bStamp} volume={0.4} />
    <Sfx src={asmr.swishSoft} at={F.dive[0] + 2} volume={0.22} />
    <Sfx src={asmr.tick(2)} at={F.dive[1] - 1} volume={0.3} />
    <Sfx src={asmr.thump} at={F.erupt} volume={0.5} />
    <Sfx src={asmr.pop(5)} at={F.pStamp} volume={0.42} />
    <Sfx src={asmr.chimeLow} at={F.pStamp + 1} volume={0.28} />
    <Sfx src={asmr.tap(1)} at={F.pCard + 3} volume={0.26} />
  </>
);

/** Camera motion blur only on the three big moves: the push, the dive, the eruption and pull-back. */
const BLUR: Array<[number, number]> = [
  [F.push[0] + 1, F.push[1]],
  [F.dive[0] + 2, F.dive[1] + 1],
  [F.erupt, F.pull[1] - 4],
];

export const TopPosts: React.FC<{ title?: string; posts?: readonly [Post, Post, Post]; typical?: string }> = ({ title = TITLE, posts = DEFAULT_POSTS, typical = TYPICAL }) => {
  const frame = useCurrentFrame();
  const moving = BLUR.some(([a, b]) => frame >= a && frame <= b);
  return (
    <Stage drift={false} blur={moving ? 6 : 0} sfx={<Sounds />} back={<Back />} front={<Front />}>
      <Act1 posts={posts} />
      <PayoffWorld typical={typical} />
      <PayoffText post={posts[2]} />
      <Title text={title} size={88} at={F.titleIn} out={F.titleOut} />
    </Stage>
  );
};
