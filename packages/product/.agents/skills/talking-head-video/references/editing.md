# Editing

## Ingest

`npm run take -- <file> <slug>` normalizes to 30 fps, makes a contact sheet, detects silences/faces and transcribes words. Audio-only input creates a voice-over without faces. FFmpeg is required; video faces use Apple Vision/`xcrun swiftc`. Whisper downloads on first use. `--no-transcribe` needs supplied captions; `--model medium` selects a multilingual model whose alignment must be checked.

Use a safe lowercase/digit/hyphen slug. Pass ordinary local file paths; inherited scripts contain shell calls, so improve argument handling before exposing them as a service. Inspect `takes/<slug>/sheet.jpg` and `src/films/talk/<slug>/take.json`. Check names, numbers, word joins and starts after pauses against the actual recording.

## Phrases and framing

`resolveBeats` searches forward; every `from` and `at(phrase)` must exist in its intended beat. Use unique phrases, not a generic word that matches later. Re-check anchors after every transcript revision. Estimated script times are only a draft.

Use full for speaker hooks, split for demonstrations, a modest zoom for emphasis, or faceless visuals for narration. A framing move around 16 frames at 30 fps is a starting point. Check hair, hands, captions and title at the move's midpoint. Median face crop is not full motion tracking.

Give the end card/sound a tail beyond the last word; freeze/fade the presenter if needed. Don't leave the final caption hanging into silence.

## Multiple takes

```bash
node scripts/aroll.mjs <slug> --print
# Write/review src/films/talk/<slug>/aroll.json
node scripts/aroll.mjs <slug> --review
node scripts/aroll-picker.mjs <slug>
node scripts/aroll-picker.mjs --serve 5178
node scripts/aroll.mjs <slug> --original <recording>
```

The picker exports choices to copy into `aroll.json`; it does not write source edits automatically. Keepers are user choices. `pick: null` drops a line; `skip` can cut a restart. Start around 220 ms between sentences/90 ms within a carried sentence, then listen.

Optional gaze sampling uses `gaze.swift` on macOS. Avoid prompter glances without clipping spoken words. Check joins for sync, consonants, repeated starts, content mismatch and ambience changes. Check phone MOV rotation. Whisper can invent words from breaths: verify by ear before cutting them.

## Narration/audio

Use the same word-timed model for narration. `src/lib/Warp.tsx` can pin visual timing moments to words; keep speed changes modest and stretch holds before squeezing entrances. If written copy and voice disagree, use the actual narration.

`setup-enhance` installs optional DeepFilterNet; `take --enhance --atten 12` limits ambient removal. Compare by ear, not just noise measurements. Don't enhance a clean lav by default. Optional external services need authorized credentials.
