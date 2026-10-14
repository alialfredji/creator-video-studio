# Living avatar

Ali requested actual character performance: visible typing, moving pointing gestures, and a character that feels alive alongside the other motion graphics. The current portrait films use an articulated 2D rig rather than switching static whole-body sprites.

The rig preserves the supplied character's swept dark hair, warm skin, large dark eyes, black outfit and light sneakers. A locally generated head plate preserves his face and hair. Eyes, lids, hands, sleeves, trousers and shoes are individually animated vector layers. The earlier sprite sheet remains as an identity reference and in the prior Git revision.

| Action      | Visible performance                                                                                                                             |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `laptop`    | Alternating wrist lifts, independently flexing fingers, gaze down at the laptop, head movement, blinking, keyboard feedback and screen activity |
| `point`     | Arm reaches, elbow bends, index finger extends, gaze follows the gesture, then the arm returns                                                  |
| `wave`      | Arm lifts, wrist waves, fingers flex slightly, head tilts and eyes blink                                                                        |
| `think`     | Hand moves to chin, eyes glance upward, head tilts and hand returns                                                                             |
| `approve`   | Arm presents a thumbs up and the head nods                                                                                                      |
| `celebrate` | Both arms lift and pump, the body bounces, and the mouth smiles                                                                                 |

`src/styles/character-motion.mjs` controls the performance. `solveArm` uses two-bone inverse kinematics, preserving upper-arm and forearm lengths. The keyboard hands use different cadences and phases. Blink offsets vary between actions. `BuilderCharacter.tsx` renders the separate parts; changing its `pose` selects an action, not a new flattened image. All animation derives from time passed by Remotion, and no browser timers or CSS transitions drive the rig.

The sketch prototype scene now shows continuous typing. The opening points toward the idea; learning and review use thinking and approval. The brand ending celebrates. The phone promo uses pointing, waving, typing and celebration. The blue palette, music and durations remain as approved.

Run `npm run avatar:preview` to render the six-action performance review, or select `AvatarActions` in Studio. Run `npm run avatar:still` for a review still. The action review is silent so it is easy to assess movement. `npm run render:styles` renders both finished portrait films. For one film, append `-- SketchBuild` or `-- BlueFieldNotes`. Current files are `modern-builder-living-avatar-sketch.mp4` and `modern-builder-living-avatar-blue.mp4` under `out/styles/`.

Review motion at both the large action-review size and its final in-scene size. Check finger visibility on the keyboard, arm/hand attachment, blink cleanup, text occlusion, joint continuity, and the closing hold. `tests/character.test.mjs` checks constant bone lengths, clamped reach, independent wrist motion, and blink closure/reopening. This is a reusable illustrated 2D performance system; it does not provide 3D body rotation or lip-sync speech.

Rendering is local and deterministic from the committed head plate and code. No generation account is required to recreate an export. Art generation is only needed when deliberately changing character identity. Sources and prompts are recorded in `docs/assets.md`.
