/**
 * Where the idea is when the Machines scene hands over: the ink still's bead, which is the full stop of
 * "The idea." On its last frame (187) Machines draws the ink still at 0.8978 canvas px per still px
 * (0.9 on the cut) with the still's bead (still px 1378, 759) on its dot at P = (1518, 560), graded
 * brightness(0.74) contrast(1.16) saturate(1.12): measured 2026-10-12 by matching the still against a
 * render of that frame (correlation 0.995; Machines.tsx INK, machines/Ink.tsx). If Machines moves its dot,
 * update BEAD.
 *
 * The memory scene keeps the idea exactly there: its posts burst out of the bead, and the full stops of
 * "Every idea you've posted." and "Remembered." both land on it.
 */
export const BEAD = { x: 1518, y: 560 } as const;

export const INK = {
  still: { w: 2752, h: 1536 },
  bead: { x: 1378, y: 759 },
  /** Canvas px per still px on the cut. */
  scale: 0.9,
  grade: 'brightness(0.74) contrast(1.16) saturate(1.12)',
} as const;

/**
 * The full stops of the scene's lines relative to their Line anchor at scale 1, measured from stills
 * (2026-10-12): "Every idea / you've posted." as a two-row super at 176 px, line height 1.02, and
 * "Remembered." at 176 px (3.1965 em, 0.2702 em). Anchor a line at BEAD minus its offset and its full stop
 * lands on the bead.
 */
export const STOP_OFFSET = {
  every: { x: 581.2, y: 137.0 },
  remembered: { x: 3.1965 * 176, y: 0.2702 * 176 },
} as const;
