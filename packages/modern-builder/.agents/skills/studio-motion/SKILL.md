---
name: studio-motion
description: Create or revise studio quality motion graphics in this Remotion repo, with connected visual storytelling, local assets, integrated sound, and rendered review. Use for new explainer films or meaningful visual revisions, not ordinary unrelated React work.
---

Read the repository `AGENTS.md` and the relevant creative brief first. Use `docs/creative-brief.md` for the landscape duck film and `docs/modern-builder-styles.md` for the portrait sketch and blue films. For implementation conventions, route through the vendored Remotion skills.

## Design the transformation

Identify what visually changes between the opening and ending. Choose a persistent object or motif that carries the idea across shots. Build one representative transition before expanding a new film. Keep an existing approved style when the request is only a copy or timing change.

Treat typography as part of the composition. Preserve the target film's approved type choices: serif for the landscape water film, bold sans and monospace for the portrait reference styles. Give each shot a focal point, stagger supporting motion, and hold the result long enough to understand it. Effects must serve the visual action. Avoid generic floating dashboard cards and the same entrance on every element.

## Work with this architecture

The world and task transformation share a master clock. Editorial copy uses local sequence time. Update standalone scene offsets when changing the timeline. If changing duration, update the main composition, chapter plan, audio duration, render review frames, and verification assumptions together.

Keep independently editable scenes as separate JSX nodes and files. Use deterministic frame-based motion. Assets and fonts must resolve from `public/`. Reuse shipped artwork by default; a render must work without a generator account.

## Sound and delivery

For the current portrait films, preserve Ali's supplied character identity and #0968FF palette. Read `docs/living-avatar.md` for the articulated rig and `.agents/skills/avatar-performance/SKILL.md` when changing its acting. Read `docs/character-blue-revision.md` for the soundtrack workflow. Use `scripts/prepare-music.mjs`; the licensed track is not original generated audio, and its provider terms are recorded in `docs/assets.md`. A music-only revision can use `npm run styles:music` to preserve already rendered video frames.

Read `docs/workflow.md` for commands and review points. Align the main sound cues with actual motion events. If timing changes, rebuild the score. For narration requests, add a locally saved voice take with provenance; do not substitute a machine voice without describing it.

Run the checks appropriate to the change, render representative frames, and review a moving preview. For delivery, render the final master and verify it. Include the finished video, source repo, and any real limitations. Avoid claiming studio quality solely because a renderer succeeded.
