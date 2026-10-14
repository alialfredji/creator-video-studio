# Consolidation plan

## Outcome

One private, brand-neutral repository for product marketing, creator content, explainers, recorded presentations and authored motion design. A creator can browse examples, duplicate a project, describe changes to an agent, preview and export. An agent can discover the contract, validate inputs and reproduce outputs without relying on another checkout.

## Architecture decision

Use npm workspaces with one lockfile and aligned rendering dependencies. Preserve two source packages to avoid asset-path collisions and breaking authored films. Add a common project manifest and root commands above them. New neutral content uses a shared studio entry; Modern Builder retains its authored scene collection and original assets. The historical MySocial archive stays opt-in.

Brand, individual video and visual style are separate concepts. Each video owns its runtime settings; brand profiles supply reusable context, not hidden mutable global state. Copying a project is explicit. A revision should not change another project's copy or colors.

## Phase 1 — usable consolidation (current implementation)

- [x] Preserve both sources and record source commits.
- [x] Align dependency versions and add one reproducible install.
- [x] Add project discovery, project creation, Studio, still, draft, export and media verification commands.
- [x] Provide product, service, physical-product and educational examples, plus the existing Modern Builder compositions.
- [x] Add a neutral talking-head composition accepting user recordings and captions.
- [x] Document first-run setup, creator examples, prompts, assets and agent workflow.
- [x] Validate types/contracts, render representative previews and inspect representative frames.
- [x] Create and push the new private GitHub repository: https://github.com/alialfredji/creator-video-studio.

Acceptance: fresh install; catalog available; independent projects; readable previews; output metadata and decode checks; clear explanations for missing media; preserved source collections; documented limits.

## Phase 2 — deeper shared production

1. Validate ingest with Ali's real recording; check transcript accuracy, crop, cuts and caption timing. Preserve original audio/video; review selected takes before finalizing.
2. Generalize advanced archived graphics one component at a time. Remove embedded MySocial identity and data; add examples and visual checks before promotion.
3. Add reusable scene primitives (screenshots, screen recordings, comparisons, charts, phone/device demos), style catalog and layout-aware aspect-ratio variants.
4. Add a common audio mix configuration, soundtrack provenance, loudness targets and audible review. Integrate optional narration/generation providers behind explicit setup and cost choices.
5. Add campaign variants with explicit hook/CTA alternatives and per-variant review records. A short version needs an authored edit, not an arbitrary crop or speed-up.

Acceptance: product demo, narrated explainer, talking-head and character promo each completed with real supplied assets and creator feedback. Record exactly which components are reusable.

## Phase 3 — optional creator application

Build a local dashboard only after the workflows prove useful: project gallery, brand library, upload, editable brief/copy, storyboard approval, preview, render progress and export history. Reuse the manifest and command layer rather than building a second rendering system. Add job cancellation and persistent render state before any background queue. Publishing integrations are separate opt-in work.

## Deferred intentionally

Automatic script shortening, arbitrary style mixing, browser upload/dashboard, cloud rendering, scheduling/publishing, automated platform performance tracking, 3D avatar/lip sync and paid AI generation are not provided by this consolidation. Build them only against a concrete creator need.

## Verification record

Local validation on 2026-10-14, macOS, Node 26.11.1:

- npm install completed; one root lockfile generated. Node 24 is the declared minimum and the CI target.
- Nine project/validation tests passed, including project creation, overwrite protection, isolation and invalid captions/paths.
- Neutral entry TypeScript check and Modern Builder lint/TypeScript check passed.
- Thirteen inherited Modern Builder timing, character, asset and audio tests passed after setup.
- Complete previews rendered for software-launch (462 frames), educational-explainer (570 frames) and modern-builder-promo (450 frames). All passed dimensions, H.264, duration, frame count, 30 fps, expected audio-stream and full-decode checks.
- Full-resolution software-launch final export passed the same checks at 1080×1920.
- A two-second synthetic picture/tone fixture exercised the neutral recording renderer, two timed captions and audio export. It passed media verification. Reproduce with npm run smoke:recording. This is not evidence of transcript quality or real-person framing.
- Inspected representative rendered frames for the software, physical-product, service, education and Modern Builder promo examples. Gallery contains actual output frames. Full human playback/listening review remains before publishing finished creative work.
- The other catalog compositions were imported and checked structurally, not all re-rendered end to end during consolidation. Advanced archive typechecking and missing private assets are outside the supported entry.

Known dependency issue: npm audit reports 10 high-severity entries through the inherited development lint chain, rooted in the braces nested-pattern denial-of-service advisory (GHSA-vfj7-8cjw-p6xm), with no automatic fix offered at this validation. Rendering passed. Recheck upstream lint dependencies before exposing build/lint services to untrusted inputs; no hosted service is deployed here.

Next practical acceptance task: choose a real product or supplied recording, create a separate project, and validate the creative workflow with creator feedback. Phase 2 and Phase 3 remain planned work rather than completed features.
