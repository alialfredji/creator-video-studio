# Talking-head films — handoff

The format from ADR-005 (`docs/tracking/decisions/ADR-005-talking-head-films.md`, ticket
MS-793): Mustafa records a take, the transcript becomes the timeline, one graphic per
sentence lands on the words he says. Built 2026-10-11 on his first real take.

```bash
cd services/video
npm run take -- ~/Downloads/<recording>.MP4 <slug>   # ingest: public/takes/<slug>/source.mp4 + src/films/talk/<slug>/take.json
npm run dev                                          # Studio: Talk folder
npm run stills -- Talk-BrandDeal 160 400 700 900 1180
npm run render:talk && npm run review:talk           # out/talk-brand-deal.mp4, review copy for his phone
```

## How it works

- **`scripts/take.mjs`** (stage 1 + 2): normalises the recording to h264 30 fps with speech at
  −16 LUFS, pulls a contact sheet into `takes/<slug>/`, runs `silencedetect`, samples the face
  twice a second with `scripts/facebox.swift` (Apple Vision, compiled on first use into
  `out/facebox`), transcribes with whisper.cpp (`medium.en`, `whisper.cpp/`, git-ignored),
  merges subword tokens into words with punctuation attached and spells "Mysocial" the house
  way, and writes `take.json`. It refuses a take whose face is found in under 60% of samples.
  The media is git-ignored (`public/takes/`, `takes/`); `take.json` is committed, so the edit
  is reproducible from the original recording.
- **`films/talk/lib.ts`**: `resolveBeats` turns an edit (`Beat[]`, each `from: 'a phrase he
  says'`) into frames by finding the phrase's first word in the transcript, searching forward
  from the previous beat so a repeated word ("Then") resolves in order. A phrase that isn't
  there throws with the phrase named. `beatAt` gives each graphic `at(phrase)` for the words
  inside its beat. `presenterCrop` derives the window's crop from the median face box.
  `wordPages` makes one caption page per word, held until the next word.
- **`films/talk/TalkFilm.tsx`**: the ground, the presenter, one `<Sequence>` per beat in the
  panel, and the captions. Like `SceneTrack`, each graphic renders twice: picture inside the
  beat, sound in a Sequence that runs `SOUND_TAIL` past the cut.
- **Framing per beat** (`layout`, Mustafa 2026-10-11: "sometimes I want to have me fully in
  the frame, sometimes I want you to zoom in"): `split` (the window under the graphic, head at
  50% / 48% of it), `full` (the take fills the canvas as recorded) and `zoom` (the canvas,
  pushed in 1.15× on the median face, face at 54% of the height). `useCamera` moves between framings over
  `FRAMING_MOVE` (16) frames at a beat that changes layout, a pan rather than a cut. Over a
  full or zoomed take the captions sit at the bottom of the safe area (y 1385, below the chin) in white with a shadow;
  in the split they sit on the band between graphic and window in ink. A graphic entering a
  split beat from full/zoom waits `FRAMING_MOVE` frames so it never draws over the still-large
  take (`hold`). A full/zoom beat usually has no graphic; the captions carry the words.
- **`kit/talk/`**: `Title`, `Tiles`, `Contact`, `Pair`, `Steps`, `Prompt`, `Chips`, `End`.
  Each takes the beat's `at` and lands its parts on phrases (`on`, `checks`, `rows[i].on`).
  `Panel.block()` centres headline + object in the panel. Light theme only so far.
- **Layout (`LAYOUT`)**: panel x 70–1010, y 250–920; captions centred on y 985 at 76 px;
  window x 70–1010, y 1050–1810, radius 44. The window runs into the platform's bottom zone
  on purpose: nothing readable is in it.

## Brand deal (`brand-deal/`, 45.3 s, 1357 frames)

Take: `Edits_Brand_deal_20261011_011646.MP4`, 1080×1920 HEVC 30 fps, −17 LUFS, handheld
selfie at night. Face found 90/90 samples; centre drifted x 418–689, y 755–995.

Edit (`edit.tsx`), one beat per sentence:

| Beat | From | Graphic |
|---|---|---|
| hook | "If I wanted" | **full**: him as recorded, white captions; the camera pulls back into the split on the next beat |
| fit | "I'd find brands" | Spotify, Nike and Airbnb tiles (simple-icons marks); checks on "content" and "audience" |
| person | "Then I'd find the person" | contact card with a stock headshot; role lands on "influencer", "Decision maker" tag after |
| pair | "Because knowing" | **zoom**: pushed in on him for the point of the video; captions carry "Who to talk to" |
| steps | "With Mysocial" | three rows ticking on "research", "find contacts", "build" |
| pitch | "Then you can prepare" | the composer typing the pitch prompt from "prepare" |
| reach | "Imagine reaching out" | chips on "clear idea", "audience insights", "reason" |
| end | "That's how" | mark, Mysocial, mysocial.io |

Every label is his own words or a product label. Assets (Mustafa, 2026-10-11: "show some
brand logos, real brand logos … take a regular avatar, professional talking head from the net"):
- Brand marks from `simple-icons` 16.34.0 (CC0 icon set; the marks remain their owners'
  trademarks, used here to illustrate "brands that fit"). Swap brands in `edit.tsx`
  (`siSpotify`, `siNike`, `siAirbnb`); `siBumble`, `siHinge`, `siCanva` don't exist in the set.
- `public/talk/avatar-professional.jpg`: Unsplash photo `1560250097-0b93528c311a` (man in
  glasses and a dark jacket), 800×800 crop, 67 KB, fetched 2026-10-11 under the Unsplash
  License (free for commercial use, no attribution required). The first cut had a silhouette.

## Decisions so far (Mustafa, 2026-10-11)

- No music. Split screen first. Claude centres him. Green screen is the goal, after this
  format stands.
- Captions: one word at a time (the split-screen references do this). Not yet confirmed by
  him; `wordPages` is the one place to change it.

## Cut 2 (2026-10-11): framing per beat, real assets

Mustafa on cut 1: "sometimes I want to have me fully in the frame, sometimes I want you to
zoom in … maybe sometimes it's a roll with just me fully in the screen", and the tiles and the
contact looked generic: "show some brand logos, real brand logos … take a regular avatar
professional talking head from the net". Cut 2 opens on him full frame, pulls back into the
split for the tiles and the contact, pushes in on him for "which company … who to talk to",
and pulls back again for the Mysocial steps. First stills showed the next graphic drawing
over the shrinking window; graphics now wait for the camera move.

## Cut 3 (2026-10-11): cinematic graphics, enhanced audio

Mustafa on cut 2: "much, much, much better … save this type of style", then two asks: make it
"much more visual, cinematic, almost motion graphic, as if it was an ad agency … instead of
just regular checklists … visuals and motion graphics and UI elements", and explore audio
enhancement ("Adobe Podcast enhance … maybe there are alternatives … studio quality even though
I'm just recording with my iPhone"). The style is saved as the `mysocial-talking-head` skill.

Graphics rebuilt (`kit/talk`):
- `Panel` now puts every graphic on a drifting 3D stage (slow push-in, ±1.6° turn) and exports
  `flyIn` (from depth toward the camera) and `Ring` (a pulse on a landing).
- `OverTitle` (new): kinetic white type over a full-frame or zoomed take, with an A → B turn
  on a phrase. The hook now carries "A brand deal / this week." over him; the zoom carries
  "Which company" → "Who to talk to."
- `Tiles`: the brand tiles fly in from depth, the app's scan beam sweeps them on "actually",
  the checks land with rings and the tiles light blue.
- `Contact`: a list of people scrolls past with ticks, the focus ring locks on one on
  "responsible", the others blur, and the row grows into the card with the headshot on
  "influencer". The first version's grey rows were invisible on white; they're darker now.
- `Board` (new, replaces `Steps` here): a Mysocial Partnerships board being used: the search
  field types "brands that fit" on "research", brand rows pour in, contact chips with the
  headshot land on "find contacts", and the rows fly into the Shortlist pill (counter 0 → 3)
  on "build".
- `Prompt`: after typing, the prompt sends (text lifts, swish) and three dots think.
- `Chips`: fly in from depth, parallax in 3D, rings on landing.
- `End`: the dots spiral in and lock with a ring and a halo, like the kit's `Mark`.

Audio (`scripts/take.mjs --enhance`, `scripts/setup-enhance.sh`, venv `.venv-dfn/`):
- The take measured −17 LUFS with about 10 dB between speech and the quiet stretches
  (outdoors at night: ambient, string lights, people).
- Tried: an ffmpeg-only chain (highpass, `afftdn`, de-esser, compressor, EQ, loudnorm): the
  quiet-window spectrum barely moved. **DeepFilterNet 3** (open source, on-device, about 10 s
  for 45 s): the quiet-window energy dropped 6–12 dB per band (<120 Hz −12, 1–4 kHz −7,
  4–8 kHz −5), speech level unchanged. Then a light finishing chain (highpass 70, de-ess,
  2.2:1 compression, +1.5 dB at 3 kHz, −1.5 dB at 180 Hz, loudnorm −16). Cut 3 plays that
  (`source-enhanced.mp4`); the picture is the same file. Claude can't hear it: these are
  measurements, and his ear decides.
- Hosted alternatives if he wants more: Adobe Podcast Enhance has no public API (web only);
  Auphonic (API, 2 free hours a month), ElevenLabs Voice Isolator (API, per minute),
  Cleanvoice (API), Resemble Enhance (open source, heavier, or their API). Nothing wired.

## Cut 4 (2026-10-11): his notes on cut 3

"Much nicer", with four notes, all fixed:
- **Audio flat.** "The enhancement removed way too much of the background, so my voice feels
  very flat." DeepFilterNet now runs with `--atten-lim 12` (at most 12 dB of ambient removed,
  so the room stays under the voice) and the finishing chain lost its compressor and most of
  its EQ (highpass 60, light de-ess, +1 dB at 3 kHz, loudnorm −16, LRA 11). `--atten` on
  `take.mjs` sets the limit; 0 would be the cut-3 sound.
- **The found row wasn't centred in the ring.** The list scrolled a fractional number of
  rows; now it decelerates onto a whole row exactly on "responsible".
- **The zoom title sat on his head.** The zoom framing puts his face at 58% of the height
  (was 44%), and `OverTitle` caps its block to the top 320 px of the panel, so the lines sit
  in the band above his head.
- **The Shortlist pill hung outside the card.** It is anchored to the card's right edge with a
  fixed width; the rows fly to its centre.

## Cut 5 (2026-10-11): the zoom beat

Mustafa on cut 4's zoom: "too zoomed in", and the one-word captions "on my head, on my
face". The zoom is now 1.15× (was 1.38×) with the face at 54% of the height, and captions
over a full or zoomed take sit at y 1385 (was 1330), below the chin at the bottom of the safe
area. The over-title band grew to 340 px.

## Cut 6 (2026-10-11): metaphors, not a tip list

Mustafa on cut 5: the contact card had "a skeleton above the title" (the grey name bar):
removed. And "instead of making a tip list, each thing should have its own visual that
explains … what is a clear idea, make a metaphor for that". `Reasons` (new, replaces `Chips`
here): one row per item with its own metaphor, drawn in SVG and played on the phrase:
`idea` a bulb switching on with rays; `audience` five people lighting up and three bars rising
(no figures, so no claim); `fit` two circles sliding together, the overlap glowing with a check.
`Chips` stays in the kit for lists that have no metaphor.

## Fixes from the first stills

- The face anchor at 42% of the window clipped the top of his head when he leaned in;
  now 48%.
- Graphics floated at the top of the panel with a hole above the captions; `block()` now
  centres headline + object.

## Not built yet

- Cuts (`cuts: [{from, to}]` in the edit) that remove stretches from picture, speech and
  captions together (MS-793 AC3). This take needed none.
- A smoothed pan for takes where the head drifts more than the window absorbs.
- Green screen (chromakey + despill) and the Vision matte per frame (`scripts/personmatte.swift`
  does one frame).
- Night/electric themes for the talk kit.
- A graphic over a full-frame take (a title or a lower third on the video). Full and zoom
  beats are captions-only for now.
