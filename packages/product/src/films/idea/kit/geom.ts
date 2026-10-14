/**
 * Geometry for drawing: points, curves and an SVG path parser, all producing plain point lists (`Pt[]`)
 * that the ink renderer (`Stroke`) turns into hand-drawn lines.
 *
 * Coordinates are world px on the page, y down. Angles are degrees.
 */
export type Pt = [number, number];

export const pt = (x: number, y: number): Pt => [x, y];
export const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];
export const dist = (a: Pt, b: Pt): number => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const lerpPt = (a: Pt, b: Pt, u: number): Pt => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
export const rad = (deg: number): number => (deg * Math.PI) / 180;

/** Rotate `p` by `deg` (clockwise on screen) about `about`. */
export const rotPt = (p: Pt, deg: number, about: Pt = [0, 0]): Pt => {
  const a = rad(deg);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const x = p[0] - about[0];
  const y = p[1] - about[1];
  return [about[0] + x * c - y * s, about[1] + x * s + y * c];
};

/** Move, rotate (deg, clockwise) and scale a point list: p → at + rot(p · s). */
export const place = (pts: Pt[], at: Pt, deg = 0, s: number | Pt = 1): Pt[] => {
  const sx = typeof s === 'number' ? s : s[0];
  const sy = typeof s === 'number' ? s : s[1];
  const a = rad(deg);
  const c = Math.cos(a);
  const sn = Math.sin(a);
  return pts.map(([x, y]) => {
    const X = x * sx;
    const Y = y * sy;
    return [at[0] + X * c - Y * sn, at[1] + X * sn + Y * c] as Pt;
  });
};

/** Total length of a polyline. */
export const polyLength = (pts: Pt[]): number => {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += dist(pts[i - 1], pts[i]);
  return L;
};

/**
 * Even spacing along a polyline: points every `ds` px (the last point is always kept) and the arc
 * length at each.
 */
export const resample = (pts: Pt[], ds: number): { p: Pt[]; s: number[]; L: number } => {
  if (pts.length === 0) return { p: [], s: [], L: 0 };
  if (pts.length === 1) return { p: [pts[0]], s: [0], L: 0 };
  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  const L = cum[cum.length - 1];
  if (L < 1e-6) return { p: [pts[0]], s: [0], L: 0 };
  const n = Math.max(1, Math.ceil(L / ds));
  const step = L / n;
  const p: Pt[] = [];
  const s: number[] = [];
  let seg = 1;
  for (let k = 0; k <= n; k++) {
    const target = k === n ? L : k * step;
    while (seg < cum.length - 1 && cum[seg] < target) seg++;
    const a = cum[seg - 1];
    const b = cum[seg];
    const u = b - a < 1e-9 ? 0 : (target - a) / (b - a);
    p.push(lerpPt(pts[seg - 1], pts[seg], u));
    s.push(target);
  }
  return { p, s, L };
};

/** The point at arc-length fraction u (0..1) of a polyline. */
export const pointAt = (pts: Pt[], u: number): Pt => {
  if (pts.length === 1) return pts[0];
  const L = polyLength(pts);
  let want = clamp01(u) * L;
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i - 1], pts[i]);
    if (want <= d || i === pts.length - 1) return lerpPt(pts[i - 1], pts[i], d < 1e-9 ? 0 : Math.min(1, want / d));
    want -= d;
  }
  return pts[pts.length - 1];
};

/** Chaikin corner cutting: smooths a polyline, keeping its end points. */
export const chaikin = (pts: Pt[], iterations = 2): Pt[] => {
  let out = pts;
  for (let it = 0; it < iterations; it++) {
    if (out.length < 3) return out;
    const next: Pt[] = [out[0]];
    for (let i = 0; i < out.length - 1; i++) {
      const a = out[i];
      const b = out[i + 1];
      next.push(lerpPt(a, b, 0.25), lerpPt(a, b, 0.75));
    }
    next.push(out[out.length - 1]);
    out = next;
  }
  return out;
};

/** Round each interior corner of a polyline with a curve of about radius `r` (knees, elbows). */
export const fillet = (pts: Pt[], r: number, steps = 6): Pt[] => {
  if (pts.length < 3 || r <= 0) return pts;
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const c = pts[i + 1];
    const la = dist(a, b);
    const lc = dist(b, c);
    const k = Math.min(r, la * 0.45, lc * 0.45);
    if (k < 0.5) {
      out.push(b);
      continue;
    }
    const p0 = lerpPt(b, a, k / la);
    const p2 = lerpPt(b, c, k / lc);
    for (let j = 0; j <= steps; j++) {
      const u = j / steps;
      const q0 = lerpPt(p0, b, u);
      const q1 = lerpPt(b, p2, u);
      out.push(lerpPt(q0, q1, u));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
};

/** Quadratic Bézier, `n` segments. */
export const qbez = (p0: Pt, p1: Pt, p2: Pt, n = 16): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = lerpPt(p0, p1, u);
    const b = lerpPt(p1, p2, u);
    out.push(lerpPt(a, b, u));
  }
  return out;
};

/** Cubic Bézier, `n` segments. */
export const cbez = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 20): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const v = 1 - u;
    out.push([
      v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
      v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1],
    ]);
  }
  return out;
};

/**
 * An elliptical arc: centre, radii, start angle and sweep (deg; 0 = +x, 90 = down, so -90 is the top),
 * rotated by `tilt`. A full hand-drawn circle is `arc(c, r, r, a0, 360 + overlap)`.
 */
export const arc = (c: Pt, rx: number, ry: number, a0: number, sweep: number, tilt = 0, n?: number): Pt[] => {
  const segs = n ?? Math.max(8, Math.ceil((Math.abs(sweep) / 360) * Math.max(24, (rx + ry) * 0.9)));
  const out: Pt[] = [];
  const t = rad(tilt);
  const ct = Math.cos(t);
  const st = Math.sin(t);
  for (let i = 0; i <= segs; i++) {
    const a = rad(a0 + (sweep * i) / segs);
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    out.push([c[0] + x * ct - y * st, c[1] + x * st + y * ct]);
  }
  return out;
};

/** A closed circle as a point list (first point repeated at the end). */
export const circle = (c: Pt, r: number, a0 = -90): Pt[] => arc(c, r, r, a0, 360);

/** A rectangle with rounded corners, clockwise from the top-left, closed. */
export const roundRect = (x: number, y: number, w: number, h: number, r: number, tilt = 0): Pt[] => {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  const pts: Pt[] = [];
  const corner = (cx: number, cy: number, a0: number) => {
    pts.push(...arc([cx, cy], k, k, a0, 90, 0, Math.max(3, Math.round(k / 2.5))));
  };
  if (k < 0.5) {
    pts.push([x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]);
  } else {
    pts.push([x + k, y]);
    corner(x + w - k, y + k, -90);
    corner(x + w - k, y + h - k, 0);
    corner(x + k, y + h - k, 90);
    corner(x + k, y + k, 180);
    pts.push([x + k, y]);
  }
  if (!tilt) return pts;
  const c: Pt = [x + w / 2, y + h / 2];
  return pts.map((p) => rotPt(p, tilt, c));
};

/** A straight line as a 2-point list. */
export const seg = (a: Pt, b: Pt): Pt[] => [a, b];

/**
 * Parse an SVG path `d` into point lists (one per subpath). Supports M L H V C S Q T A Z, absolute and
 * relative. Curves are flattened with about one point every 3 px.
 */
export const parsePath = (d: string): Pt[][] => {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? [];
  const out: Pt[][] = [];
  let cur: Pt[] = [];
  let p: Pt = [0, 0];
  let start: Pt = [0, 0];
  let lastCtrl: Pt | null = null;
  let lastQ: Pt | null = null;
  let i = 0;
  let cmd = '';
  const num = () => Number(tokens[i++]);
  const isNum = () => i < tokens.length && !/^[a-zA-Z]$/.test(tokens[i]);
  const steps = (a: Pt, b: Pt) => Math.max(6, Math.ceil(dist(a, b) / 3));
  while (i < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    const o = (x: number, y: number): Pt => (rel ? [p[0] + x, p[1] + y] : [x, y]);
    if (C === 'Z') {
      if (cur.length) cur.push([start[0], start[1]]);
      p = [start[0], start[1]];
      if (cur.length) out.push(cur);
      cur = [];
      lastCtrl = lastQ = null;
      continue;
    }
    if (!isNum()) {
      i++;
      continue;
    }
    if (C === 'M') {
      if (cur.length > 1) out.push(cur);
      p = o(num(), num());
      start = p;
      cur = [p];
      cmd = rel ? 'l' : 'L';
      lastCtrl = lastQ = null;
    } else if (C === 'L') {
      p = o(num(), num());
      cur.push(p);
      lastCtrl = lastQ = null;
    } else if (C === 'H') {
      const x = num();
      p = [rel ? p[0] + x : x, p[1]];
      cur.push(p);
      lastCtrl = lastQ = null;
    } else if (C === 'V') {
      const y = num();
      p = [p[0], rel ? p[1] + y : y];
      cur.push(p);
      lastCtrl = lastQ = null;
    } else if (C === 'C') {
      const c1 = o(num(), num());
      const c2 = o(num(), num());
      const e = o(num(), num());
      cur.push(...cbez(p, c1, c2, e, steps(p, e)).slice(1));
      lastCtrl = c2;
      lastQ = null;
      p = e;
    } else if (C === 'S') {
      const c1: Pt = lastCtrl ? [2 * p[0] - lastCtrl[0], 2 * p[1] - lastCtrl[1]] : p;
      const c2 = o(num(), num());
      const e = o(num(), num());
      cur.push(...cbez(p, c1, c2, e, steps(p, e)).slice(1));
      lastCtrl = c2;
      lastQ = null;
      p = e;
    } else if (C === 'Q') {
      const c1 = o(num(), num());
      const e = o(num(), num());
      cur.push(...qbez(p, c1, e, steps(p, e)).slice(1));
      lastQ = c1;
      lastCtrl = null;
      p = e;
    } else if (C === 'T') {
      const c1: Pt = lastQ ? [2 * p[0] - lastQ[0], 2 * p[1] - lastQ[1]] : p;
      const e = o(num(), num());
      cur.push(...qbez(p, c1, e, steps(p, e)).slice(1));
      lastQ = c1;
      lastCtrl = null;
      p = e;
    } else if (C === 'A') {
      const rx0 = Math.abs(num());
      const ry0 = Math.abs(num());
      const phi = num();
      const large = num() !== 0;
      const sweep = num() !== 0;
      const e = o(num(), num());
      cur.push(...svgArc(p, e, rx0, ry0, phi, large, sweep).slice(1));
      p = e;
      lastCtrl = lastQ = null;
    } else {
      i++;
    }
  }
  if (cur.length > 1) out.push(cur);
  return out;
};

/** SVG endpoint arc → points (the spec's centre parameterisation). */
const svgArc = (p0: Pt, p1: Pt, rx: number, ry: number, phiDeg: number, large: boolean, sweep: boolean): Pt[] => {
  if (rx < 1e-6 || ry < 1e-6) return [p0, p1];
  const phi = rad(phiDeg);
  const cp = Math.cos(phi);
  const sp = Math.sin(phi);
  const dx = (p0[0] - p1[0]) / 2;
  const dy = (p0[1] - p1[1]) / 2;
  const x1 = cp * dx + sp * dy;
  const y1 = -sp * dx + cp * dy;
  let lam = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
  if (lam > 1) {
    lam = Math.sqrt(lam);
    rx *= lam;
    ry *= lam;
  }
  const num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
  const den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cx1 = (k * rx * y1) / ry;
  const cy1 = (-k * ry * x1) / rx;
  const cx = cp * cx1 - sp * cy1 + (p0[0] + p1[0]) / 2;
  const cy = sp * cx1 + cp * cy1 + (p0[1] + p1[1]) / 2;
  const ang = (ux: number, uy: number, vx: number, vy: number) => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    return a;
  };
  const t1 = ang(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry);
  let dt = ang((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry);
  if (!sweep && dt > 0) dt -= Math.PI * 2;
  if (sweep && dt < 0) dt += Math.PI * 2;
  const n = Math.max(6, Math.ceil((Math.abs(dt) * Math.max(rx, ry)) / 3));
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = t1 + (dt * i) / n;
    const x = rx * Math.cos(t);
    const y = ry * Math.sin(t);
    out.push([cp * x - sp * y + cx, sp * x + cp * y + cy]);
  }
  return out;
};

/** Axis-aligned bounds of point lists. */
export const bounds = (...lists: Pt[][]): { x0: number; y0: number; x1: number; y1: number } => {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const l of lists)
    for (const [x, y] of l) {
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
  return { x0, y0, x1, y1 };
};
