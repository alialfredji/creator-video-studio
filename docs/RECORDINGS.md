# Recordings and captions

## Basic neutral workflow

1. Duplicate `recording-starter` with the root create command.
2. Put your video at `packages/product/public/takes/<slug>/source.mp4` (ignored by Git).
3. Set `recording.src` to `takes/<slug>/source.mp4` and `recording.seconds` to the actual duration. An agent can inspect it with ffprobe. The declared duration must match the intended exported segment; this basic composition does not implement take selection.
4. Set `recording.objectPosition`, e.g. `50% 40%`, for a manually selected crop.
5. Add ordered captions: `{"text":"Your words", "startMs":0, "endMs":1500}`. Captions must not overlap or extend past the recording.
6. Render a preview and check framing, caption readability, word accuracy and audible sound. Empty captions are allowed. No example transcript is invented for you.

The neutral composition plays the video with its audio, a small brand label and captions. It does not automatically remove pauses, detect a face or choose takes.

## Inherited advanced ingest

From the root: `npm run ingest -- /absolute/path/to/recording.mov my-recording`. This invokes the preserved product package's `take` tool, normalizes media, runs transcription and, for video, uses Apple Vision face detection. It downloads whisper.cpp/model dependencies and needs macOS/Xcode for faces. Audio-only narration follows a different path and is not a video input for the neutral talking-head component.

Read `packages/product/scripts/take.mjs` and the talking-head skill before using advanced options. Generated take metadata lives under the original package's `src/films/talk/<slug>/take.json`; raw/intermediate media live under its takes/public folders. An agent must transfer checked caption text/times and the correct source duration into the new project manifest. This bridge is manual in v0.1, not an automatic import command.

The inherited take picker, audio enhancement and branded advanced talk renderer remain available as source tools. Their presence does not mean the entire pipeline has been validated for your footage or other operating systems. The plan calls for a real-recording acceptance test next.

Do not commit private footage or transcripts by accident. New project manifests are tracked, so only include transcript text you intend to store in this private repository.
