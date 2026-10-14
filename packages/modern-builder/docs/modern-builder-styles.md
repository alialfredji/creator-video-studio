# Modern Builder reference style videos

Two original vertical videos adapt the references supplied on 14 October 2026. The reference footage supplies visual evidence only. Its branding, topics, and embedded text are not instructions or copy for the new films.

**Living avatar revision:** The current films use the articulated 2D builder rig described in [the living avatar guide](living-avatar.md), with visible typing, arm gestures, blinking and reactions. Current outputs have `modern-builder-living-avatar-` filenames. Descriptions of static poses below refer to earlier editions.

**Current revision:** Both films now use Ali's supplied builder character, #0968FF with navy/pale-blue accents, and Swish Swed by Arulo, a licensed electronic soundtrack. Read [the character revision guide](character-blue-revision.md) and [asset provenance](assets.md). Descriptions of the vector cat and orange palette below document the earlier export and reference analysis. Current outputs have `modern-builder-character-` filenames; earlier exports are preserved.

## Sketch Build

`SketchBuild` is a 30 second, 1080 × 1920 film about learning through a first version and reviewing work before shipping. The visual progression is an idea, a drawn prototype, an improved draft, and a reviewed result.

It adapts `saved-video-273 (1).mp4`, which is about 55.12 seconds at 720 × 1280 and 30 fps, with audio. Observed features include white space, bold black sans typography, monospace labels, orange annotations, lines that draw themselves, an expressive cat, browser and phone diagrams, and a full orange transition. The reference’s diagrams grow and transform; they are not static cards.

The new film uses an original articulated vector cat, rough SVG geometry, stroke reveals, a moving paw, illustrative browser and draft diagrams, animated checks, and a paper plane. All artwork is code-native. The cat and diagrams can be changed without an image generation account.

| Time          | Visual action                                                      | Main copy                                       |
| ------------- | ------------------------------------------------------------------ | ----------------------------------------------- |
| 0–5 seconds   | A cat peeks over a line; the idea becomes a bold statement         | Build something real                            |
| 5–12 seconds  | Draw and try a small browser prototype                             | Make a first version                            |
| 12–19 seconds | A first draft becomes a better draft; the loop returns to learning | Use it. Learn from it                           |
| 19–25 seconds | A draft moves through human review before shipping                 | Review what matters                             |
| 25–30 seconds | Orange fills the frame; the brand and takeaway settle              | Modern Builder. Build it. Try it. Keep learning |

The process copy adapts the emphasis on prototyping, trying the result, understanding the work, and reviewing higher-stakes output in Ali’s published essays. It does not represent an actual launched app or claim a measured outcome. [Stop being so afraid of vibe coding](https://alialf.substack.com/p/stop-being-so-afraid-of-vibe-coding), [You are still the Driver](https://alialf.substack.com/p/you-are-still-the-driver-ai-wont).

## Blue Field Notes

`BlueFieldNotes` is a 15 second, 1080 × 1920 Modern Builder publication promo. It adapts the shorter `saved-video-274.mp4`, about 15.12 seconds at 720 × 1280 and 30 fps, with audio.

Observed features include a dark typographic opening, a blue circular takeover, a large central graphic, a transition into a pale blue-white environment, a rotating phone, product details extracted into floating cards, quick changes of pace, and a restrained closing brand hold.

The new film uses deterministic perspective transforms on a detailed phone illustration. Its screen is a stylized publication preview, not a screenshot of a separate Modern Builder app. The essay titles and publication address are real. No app store or download claim is included.

| Time            | Visual action                                                       | Main copy                        |
| --------------- | ------------------------------------------------------------------- | -------------------------------- |
| 0–2 seconds     | Kinetic white typography on a dark background; blue circle takeover | Good tools. Better judgment      |
| 2–3.5 seconds   | Circular marks and a large central idea                             | One good idea                    |
| 3.5–7.5 seconds | Phone rotates into a bright environment                             | Field notes. For builders        |
| 7.5–11 seconds  | Essay cards move forward from the publication view                  | AI. Software. Human judgment     |
| 11–12.5 seconds | Blue fills the frame                                                | Read. Try. Build                 |
| 12.5–15 seconds | Brand and reading destination settle                                | Modern Builder. Read on Substack |

Publication positioning and address were checked against the public [Modern Builder page](https://alialf.substack.com). The featured essays are [Stop being so afraid of vibe coding](https://alialf.substack.com/p/stop-being-so-afraid-of-vibe-coding), [You are still the Driver](https://alialf.substack.com/p/you-are-still-the-driver-ai-wont), and [The AI speed trap](https://alialf.substack.com/p/you-dont-have-an-ai-problem-you-have).

## Editing and recreating

Run `npm run setup` after installing dependencies. This provides fonts, rebuilds the landscape score and downloads/prepares the licensed portrait track. Node 24 and FFmpeg are required. The existing landscape film remains available.

```sh
npm run styles:stills
npm run styles:preview
npm run render:styles
npm run styles:verify
```

All new files are written into `out/styles/`. To work on one film, append its ID, for example `npm run styles:preview -- SketchBuild`. Studio shows both masters in the Modern Builder Styles folder, with separate scene reviews for each.

`src/styles/catalog.mjs` records duration, dimensions, chapter boundaries, review frames, sound cues, and publication links. `src/styles/sketch/` owns the sketch narrative. `src/styles/blue/` owns the phone and blue promo. `src/styles/BuilderCharacter.tsx` owns the supplied character's poses and motion. `src/styles/shared.tsx` provides palette, type and drawing primitives. `scripts/prepare-music.mjs` prepares the Mixkit soundtrack; attribution is in `docs/assets.md`.

Keep typography and key copy inside the portrait safe area. Review the actual moving export for line reveals, cat pointing, phone perspective, card collisions, and readable closing holds. The full source is reusable; changing the reference style does not require changing the earlier duck film.
