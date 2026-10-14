# Showreels: handoff

These are three 10 s, 9:16 motion showreels (1080×1920, 30 fps, 300 frames each), built
only from the scene kit (`src/kit`, see `KIT.md`). They're craft demos, not product films.
They put no data on screen, so there is no facts file.

| Composition | Look | Beats |
|---|---|---|
| `Showreel` | light (house) | Physics. (Drop) → Rhythm. (Pulse) → Depth. (Tunnel) → Type. (Stack) → Speed. (Slam) → Mark |
| `Showreel-Night` | night | Draw. (Draw) → Orbit. (Orbit) → Flip. (Flip) → Split. → Reveal. (Split) → Mark |
| `Showreel-Electric` | electric | "Bring your AI. / We bring / the memory." (Lines) → Bounce. (Drop) → Deeper. (Tunnel) → Faster. (Slam) → Mark |

Each word acts out the craft it names. Hard cuts between beats. The mark takes whatever is
left of the 10 s (`withMark` in `Showreel.tsx`).

## History

- **2026-09-26:** v1 of `Showreel` (light) was built as standalone scenes. Frame 0 was
  empty until the ball was dropped from lower and started 5 frames into the fall. The first
  second has to hook.
- **2026-09-27:** Mustafa asked for "reusable scenes … different styles, different looks,
  maybe one dark themed". The six beats were generalised into the kit (text + theme, any
  canvas). Six new choreographies and three looks were added, and the night and electric
  reels were cut from them. The light reel was checked with stills against v1 and matches
  it.
- **Split:** the cut halves first overlapped the incoming word for a few frames and read as
  a mess. The halves now leave in 9 frames and the new word rises 6 frames after the cut.

## Commands

```bash
npx remotion render src/index.ts Showreel-Night out/showreel-night.mp4 --crf=16
ffmpeg -v error -y -i out/showreel-night.mp4 -c:v libx264 -crf 25 -preset slow -c:a aac -b:a 160k -movflags +faststart out/showreel-night-review.mp4
npm run stills -- Kit-Catalogue-night 45 90 140 180 215 245 280 335 390 450 500 575 650
```

## Sound

Only the house ASMR kit and the Mixkit whooshes in `public/sfx`, with no music bed.
Measured: light and electric mean −33 dB / peak −8.7 dB; night −35 dB / −11 dB.
