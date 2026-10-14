# Craft

Use one hero visual and one readable headline per moment. If ideas compete, sequence them. Build motion around meaning rather than decoration.

## Timing

`src/lib/read.ts` estimates a legible hold of `max(1.5, 0.4 + characters/20)` seconds and typing at 20 characters/second. Start there, then review with readers. Large short headlines may use about 70% of that estimate; dense/new material needs the full budget or more. Word beats can be shorter. This is a pacing heuristic, not an accessibility guarantee.

Entrances often land in 8–16 frames at 30 fps; scale with fps. Hold useful outcomes longer. Tighten motion/repeated copy before reducing time needed to understand it. Compute the total from one scene list. Use finite, strictly increasing interpolation ranges and clamp endpoints.

Use fast moves between readable holds. Hard cuts are a clean default; use a camera move inside one continuous idea. Choose transitions deliberately, not on every beat.

## Layout

Use the current product's palette/fonts. Give one thing the accent. Grids, neon, rounded cards or a dark reveal are options, not requirements. At 1080 px portrait width, start around 48–62 px body and 80–140 px headlines; measure fit and inspect at 360 px wide. Shorten/split before shrinking everything. Keep padding, wrap sentences, check full URLs/end cards and calculate each canvas from `useVideoConfig()`.

## Motion

Use critically damped springs for large surfaces (e.g. damping 200, mass 0.6); reserve overshoot for small objects. Depth/drift should guide focus. A metaphor should be clear without a caption. In CSS 3D, put opacity/filters on leaf planes rather than `preserve-3d` parents; transform the outer element and filter a plain child if shadows develop seams.

Motion blur is optional for big type/mark moves; keep it off readable UI. Blur re-renders children per sample: keep audio outside it and calculate moving positions in children calling `useCurrentFrame()`. Inspect gradient banding/brightness before accepting it.

Use deterministic frame-based motion. Never use wall-clock time, unseeded randomness or changing remote data during rendering.
