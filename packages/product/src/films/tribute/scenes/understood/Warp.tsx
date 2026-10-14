import React from 'react';
import { AbsoluteFill, Img, random, staticFile, useCurrentFrame } from 'remotion';
import { contentWorld } from '../../../../data/memory';
import { font } from '../../../../theme';
import { basis, project, v3, type Cam, type P2, H, W, NEAR } from './cam3d';

/**
 * Hyper-speed through his Content World (S07ContentWorld's three real groups, their posts and links): the
 * groups are three clouds of his posts round the path, inside a field of light, flown through faster on
 * every kick until the posts are streaks. Then the field collapses onto the path while the camera slides
 * off it and turns: the path becomes a horizontal line from a vanishing point at the left to the right
 * edge, so everything left streams along it to the right, one beam (ForYou opens with it reaching
 * ChatGPT and Claude).
 *
 * Media: his own posts only (images with no person in them: no LinkedIn photo, no TikTok covers), and
 * Content World's hooks as text cards, as the product covers a post that has no thumbnail. No figures.
 */

/** His images that carry no person (public/posts). */
const IMAGES = [
  'ig-butterflies', 'ig-deepsleep', 'ig-nervous', 'ig-grocery', 'ig-attachment',
  'ig-pattern', 'ig-hardtofool', 'ig-cold', 'ig-jealous', 'ig-facecard', 'threads-database',
  'ig-divinely', 'ig-fightback', 'ig-pray', 'ig-save', 'ig-secure', 'ig-empathy', 'ig-privacy',
  'ig-rude', 'ig-effort', 'threads-effort', 'threads-sharp',
].map((k) => `posts/${k}.jpg`);

type Card = { x: number; y: number; z: number; group: number; src?: string; hook?: string; dark: boolean; w: number; h: number };
type Mote = { x: number; y: number; z: number; b: number };

/** Path distance each group's cloud occupies (the camera starts at 0 and runs north). */
const GROUP_SPAN: Array<[number, number]> = [
  [350, 3000],
  [3600, 8200],
  [9000, 17000],
];
/** Tunnel cross-section: wider than tall, like the frame. */
const SQUASH = 0.62;
const CARDS: Card[] = [];
contentWorld.groups.forEach((g, gi) => {
  const [y0, y1] = GROUP_SPAN[gi];
  const n = [40, 52, 60][gi];
  for (let i = 0; i < n; i++) {
    const r = (k: string) => random(`warp-${gi}-${i}-${k}`);
    const post = g.posts[i % g.posts.length];
    const useImage = post.media ? true : r('img') < 0.6;
    const rho = 260 + Math.sqrt(r('rho')) * 900;
    const a = r('a') * Math.PI * 2;
    const big = 0.85 + r('s') * 0.4;
    CARDS.push({
      x: Math.cos(a) * rho,
      y: y0 + (y1 - y0) * r('y'),
      z: Math.sin(a) * rho * SQUASH,
      group: gi,
      src: useImage ? (post.media ?? IMAGES[Math.floor(r('which') * IMAGES.length)]) : undefined,
      hook: useImage ? undefined : post.hook,
      dark: post.format === 'video',
      w: 200 * big,
      h: 266 * big,
    });
  }
});
/** The field of light the posts travel in. */
const MOTES: Mote[] = Array.from({ length: 1700 }, (_, i) => {
  const r = (k: string) => random(`mote-${i}-${k}`);
  const rho = 120 + Math.pow(r('rho'), 0.8) * 1700;
  const a = r('a') * Math.PI * 2;
  // Denser further down the path, where the camera covers ground fastest.
  return { x: Math.cos(a) * rho, y: Math.pow(r('y'), 0.75) * 62000, z: Math.sin(a) * rho * SQUASH, b: 0.35 + 0.65 * r('b') };
});
/** Content World's links: each post to its nearest two in its group. */
const LINKS: Array<[number, number]> = [];
CARDS.forEach((c, i) => {
  CARDS.map((d, j) => ({ j, d: j === i || d.group !== c.group ? Infinity : Math.hypot(d.x - c.x, d.y - c.y, d.z - c.z) }))
    .sort((p, q) => p.d - q.d)
    .slice(0, 2)
    .forEach((n) => (n.j > i ? LINKS.push([i, n.j]) : null));
});

export type WarpPlan = {
  /** Camera distance along the path at a (fractional, shot-local) frame. */
  at: (t: number) => number;
  /** World units per frame at t. */
  speed: (t: number) => number;
  /** 1 = the clouds at full size, 0 = collapsed onto the path. */
  spread: (t: number) => number;
  /** 0 → 1: the camera slides off the path and turns, so the path runs across the frame to the right. */
  turn: (t: number) => number;
  /** 0 → 1: the beam's strength. */
  beam: (t: number) => number;
  /** 0 → 1: posts give way to pure streaks of light. */
  light: (t: number) => number;
  lens: number;
};

/** The turned view: looking 38° east of the path from just west of it, the path's far end sits left of centre. */
const TURN_YAW = (38 * Math.PI) / 180;
const TURN_OFFSET = 70;
const DEEP = 12000;

export const Warp: React.FC<{ plan: WarpPlan }> = ({ plan }) => {
  const t = useCurrentFrame();
  const y = plan.at(t);
  const k = plan.spread(t);
  const turn = plan.turn(t);
  const light = plan.light(t);
  const cam: Cam = { x: -TURN_OFFSET * turn, y, z: 0, yaw: TURN_YAW * turn, pitch: 0, roll: 0, lens: plan.lens };
  const b = basis(cam);
  // The shutter: where everything was 1.4 frames ago, so a streak runs from there to here.
  const bb = basis({ ...cam, y: y - Math.max(1, plan.speed(t) * 1.4) });
  const at = (p: { x: number; y: number; z: number }, base = b) => project(base, v3(p.x * k, p.y, p.z * k));
  const depthFade = (z: number) => Math.min(1, Math.max(0, (DEEP - z) / 5000));
  const inFrame = (p: P2, q: P2, m: number) => !((p.x < -m && q.x < -m) || (p.x > W + m && q.x > W + m) || (p.y < -m && q.y < -m) || (p.y > H + m && q.y > H + m));

  const glow: React.ReactNode[] = [];
  const core: React.ReactNode[] = [];
  const streak = (key: string, p: P2, q: P2, w: number, bright: number) => {
    const o = depthFade(p.z) * bright;
    if (o < 0.02) return;
    glow.push(<line key={key} x1={q.x} y1={q.y} x2={p.x} y2={p.y} stroke={`rgba(61,155,249,${(0.7 * o).toFixed(3)})`} strokeWidth={Math.min(16, w * 3 + 3)} strokeLinecap="round" />);
    core.push(<line key={key} x1={q.x} y1={q.y} x2={p.x} y2={p.y} stroke={`rgba(214,240,255,${o.toFixed(3)})`} strokeWidth={Math.min(5, w)} strokeLinecap="round" />);
  };

  MOTES.forEach((m, i) => {
    const p = at(m);
    if (p.z < NEAR + 5 || p.z > DEEP) return;
    const q0 = at(m, bb);
    const q = q0.z > NEAR ? q0 : p;
    if (!inFrame(p, q, 20)) return;
    streak(`m${i}`, p, q, Math.max(1, 3.2 * p.s), m.b * (0.45 + 0.55 * light));
  });

  type Drawn = { c: Card; p: P2; i: number };
  const cards: Drawn[] = [];
  CARDS.forEach((c, i) => {
    const p = at(c);
    if (p.z < NEAR + 5 || p.z > DEEP) return;
    const q0 = at(c, bb);
    const q = q0.z > NEAR ? q0 : p;
    if (!inFrame(p, q, c.w * p.s)) return;
    streak(`c${i}`, p, q, Math.max(1.5, 5 * p.s), 0.3 + 0.7 * light);
    cards.push({ c, p, i });
  });
  cards.sort((a1, a2) => a2.p.z - a1.p.z);

  // The beam: the path itself, lit from the vanishing point to the right edge.
  const beamK = plan.beam(t);
  const beamPts: string[] = [];
  for (let s = 0; s <= 48; s++) {
    // From alongside the lens (off the right edge) to the vanishing point.
    const d = -8 + Math.pow(s / 48, 2.4) * 60000;
    const p = project(b, v3(0, y + d, 0));
    if (p.z > NEAR) beamPts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }

  return (
    <AbsoluteFill>
      {/* the depth's own glow, where the path vanishes */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 34% 30% at ${((project(b, v3(0, y + 60000, 0)).x / W) * 100).toFixed(2)}% 50%, rgba(61,155,249,${(0.16 + 0.22 * light).toFixed(3)}) 0%, rgba(37,110,255,0.06) 50%, rgba(37,110,255,0) 100%)`,
        }}
      />
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {LINKS.map(([i, j], n) => {
          const pa = at(CARDS[i]);
          const pc = at(CARDS[j]);
          if (pa.z < NEAR + 10 || pc.z < NEAR + 10 || pa.z > DEEP || pc.z > DEEP) return null;
          const o = 0.3 * Math.min(depthFade(pa.z), depthFade(pc.z)) * (1 - light);
          if (o < 0.02) return null;
          return <line key={n} x1={pa.x} y1={pa.y} x2={pc.x} y2={pc.y} stroke={`rgba(120,175,255,${o.toFixed(3)})`} strokeWidth={1.5} />;
        })}
      </svg>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, filter: 'blur(5px)' }}>
        {glow}
      </svg>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {core}
      </svg>
      {/* his posts, until they are only light; they dissolve before they reach the lens */}
      {cards.map(({ c, p, i }) => {
        const w = c.w * p.s;
        const h = c.h * p.s;
        // Posts live in the near field only (beyond it the depth is light, not a pile of thumbnails).
        const nearField = Math.min(1, Math.max(0, (5200 - p.z) / 2200));
        const o = nearField * (1 - light) * Math.min(1, Math.max(0, (p.z - 160) / 260));
        if (w < 4 || o < 0.02) return null;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: p.x - w / 2,
              top: p.y - h / 2,
              width: w,
              height: h,
              borderRadius: Math.max(2, 10 * p.s),
              overflow: 'hidden',
              opacity: o,
              background: c.dark ? '#16181d' : '#ffffff',
              boxShadow: `0 0 ${Math.max(4, 26 * p.s).toFixed(1)}px rgba(61,155,249,0.6)`,
            }}
          >
            {c.src ? (
              <Img src={staticFile(c.src)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            ) : (
              <div style={{ padding: `${14 * p.s}px ${12 * p.s}px`, fontFamily: font.sans, fontSize: 21 * p.s, fontWeight: 700, lineHeight: 1.18, letterSpacing: '-0.02em', color: c.dark ? '#fff' : '#1d1d1f' }}>
                {c.hook}
              </div>
            )}
          </div>
        );
      })}
      {beamK > 0.01 && beamPts.length > 1 ? (
        // An anamorphic flare along the beam: a long, thin horizontal light across the frame.
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse 80% 14% at 60% 50%, rgba(86,204,242,${(0.5 * beamK).toFixed(3)}) 0%, rgba(61,155,249,${(0.2 * beamK).toFixed(3)}) 45%, rgba(37,110,255,0) 100%), radial-gradient(ellipse 70% 45% at 70% 50%, rgba(37,110,255,${(0.16 * beamK).toFixed(3)}) 0%, rgba(37,110,255,0) 100%)`,
          }}
        />
      ) : null}
      {beamK > 0.01 && beamPts.length > 1 ? (
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
          <polyline points={beamPts.join(' ')} fill="none" stroke={`rgba(37,110,255,${(0.6 * beamK).toFixed(3)})`} strokeWidth={220 * beamK} strokeLinecap="round" style={{ filter: 'blur(48px)' }} />
          <polyline points={beamPts.join(' ')} fill="none" stroke={`rgba(86,204,242,${(0.9 * beamK).toFixed(3)})`} strokeWidth={48 * beamK + 2} strokeLinecap="round" style={{ filter: 'blur(11px)' }} />
          <polyline points={beamPts.join(' ')} fill="none" stroke={`rgba(248,252,255,${beamK.toFixed(3)})`} strokeWidth={14 * beamK + 1} strokeLinecap="round" />
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};
