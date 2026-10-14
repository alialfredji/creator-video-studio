# Pipeline

Run at the repository root:

```bash
npm ci
npm run check:product
npm run typecheck
npm run dev
npm run stills:product -- Product-Reel 0 100 250
npm run render:reel
npm run render:wide
npm run review
```

For a new film:

```bash
npx remotion render src/product/index.ts <Id> out/<slug>.mp4 --crf=16
node scripts/stills.mjs <Id> 0 90 180 --entry src/product/index.ts
```

Keep Remotion packages on the same pinned version. `typecheck` checks the active generic entry, `typecheck:examples` the archive separately. Register new films in the active Root so their imports are checked.

Inspect stills at scene arrivals, dense frames, camera changes and end card, at phone size. Watch/listen to a motion preview before final export. Check duration/canvas, sync, clipping, missing assets and unexpected black frames. Size review copies for their actual destination, not a universal file-size cap.

Load custom fonts behind `delayRender`/`continueRender`, releasing handles on failure. Import/copy assets rather than symlinking single files into `public/`. Use local media for repeatable exports. Start at concurrency 2 on constrained machines; increase after testing.

Keep outputs, dependencies, raw recordings and model downloads out of Git. Commit task changes only, preserve source provenance and never push to an unrelated repository. If a tool/render is unavailable, state exactly what was validated.
