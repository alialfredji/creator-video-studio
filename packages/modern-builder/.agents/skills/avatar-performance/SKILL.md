---
name: avatar-performance
description: Animate or extend Modern Builder's supplied character rig in this Remotion repo, with visible typing, reaching, facial reactions and scene-aware gestures. Use for avatar performance changes rather than ordinary typography or palette edits.
---

Read `docs/living-avatar.md` and preserve the supplied character identity and approved blue palette. The current `BuilderCharacter` is an articulated rig; a pose name selects a performed action. Keep its head plate local and reuse it when changing motion.

Give the character something to do in the scene. Typing needs visible fingers and wrist contact on a keyboard; pointing needs anticipation, elbow extension, gaze and a return. Whole-image bobbing or swapping flattened pose images does not satisfy Ali's requested character performance.

Keep action timing in `src/styles/character-motion.mjs` and rendering in `BuilderCharacter.tsx`. Respect fixed bone lengths and the existing reach clamp. Derive movement from Remotion time. For new actions, preserve articulation and avoid putting the hands behind props that hide the action. Keep the face plate clear of eye graphics so native lids can close without leftover outlines.

Use `AvatarActions` to inspect gesture cycles, then review at the final scene scale. Check text collisions after moving or enlarging the character. Run the joint/motion checks with `npm run check`, render the changed film, and verify its export. Preserve previous editions under their versioned filenames.
