/**
 * A pinhole camera for Understood's three shots, in plain maths: every hex, strand segment and post card is
 * projected point by point and drawn in screen space, so it stays crisp at any depth (CSS 3D rasterises a
 * plane once and smears its near end).
 *
 * World: x east, y north, z up. A camera has a position, a heading (yaw, radians, 0 = looking north,
 * positive turns east), a pitch (radians below the horizon), a roll, and a focal length (`lens`) in px.
 */
export type V3 = { x: number; y: number; z: number };
export type Cam = { x: number; y: number; z: number; yaw: number; pitch: number; roll?: number; lens: number };
export type Basis = { R: V3; U: V3; F: V3; cam: Cam };
/** A projected point: screen px, depth along the view (world units) and scale (px per world unit there). */
export type P2 = { x: number; y: number; z: number; s: number };

export const W = 1920;
export const H = 1080;
export const NEAR = 30;

export const v3 = (x: number, y: number, z: number): V3 => ({ x, y, z });
export const add = (a: V3, b: V3): V3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const mul = (a: V3, k: number): V3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
export const dot = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const len = (a: V3) => Math.hypot(a.x, a.y, a.z);
export const norm = (a: V3): V3 => mul(a, 1 / (len(a) || 1));
export const lerp3 = (a: V3, b: V3, t: number): V3 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });

export const basis = (cam: Cam): Basis => {
  const cy = Math.cos(cam.yaw);
  const sy = Math.sin(cam.yaw);
  const cp = Math.cos(cam.pitch);
  const sp = Math.sin(cam.pitch);
  const F = v3(sy * cp, cy * cp, -sp);
  const R0 = v3(cy, -sy, 0);
  const U0 = cross(R0, F);
  const r = cam.roll ?? 0;
  const cr = Math.cos(r);
  const sr = Math.sin(r);
  return { R: add(mul(R0, cr), mul(U0, sr)), U: sub(mul(U0, cr), mul(R0, sr)), F, cam };
};

/** World → screen. `z` ≤ NEAR means behind or too close: cull it. */
export const project = (b: Basis, p: V3): P2 => {
  const dx = p.x - b.cam.x;
  const dy = p.y - b.cam.y;
  const dz = p.z - b.cam.z;
  const zc = dx * b.F.x + dy * b.F.y + dz * b.F.z;
  const xc = dx * b.R.x + dy * b.R.y + dz * b.R.z;
  const yc = dx * b.U.x + dy * b.U.y + dz * b.U.z;
  const s = b.cam.lens / Math.max(zc, 1e-3);
  return { x: W / 2 + xc * s, y: H / 2 - yc * s, z: zc, s };
};

/** Where a screen point's ray meets the ground (z = 0), or null above the horizon. */
export const groundAt = (b: Basis, sx: number, sy: number): V3 | null => {
  const xc = (sx - W / 2) / b.cam.lens;
  const yc = -(sy - H / 2) / b.cam.lens;
  const dir = add(add(b.F, mul(b.R, xc)), mul(b.U, yc));
  if (dir.z >= -1e-6) return null;
  const k = -b.cam.z / dir.z;
  return v3(b.cam.x + dir.x * k, b.cam.y + dir.y * k, 0);
};

/** Keyframed camera: `f` is the key's frame; values eased (in-out cubic) between keys; a key's missing field carries over. */
export type CamKey = { f: number } & Partial<Cam>;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const camAt = (keys: CamKey[], frame: number, easing: (t: number) => number = ease): Cam => {
  const fields = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'lens'] as const;
  const filled: Cam[] = [];
  let last: Cam = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, lens: 1100 };
  for (const k of keys) {
    last = { ...last, ...Object.fromEntries(fields.filter((f) => k[f] !== undefined).map((f) => [f, k[f]])) };
    filled.push(last);
  }
  if (frame <= keys[0].f) return filled[0];
  for (let i = 1; i < keys.length; i++) {
    if (frame <= keys[i].f) {
      const t = easing((frame - keys[i - 1].f) / (keys[i].f - keys[i - 1].f));
      const a = filled[i - 1];
      const b = filled[i];
      const out = { ...a };
      for (const f of fields) (out as Record<string, number>)[f] = (a[f] ?? 0) + ((b[f] ?? 0) - (a[f] ?? 0)) * t;
      return out;
    }
  }
  return filled[filled.length - 1];
};

/** Degrees → radians. */
export const deg = (d: number) => (d * Math.PI) / 180;
