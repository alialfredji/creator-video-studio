# Homepage Content and Repurpose motion

Created 2026-10-04 for MS-652. Both quiet product canvases follow the accepted home-topic-map family: BR Sonoma, white and ice-blue ground, exact platform marks, thin cool-grey seams, cobalt focus and restrained motion. They are not camera pans over images.

## Authorization and sequence

The user requested direct homepage work and animations that explain the missing context. They authorized business examples for founders, skilled creators, social-media coaches and managers: audience growth, using AI for content and earning from social media. The coordinator assigned these Content and Repurpose clips, with the above content and factual output boundaries. This is the requested visual sequence; it does not require another storyline approval.

**Content:** All five platform marks are present from the first frame. Small intake packets travel toward the main content artifact. Caption, transcript and visual-context fields resolve in sequence, with a single subtle scan pass. “AI-ready” arrives once the context has settled. The complete artifact holds for four seconds, then the fields return to the opening state for a seamless repeat.

**Repurpose:** A YouTube source topic hands off to an editable LinkedIn post draft. The draft streams into the editor, retains its caret and gains the “In your voice” state. It holds after typing, then clears gently back to the opening state. It never becomes a finished video.

No music, SFX or audio stream is included in either loop.

## Data and capability boundaries

`data.ts` contains every label and example line. These are **authorized conceptual business examples**, not real captured posts, transcriptions, customer outcomes or quotations attributed to anyone. Captions and transcripts are named as distinct evidence channels; their values show topic context, not fabricated verbatim speech. The repurposed prose is visibly a draft inside an editable output, not a fabricated testimonial or quote.

The connected source scope is YouTube, Instagram, TikTok, LinkedIn and Threads. Exact marks come from the existing `lib/BrandGlyph.tsx`. The Content footer makes the supported formats legible: videos, images, carousels and posts. Product capability grounding is in `docs/design/problem-intelligence-grounding/README.md`, which traces captions, transcript evidence and visual context to current implementations.

YouTube transcripts use available captions/subtitles; YouTube visual analysis is thumbnail-only. This loop shows a combined cross-platform context artifact, not full YouTube-footage scanning. Other video/image/carousel evidence remains subject to supported ingestion. No fabricated footage, people, post counts, views, growth figures, income results or customer identity are used. The authorized 10,000-follower goal was not needed in the selected composition and does not appear.

Repurposing means connected AI adapting evidence into posts, captions, carousels or ready-to-record scripts in the user's voice. This clip chooses one editable LinkedIn draft to keep the canvas focused. Source topic “Use AI for content” is a user-authorized example. It does not claim the app has produced a rendered YouTube video.

## Responsive craft

- Desktop is 1200×900. Content uses three large evidence columns in one artifact; Repurpose gives most space to the editable draft, with a small source card beside it.
- Phone is independently laid out at 900×900. Content fields stack into clear rows; Repurpose places the compact source above the draft. Main field/body text remains readable at 390-pixel display width.
- Each loop is 270 frames / 9 seconds at 30 fps. Exact first and last rendered JPEG stills compare equal. Timing parameters use explicit endpoints so no invisible final state or caret causes a loop jump.
- `Scene` loads the house font using the existing render delay. No shared helpers, launch films, font files or Root.tsx were edited.
- `index.ts` is an independent render entry so parallel Root.tsx changes do not affect these renders. The coordinator may separately register the exported HomeContent and HomeRepurpose in Root.tsx.

## Outputs and review

Canonical assets live in `packages/assets/marketing/home-intelligence/context/content/` and `repurpose/`:

- `desktop-master.mp4`, `mobile-master.mp4`: original H.264 CRF-16 Remotion renders.
- `desktop.mp4`, `mobile.mp4`: CRF-25 slow-preset, 4:2:0, faststart optimized copies with audio removed.
- `desktop-poster.jpg`, `mobile-poster.jpg`: held frame 150 (5 seconds), same art as the film.
- `desktop-frame-*.jpg`, `mobile-frame-*.jpg`: pre-render reviewed arrival, dense and boundary stills.
- `mobile-review-390.jpg`: phone-size review proof.
- `render-desktop.log`, `render-mobile.log`, `probe.json`, `manifest.json`: final render and format/source records.

Self-review inspected the actual stills before rendering: platform mark integrity, caption/transcript distinction, legibility, type bounds, output claim and loop endpoints. The coordinating agent was sent both final layout stills for independent review. The website's playback/loading/reduced-motion behavior belongs to the root homepage task.

## Reproduce

```sh
cd services/video
/Users/mustafaalfredji/.nvm/versions/node/v24.18.0/bin/node node_modules/typescript/bin/tsc --noEmit
/Users/mustafaalfredji/.nvm/versions/node/v24.18.0/bin/node src/films/home-content-flow/stills.mjs Home-Content-Desktop 0 60 150 269
/Users/mustafaalfredji/.nvm/versions/node/v24.18.0/bin/node src/films/home-content-flow/stills.mjs Home-Content-Mobile 0 60 150 269
/Users/mustafaalfredji/.nvm/versions/node/v24.18.0/bin/node src/films/home-content-flow/stills.mjs Home-Repurpose-Desktop 0 80 150 269
/Users/mustafaalfredji/.nvm/versions/node/v24.18.0/bin/node src/films/home-content-flow/stills.mjs Home-Repurpose-Mobile 0 80 150 269
```

Render each composition with `remotion-cli.js render src/films/home-content-flow/index.ts <Id> <asset-path>/<layout>-master.mp4 --crf=16 --concurrency=2`. Current Node is explicit because the existing npm subprocess environment found a legacy Node binary during the previous topic-map task. No dependency changes were made.
