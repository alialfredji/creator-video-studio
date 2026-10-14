import React, { useContext, useId } from 'react';
import { AbsoluteFill } from 'remotion';
import { SceneLayerContext } from '../../../lib/Scene';
import { GRID, GRID_DOT, PAPER, SCREEN } from './palette';
import { hash, wander } from './noise';
import { type EaseFn, type EaseName, easeOf } from './time';
import { InkDetail } from './Ink';
import { type Pt, rad } from './geom';

/**
 * PAPER: the notebook page, its dot grid, and the camera that films it.
 *
 * The page is an infinite (or bounded, `page`) sheet in WORLD px. The camera looks at a world point,
 * zoomed and rotated; the grid, the drawings and everything in `children` live in the world and move with
 * it. Grain and vignette are on the lens (screen space), so they stay put while the page moves.
 *
 *   <Paper cam={camera(frame, SHOTS)} screen={<Super …/>} sfx={<Sfx …/>}>
 *     <Creator … />            ← world-space SVG
 *   </Paper>
 *
 * `Paper` is also the scene's stage: it honours the film's SceneLayer contract (lib/SceneTrack), so `sfx`
 * rings across the cut and the pictures cut on the frame.
 */

export type Cam = { x: number; y: number; zoom: number; rot: number };
export type CamKey = { f: number; x?: number; y?: number; zoom?: number; rot?: number; ease?: EaseFn | EaseName };

/** A page shown at 1:1 with world (0, 0) at the screen's top-left: world px = screen px. */
export const FLAT_CAM: Cam = { x: SCREEN.cx, y: SCREEN.cy, zoom: 1, rot: 0 };

/**
 * The camera at `frame` from keyframes. A value missing from a key carries over from the one before.
 * Each key's `ease` shapes the move INTO it (default inOut cubic). Zoom moves in log space, so a push
 * from ×5 to ×1 feels even. `handheld` (default 1) adds a slow, organic float: the camera is never
 * dead still (±6 px, ±0.25°, ±0.5%); 0 turns it off. `clock` is the frame the float reads: pass the
 * FILM's frame (scene start + frame) with the same `seed` in neighbouring scenes and the float carries
 * across the cut without a jump.
 */
export const camera = (frame: number, keys: CamKey[], handheld = 1, seed = 11, clock = frame): Cam => {
  if (keys.length === 0) throw new Error('camera() needs at least one key');
  for (let i = 1; i < keys.length; i++) if (!(keys[i].f > keys[i - 1].f)) throw new Error(`camera keys must increase (key ${i} at ${keys[i].f})`);
  const full: Array<Required<Omit<CamKey, 'ease'>> & { ease?: EaseFn | EaseName }> = [];
  let last = { x: 0, y: 0, zoom: 1, rot: 0 };
  for (const k of keys) {
    last = { x: k.x ?? last.x, y: k.y ?? last.y, zoom: k.zoom ?? last.zoom, rot: k.rot ?? last.rot };
    full.push({ f: k.f, ...last, ease: k.ease });
  }
  let c: Cam;
  if (frame <= full[0].f) c = { ...full[0] };
  else if (frame >= full[full.length - 1].f) c = { ...full[full.length - 1] };
  else {
    let i = 1;
    while (frame >= full[i].f) i++;
    const a = full[i - 1];
    const b = full[i];
    const u = easeOf(b.ease)((frame - a.f) / (b.f - a.f));
    c = {
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u,
      zoom: Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * u),
      rot: a.rot + (b.rot - a.rot) * u,
    };
  }
  if (handheld > 0) {
    c.x += (wander(clock, seed) * 6 * handheld) / c.zoom;
    c.y += (wander(clock, seed + 1) * 4.5 * handheld) / c.zoom;
    c.rot += wander(clock, seed + 2) * 0.25 * handheld;
    c.zoom *= 1 + wander(clock, seed + 3) * 0.005 * handheld;
  }
  return c;
};

/** World → screen px. */
export const toScreen = (cam: Cam, p: Pt): Pt => {
  const a = rad(cam.rot);
  const x = (p[0] - cam.x) * cam.zoom;
  const y = (p[1] - cam.y) * cam.zoom;
  return [SCREEN.cx + x * Math.cos(a) - y * Math.sin(a), SCREEN.cy + x * Math.sin(a) + y * Math.cos(a)];
};

/** Screen px → world. */
export const toWorld = (cam: Cam, s: Pt): Pt => {
  const a = rad(-cam.rot);
  const x = s[0] - SCREEN.cx;
  const y = s[1] - SCREEN.cy;
  return [cam.x + (x * Math.cos(a) - y * Math.sin(a)) / cam.zoom, cam.y + (x * Math.sin(a) + y * Math.cos(a)) / cam.zoom];
};

/** The SVG transform that films the world with `cam`. */
export const camTransform = (cam: Cam) =>
  `translate(${SCREEN.cx} ${SCREEN.cy}) scale(${cam.zoom}) rotate(${cam.rot}) translate(${-cam.x} ${-cam.y})`;

/** The world rectangle the camera sees (with a margin), for culling. */
export const visibleWorld = (cam: Cam, margin = GRID) => {
  const cs: Pt[] = [
    [0, 0],
    [SCREEN.w, 0],
    [0, SCREEN.h],
    [SCREEN.w, SCREEN.h],
  ].map((s) => toWorld(cam, s as Pt));
  return {
    x0: Math.min(...cs.map((c) => c[0])) - margin,
    y0: Math.min(...cs.map((c) => c[1])) - margin,
    x1: Math.max(...cs.map((c) => c[0])) + margin,
    y1: Math.max(...cs.map((c) => c[1])) + margin,
  };
};

export type PageRect = { x0: number; y0: number; x1: number; y1: number };

export type PaperProps = {
  cam: Cam;
  /** world-space SVG: the drawing */
  children?: React.ReactNode;
  /** world-space SVG drawn under the grid (rarely: a page under this page) */
  under?: React.ReactNode;
  /** screen-space HTML over the drawing, under the grain: supers */
  screen?: React.ReactNode;
  /** sounds (rendered on the film's audio layer) */
  sfx?: React.ReactNode;
  grid?: boolean;
  /** grain strength (1) and vignette strength (1) */
  grain?: number;
  vignette?: number;
  /** the page's edge, world px: paper inside, the desk outside, a soft shadow along the edge */
  page?: PageRect;
  /** grid dots (column i, row j: world (i·48, j·48)) to leave out, e.g. where an idea dot sits */
  hide?: Array<[number, number]>;
  /** per-dot size multiplier (a ripple through the grid); 1 = printed size */
  dotScale?: (i: number, j: number) => number;
};

/** The page, filmed. See the module comment. */
export const Paper: React.FC<PaperProps> = ({
  cam,
  children,
  under,
  screen,
  sfx,
  grid = true,
  grain = 1,
  vignette = 1,
  page,
  hide,
  dotScale,
}) => {
  const layer = useContext(SceneLayerContext);
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (layer === 'audio') return <>{sfx}</>;
  const vis = visibleWorld(cam);
  const box = page
    ? { x0: Math.max(vis.x0, page.x0), y0: Math.max(vis.y0, page.y0), x1: Math.min(vis.x1, page.x1), y1: Math.min(vis.y1, page.y1) }
    : vis;
  const hidden = new Set((hide ?? []).map(([i, j]) => `${i},${j}`));
  const dots: React.ReactNode[] = [];
  if (grid && box.x1 > box.x0 && box.y1 > box.y0) {
    const i0 = Math.ceil(box.x0 / GRID);
    const i1 = Math.floor(box.x1 / GRID);
    const j0 = Math.ceil(box.y0 / GRID);
    const j1 = Math.floor(box.y1 / GRID);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        if (hidden.has(`${i},${j}`)) continue;
        const k = dotScale ? dotScale(i, j) : 1;
        if (k <= 0) continue;
        const r = GRID_DOT * (0.96 + 0.08 * hash(91, i, j)) * k;
        dots.push(<circle key={`${i},${j}`} cx={i * GRID} cy={j * GRID} r={r} fill={PAPER.grid} />);
      }
    }
  }
  const visuals = (
    <AbsoluteFill style={{ backgroundColor: page ? PAPER.desk : PAPER.ground, overflow: 'hidden' }}>
      <InkDetail.Provider value={{ zoom: cam.zoom }}>
        <svg width={SCREEN.w} height={SCREEN.h} viewBox={`0 0 ${SCREEN.w} ${SCREEN.h}`} style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <filter id={`pg${uid}`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="8" stdDeviation="14" floodColor="#54422a" floodOpacity="0.22" />
            </filter>
          </defs>
          <g transform={camTransform(cam)}>
            {page ? (
              <rect x={page.x0} y={page.y0} width={page.x1 - page.x0} height={page.y1 - page.y0} fill={PAPER.ground} filter={`url(#pg${uid})`} />
            ) : null}
            {under}
            <g>{dots}</g>
            {children}
          </g>
        </svg>
      </InkDetail.Provider>
      {screen ? <AbsoluteFill>{screen}</AbsoluteFill> : null}
      <Lens grain={grain} vignette={vignette} uid={uid} />
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill>
      {visuals}
      {layer === 'both' ? sfx : null}
    </AbsoluteFill>
  );
};

/** Grain and vignette, on the lens. */
const Lens: React.FC<{ grain: number; vignette: number; uid: string }> = ({ grain, vignette, uid }) => (
  <>
    {grain > 0 ? (
      <svg width={SCREEN.w} height={SCREEN.h} style={{ position: 'absolute', inset: 0, mixBlendMode: 'multiply', pointerEvents: 'none' }}>
        <defs>
          <filter id={`gr${uid}`} x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" stitchTiles="stitch" />
            <feColorMatrix type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.35  0 0 0 0 0.25  1.1 0 0 0 -0.42" />
          </filter>
          <filter id={`mo${uid}`} x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="3" seed="3" />
            <feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.47  0 0 0 0 0.36  0.9 0 0 0 -0.38" />
          </filter>
        </defs>
        <rect width={SCREEN.w} height={SCREEN.h} filter={`url(#mo${uid})`} opacity={0.25 * grain} />
        <rect width={SCREEN.w} height={SCREEN.h} filter={`url(#gr${uid})`} opacity={0.3 * grain} />
      </svg>
    ) : null}
    {vignette > 0 ? (
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          mixBlendMode: 'multiply',
          background: `radial-gradient(ellipse 78% 74% at 50% 46%, rgba(120,98,64,0) 52%, rgba(120,98,64,${0.16 * vignette}) 100%)`,
        }}
      />
    ) : null}
  </>
);

/**
 * A page turning over its spine, seen from above (scene 7's fresh page; scene 3's riffle is several of
 * these staggered). World-space SVG: put it in Paper's children.
 *
 * - `page` is the turning sheet's rectangle; `spine` 'left' turns it right → left over the left edge.
 * - `p` 0 flat, 0.5 on its edge (vertical), 1 landed on the other side.
 * - The front shows paper and its grid until p 0.5, then the back (plain paper). A shadow sweeps the page
 *   underneath. `children` (world SVG) are printed on the front and squeeze with it.
 */
export const PageTurn: React.FC<{ page: PageRect; p: number; spine?: 'left' | 'right'; grid?: boolean; children?: React.ReactNode }> = ({
  page,
  p,
  spine = 'left',
  grid = true,
  children,
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const u = Math.max(0, Math.min(1, p));
  const sx = spine === 'left' ? page.x0 : page.x1;
  const ex = spine === 'left' ? page.x1 : page.x0;
  const c = Math.cos(u * Math.PI);
  const X = sx + (ex - sx) * c;
  const lift = Math.sin(u * Math.PI);
  const h = page.y1 - page.y0;
  const grow = (h / 2) * 0.05 * lift;
  const bow = (ex - sx) * 0.1 * lift * Math.sign(c || 1);
  const front = c >= 0;
  const midY = (page.y0 + page.y1) / 2;
  // the sheet: spine edge straight, free edge pulled toward the viewer (taller) and bowed
  const d = `M${sx} ${page.y0} Q${(sx + X) / 2 + bow * 0.3} ${page.y0 - grow * 0.6} ${X} ${page.y0 - grow} Q${X + bow * 0.25} ${midY} ${X} ${page.y1 + grow} Q${(sx + X) / 2 + bow * 0.3} ${page.y1 + grow * 0.6} ${sx} ${page.y1} Z`;
  const shadowW = Math.abs(ex - sx) * 0.5 * lift;
  const dots: React.ReactNode[] = [];
  if (grid && front) {
    for (let j = Math.ceil(page.y0 / GRID); j <= Math.floor(page.y1 / GRID); j++)
      for (let i = Math.ceil(Math.min(page.x0, page.x1) / GRID); i <= Math.floor(Math.max(page.x0, page.x1) / GRID); i++) {
        const x = i * GRID;
        const y = j * GRID;
        const k = (x - sx) / (ex - sx);
        const yy = midY + (y - midY) * (1 + (grow / (h / 2)) * k);
        dots.push(<ellipse key={`${i},${j}`} cx={sx + (x - sx) * c} cy={yy} rx={GRID_DOT * Math.max(0.15, Math.abs(c))} ry={GRID_DOT} fill={PAPER.grid} />);
      }
  }
  const dir = spine === 'left' ? 1 : -1;
  return (
    <g>
      <defs>
        <linearGradient id={`ps${uid}`} x1={X} y1="0" x2={X + dir * Math.max(1, shadowW * 0.7) * (front ? 1 : -1)} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#54422a" stopOpacity={0.3 * lift} />
          <stop offset="1" stopColor="#54422a" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`pf${uid}`} x1={sx} y1="0" x2={X} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#54422a" stopOpacity={front ? 0.01 + 0.04 * lift : 0.06 * lift} />
          <stop offset="1" stopColor="#54422a" stopOpacity={front ? 0.13 * lift : 0.01} />
        </linearGradient>
        <clipPath id={`pc${uid}`}>
          <path d={d} />
        </clipPath>
      </defs>
      {/* the shadow it casts on the page below, just past its free edge */}
      {lift > 0.01 ? (
        <rect x={front ? (dir > 0 ? X : X - shadowW * 0.7) : dir > 0 ? X - shadowW * 0.7 : X} y={page.y0 - grow} width={shadowW * 0.7} height={h + grow * 2} fill={`url(#ps${uid})`} />
      ) : null}
      <path d={d} fill={PAPER.ground} />
      <g clipPath={`url(#pc${uid})`}>
        {dots}
        {front && children ? <g transform={`translate(${sx} 0) scale(${Math.max(0.001, c)} 1) translate(${-sx} 0)`}>{children}</g> : null}
        <rect x={Math.min(sx, X) - 4} y={page.y0 - grow - 4} width={Math.abs(X - sx) + 8} height={h + grow * 2 + 8} fill={`url(#pf${uid})`} />
      </g>
      {/* the sheet's free edge, a soft pencil line, so the turn reads at any speed */}
      {lift > 0.01 ? <path d={`M${X} ${page.y0 - grow} Q${X + bow * 0.25} ${midY} ${X} ${page.y1 + grow}`} stroke="#54422a" strokeOpacity={0.28} strokeWidth={3} fill="none" /> : null}
    </g>
  );
};
