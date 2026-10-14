# oct12-a: "No idea what to post" (Claude + Mysocial idea workflow)

Recording `F83E8913-B290-471C-BFF6-DB13C3CC3C3D.MP4` (AirDrop, 2026-10-12): 1440×2560 HEVC 30 fps,
4:07, lav mic indoors. Mustafa: "the audio is already high quality", so no `--enhance`; speech is
only levelled to −16 LUFS (it came in at −28).

## Where it is

Stage 1, the A-roll cut, and nothing else yet (Mustafa: "just start with the A-roll cut and nothing
more … after that we start with creating the graphics and the B-roll").

- `aroll.json`: 17 lines, 59 takes, written from `node scripts/aroll.mjs oct12-a --print`
  (envelope utterances, each transcribed alone). `pick` is the last complete take of each line;
  Mustafa approved them as they are ("go with ur picks", 2026-10-12).
- `out/oct12-a-takes.mp4` (review, 3:16): every take with the silences cut, labelled "1H" (line 1,
  take H), the suggested take in blue. Rendered before the line-order and frame fixes in
  aroll.mjs, so it plays in recording order and skips a frame at some cuts; only used for picking.
- **A-roll v3 done**: `public/takes/oct12-a/aroll.mp4` (git-ignored), 52.2 s, 1440×2560 from the
  original, 1566 frames every 1/30 s, −16.4 LUFS, TP −1.5. Review copy
  `out/oct12-a-aroll-review.mp4` (20 MB), sent 2026-10-12. v1 (no gaze trim, 1H/5D/16D) kept as
  `aroll-v1.mp4`; v2's aroll.json as `takes/oct12-a/aroll-v2.json`.
- v3 = aroll.mjs's set pauses (his oct12-b cut-2 note: a breath before each new sentence, no air
  inside one): 220 ms before a sentence, 90 ms when the line runs on. Take ranges widened to the
  convention: previous utterance's end + 60 ms to the next one's start − 60 ms; mid-utterance
  splits kept.
- Open choice: 15D ("from the mobile phone or the web app") glances at the teleprompter mid-line
  and leaves "Try it…" only ~90 ms of on-lens pause; 15C ("from the phone") is clean.
- v2 applies his oct12-b notes here too: no teleprompter glance at a take's end, no restart inside a
  take. `takes/oct12-a/gaze.jsonl` (out/gaze) trims each piece to the frames his eyes are on the lens;
  a verbatim pass found no restarts in the picks. Gaze changed three picks: 1H → 1E (the only hook
  take with no flag; 1H looked away 7 frames before its last word), 5D → 5C, 16D → 16C. What a cut
  can't hide is in `takes/oct12-a/aroll-cut.json` `flags`; the one that shows is 13A (eyes leave
  4 frames before "Mysocial" ends, only take): cover it with a graphic or a camera move.
- Next: graphics and B-roll. Ingest `aroll.mp4` as the film's take
  (`npm run take -- public/takes/oct12-a/aroll.mp4 <slug>`, no `--enhance`: he says the lav audio
  is already good), then beats per the talking-head skill.

## What the takes taught (2026-10-12)

- Whisper's whole-take transcript is unusable for finding takes when lines repeat: segment times
  drifted by up to 3.6 s ("Open Claude," 2.7 s early) and repeated takes were merged. The envelope
  finds the utterances exactly; each utterance transcribed on its own gives the words.
- Per-utterance whisper can still swallow a restart inside one utterance (9B/9C: "and what
  questions, and what questions are they still asking" came out as one clean line). The tell is an
  utterance much longer than its words; split at the deepest envelope dip.
- Lines he re-recorded only half of (the hook's pickups, "and show me the videos…", "using your
  experience and your voice") are their own lines, so any first half can go with any second half.

## Media moved out of public/ (2026-10-12)

Every stills/render bundle copies the whole of `public/`, and with 8 scene agents running it
filled the disk. No film plays oct12-a, so its media now lives in the git-ignored `takes/oct12-a/`
(`source.mp4`, `aroll.mp4` = v3, `aroll-v1.mp4`). To re-run `scripts/aroll.mjs` or build a film on
it, move `source.mp4` (and `aroll.mp4` for a film) back to `public/takes/oct12-a/`.
