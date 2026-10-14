# "Stay consistent": handoff

Talking-head reel (MS-818) from the script Mustafa sent on 2026-10-11. Ten scene agents built
one scene each in parallel on a stand-in take while he recorded (`BRIEF.md` is what they were
told); his take arrived the same evening and the film now runs on it (`take.ts`).

```bash
cd services/video
node scripts/stills.mjs ZC-<beat> 0 30 60 --entry src/films/talk/consistent/preview/<Scene>.tsx   # one beat in context
npm run stills -- Talk-Consistent 0 200 420 500 560 640 720 800 950                          # the whole film
npx remotion render src/index.ts Talk-Consistent out/talk-consistent.mp4 --crf=16
```

## When his take lands

1. `npm run take -- ~/Downloads/<recording>.MP4 consistent --enhance` (writes
   `public/takes/consistent/` and `src/films/talk/consistent/take.json`).
2. Fix the transcript by hand in `take.json`: "Mysocial" as one word (Whisper hears "my
   social"), "everyone", "numbers", "App Store", "zero". Every beat's `from` in `timeline.ts`
   and every phrase a scene passes to `at()` must exist, or the build names the missing phrase.
3. `take.ts`: switch to the real take (the lines are in its comment).
4. Stills per beat, then the whole film; check that the hook's week strip and the built lockup
   clear his head in his real framing (the stand-in is a night selfie leaning in).

## The stand-in

`script.ts` estimates each word's time (110 ms + 52 ms a letter, pauses at punctuation):
82 words, 34.7 s, about 150 wpm. The presenter is the brand-deal take, muted (`Take.muted`).
Lips don't match; it exists so every scene could be judged in its real window and band.

## Beats and scenes (`timeline.ts`, `src/kit/talk/zero/`)

| Beat | Layout | Scene | What it does |
|---|---|---|---|
| hook | full | `Hook` | Frame 0 already reads "Good at / creating content." over him in a warm leak. On "hate" a flash drains his colour, the line shrinks, a week strip flies in and fills with his posts ever faster; on "consistent." it stops on an empty day, cracks and burns out. |
| grind | split | `Grind` | A tilted racetrack ring of five stations; the camera rides from station to station as each lands on its word (bulb on "idea", his TikTok in a viewfinder with REC on "film", his top post into a grid on "post", bubbles multiplying on "reply/everyone", bars on "check"), pulls back to the whole loop and "numbers" rolls to 2.1M (topPost views). |
| again | split | `Again` | The same loop; "Today" tears off to "Tomorrow", the loop rewinds VHS-style, every count drops to 0 on "start", the ring morphs into a 720 px BR Sonoma 0 that slams on "again". |
| built | zoom | `Built` | "That's why I built" word by word in the band over his head; the three dots fly in and lock into the mark beside "Mysocial" on the word (flash, ring, sweep). |
| connect | split | `Connect` | Six channel tiles rail into the Mysocial core one after another from "social"; the core lights on "accounts". |
| worked | split | `Worked` | 18 of his Instagram posts fly in grey; the scan beam colours them on "understand"; his top three lift toward the camera with "52× typical", 37×, 16× (Hit DNA multiples, truncated) on "worked". |
| audience | split | `Audience` | Comment bubbles (dots with reaction badges, no words) pour out of three posts while an odometer rolls to 13,930 comments; 34 flip to "?" and gather into the ask card "Concrete examples of real effort in dating" on "cares"; "34 people · 21 posts" on "about". |
| next | split | `Next` | Three posts from the winning strand rush into a point of light that opens into his black text card with nextIdea's hook; "Post this next" on "what", "Safe to post" stamp on "next". |
| store | split | `Store` | An iPhone in light 3D: App Store search types "mysocial", the real listing row (icon, `APP.name`, 4.6 ★, 185), a finger taps Get → ring → Open, a push through the icon to the app's real connect screen ("Feed your intelligence"), six channels connect on "connect your accounts". |
| close | split | `Close` | The loop again; the light brakes on "stop", stations fly off on "starting", the ring snaps into the same 0 on "zero", the 0 cracks into three arcs that curl into the dots with a morning light on "every", lock on "morning", become the app icon and the end card "Search / Mysocial / on the App Store". |

## Truth

- Figures: `src/kit/talk/zero/data.ts` only (Hit DNA 2026-09-21, get_audience 2026-09-21,
  find_content_gaps 2026-09-25, check_if_idea_already_posted, the App Store lookup 2026-10-11).
- **The App Store name**: the script says "Mysocial: Social Intelligence"; the live listing (US,
  SE, GB) is "Mysocial: Content Intelligence". The store scene shows `APP.name`. Either his line
  or the listing has to change before this ships; flagged to him 2026-10-11.
- Illustrative, commented in each scene file: the hook's week and which day each post lands;
  grind's ring, runner, posting moment, bubbles, bar heights and "REC"; again's counts and
  "Today"; connect's connecting moment; worked's wall layout and lift; audience's storm and
  which dots ask; next's converging light, the card as an unpublished post, "Safe to post"
  (the duplicate check's recommendation); store's shortened install, instant connects, the
  drawn finger; close's crack and morning light.

## Shared changes made for this film

- `TalkFilm.tsx`: a beat without a layout counts as split when the camera decides whether to
  move. It fell back to the next beat's layout, so a move into a zoom after a default split
  beat cut instead of tweening (brand-deal's "pair" zoom had this too).
- `TalkFilm.tsx`: during a camera move the captions fade out in the old place and in at the
  new one, instead of sliding across the moving window.
- `lib.ts`: `Take.muted` for a stand-in take.

## Cut 1 on his take (2026-10-11)

- Take: `71C3D43F-F259-4657-8834-90794E3A1CF6 2.MP4`, 1080×1920 HEVC 30 fps, 32.7 s, indoors
  against a grey wall, face found in 65/65 samples. Ingested with `--enhance` (DeepFilterNet,
  12 dB limit). Transcript by whisper.cpp medium.en, 93 tokens → 91 words after the hand fixes
  ("my social" → "Mysocial" twice, "app store," → "App Store,").
- He ad-libbed against the script, and the edit follows what he said: "great" (not "good") at
  creating content (the hook's super reads "Great at"); "you check your numbers"; "tomorrow you
  have to do the same thing again" (`again` zeroes on "same", collapses on "thing"); "You can
  connect your social media accounts" (`connect` starts on "You can connect", `worked` on "it
  helps you"); "Search Mysocial on the App Store" with no "Social Intelligence", so the
  listing-name mismatch is gone on the audio (the screen still shows `APP.name`); the store's
  row sweep lands on "on the".
- He stops 0.3 s after "morning."; `close` squeezed its 0 → mark ahead of "zero" to give the end
  card its hold. `Take.tailMs` (new) adds 1 s after the recording: the window freezes on the last
  frame and fades out over 14 frames while the end card holds. Film 1,014 frames, 33.8 s.
- Render `out/talk-consistent.mp4`, mix trimmed −0.6 dB to −1.5 dBTP, −14.9 LUFS integrated, no
  black frames; review copy `out/talk-consistent-review.mp4`, 9.7 MB.
- `scripts/take.mjs`: `mergeWords` was an `export const` used before its line (TDZ), so every
  transcribed ingest crashed at the last step; it is a function declaration now.

## Cut 2 (2026-10-11): the title

Mustafa on cut 1: "brutally good … save this … this is what I like", except the opening title:
"the initial title, I don't like it … text on screen feels very standard … look at the titles",
with two winning references (now in `.claude/skills/mysocial-talking-head/references/titles/`).
The hook's thumbnail is now the title "stay / consistent": BR Sonoma 900, lowercase, −0.06em,
line-height 0.86, "stay" white 176 px over "consistent" in `#FFE800` at 194 px (the panel's
width), sitting right on his head, complete on frame 0. On "hate" it shrinks into the kicker
above the week as before. Nothing else changed. The film and the title rule are saved in the
talking-head skill as the style to copy.

## Cut 3 (2026-10-11): riser, end card to the centre

Mustafa on cut 2: "absolutely fantastic", with two asks, both done:
- "Some kind of riser in the beginning … suspenseful": the hook now carries `asmr.rise` (2.2 s,
  ending on "hate") and `sfx/reveal-riser.wav` placed so its peak (1.45 s in) lands on "hate",
  where the flash and the thump already hit. Both sit about 8–16 dB under his voice.
- "It ends with Mysocial at the top, I want it animated to the center": `tailMs` is 1.8 s; when
  the recording ends, his window fades out and the end card glides from the panel to the
  centre of the safe area (SAFE_CY 845; the canvas centre would put the text on the button
  rail) at its own size, then holds about 0.9 s. Captions stop at the recording's end so
  "morning." doesn't hang over the card.
- Film 1,035 frames, 34.5 s; −1.5 dBTP after the −0.6 dB trim, no black frames; review copy 9.8 MB.

## Cut 4 (2026-10-11): his face clear

Mustafa on cut 3: "I don't like the blur at the top … I want my face to be fully clear … make
the text title a little bit smaller". The hook draws nothing over his take now: the dark top
scrim, the warm light leak, the colour drain after "hate", the flash and the band's exit blur
are gone. The title is 150 / 164 px (was 176 / 194), with a tighter shadow of its own to lift it
off the wall. The turn on "hate" is carried by the riser, the thump and the week flying in.

## Cut 5 (2026-10-11): the title clears his head

Mustafa on cut 4: "the title is too big and it's over my head". His face boxes show his hair
rising to y ≈ 404 during the hook, while the stacked title ran to y ≈ 590 and the week strip sat
at y 386–556. `Hook.tsx` was rewritten: one line, "stay consistent" at 112 px ("consistent" in
`#FFE800`), its foot placed from the take's face boxes 40 px above the highest hair point (never
above SAFE top). The week strip couldn't be read in the ~120 px left above his head, so the
burnout moved into the word: from "hate" one letter in ten dims and returns, and on
"consistent." a crack runs through the word and its letters go out, grey, and drop. Riser,
thumps and the pull-back whoosh as before.

Instagram caption given to him (not posted): "Being good at content was never the hard part.
Doing it again tomorrow is. …", with a shorter alternative; both in the chat of 2026-10-11.

## Cut 6 (2026-10-11): the days are back, as a month

Mustafa on cut 5: "why did you remove the days? … it's really important that we have this
animation of days, maybe we can make it even into a month, show a calendar". The week had only
been cut because nothing fit above his head at full frame, so the calendar now gets its own
split beat instead:
- `timeline.ts`: `hook` (full) runs to "hate"; a new `month` beat (split) starts on "hate what it
  takes". The camera pulls back on the hit; `grind` follows in the split with no move.
- `Hook.tsx`: the one-line title only, under the riser, popping away on the cut (thump + whoosh).
- `Month.tsx` (new): heading "stay consistent" in ink with the yellow as a highlighter behind
  "consistent"; an October 2026 calendar card (1 October is a Thursday). Days 1–20 fill with his
  posts faster and faster, a cursor running ahead and a gradient ring on each kept day. On
  "consistent." day 21 stays empty: the camera knocks in on it, a crack runs through the month,
  the kept days flicker out to grey and drop, and the heading's "consistent" letters go out.
  Illustrative: which day each post landed, the streak, the miss.
- `TalkFilm.tsx`: captions are hidden for the middle of a camera move (out over the first 30%,
  back over the last 20%); at 60% the word sat on his forehead in the still-large window.
- Film 1,035 frames, 34.5 s, −1.6 dBTP, no black frames; review copy 9.5 MB.

## Cut 7 (2026-10-11): music

He sent "biscuit" (lofi, prod. by lukrembo, "no copyright music"; lukrembo asks for a credit:
put "Music: lukrembo – biscuit" in the caption). Copied to `public/music/lukrembo-biscuit.mp3`
(git-ignored like every music bed; copy it from his Downloads to render). `TalkFilm` takes an
optional `music` (`Music` type, `MusicBed`): the track starts 9.32 s in so its kick (12.07 s)
drops on "hate", the hit where the camera pulls back and the month starts; the soft intro sits
under the hook's riser. Bed at 0.18 (≈ 11 dB under his voice), lifted to 0.32 for the end card,
fading out over the last 20 frames. Master trimmed −1.0 dB: −15.4 LUFS, −1.5 dBTP, no black
frames; review copy 9.5 MB.

## Cut 8 (2026-10-11): music down

"The music is too loud": bed 0.18 → 0.08 (about 18 dB under his voice), end-card lift 0.32 →
0.16. −14.9 LUFS, −1.6 dBTP after the −0.6 dB trim, no black frames.

## Open

- Mustafa's verdict on cut 8.
- Reading time: the next idea's hook (about 1.3 s on screen, 4.5 s by the reading rule) and the
  audience card (about 1 s) are short; a breath after "about," and "next." in his read helps.
