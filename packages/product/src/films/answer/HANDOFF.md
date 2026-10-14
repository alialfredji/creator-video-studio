# Answer films — handoff

Built 2026-10-13 (MS-881) from `docs/organic-content-machine/keyword-system.md` (section 6: the 9:16
and 16:9 video rows of the fan-out) and the four-hit spine in
`.agents/skills/mysocial-talking-head/references/what-moved-people.md`, done faceless. One spec per
keyword family; the scenes, the timing and the voice script all come from it.

```bash
cd services/video
npm run typecheck
npm run stills -- Answer-LinkTools 0 87 146 227 273 423 480 562 641 709 754 815 880 926 1010 1047
npm run stills -- AnswerWide-LinkTools 0 87 146 227 273 423 480 562 641 709 754 815 880 926 1010 1047
npx remotion render src/index.ts Answer-LinkTools out/answer-link-tools.mp4 --crf=16
npx remotion render src/index.ts AnswerWide-LinkTools out/answer-link-tools-wide.mp4 --crf=16
ffmpeg -v error -y -i out/answer-link-tools.mp4 -c:v libx264 -crf 25 -preset slow -c:a aac -b:a 160k -movflags +faststart out/answer-link-tools-review.mp4
node scripts/tts.mjs link-tools --voice Lara        # the voice, only with ELEVENLABS_API_KEY in the shell
```

## The storyline (link-tools, `example.link-tools.ts`, 1,048 frames, 34.9 s)

| # | Beat | Words on screen | Starts | Source |
|---|---|---|---|---|
| 0 | question | how to create a deep link for instagram | 0:00.0 | the family's how-to phrase (keyword-system.md worked example) |
| 1 | line | Smart links open the app, not a browser. | 0:02.4 | /smartlink copy (`features/smart-links/locales/en.json` seo.description); the IG deep-link post, quick answer 2 |
| 2 | line | From TikTok, YouTube or email, a normal link opens a browser. | 0:04.3 | IG deep-link post, quick answer 1 |
| 3 | line | Logged out: no follow, no like, no comment. | 0:07.0 | IG deep-link post, quick answer 1 |
| 4 | steps | Five steps. Open Smart Link · Paste the Instagram URL · Copy the deep link · Replace your links · Test from several source apps | 0:09.1 | IG deep-link post, the Steps block |
| 5 | line | No tool can guarantee an app open on every device: test yours. | 0:15.5 | LinkTwin post, quick answer 4 |
| 6 | line | It works for profiles, posts, Reels and Stories highlights. | 0:18.2 | IG deep-link post, quick answer 2 |
| 7 | line | Opens in the app on iPhone and Android. Browser everywhere else. | 0:20.8 | /smartlink generator copy (generator.opens) |
| 8 | number | 1 link a day. free, without an account | 0:23.6 | LinkTwin post, quick answer 1 |
| 9 | line | Signed in: unlimited free links, no click cap. | 0:26.6 | LinkTwin post, quick answer 1 |
| 10 | line (night) | And every click is tracked. | 0:28.8 | /smartlink copy "Tracks every click."; IG post "every click is tracked" |
| 11 | close | Your link opens the app. → the mark, Mysocial, mysocial.io/smartlink, Free. | 0:30.3 | /smartlink FAQ a6; LinkTwin post |

The spine, checked against the four hits: the question is the title on frame 0 (the thumbnail); the
answer lands on frame 79 (2.6 s, the brief's 3 s rule is enforced in `timeline()`); the mark and
"Mysocial" are on screen from 4.7 s (`brandAt: 5`); every beat carries one specific thing from a
page; the one escalation is the dark beat at 28.8 s (two-thirds in: "And every click is tracked.");
the close is the outcome ("Your link opens the app.") and where to go (the page pill, "Free.").
Voice: ~110 words in 35 s, about 190 wpm, in the hits' 180–300 range.

Left out on purpose: the IG post's StatGrid figures (70%, 3-8×) have no source on the page, so
they are not in the film (truth rule); nothing promises more follows or views (the LinkTwin post
says we don't).

## YouTube chapters (`AnswerWide-LinkTools`, `chapterTimes()` in spec.ts)

```
00:00 The answer
00:09 Make one in five steps
00:23 Free, unlimited, tracked
```

Three chapters, the first at 00:00, each at least 10 s (YouTube's rules); the film is 35 s, so there
is no room for more. The wide cut shows the current chapter as "02 · Make one in five steps" at the
top right of its band. Chapter names are the spec's (`chapters[]`), open for Mustafa (below).

## How it is built

- `spec.ts`: the `AnswerSpec` type (question, hook, page, brandAt, beats, chapters), the six beat
  kinds (`question`, `line`, `number`, `steps`, `bars`, `close`), and every length: `beatTiming()`
  gives each beat's moments from its words with `readFrames` / `revealFrames` (lib/read.ts), never a
  typed number; `timeline()` places the beats (a `from` override pins a beat to a frame for voice
  alignment later, and the beat before holds or cuts to meet it); `durationFor()` is what Root reads;
  `checkSpec()` refuses a spec the film can't honour (no source, the question not verbatim, a hook
  over 8 words, "MySocial", "reads your", the answer after 3 s, chapters out of order).
- Reading time, the house ceilings (craft.md): the question holds its full `readFrames` (it is the
  frame the viewer decides on; capped at 3 s), lines and headlines 70%, a steps or bars title 50%
  (the rows explain it), rows arrive at `revealFrames` of their text (never under 14 frames), the
  last row and the close's page hold 70%. Entrances are 8 frames (lines rise out of masks 2 frames
  apart; a 4-line block is in place by frame 14). Hard cuts; no music; the ASMR kit on every landing
  (swishes on rising lines, a pop as each lands, ticks on checks, the odometer's accelerating ticks,
  the choir sting on the mark lock, a tap on the pill).
- `scenes/stage.tsx`: `useLayout()` gives both canvases their band (the signature and the chapter
  label) and box (the beat). 9:16: the safe area (x 70–1010, y 250–1440), the band its top 90 px,
  centred text capped at 820 px so a long line in the lower half never runs under the right-hand
  rail. 16:9: 120 px margins, the band at y 56–146, the box y 170–980. Everything scales with `k`.
  `fitBlock()` picks the biggest type that fits in 1–4 balanced lines (fewer lines unless one more
  buys 8% bigger type; ties broken by raggedness so "Signed in:" stays together). `CHAR` holds the
  measured BR Sonoma advances (0.45 em for Bold and SemiBold, 0.46 for the Black lowercase title).
- Scenes: `Question` (stacked lowercase, BR Sonoma 900, −0.06em, line-height 0.86, complete on frame
  0, the `accent` phrase in the mark's gradient, a slow push), `Line` (the kit's rising lines, the
  full stop as the accent; `night` slams in on the dark ground with a thump), `Number` (the kit
  Count's odometer reels, the unit beside, the label under), `Steps` (headline + the house card,
  rows sliding in with a pop and a green check; side by side on 16:9), `Bars` (same frame, bars
  growing at reading speed, the largest in the gradient, values counting with Math.floor), `Close`
  (the line leaves upward as the three dots spiral in and lock on the choir sting, "Mysocial" rises,
  the ink pill with the page, the cta line; holds 1.5 s clean).
- `scenes/overlay.tsx`: `Signature` (mark + "Mysocial", 48/44 px, popping in so it is in place by
  `brandAt`, centred on 9:16 and left on 16:9, in the night ink on the dark beat, fading out when
  the close's dots fly in so the end card has one Mysocial); `ChapterLabel` (wide only).
- `film.tsx`: `AnswerFilm` = `SceneTrack` over the timeline (sound rings across the cuts) + the
  overlays. `Answer.tsx` / `AnswerWide.tsx` are it on each canvas. `specs.ts` lists the families;
  Root maps it and registers both cuts per spec with `defaultProps={{ spec }}` and
  `calculateMetadata`, so the spec can be edited live in Studio and the length follows.
- `scripts/tts.mjs`: the voice. Finds the spec by id among `src/films/answer/*.ts` (data files with
  only a type import, loaded through Node 24's own type stripping), prints the lines (`say`, else the
  on-screen words), and only with `ELEVENLABS_API_KEY` in the shell resolves the voice name
  (`GET /v1/voices`) and writes `takes/<id>-vo.mp3` (`POST /v1/text-to-speech/{voice_id}`, model
  `eleven_multilingual_v2`, `<break time="0.5s" />` between beats). Without the key: the lines, what
  to set, exit 0, no network. The key is never written anywhere. Then
  `npm run take -- takes/link-tools-vo.mp3 link-tools` ingests it the way the media-kit voice-over
  was (whisper word times); aligning the beats to those words is the next step, not built here:
  set each beat's `from` to its first word's frame, or extend `timeline()` to read the take.

## Decisions and why

- **The question is the title, in the talking-head title style, in ink.** Those titles are white
  and yellow over footage; on the house ground the words are ink and the topic phrase ("deep link")
  carries the mark's gradient, the frame's one accent. His call whether the yellow should come back
  (open question).
- **The signature instead of a brand beat.** The media-kit film cut its brand beat once the link was
  on screen; here the mark and name sit small in the band from 4.7 s so the brand is present without
  spending 2 s of a 35 s answer. It leaves when the close's mark arrives.
- **Chapters from the spec, three of them.** YouTube ignores chapters under 10 s, so a 35 s film gets
  three; the chapter label is small and grey on purpose (a label, not a line).
- **The 16:9 cut is the same film re-laid out**, as the ticket allows when a family has no more
  sourced material: 35 s, not 2–6 min. A longer YouTube cut is more beats in the spec (one chapter
  per sub-question), nothing else.
- **No figures without a source.** The family has none of its own yet (click data was "to be
  agreed" in the worked example), so the number beat is the product's own "1 link a day" and the
  rest are lines and steps. When a sourced figure arrives, it is a `number` or `bars` beat.
- **Blank first frames on line beats are by design**: lines rise out of their masks over 8 frames
  after each hard cut (the kit's Lines does the same), so judge them at +14, never at the cut.

## Stills (2026-10-13)

`out/stills/Answer-LinkTools/sheet.jpg` and `out/stills/AnswerWide-LinkTools/sheet.jpg`, 17 frames
each: the first frame of every beat plus the landed frame of each line (+14), the steps card full
(423), the number landed (754), the end card (1010) and the last frame (1047). Checked: nothing
overlaps, every line inside the safe area (9:16) or the box (16:9), one thing per frame, the signature
in the night ink on the dark beat, the end card with one Mysocial.

First-pass fixes the stills forced: the steps card appeared empty on its cut (now it pops in with
its first row); the type-width estimates were 20% too wide (lines sat at ~80 px with slack; now
~95–125 px); a 4-line block took 19 frames to land (now 14); the signature doubled the big
"Mysocial" on the end card (now it hands over); balanced splits left "Signed" alone on a line (ties
now break by raggedness); in the bars scene a 12-character label ellipsized and the longest bar's
value crossed the card edge (label column and value room now reserved; checked on a temporary beat,
then removed from the spec).

## Making the next family's film

1. Copy `example.link-tools.ts` to `example.<family>.ts`, change `id`, `family`, `question`, `hook`,
   `page`, the beats and the chapters. Every beat names its `source`. Only facts from the facts file
   or our own pages; a figure without a source becomes a `line` or `steps` beat.
2. Add it to the list in `specs.ts`. Root.tsx maps that list, so `Answer-<Family>` and
   `AnswerWide-<Family>` exist without touching Root.
3. `npm run typecheck`, stills at every beat's first frame and +14, look at the sheet, render, review
   copy under 30 MB. `checkSpec` will tell you if the spec breaks a rule.
4. For a voice: `node scripts/tts.mjs <id> --voice Lara` with the key in the shell, then `npm run take`.

Nothing in `scenes/` or `film.tsx` changes for a new family.

## Open for Mustafa

- The title: ink with the gradient topic phrase, or the talking-head yellow on the light ground?
- The voice: Lara (the media-kit read) or another; and whether the voice should be the timeline
  (beats pinned to words) before the first post.
- Chapter names for the wide cut, and whether the 16:9 should become a longer tutorial for this
  family (more beats: the generator shown, the placement test table).
- His phone review of the stills and the first renders (AC4).
