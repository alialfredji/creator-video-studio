# Sound

Default to silent for the starter. Add tactile pops, ticks/swishes for actual landings, typing and camera moves when requested/useful; don't scan/chime on every object. Choose sounds for the current brand's tone.

`public/sfx/`, `src/lib/asmr.ts`, `Sfx` and `scripts/make-sfx.mjs` offer reusable material. Check original recording licences in the archive handoff for the new intended use. Regeneration overwrites synthesized files; preserve curated audio deliberately.

Use `SceneTrack`'s picture/audio separation: sound inside blur plays per sample; sound inside a short Sequence gets clipped at its end. Extend sound beyond scene cuts and provide a final composition tail.

Start speech near −16 LUFS integrated with true peak below −1 dBTP, then adapt to the destination. These are mixing defaults, not platform mandates. Use loudness measurement and listening; mean dB from `volumedetect` is not LUFS. Start music roughly 12–20 dB below speech and judge intelligibility on a phone. Don't reuse one volume multiplier for differently mastered tracks.

Align stings/drops to meaningful reveals. Read the music's structure before picking an offset; finish with a tail/fade. Store authorized local assets before rendering. Optional synthesis needs authorized credentials kept outside Git. Check the current Remotion licence for the intended organization rather than copying an old licensing rule.
