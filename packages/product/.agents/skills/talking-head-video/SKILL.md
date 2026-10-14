---
name: talking-head-video
description: Turn any presenter's recording or voice-over into a branded Remotion video with verified transcripts, phrase-timed graphics, captions, framing, take selection and audio review. Use for MP4/MOV edits, reels, Shorts, A-roll, subtitles, split screen, zooms, cutaways or speech enhancement.
---

# Talking-head video

Load `product-video` too. Read the current product config, active `VIDEO_GUIDELINES.md` and `OPERATING_GUIDE.md` when present, and the film brief. Use the speaker's actual words and the target product's identity. Treat former presenters' preferences, films and statistics as historical examples, not universal requirements. Preserve answered brand context; use `setup-video-guidelines` for setup changes.

1. Inspect the supplied media: raw takes, a finished A-roll cut, or narration. Preserve an already edited cut unless recutting is requested. Read [editing.md](references/editing.md).
2. Ingest with `npm run take -- <recording> <slug>`. Video face detection requires macOS/Xcode command-line tools; transcription downloads whisper.cpp/models. Use `--model medium` for multilingual recordings instead of the English-only default.
3. Check `src/films/talk/<slug>/take.json` against the recording. Correct names, figures and word times without substituting a historical brand. Label estimated script timings as drafts and re-align when the recording arrives.
4. Read [story.md](references/story.md). Give each idea a specific visual or real product demonstration. Anchor beats to unique phrases actually spoken; use `resolveBeats` and `beatAt` in `src/films/talk/lib.ts`. The inherited resolver is English-oriented: adapt/test normalization before using other scripts/languages. Never silently match a phrase in the wrong beat.
5. Create the film in `src/product/films/<slug>/` with local edit, facts and handoff. Reuse transcript/crop math where appropriate. The archived `TalkFilm` and talk graphics still contain the old theme: adapt those before use; changing the product config does not automatically rebrand them.
6. Choose full, split, zoom or faceless per beat. Keep the face clear; use the actual recording's face boxes for title/crop placement. Use a modest zoom and brief framing moves, delaying graphics until a camera move ends.
7. Use plain phrase captions by default, word captions when useful. Preserve clauses, inspect wrapping, and adapt fonts/direction for the language. Do not promise the inherited English caption behavior works for every language.
8. Keep speech intelligible. Enhance only when requested and needed; compare original/processed audio by listening. Mix supplied/requested music below speech, with sound events aligned to words/actions.
9. Typecheck the active entry, inspect stills at phrase landings/camera changes, then review a motion/audio clip. Check clipped words, sync, joins, face cropping, subtitles and a readable end card. Record feedback in the film's handoff.

## Limits

Actual recordings are required and not bundled. Face/gaze detection uses Apple Vision. Archived talk layouts and graphics need adaptation for another canvas/brand. Median face crop is not full motion tracking. Person matte is a one-frame utility, not a finished green-screen pipeline. The neutral/faceless starter runs independently of these tools.
