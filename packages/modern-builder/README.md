# Remotion Graphic Studio

A reusable motion graphics repo with an original 30 second film about turning scattered work into a repeatable system. Inspired by the supplied teal-water and duck reference: oversized serif typography, a tactile mascot, a camera dive, and connected workflow animation.

It also includes two portrait Modern Builder videos: a 30 second blue sketch explainer and a 15 second blue-and-white newsletter promo with a rotating phone. Both feature Ali's supplied builder character and a driving electronic soundtrack. Read [the portrait style guide](docs/modern-builder-styles.md) and [character revision guide](docs/character-blue-revision.md) for the references, copy, and editing points.

The current character performs with articulated arms, independently tapping fingers, blinking, gaze, head motion and expressions. Read [the living avatar guide](docs/living-avatar.md). Preview all six actions with `npm run avatar:preview` or choose `AvatarActions` in Studio.

## Start

Use Node 24 or newer and FFmpeg. Fonts and character art are bundled. The first setup downloads the licensed music track from its recorded source, then prepares local audio.

```sh
npm ci
npm run setup
npm run dev
```

Open the address printed by Studio, normally http://localhost:3210. Choose `ScatteredToSystem`. Each story beat also has its own scene preview.

## Render

```sh
npm run check
npm run stills
npm run preview
npm run render
npm run verify
```

The final file is `out/scattered-to-system.mp4`: 1920 × 1080, 30 fps, exactly 30 seconds, H.264 with stereo AAC. `out/poster.png` provides a cover. Verification needs FFmpeg; rendering uses Remotion's own tooling. All artwork, fonts, and audio are local. No service account or generator key is needed.

For the new portrait videos:

```sh
npm run styles:stills
npm run styles:preview
npm run render:styles
npm run styles:verify
```

Outputs are `out/styles/modern-builder-living-avatar-sketch.mp4` and `out/styles/modern-builder-living-avatar-blue.mp4`, both 1080 × 1920 at 30 fps with stereo AAC. Append `-- SketchBuild` or `-- BlueFieldNotes` to a render command to work on one video. Earlier exports remain under their original filenames.

## Reuse

- Read [the production workflow](docs/workflow.md) for commands, editing points, and agent prompts.
- Read [the creative brief](docs/creative-brief.md) for story, timing, and visual intent.
- Read [the reference analysis](docs/reference-analysis.md) for observed techniques and the adaptation.
- Read [asset provenance and prompts](docs/assets.md) for the shipped artwork, fonts, and soundtrack.
- Agents start with [AGENTS.md](AGENTS.md); project skills and official Remotion skills are in `.agents/skills/`.

`src/scenes/` owns copy. `World.tsx` owns camera and mascot movement. `WorkObjects.tsx` owns the task-to-system transformation. `story.mjs` owns shared timing, colors, task labels, sound cues, and review frames. The score is generated deterministically with `npm run audio`.

The character is a layered cutout, not a rigged 3D model. The water uses a photographic plate with additional motion. These choices keep the production lightweight and portable; they can be replaced without rebuilding the typography and workflow graphics.

Dependencies and agent skills are pinned locally. `out/` is ignored; reproduce renders from the tracked source and assets. The repo is private/unlicensed by default; dependency, font, and vendored skill licenses retain their respective terms.
