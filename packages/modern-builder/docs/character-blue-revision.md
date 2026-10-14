# Character and blue revision — 14 October 2026

This guide records the earlier pose-sheet edition. The current character is articulated; read [Living avatar](living-avatar.md) for actual typing, arm gestures, blinking and reactions. Current exports use `modern-builder-living-avatar-` filenames.

Ali requested the supplied character in the videos, his blue colors, and more exciting music. He selected the previous promo's #0968FF with navy and pale-blue accents. Both portrait films retain their authored stories and durations. The landscape film is unchanged.

Palette: primary #0968FF, navy #101D33, pale-blue paper #F5F8FF. Shared tokens are in `src/styles/shared.tsx`; existing gradients use related blue shades. The sketch ending uses white copy on a full blue takeover.

The six-pose character sheet lives in `public/characters/jdev-poses.png`. `BuilderCharacter` selects cells using CSS cropping; changing pose, placement or motion never needs an image-generation service. Faces are not procedural approximations of the reference. The animation is a posed cutout, not a fully rigged body or lip-sync avatar.

The new music is Swish Swed by Arulo, a licensed EDM/tech-house track from Mixkit. Measured tempo is about 120 BPM, matching the half-second grid of the editorial cuts. It gives both films a stronger continuous beat, drums and bass. It is a contemporary social-video music direction; its popularity on a particular platform was not verified. License and source are in `docs/assets.md`.

Run `npm run setup`, `npm run check`, `npm run styles:stills`, `npm run styles:preview`, `npm run render:styles`, then `npm run styles:verify`. Setup fetches music once and caches it locally. FFmpeg is required for preparation and verification. Source archives omit raw stock music and prepared excerpts; setup recreates them. Character artwork and fonts are bundled, so rendering thereafter works offline.

Current outputs: `modern-builder-character-sketch.mp4` (30 seconds) and `modern-builder-character-blue.mp4` (15 seconds), under `out/styles/`. Older exports are preserved under their original filenames.

For music-only revisions to already rendered masters, run `npm run styles:music`. This prepares the excerpts and replaces only their audio streams, preserving every video frame. The current excerpt starts at 48 seconds, where the groove is fuller; fades and level are editable in `scripts/prepare-music.mjs`. Fresh renders use the same prepared WAV files. `npm run styles:verify` checks either route.
