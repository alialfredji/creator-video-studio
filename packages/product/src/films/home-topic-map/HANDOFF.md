# Homepage topic map — quiet product loop

Created 2026-10-04 for the homepage missing-context section (MS-635). This is a silent product visualization, not a new launch film. The current homepage hero and full demo film remain separate.

## Storyline and authorization

Mustafa requested “the topics map visualization”, showing how keywords cluster into topics and coverage, and explicitly suggested a short quiet Remotion MP4. The working sequence is therefore the requested one: keyword cells gather into their topic honeycombs; real coverage fills the cells; a real keyword becomes the focus; the frame returns to the first state for a smooth repeat.

- 0–2.4 seconds: the real keyword hexes gather from a scattered state into their existing subtopic honeycombs. One real keyword label anchors each desktop group.
- 1.9–3.9 seconds: stable product coverage shades fill the actual keyword cells; light or uncovered cells remain light.
- 3.5–7.5 seconds: the real `ai content` keyword is highlighted, with the factual `Covered` state. No numeric post counts or performance statistics are displayed.
- 8–9 seconds: the map returns to its initial scattered state. First and last composition frames share the same positions, colors and text.

There is no music, SFX or audio stream. No autoplay sound is possible from these files.

## Data and product semantics

`data.ts` is the facts file. It imports `src/data/topic-universe.json`, the real approved launch-film `map_topics global, keywordLimit 500, compact` snapshot built 2026-09-21 for Mustafa Alfredji.

The selected subtopics and every keyword belonging to them are genuine:

- `ai tools and workflows`
- `content strategy and growth`
- `creator economy and content creation`

The highlighted labels are `ai content`, `creator growth` and `brand deals`, shown with readable UI capitalization. There are no on-screen numbers, creator names or view multiples. Coverage is still computed from the actual snapshot post counts, without inflating sparse business-topic coverage into deep coverage.

The first rendered revision used relationship and emotional-safety topics from the approved film. Mustafa then explicitly redirected the subject matter to founders, skilled creators, social-media coaches and managers: earning, growth and using AI. The actual snapshot contained the three suitable business groups above, so fictional keywords or coverage data were unnecessary. That first asset revision is retained in `topics/v1/` for history; it is not used by the homepage. The coordinating root agent independently reviewed and accepted the final desktop and mobile frame 150 before the final render.

Coverage uses the current product's **post depth**, copied from `connect-web/app/pages/DashboardPage/components/TopicsPanel/lib/hex-style.js`: one post is the lightest tier; two or three posts the next; four to seven the next; eight or more the deepest. Their blue opacity ramp is `0.30 / 0.55 / 0.78 / 1`. Keywords without a post count retain the gap outline. This intentionally does not use the launch film helper's performance quantiles.

The real hex geometry, spacing, ordering and cluster memberships come from shared `lib/TopicUniverse.ts`. The three selected groups are re-laid into a focused homepage composition. Scattered positions and motion paths are demonstrative, not an assertion about the backend's processing sequence.

## Layout and house direction

- Desktop is 1200×900 (4:3), three full honeycombs with genuine subtopic labels.
- Mobile is a separately laid-out 900×900 canvas, focused on one large honeycomb. It does not shrink the desktop overview and keeps the word and tooltip readable at a 356-pixel display width.
- BR Sonoma is loaded behind the existing shared font delay; white/ice-blue ground, restrained blue glow, real product blue, thin rings and generous white space.
- The label and coverage legend overlapped in the first mobile still review. The cluster scale and vertical position were corrected before render.
- No launch scene, shared helper or shared font code was modified. Only an independent folder was added to `Root.tsx`.
- The recent Content World Smart Segment image was rejected by Mustafa for this use; it is not part of this clip. The initial love/relationship example was also rejected and replaced with the actual business topics above. No connection graph, stock image, 3D prop or editorial treatment is used.

## Outputs

Canonical originals and deployment derivatives live only in `packages/assets/marketing/home-intelligence/topics/`:

- `topic-map-desktop-master.mp4` and `topic-map-mobile-master.mp4`: Remotion H.264 masters, 270 frames / 9 seconds, 30 fps, CRF 16.
- `topic-map-desktop.mp4` and `topic-map-mobile.mp4`: optimized H.264, 4:2:0, CRF 25, slow preset, faststart, no audio.
- `topic-map-desktop-poster.jpg` and `topic-map-mobile-poster.jpg`: rendered frame 150 (five seconds), suitable for reduced motion / media fallback.
- `review-desktop.jpg`, `review-mobile.jpg`, `review-mobile-356.jpg`: reviewed still proofs.
- `probe.json`: metadata and file size verification.
- `manifest.json`: current revision, source boundaries and final output list.
- `render-desktop.log`, `render-mobile.log`: successful final Remotion render logs.
- `v1/`: rejected relationship-topic revision, retained only as history.

The coordinating homepage task copies only the optimized MP4s and posters to website public assets. Masters are retained as originals.

## Reproduce

The shared npm-script environment finds a legacy Node binary during subprocess execution on this host. The explicit current Node executable avoids that existing environment issue, without changing package scripts or dependencies:

```sh
cd services/video
/Users/mustafaalfredji/.nvm/versions/node/v24.18.0/bin/node node_modules/typescript/bin/tsc --noEmit
/Users/mustafaalfredji/.nvm/versions/node/v24.18.0/bin/node scripts/stills.mjs Home-TopicMap-Desktop 0 45 95 150 269
/Users/mustafaalfredji/.nvm/versions/node/v24.18.0/bin/node scripts/stills.mjs Home-TopicMap-Mobile 0 45 95 150 269
/Users/mustafaalfredji/.nvm/versions/node/v24.18.0/bin/node node_modules/@remotion/cli/remotion-cli.js render src/index.ts Home-TopicMap-Desktop ../../packages/assets/marketing/home-intelligence/topics/topic-map-desktop-master.mp4 --crf=16 --concurrency=2
/Users/mustafaalfredji/.nvm/versions/node/v24.18.0/bin/node node_modules/@remotion/cli/remotion-cli.js render src/index.ts Home-TopicMap-Mobile ../../packages/assets/marketing/home-intelligence/topics/topic-map-mobile-master.mp4 --crf=16 --concurrency=2
```

Encode deployment copies with `ffmpeg -an -c:v libx264 -crf 25 -preset slow -pix_fmt yuv420p -movflags +faststart`. The clip remains silent independently of the user's mute setting.
