# oct12-b: "Turn Claude into a social media machine" (A-roll)

Recording `IMG_8581.MOV` (iPhone, 1080×1920 with a 90° display matrix, 30 fps, 4:30, indoors with a
handheld mic, reading from a teleprompter beside the lens). Ingested 2026-10-12 as `oct12-b`; 71
utterances, 13 lines, 42 usable takes in `aroll.json` (false starts and flubs left out).

```bash
cd services/video
out/gaze public/takes/oct12-b/source.mp4 > takes/oct12-b/gaze.jsonl     # already run
node scripts/aroll.mjs oct12-b --review                                  # out/oct12-b-takes.mp4
node scripts/aroll.mjs oct12-b --original ~/Downloads/IMG_8581.MOV       # public/takes/oct12-b/aroll.mp4
```

## His notes

- Cut 1 (2026-10-12): the tails showed him looking at the prompter after the last word, and 4A kept a
  restart ("here is the… here is the transcript"). "There should be a perfectionist approach to these
  cuts." Cut 2 ends and starts each piece on his eyes (gaze.jsonl) and skips the restart (`skip` on 4A).

- Cut 2 (2026-10-12): he took my picks ("I want the full video with your selected takes"), then: some
  joins had no breath before a new sentence, others kept too much air inside one sentence. Cut 3 cuts
  every join to a set pause (0.22 s new sentence, 0.09 s same sentence, `pause` per line in aroll.json:
  5 → 150, 8 → 120, 11 → 90, 12 → 80). Three sentence breaks stay at about 0.1 s (3B→4A, inside 4A,
  8B→9A): more pause there would show him reading the prompter.

## Cut 3 (42.2 s), my picks

1D 2A 3B 4A 5B 6A 7D 8B 9A 10B 11C 12F 13D. Picked for wording first, then for clean eyes at both ends.
What the cut can't hide (eye travel inside a first or last syllable):
- 9A "Give it your audience…": eyes still on the prompter for the first ~8 frames of "Give". The only
  full take of the line; cover that join with a camera move or graphic in the edit.
- 8B "…my own version?": eyes leave on the last ~5 frames of "version". 8A is worse (8 frames).
- 11C: eyes arrive ~7 frames into "Both". 11B ("in the web app and on the mobile phone") is clean.
