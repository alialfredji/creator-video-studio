# Homepage insight loops — MS-653

`Film.tsx` exports `HomePerformance` and `HomeAudience`. `data.ts` exports `FPS=30`, `FRAMES=270` and `POSTER_FRAME=150`. The independent `index.ts` registers these compositions without touching the shared video root:

| Composition | Dimensions |
|---|---|
| Home-Performance-Desktop | 1200 × 900 |
| Home-Performance-Mobile | 900 × 900 |
| Home-Audience-Desktop | 1200 × 900 |
| Home-Audience-Mobile | 900 × 900 |

Both films last nine seconds and contain no audio. The complete state holds from frame 104 through 238 (4.5 seconds). Labels remain visible during collection; after the hold the paths and accents quietly retract to the identical starting state at frame 269. No camera pan, stock image or generated still is used in the animation.

## Visual and factual provenance

The shared `Scene`, `BrandGlyph` and theme supply the exact platform marks, BR Sonoma fonts, ice canvas, fine crosshair background and house colors. Shared library files are read only. The approved `home-topic-map` film supplies the visual family. Accepted `home-intelligence/stills/{performance,audience-segments}.png` supplied the static composition and business examples; historical `-v1` personal-content stills are not used.

Examples are **conceptual product demonstrations explicitly authorized by the user**, not data from a named customer. The brief requests founders, skilled creators, social media coaches/managers, earning more through social media, growing to 10,000 followers and using AI. `Growing to 10k` is a topic, not an achieved outcome. `Strongest topic` demonstrates the product's qualitative comparison; it does not assert measured performance. Five equally sized signal cells join the five channels without displaying fabricated views, percentages, charts, rank scores or audience shares.

Audience uses three accepted segment names and goals:

- Growth-focused creators — Grow an engaged audience — growth/chart icon.
- Creator business builders — Earn more from content — briefcase icon.
- AI-powered operators — Create faster with AI — automation/spark icon.

One posts-and-comments source visibly branches into all three segments. SVG paths reveal in sequence and source dots travel to the matching rows. Phone uses a vertical branch and larger text; desktop uses a horizontal source and three rows. The performance sources similarly collect into one topic comparison. The five platform marks come directly from `BrandGlyph`; segment symbols are simple code SVGs.

`READING_BUDGET` records the house `readFrames()` calculation. Each complete row has a 135-frame hold, longer than its reading budget. A still at frame 150 makes the completed product state useful when motion is disabled.

## Reproduce

The shell auto-selects Node 18 inside `services/video`, which cannot launch the installed TypeScript 7 extensionless ESM CLI. Use the available Node 24 executable explicitly; no dependency files were altered.

```bash
cd services/video
/Users/mustafaalfredji/.nvm/versions/node/v24.18.0/bin/node node_modules/typescript/bin/tsc --noEmit
/Users/mustafaalfredji/.nvm/versions/node/v24.18.0/bin/node src/films/home-insight-flow/render.mjs stills
/Users/mustafaalfredji/.nvm/versions/node/v24.18.0/bin/node src/films/home-insight-flow/render.mjs videos
```

The render helper bundles the owned entry, pins concurrency 2, and renders silent H.264/yuv420p at CRF 26. Stills are frames 0, 40, 80, 150, 245, 269, with a 390px completed-frame proof for each layout. Inspect `review/<composition>/sheet.jpg` before full renders. Review images are resize/contact-sheet derivatives of genuine Remotion renders.

Outputs belong to `packages/assets/marketing/home-intelligence/context/{performance,audience}`. Each folder has `desktop.mp4`, `mobile.mp4`, `desktop-poster.jpg`, `mobile-poster.jpg` and `manifest.json`. Manifests and the ticket evidence record final media checks. The root coordinator owns global composition registration and website integration. No commit, upload or publication is performed here.

## Final verification — 2026-10-04

TypeScript passes under Node 24. All four renders pass ffprobe: H.264/yuv420p, 30fps, 270 frames, 9.000 seconds, no audio stream, correct dimensions, moov before mdat for fast start. Poster dimensions match their video; all posters show frame 150.

| Film | Desktop bytes | Mobile bytes |
|---|---:|---:|
| Performance | 98,298 | 95,713 |
| Audience | 164,153 | 159,345 |

The first and last source frames are exactly pixel-identical in every composition. Lossy decoded MP4 boundary mean absolute channel differences are 0.441272, 0.572711, 0.580651 and 0.824219 out of 255 respectively. Completed-frame MP4 decodes were also inspected at 390px; all topic and segment/goal text remains readable. The segment reading budgets are 86, 86 and 77 frames against a complete 135-frame hold.

`verify.mjs` reproduces the media checks and writes both asset manifests plus `review/media-checks.json`. A full rerender should be followed by `node src/films/home-insight-flow/verify.mjs` to refresh those records. Ticket evidence is `docs/tracking/evidence/MS-653-home-insight-flow.md`.
