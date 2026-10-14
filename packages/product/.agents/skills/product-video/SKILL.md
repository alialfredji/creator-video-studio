---
name: product-video
description: Create and revise branded Remotion videos for any product or service. Use for ads, launch films, explainers, faceless videos, animated UI, B-roll, end cards, storyboards, renders, assets, pacing or sound design in this project.
---

# Product video

Work at the repository root. Read `AGENTS.md`, `product.config.json`, active `VIDEO_GUIDELINES.md` and `OPERATING_GUIDE.md` when present, and the current film's brief/handoff. Use the current product's positioning, audience, facts, colors, typography and assets. Treat the archived brand films as implementation examples, never as the new product's brand rules. Use `setup-video-guidelines` for brand onboarding or a product switch, not a repeat interview before every video.

## Workflow

1. Establish the viewer, desired action, useful product benefit, format, length and assets. Infer routine choices from the request; ask only for missing context that materially changes the story or a claim.
2. Write a beat list before code: hook → product doing the useful thing → evidence or demonstrated outcome → clear action. Adapt the sequence to the audience; a reveal, finding, question or viewer need can be a hook. Don't introduce a separate approval stop unless requested.
3. Record claims with source, date and scope in a film-local facts file. Omit unsupported proof. Distinguish illustrative mockups from actual output. Read [truth-and-assets.md](references/truth-and-assets.md).
4. Configure `product.config.json`. Store supplied media in `public/products/<slug>/`. Use an accurate supplied logo or a text wordmark. Read [scene-library.md](references/scene-library.md) before reuse.
5. Start with `src/product/index.ts`. Add custom films under `src/product/films/<slug>/` and register them in `src/product/Root.tsx`. Compute durations from a single beat list. Extend the starter with actual product demonstrations rather than forcing every idea into text cards.
6. Read [formats.md](references/formats.md) and [craft.md](references/craft.md). Give each beat one focal idea, preserve reading time, and re-layout for each canvas.
7. Read [sound.md](references/sound.md). Default to silent when no sound is requested or supplied. Also load `talking-head-video` for a recording or voice-over.
8. Validate config, typecheck, render representative stills, and inspect at phone size. Judge a motion/audio preview before final export. Follow [pipeline.md](references/pipeline.md).
9. Keep a film-local handoff with sources, asset paths, composition IDs, decisions, feedback and limitations. Never publish/send externally without authorization.

## First trial

```bash
npm ci
npm run check:product
npm run dev
npm run stills:product -- Product-Reel 0 100 250
npm run render:reel
```

Edit `product.config.json` first: copy, colors, font, optional logo/image, URL, language/direction, sourced proof and beat durations. No private services or external fonts are needed for the starter. Use `dev:examples` only to study the archive.

For software show a real workflow; for a physical item show its use/materials; for a service show its process/deliverable. Don't invent features, testimonials, benefits or results to fill a beat.
