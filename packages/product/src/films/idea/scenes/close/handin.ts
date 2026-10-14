import { twos } from '../../kit';
import { HANDOFF as MEMORY } from '../Memory';
import {
  CAM_SEED as MEMORY_CAM_SEED,
  LEN as MEMORY_LEN,
  PAGE as MEMORY_PAGE,
  PHONE as MEMORY_PHONE,
  SPINE_X as MEMORY_SPINE_X,
  TRAY_PHONE as MEMORY_TRAY_PHONE,
  faceAt as memoryFaceAt,
  machineAt as memoryMachineAt,
} from '../memory/plan';

export { Friend, friendFrame, irisOf } from '../memory/Friend';
export { Gutter } from '../memory/Pages';

/**
 * What Next picks up from Memory, in one place: Memory's HANDOFF (where the two of them are, the
 * creator's pose, the camera, the last line) plus the few things its HANDOFF leaves to its plan: the
 * machine's whole state at the last drawing (arm, lean, gaze), the phone standing on its stamp, the
 * creator's face. Next draws the machine and the gutter with Memory's own components (memory/Friend,
 * memory/Pages), so its first frame continues Memory's last one exactly.
 */

/** The notebook's spine (Memory's riffle turned pages back over it; Next turns one forward). */
export const SPINE_X = MEMORY_SPINE_X;
/** The right-hand page, as Memory laid it out: from the spine right. */
export const PAGE = { x0: MEMORY_PAGE.x0, y0: MEMORY_PAGE.y0, x1: MEMORY_PAGE.x1, y1: MEMORY_PAGE.y1 } as const;

/** Memory's camera at its last frame; Next adds the same handheld float (CAM_SEED, the film clock). */
export const OPEN_CAM = { x: MEMORY.cam.x, y: MEMORY.cam.y, zoom: MEMORY.cam.zoom } as const;
export const CAM_SEED = MEMORY_CAM_SEED;

const LAST = twos(MEMORY_LEN);
/** The creator at Memory's end: on its mark, facing right (toward the machine), friends. */
export const OPEN_CREATOR = { at: MEMORY.creator.at, pose: MEMORY.creator.pose, expr: memoryFaceAt(LAST) } as const;

/** The machine at Memory's last drawing (facing left, in ink, its blue eye), filming with the phone. */
export const OPEN_MACHINE = { ...memoryMachineAt(LAST), x: MEMORY.machine.x } as const;
/** The phone stands on the stamp's top: its size, and its centre relative to the stamp's face. */
export const PHONE = MEMORY_PHONE;
export const TRAY_PHONE = MEMORY_TRAY_PHONE;
/** Memory's machine rolls from here (its `roll` is the distance from it); Next keeps counting. */
export const ROLL_FROM = MEMORY.machine.x + memoryMachineAt(LAST).roll;

/** The memory, the machine's eye, as Memory draws it at rest (over the lens's iris). */
export const EYE = { r: 19, glow: 0.55, wobble: 0.8, seed: 9 } as const;

/** Memory's last line, still up at the cut: Next finishes its exit (out over Next's first 8 frames). */
export const MEMORY_LAST_SUPER = { ...MEMORY.super, at: MEMORY.super.at - MEMORY_LEN } as const;
