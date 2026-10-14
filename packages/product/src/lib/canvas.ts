import { useVideoConfig } from 'remotion';

/**
 * Canvas helpers. The launch film is 1920×1080; the reel is 1080×1920 (9:16)
 * for Instagram Reels and TikTok, and shared scenes adapt with useTall().
 *
 * Safe area: the platforms put the handle, caption, audio line and buttons
 * over the edges. Text and anything that must be seen stays inside SAFE:
 * clear of the top 13% (the tab header), the bottom 25% (handle, caption,
 * audio line) and about 6% on each side. The first cut used Meta's ad
 * guidance (bottom 35%): every subject sat above the middle of the phone and
 * came out small (Mustafa, 2026-09-25: "some things are too small. It's not
 * mobile optimized"). For a paid Reels ad with a CTA button, go back to a
 * bottom of 1250. Below RAIL.top the like/comment/share rail sits over the
 * right edge, so long text lines down there keep left of RAIL.x.
 * Backgrounds (the scan wall, the topic map, the aura) run full-bleed; nothing
 * readable may leave SAFE.
 */
export const REEL = { width: 1080, height: 1920, fps: 30 } as const;

export const SAFE = { left: 70, right: 1010, top: 250, bottom: 1440 } as const;
export const RAIL = { x: 960, top: 900 } as const;
export const SAFE_W = SAFE.right - SAFE.left;
export const SAFE_H = SAFE.bottom - SAFE.top;
/** The centre of the safe area: where a reel frame's subject sits. */
export const SAFE_CX = (SAFE.left + SAFE.right) / 2;
export const SAFE_CY = (SAFE.top + SAFE.bottom) / 2;

/** Where the recap hands the assembled mark to the end card, in the reel. */
export const REEL_HANDOFF = { cx: SAFE_CX, cy: SAFE_CY - 60, size: 260 } as const;

/** True when a scene is being rendered on a vertical canvas. */
export const useTall = () => {
  const { width, height } = useVideoConfig();
  return height > width;
};
