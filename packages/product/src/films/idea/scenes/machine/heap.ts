import { hash, seedOf } from '../../kit';

export type CardSlot = { x: number; y: number; rot: number; r: number };

/**
 * Where thrown cards come to rest, given where each one is aimed: a copy of the kit's pileSlots height
 * map (circles that nestle and roll off a single support), but with a drop point per card, so a heap can
 * be steered: first onto the creator's other posts, then over the creator, then up its sides. `lift`
 * raises every card so the bottom row stands on the floor instead of sinking through it (a card is
 * taller than the circle it stacks as). `minX` is a stop on the left: cards bank up against it. `preset`:
 * cards already there (card centres), for the new ones to stack on.
 */
export const cardHeap = (
  drops: Array<{ x: number; r?: number }>,
  opts: { r?: number; seed?: string; lift?: number; maxRot?: number; minX?: number; preset?: Array<{ x: number; y: number; r?: number }> } = {},
): CardSlot[] => {
  const r0 = opts.r ?? 72;
  const s = seedOf(opts.seed ?? 'heap');
  const lift = opts.lift ?? 56;
  const maxRot = opts.maxRot ?? 30;
  const nest = 0.84;
  // cards already lying there (placed by hand): the new ones stack on them
  const placed: Array<{ x: number; h: number; r: number }> = (opts.preset ?? []).map((p) => ({ x: p.x, h: -p.y - (opts.lift ?? 56), r: p.r ?? r0 }));
  const restOn = (x: number, r: number) => {
    let h = r * 0.92;
    let by = -1;
    for (let i = 0; i < placed.length; i++) {
      const b = placed[i];
      const D = (r + b.r) * nest;
      const dx = x - b.x;
      if (Math.abs(dx) >= D) continue;
      const hh = b.h + Math.sqrt(D * D - dx * dx);
      if (hh > h) {
        h = hh;
        by = i;
      }
    }
    return { h, by };
  };
  return drops.map((d, i) => {
    const r = (d.r ?? r0) * (0.9 + 0.2 * hash(s, i * 3));
    let x = d.x;
    let side = hash(s, i * 3 + 5) > 0.5 ? 1 : -1;
    let rest = restOn(x, r);
    for (let k = 0; k < 300 && rest.by >= 0; k++) {
      const sup = placed[rest.by];
      const other = placed.some((b, bi) => {
        if (bi === rest.by) return false;
        const D = (r + b.r) * nest;
        const dd = Math.hypot(x - b.x, rest.h - b.h);
        return dd <= D + 1.5 && Math.sign(b.x - x) !== Math.sign(sup.x - x) && b.h < rest.h;
      });
      if (other) break;
      const dir = Math.abs(x - sup.x) < 0.5 ? side : Math.sign(x - sup.x);
      side = dir;
      x += dir * 3;
      if (opts.minX !== undefined && x < opts.minX) {
        // a stop on the left (the pile banks up against it instead of rolling on)
        x = opts.minX;
        rest = restOn(x, r);
        break;
      }
      rest = restOn(x, r);
    }
    placed.push({ x, h: rest.h, r });
    // cards against the stop lean less (they'd poke past it)
    const near = opts.minX !== undefined ? Math.min(1, (x - opts.minX) / 120) : 1;
    return { x, y: -rest.h - lift, rot: (hash(s, i * 3 + 7) * 2 - 1) * maxRot * (0.35 + 0.65 * near), r };
  });
};
