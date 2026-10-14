# Library and brand boundaries

`src/product/` is independent of the archive. `product.config.json` controls brand/copy, supplied logo/image, sourced proof and timing. `Product-Reel` and `Product-Wide` share a semantic beat list with responsive layouts, text-only fallbacks, no old brand mark and no private media. Extend the starter for custom product demonstrations.

| Piece | Reuse | Adapt first |
| --- | --- | --- |
| `src/lib/read.ts`, `format.ts` | Reading time/formatting | Locale/reading speed |
| `SceneTrack.tsx`, `Scene.tsx` | Picture/audio separation | Theme/background dependencies |
| `Plate.tsx`, `RiseText.tsx`, `Warp.tsx` | Depth, entrances, retiming | Fonts, colors, copy |
| `src/kit/scenes/` | 12 choreographies | Theme, old logo, fonts/accents |
| `src/films/talk/lib.ts` | Phrase/crop/timing math | Language and canvas layout |
| `take.mjs`, `aroll.mjs`, `aroll-picker.mjs` | Ingest/cuts/take choices | Media/tools and transcript review |
| `src/films/answer/spec.ts` | Spec/timeline validation | Old-brand wording checks |

Read `src/kit/KIT.md` and a film's handoff for techniques. Old logo geometry, Mark/End, topic map, analytics and product-specific chat/data belong to the archived brand. Replace them with current assets/content before reuse; relabeling a borrowed logo is insufficient.

`src/index.ts` loads many historical films and absent recordings. Keep the active generic entry small. Changing the new config does not automatically rebrand the archive.
