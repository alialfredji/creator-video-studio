# Portrait video production review

Reviewed 14 October 2026.

## Outputs

- `out/styles/modern-builder-sketch.mp4`: 1080 × 1920, 30 fps, 900 picture frames, 30 seconds, H.264 with stereo AAC.
- `out/styles/modern-builder-blue.mp4`: 1080 × 1920, 30 fps, 450 picture frames, 15 seconds, H.264 with stereo AAC.
- Each film has a poster, a half-size preview, a render manifest, verification results, and representative PNGs in `out/styles/`.

AAC framing can make the container duration about 16 milliseconds longer than the picture duration. Verification uses the exact picture frame count and a small allowance for container timing.

## Checks completed

TypeScript and ESLint passed. All nine production tests passed, covering the original film and both new style films. The updated studio-motion skill passed the skill-creator validator.

Both final exports passed duration, dimensions, frame count, frame rate, H.264 pixel format, stereo AAC, and complete decoding. Export scans found no black intervals of 0.15 seconds or longer. The sketch score measured −20.1 dB average sample level and −4.2 dBFS peak; the blue score measured −19.4 dB average sample level and −3.8 dBFS peak. These are sample measurements, not loudness targets.

Rendered and inspected twenty-seven representative frames across both films. Corrected excessive headline tracking and an SVG dash length that left the largest browser outline incomplete, then re-rendered the masters and review frames. Checked the pointing paw, prototype state changes, draft comparison, review check, phone framing, floating cards, closing copy, and destination.

Browser playback was checked using the actual MP4 files, muted. The visual references were also played and inspected through contact sheets and closer movement samples. Music duration, signal, and clipping were verified; subjective listening on speakers or headphones and playback on a physical phone were not performed.

## Source and scope

Both films use original graphics and original code-generated soundtracks. No reference frames, character artwork, or source music were copied into the output. The sketch prototype is an illustration, and the blue phone is a stylized publication preview. Neither claims that a new Modern Builder app has launched.

Publication identity, address, essay titles, and copy direction are grounded in the sources linked in `docs/modern-builder-styles.md`. The original landscape duck film remains a separate composition.

The new films, scene previews, timing plans, sound cues, render commands, and verification tooling are part of the same reusable repo. Rendering requires no generation service or account key.
