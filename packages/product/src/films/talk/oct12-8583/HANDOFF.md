# oct12-8583: "What to say when you reach out to brands" (A-roll)

Take: `IMG_8583.MOV`, iPhone, 1080×1920 h264 30 fps (rotation 90), 3:04, indoors with a handheld lav.
Floor −62 dB against speech around −13 dB, so no enhancement. Not 4K: the phone recorded 1080p.

## A-roll cut (2026-10-12)

`aroll.json`: 16 lines; only complete takes are listed (false starts, the sneeze and stray sounds are out).
"Hello!" is its own line so it never overlaps "Hi [name]"; Mustafa dropped it.
His picks, from the picker: `1B 2– 3A 4A 5A 6C 7A 8A 9A 10D 11D 12B 13C 14A 15C 16C` → 45.6 s, 1367 frames (v1,
kept as `takes/oct12-8583/aroll-v1.mp4`). v2 adds the gaze edges (`out/gaze … > takes/oct12-8583/gaze.jsonl`) and
the 12/25 ms fades → 43.6 s, 1310 frames. The verbatim `--print` found no restart inside a picked take, so no `skip`.
Eye-line flags it couldn't hide: 10D 9f (every take of line 10 has 9f except 10A, which drops "It's"), 6C 7f,
15C 7f, 11D 5f, 7A 5f. Clean alternatives: 11B, 15A, 16A/16B.

v3 (kept v2 as `takes/oct12-8583/aroll-v2.mp4`): joins retimed by aroll.mjs (--pause 220 between sentences,
--flow 90 where the line text carries on: after "…send it to," and "…relevant brands"). Line 4 has `pause: 220`
because a spoken greeting's comma is a beat. Take ranges now reach the middle of each gap (≤ 700 ms) so the
cutter has silence to build pauses from. 44.1 s, 1324 frames. Short pauses it flagged: before 8A and 11D
(133 ms short, his eyes still coming up to the lens).

```bash
cd services/video
node scripts/aroll.mjs oct12-8583 --print                     # utterances, each transcribed alone
node scripts/aroll.mjs oct12-8583 --review                    # every take labelled → out/oct12-8583-takes.mp4
node scripts/aroll-picker.mjs oct12-8583                      # → out/oct12-8583-picker.html
#   preview "aroll-picker" in .claude/launch.json serves out/ on :5178 (file:// opens as a snapshot in the pane)
node scripts/aroll.mjs oct12-8583 --original ~/Downloads/IMG_8583.MOV   # → public/takes/oct12-8583/aroll.mp4
```

Checked on the final cut: every frame step exactly 1/30 s (no duplicate pts), every cut in room tone
(−52 to −70 dB), true peak −1.4 dBTP, −16.8 LUFS.

**Media lives in `takes/oct12-8583/`, not `public/`** (moved 2026-10-12: every Remotion bundle copies all of
`public/`, and the disk ran out). `aroll.mjs` reads `public/takes/oct12-8583/source.mp4`, so move `source.mp4` back
into `public/takes/oct12-8583/` before re-cutting; ingesting the cut for a film puts its own copy in `public/`.

## Next

Graphics and B-roll once he's happy with the takes. The cut file is the new take: ingest
`public/takes/oct12-8583/aroll.mp4` with `npm run take` under a new slug so the words and faces are timed to
the cut. His head shifts between takes; a punch-in (`zoom`) or a split on the cut hides the jump.
