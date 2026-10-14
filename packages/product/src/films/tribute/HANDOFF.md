# "Here's to the creators.": handoff

A 40.6 s YouTube ad (1920×1080, 30 fps, composition `Tribute`), cut to Mustafa's music. Ticket MS-861.

## The brief (Mustafa, 2026-10-12)

- "A 40 or 30 second YouTube ad that feels like Apple… no A-roll. There might be some voiceover, but not
  for everything. Text that comes in and things that are matching with the audio. That's the key."
- He rejected the first beat sheet, which opened on "Meet Mysocial." and walked the product. "I want it to be
  more like here's to the creators. The game changers… a tribute to the future, in the day where AI keeps
  trying to make everything automated. That's where the creative comes in: the artist, the thinker, the
  one who brings an idea from nothing."
- "Think big, imagine you were Steve Jobs making this… start immediately with the visuals. I trust you.
  Start multiple agents."

## Rejected: cut 1, type on black

Cut 1 was Apple-minimal: black frames, white lines landing one per bar, one blue dot as every full stop.
His verdict: **"This is so boring, so bad. It's not visual. I want it to be faster. I want it to be
visual."** Then: no video generations ("that's expensive"), but image generations are fine. The whole cut-1
source is archived (git-ignored) in `services/video/out/tribute-cut1-src/` and its render is
`out/tribute-cut1.mp4`. Don't go back to type on empty frames.

## Cut 2: picture-led and fast

Every frame is a full-bleed picture, from one of three sources:
- 18 generated cinematic stills (`stills.ts`);
- his own posts (`public/posts`, `data/memory.ts`);
- the product's own visuals (hex topic universe, Hit DNA helix, scan wall, Content World).

The picture changes every one or two beats and the camera never stops. Words are short supers over the
pictures, darkened or blurred underneath.

| Film beats | Scene (frames) | Line | Picture |
|---|---|---|---|
| 0–16 | Creators (250) | Here's to the creators. / The artists. / The thinkers. / The game changers. / Something out of nothing. | rush into the lens's blue glint on the drop; mic, strings and film on the beats; the blue paint drop as the full stop of "The artists"; the lamp; his TikTok in a ring light exploding into a wall of his posts; the pen's ink bead becomes the blue dot |
| 16–28 | Machines (188) | Machines can make anything now. / Except one thing. / The idea. | servers, robots, conveyor and screens on the beats, colour draining; the grey card grid floods the frame; a dead stop on black; the blue ink bloom erupts from the dot |
| 28–36 | Memory (125) | Every idea you've posted. / Remembered. | his posts burst out of the ink and stream past; a whip onto the scan wall, the beam colours each post; everything pours into the full stop; a dive into the dot |
| 36–48 | Understood (188) | Understood. / What moved people. | the hex topic universe lighting in cascades; the Hit DNA helix with his hit posts; a hyper-speed flight through Content World collapsing into a beam |
| 48–64 | ForYou (251) | Now give it to your AI. / It works for you. / Not instead of you. | the beam splits into the ChatGPT and Claude marks, which light up; studio lamps strike on the beats; white-out on the downbeat; his real next post (`nextIdea`) bursts out with his text cards; the empty chair waiting in front of a camera |
| 64–72 | Next (125) | Here's to what you make next. | the dawn studio; the line types itself onto the wall; the cursor falls into the blue full stop |
| 72–77.75 | End (90) | the Mysocial lockup · Bring your AI. We bring the memory. · mysocial.io | the room floods with light into the house ground; the dot flies into the mark |

Rules kept:
- No numbers, no third-party names or faces, no generated people. He and his co-founder appear only in his
  own posts.
- Brand marks are exact (`BrandGlyph`, `LogoMark`).
- Word lines (`word: true`, 1–2 words) hold 30 frames; sentences hold `readFrames`.

## The stills (`stills.ts`)

Higgsfield Cinema Studio Image 2.5, 16:9, 2k (2752×1536), 2 credits each: 36 credits for 18 (balance was
1,155). They are in `public/tribute/*.jpg` (git-ignored); the originals are in `out/tribute-stills-png/`
and each job id is in `stills.ts`.

The prompts ask for an Apple-commercial look: low-key light, deep blacks, no people, hands, text or logos.
Check every still for brand names: the first empty-chair still showed "ARRI" on the camera and was
regenerated.

## The music (`grid.ts`)

"Majestic AMBIENT Background Music Free Download.mp3", 130 s. **The licence is unconfirmed**: the title is
not a licence, so confirm the source before any paid launch. `public/music/majestic-ambient.wav`
(git-ignored) is the source decoded to 48 kHz with no EQ.

Map:
- 115.0 BPM (a beat = 15.652 frames); kick on 1 and 3, clap on 2 and 4.
- The film starts on the 88.35 s kick (the biggest section, 16 bars).
- The song plays straight through, never cut. Its outro is film beats 64–72; the drums stop on beat 72,
  where the logo lands, and the last chord rings out under the end card.

## How it was built

- One scene per file in `scenes/`, one agent per scene, six in parallel.
- Shared and frozen while they worked: `grid.ts`, `script.ts`, `look.tsx`, `stills.ts`.
- Each scene's helpers are in its own folder: `makers/` (Creators), `machines/`, `memory/`, `understood/`,
  `foryou/` and `close/` (Next and End).
- Isolated stills per scene:
  `node scripts/stills.mjs Tribute-Creators 0 60 120 --entry src/films/tribute/preview/Creators.tsx`.
- Handoffs:
  - "The idea."'s ink bead is where Memory opens.
  - Memory dives into its full stop; Understood ends on a beam heading screen right, which ForYou picks up.
  - Next's last frame and End's first frame are pixel-identical.

## Commands

```bash
cd services/video
npm run stills -- Tribute 0 63 125 250 345 438 563 650 751 880 940 1002 1127 1216
npx remotion render src/index.ts Tribute out/tribute2.raw.mp4 --crf=16 --concurrency=6
# Remotion's AAC comes out 2048 samples (42.7 ms) late: measured by cross-correlating the render
# against the song at trimBefore. Advance it before mastering, or every hit lands 1.3 frames late.
ffmpeg -v error -y -i out/tribute2.raw.mp4 -c:v copy -af "atrim=start_sample=2048,asetpts=PTS-STARTPTS,apad=whole_dur=40.618667" -c:a pcm_s16le out/tribute2.aligned.mov
node scripts/master-audio.mjs out/tribute2.aligned.mov out/tribute2.mp4
```

## Open

- Mustafa's verdict on cut 2.
- Voice-over (not in cut 2).
- The 30 s cut-down and a 9:16 re-layout.
- The music licence (above).
- One shared grade: each scene grades its stills itself; `scenes/makers/still.tsx` has the curve that
  could move into `look.tsx`.
