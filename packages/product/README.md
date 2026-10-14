# Product Video Studio

A product-neutral Remotion starter with three agent skills, plus the original motion/video examples to learn from. Use it for software, physical products, services or publications.

## Try it

Install Node.js/npm and FFmpeg. At the project root:

```bash
npm ci
```

Edit `product.config.json`: product name, audience, description, URL, hook, feature, CTA, colors and font. Leave `proof` null unless you have a source. Optional logo/product images go in `public/products/<slug>/`; set their paths without the `public/` prefix. Then:

```bash
npm run check:product
npm run dev             # Studio: Product-Reel and Product-Wide
npm run render:reel     # out/product-reel.mp4 (9:16)
npm run render:wide     # out/product-wide.mp4 (16:9)
npm run review          # smaller reel copy
```

The supplied config is an editable template, not a finished advertisement. The starter is silent and uses system fonts; no API keys, recordings or private media are needed. Copy changes automatically update its duration. Extend it with actual demonstrations for finished films.

## Use with an agent

Open the project in Codex or Claude Code. `AGENTS.md` / `CLAUDE.md` route to:

- **setup-video-guidelines** — a short interview with sample answers, tailored video ideas and guidance when you're unsure; writes reusable guidelines and the future operating workflow.
- **product-video** — storyline, product identity, facts, assets, motion, format, sound and visual review.
- **talking-head-video** — recordings, transcription, captions, framing, take choices and speech/graphics timing.

The canonical skills are in `.agents/skills/`; `.claude/skills/` links to the same content. They are project-local skills, not globally installed ChatGPT skills.

Example prompt:

> Use setup-video-guidelines to set up this product. Ask only the missing questions, save my video guidelines, and explain how we'll make future videos.

The setup skill creates `VIDEO_GUIDELINES.md`, `OPERATING_GUIDE.md`, a product setup record and the active config from your answers. Later agents reuse these instead of repeating the interview. Different products keep separate saved profiles; the root config/guides are the active product.

Then:

> Use product-video to create a 20-second vertical video for [product]. The audience is [audience]. Here are its real features, brand colors, logo and screenshots: [assets]. Make one useful action clear and close with [CTA].

The skills use the current product's identity and evidence, with no prescribed old product logo, spokesperson, market or tagline. They carry the reusable craft rules from the source skills and adapt their personal preferences into optional defaults.

## Recordings and advanced examples

`npm run take -- <recording> <slug>` starts the inherited talking-head ingest. It needs FFmpeg, whisper.cpp/model downloads, and macOS/Xcode tools for video face detection. Audio-only narration skips faces. Use `--model medium` for multilingual input and verify word timing. Audio enhancement and ElevenLabs narration are optional.

Original recordings are not bundled. The original talk renderer and scene kit retain source-brand fonts, logos, layout and data: the agent must adapt those for a new product. The generic entry is independent, so missing archived media doesn't block the starter.

`npm run dev:examples` opens the original archive; `typecheck:examples` checks it separately. The archive contains draft `cut2` files with unresolved imports and production media requirements. Its historical handoffs are implementation context, not active instructions. `pull-assets:examples` requires access to the original cloud bucket and isn't needed for a new product.

## Source

Extracted 605 tracked files from `mysocialio/creators-v2`, `development`, `services/video`, commit `2b25d0bb9f68d7ca60f2d5db96b1dae4f6de1bb6` (2026-10-13), verified against Git blob hashes. Six website fonts were included and their two import sites relocated.

The neutral skills adapt `.claude/skills/mysocial-remotion/` (including its six reference guides) and `.agents/skills/mysocial-talking-head/` (including its story findings) at that same commit. They are rewritten for reuse rather than copying brand rules or marketing anecdotes as universal requirements. New product entry/config/validation were added; transcript brand substitution and a brand-specific transcription prompt were removed. The TypeScript compiler is pinned to 6.0.3 because the source's native 7.0.2 compiler failed in this runtime.

Check licences for supplied fonts, third-party media and your organization's use of Remotion before distributing finished work.

## Validation

The skills passed structural validation. The active entry passed TypeScript and Webpack bundling. Configuration checks covered different products, right-to-left text, sourced proof, asset traversal, invalid dates and timeline continuity. An independent travel-cup planning trial followed the generic skill without importing the archived brand. Setup-skill references, shared Claude routing and later-agent guide loading were checked.

An MP4/still could not be rendered in the preparation environment: Chromium exited with SIGTRAP at launch, including a direct headless launch independent of the project. Rendering and visual QA remain to be completed on your machine; no completed-video claim is made.
