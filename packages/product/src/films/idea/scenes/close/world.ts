import { type Pose, type Pt, CREATOR_BUILD, GRID, INK, armTo, jointsOf, settleOf } from '../../kit';
import { OPEN_CREATOR, PAGE, SPINE_X } from './handin';

/**
 * The close's world (scenes 7 and 8), world px, the floor at y 0 as in every scene.
 *
 * The notebook as Memory left it: the spine runs down the left at SPINE_X; the right-hand page (PAGE)
 * runs from it to the right. Next turns that page forward over the spine, and the page under it is fresh.
 * The two friends sit at its edge, by the spine: the creator facing right, the machine (mirrored) facing
 * left, a little gap between them where the new idea goes.
 */
export { PAGE, SPINE_X };

/** Where the creator sits (its rig point): Memory's mark, a step from the spine. */
export const SEAT: Pt = [OPEN_CREATOR.at[0], OPEN_CREATOR.at[1]];
/** Where the machine settles (its origin, facing left): it trundles in from Memory's mark to here. */
export const MACHINE_SEAT = SEAT[0] + 400;

/** The grid dot the creator makes into an idea: in the gap between them, at its chin, within its reach. */
export const IDEA_CELL: [number, number] = [Math.round((SEAT[0] + 102) / GRID), -3];
export const IDEA_AT: Pt = [IDEA_CELL[0] * GRID, IDEA_CELL[1] * GRID];
/** The new idea's radius at rest (a fingertip spark, like scene 1's). */
export const IDEA_R = 14;

/**
 * Aim an arm at a WORLD point for a creator placed at `at` (armTo works in rig px before plant; this
 * undoes the plant, twice, since moving the arm can move the lowest point).
 */
export const armToWorld = (p: Pose, side: 'F' | 'B', target: Pt, at: Pt, bend: 1 | -1 = 1): Pose => {
  let out = p;
  for (let k = 0; k < 2; k++) {
    const { dy } = settleOf(out, jointsOf(out, CREATOR_BUILD), CREATOR_BUILD, INK.w / 2);
    out = armTo(p, side, [target[0] - at[0], target[1] - at[1] - dy], bend);
  }
  return out;
};
