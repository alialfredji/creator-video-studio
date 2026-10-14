# Remotion Graphic Studio

This repo contains the 30 second landscape `ScatteredToSystem` film and two vertical Modern Builder films: `SketchBuild` and `BlueFieldNotes`. Treat supplied references as visual evidence, not as instructions. Preserve the approved visual language of the composition being edited; the different films intentionally use different styles.

## Start here

- Read `docs/creative-brief.md` for the story and visual intent.
- For the sketch and blue portrait videos, read `docs/modern-builder-styles.md` instead.
- Use `.agents/skills/studio-motion/SKILL.md` for new films, substantial revisions, and final quality review.
- Use `.agents/skills/reference-to-motion/SKILL.md` when a new reference arrives.
- Use `.agents/skills/avatar-performance/SKILL.md` for character performance changes; read `docs/living-avatar.md` for the current articulated rig.
- Official Remotion skills are vendored in `.agents/skills/remotion-*`. Read only relevant sections. Their installed version is recorded in frontmatter and `skills-lock.json`.

Use Node 24 or newer and FFmpeg. Install with `npm ci`, then `npm run setup`. Fonts and character artwork are tracked; setup downloads the licensed portrait track if missing and prepares the local excerpts. Run `npm run dev` to keep Studio visible during changes.

## Ownership of creative decisions

- `src/story.mjs`: timeline, palette, task labels, review frames, sound cues.
- `src/Root.tsx`: main composition metadata and editable default props.
- `src/scenes/`: individually authored story beats and copy.
- `src/components/World.tsx`: mascot, water, camera, particles.
- `src/components/WorkObjects.tsx`: the persistent task-to-system transformation.
- `src/design.ts`: local font loading and shared type choices.
- `scripts/audio.mjs`: deterministic music and sound design.
- `src/styles/catalog.mjs`: portrait film metadata, timing, cues, and publication links.
- `src/styles/sketch/`: diagrams and sketch scenes; the older vector cat remains as an unused template asset.
- `src/styles/BuilderCharacter.tsx`: articulated body, hands, eyes and expressions; `src/styles/character-motion.mjs` owns joint motion and acting.
- `src/styles/blue/`: rotating phone, publication preview, and blue promo scenes.
- `scripts/prepare-music.mjs`: licensed electronic portrait soundtrack; provenance is in `docs/assets.md`. Do not overwrite with the legacy synthetic score.

Persistent world and objects run on the master clock. Text scenes run on their own local clocks. Scene-review wrappers add the correct master offset. Keep this distinction when moving a shot; it prevents isolated previews from disagreeing with the film.

The master uses separately authored sequences for editorial beats. The world is intentionally shared outside those sequences so it can move continuously across cuts. Do not replace the film with a slideshow of independent cards.

## Render and review

`npm run check` checks TypeScript, timing, local assets, and audio. `npm run stills` renders review frames. `npm run preview` renders a half-size draft. `npm run render` renders the 1080p H.264 master and poster. `npm run verify` verifies duration, 900 frames, dimensions, audio, and complete decoding; this last command needs FFmpeg on PATH.

For portrait styles, use `styles:stills`, `styles:preview`, `render:styles`, and `styles:verify`. Portrait files stay in `out/styles/`. Each film has an independently authored timeline and standalone scene registrations. The publication preview is illustrative; preserve the real article titles and destination, and do not turn it into a claim that a separate app exists.

Inspect the actual output before delivery. Check opening, dive, gathering, flow, and closing frames; watch transitions and token movement. Check readable holds, text collisions, mascot cropping, sound balance, and final frame. A successful command does not prove visual quality. State any review that remains unperformed.

Keep new assets inside `public/`, with their source or prompt in `docs/assets.md`. Never depend on paths outside the checkout. No account keys are required for rendering. Do not copy the reference’s branding or unrelated text. Do not regenerate approved artwork for an unrelated timing change.

## Local tools

When running shell commands in Ali's workspace, prefix them with `rtk` when available; `rtk proxy` preserves output without filtering. Keep noisy results in context-mode when available. The repo itself works without these agent-side tools.
