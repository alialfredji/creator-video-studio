# Architecture and project contract

## Layout

- `projects/<id>/project.json`: runtime settings for one video; `BRIEF.md`: source facts, creative decisions and review.
- `brands/`: reusable brand context. Profiles do not automatically override projects.
- `scripts/`: shared project validation, catalog, creation, Studio, rendering and verification.
- `packages/product/src/studio/`: neutral product, explainer and basic talking-head entry.
- `packages/product/src/product/`: inherited configurable product template.
- `packages/product/src/films/`, `src/kit/`, `src/lib/`: opt-in legacy examples and techniques.
- `packages/modern-builder/`: intact authored collection, assets, tests, scripts and craft guidance.
- `out/<id>/`: ignored exports and machine-readable verification.
- `.cache/`: ignored render props snapshots.

One install aligns React 19.2.3, Remotion 4.0.535 and TypeScript 5.9.3. The root lockfile controls versions. Packages retain their own asset roots and entrypoints, preventing path collisions. Root commands route automatically; this is a shared workflow above two collections, not a single merged scene engine.

## Project fields

- `version: 1`, unique lowercase-hyphenated `id`, `title`.
- `mode`: product, explainer, talking-head or modern-builder.
- `format`: vertical (1080×1920), wide (1920×1080), square (1080×1080).
- Neutral modes: `config` follows the inherited product/brand/video schema. Product proof must be a sourced record or null.
- Explainer: `scenes` with headline, body, seconds and optional steps.
- Talking-head: `recording` with a local media path, seconds, optional objectPosition and timed captions.
- Modern Builder: `composition` selects an allowlisted, fixed-format authored film.
- `brandProfile` and `example` are optional context metadata.

All supported outputs use 30 fps. Product duration follows reading-time budgeting; explainer duration follows scene seconds; recording duration is explicit. Preview renders at half resolution with the same timeline. Final outputs are H.264 MP4. The examples are silent except the existing scored collection and user recordings with sound.

## Agent workflow

Discover → choose/copy project → establish facts → script/storyboard → assemble assets → render stills/preview → creator review → final export → verify → record results. Default to a small first preview and build complexity after the message works.

Use inherited skills for craft, translating original paths into their package. Current root AGENTS.md owns routing and project isolation. Do not silently mutate the old active product.config.json to select a project.

## Extension rule

Promote an archived component only after replacing brand/data assumptions, documenting dependencies, checking its intended formats and rendering an example. Preserve old compositions while extracting shared primitives. Add manifest fields only with validation, rendering support, a creator explanation and tests for meaningful failure cases.

The command layer is a future dashboard integration point. A dashboard will still need explicit job state, cancellation, project persistence and file upload handling; the current synchronous CLI does not provide a queue.
