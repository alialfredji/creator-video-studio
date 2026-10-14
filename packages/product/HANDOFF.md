# Mysocial launch film — handoff

Moved here on 2026-09-24 from `mustafaalfredji.com/video/src/mysocial` so the film can use
real assets from production content memory. Remotion 4.0.527 (pinned), React 19.3.
Rebuilt on real content memory and rendered on 2026-09-24: `out/mysocial-launch.mp4`.

```bash
cd services/video
npm run pull-assets   # real post media → public/posts/ (gitignored), read-only
npm run dev           # Remotion Studio
npm run render        # out/mysocial-launch.mp4
npm run review        # phone review copy under 30 MB
npm run stills -- MySocialLaunch 120 480   # frames + contact sheet in out/stills/
```

The house standard for every Mysocial video now lives in the `mysocial-remotion` skill
(`.claude/skills/mysocial-remotion/`), distilled from this film.

## What exists

- `src/film.ts` is the scene list with lengths (`FILM`, `FILM_LEN`, `sceneStart`).
  `src/MySocialLaunch.tsx` is a `TransitionSeries` over it: 23 scenes, about 66 s, 1920×1080 at
  30 fps, hard cuts. `src/Root.tsx` registers the film and every scene in the
  `MySocialLaunch-Scenes` folder, reading the same list.
- `src/data/memory.ts` — **every fact the film states**, each with the MCP tool it came from
  and the pull date. Scenes import from here; no number is typed into a scene.
- `src/scenes/` holds S02Reveal … S15EndCard (the film opens at S02). Split frames carry a
  letter (S04b, S05b, S05c, S06b, S07b, S07c, S10b, S12b, S12c). Also here: `WordCard`, and
  `ChatThread`, which provides the shared `Composer` and `Mention`.
- `src/lib/`
  - `Scene` — camera motion blur wrapper. SFX must stay OUTSIDE the blur (it renders children 8×).
  - `Plate` — tilted 3D UI card with drift; `Chip`/`Fact` pop toward camera on translateZ.
  - `Logo` — the three-dot mark as geometry; `LOGO_HANDOFF` makes the recap → end-card cut seamless.
  - `BrandGlyph` — platform + Claude/OpenAI marks ported **verbatim** from
    `services/website/.../home/components/BrandGlyph.astro` (paths verified byte-for-byte).
  - `Scan.tsx` — the scanning beam ported from the mobile share-sheet import
    (`connect-mobile/src/screens/ImportFocusScreen/MediaScanCard.tsx`): same gradient, core
    line, scrim and edge fades; one film-paced pass per post instead of a loop.
  - `TopicUniverse.ts` — the web app's topic map ported: hex-layout.js (pointy-top hexes,
    spiral honeycombs, golden-angle cluster spiral) and hex-style.js ("Top performing" ramp),
    over `src/data/topic-universe.json` (map_topics snapshot: 125 subtopics, 2,153 keywords).
  - `Aura.tsx` — the power-up aura: brand-blue flame tongues, sparks, rising motes, 0→1 power.
  - `Helix.tsx` — the Hit DNA strand drawn in SVG, matching `packages/assets`
    `product/wide/hit-dna.webp` (glossy blue + pearl strands, lavender rungs with beads).
  - `media.tsx` — `InstagramPost` chrome and `Avatar` (currently unused by any scene).
  - `format.ts` — `full` (2,164,673) and `compact` (2.16M; truncates, never rounds up).
- `src/fonts.ts` imports BR Sonoma woff2 from `services/website/public/fonts/br-sonoma`.
  Imports, not symlinks: single-file symlinks in `public/` 404 once Remotion bundles.
- `remotion.config.ts` — concurrency 2. At 4, page setup failed intermittently
  ("Visited index.html but got no response").
- **Sound is an ASMR kit**, mostly synthesized locally by `npm run make-sfx`
  (`scripts/make-sfx.mjs`, seeded, no samples) into `public/sfx/`: taps, ticks, soft keys,
  paper swishes, a felt thump and a charge swell.
  `lib/asmr.ts` names them; `typingFrames()` spaces key presses for typed text. Every scene
  syncs sounds to its own moments (cards landing, checks, typing, sends, the flash).
- **Five sounds are real recordings** (Mustafa: the synthesized scan and success chime sounded
  cheap; then "the laser sound… every time this feature shows up" turned out to be the synth
  pop, a sine gliding down more than an octave over about 60 ms, which is a textbook "pew").
  All come from Mixkit under the Sound Effects Free License, which covers commercial use and
  online ads without attribution. Each was trimmed to its onset, faded out and loudness-matched
  with ffmpeg:
  | file | Mixkit id / title | used as |
  |---|---|---|
  | `scan.wav` | 1494 Sand swish (HP 350 Hz, −3 dB shelf at 13 kHz, −25.5 LUFS) | `asmr.beam`: S05 scan passes, S09 "Understand." |
  | `bell.wav` | 3109 Relaxing bell chime (−23.7 LUFS) | `asmr.chime`: memory ready, content-world answer, recap |
  | `bell-warm.wav` | 1107 Page forward single chime (−23.9 LUFS) | `asmr.chimeLow`: memory connected, topic caption, chat cite |
  | `crystal.wav` | 3108 Crystal chime (−2 dB shelf at 9 kHz, −23.7 LUFS) | `asmr.sparkle`: the power-up flash |
  | `pop-0…5.wav` | 2358 Long pop: the first 100 ms only (its fizzy tail cut), LP 9 kHz, fade from 45 ms, pitched −4…+4 semitones in 1.6-st steps by resampling, RMS matched to the old synth pops | `asmr.pop(i)`: every card, chip and word that lands |
  | `reveal-*.wav` | the logo reveal (`lib/sting.tsx`): 2589 Shot light energy flowing (riser), 658 Choir magic shine, 2014 Wind chimes, 2628 Relaxing harp sweep, 2672 Angelic swell presentation, 654 Angelical choir, 2629 Magic astral sweep. Trimmed, faded, each −20 LUFS | three options: A Bloom, B Harp, **C Choir, which Mustafa picked** ("I loved the choir") and is the default. The `Audition-LogoReveal` composition plays all three. Mustafa called the old single bell "so cheap" and asked for a release |
  Also downloaded for the reveal and not used: 2751 Drone logo presentation (trailer-heavy) and
  691 Rising harp music.
  **Sound rings across cuts**: `lib/SceneTrack.tsx` renders each scene's sound in its own
  Sequence, 150 frames longer than the scene. Before this, Remotion stopped a scene's audio at
  its cut, so the old logo bell played for 0.3 s and other chimes near cuts were clipped too.
  Source: `https://assets.mixkit.co/active_storage/sfx/<id>/<id>.wav`. Alternates considered
  (downloaded, not used): scan 166 / 2633 / 3060, success 951 / 961 / 2019, pop 3192 Egg
  bubble pop / 3005 Explainer light pop (2925 and 2356 chirp in pitch, which is the laser again).
  Never use a pitched sine glide for a UI sound in this film. Kenney's CC0 Interface Sounds
  pack was also checked, but its sounds are short game UI blips.

## The reel (9:16, Instagram Reels / TikTok), built 2026-09-25

`src/films/reel/` holds the same film, scene for scene, on a 1080×1920 canvas: the
`MySocialReel` composition, rendered with `npm run render:reel` and `npm run review:reel`.
Mustafa asked for it to keep the meaning, the idea and the scenes, and to respect the safe
areas.

- **Safe area** (`lib/canvas.ts` → `SAFE`): anything readable stays clear of the top 13%, the
  bottom 25% and about 6% on each side. That leaves x 70–1010 and y 250–1440, centred on
  y 845. Below y 900 the like/comment/share rail covers the right edge, so text lines there
  stay left of x 960 (`RAIL`). Backgrounds (the scan wall, the topic map, the helix, the aura)
  run full-bleed. `MySocialReel-SafeCheck` draws the platform zones (and the rail, in orange)
  over every frame; check stills of that composition before sending.
  - v1 used Meta's ad guidance (bottom 35%, safe box y 270–1250). Every subject sat above the
    middle of the phone and came out small, and Mustafa's verdict on v1 was "some things are
    too small. It's not mobile optimized". For a paid Reels ad with a CTA button, go back to
    a bottom of 1250.
- **Mustafa's reel notes, 2026-09-25, and what changed:**
  - "It should just be one big scene instead of two… much more of a camera pan rather than
    removing the objects." Channels → memory → Claude/ChatGPT is one scene now,
    `R04Connect`: one tall board, the camera frames the channels and the memory, then pans
    down to the memory and the AIs. Where two beats are one idea, move the camera and don't
    cut. Content World now pans too, from the middle family to the lit post.
  - "The topics map doesn't show the full height." The map's SVG was hard-coded to
    1920×1080, so on the reel it stopped at y 1080. Draw at `useVideoConfig()`'s width and
    height; never hard-code the canvas.
  - "Some things are too small." Judge sizes on a contact sheet with frames 360 px wide,
    which is about the size of a phone screen (`npm run stills` makes its sheet that way for a
    vertical composition). At that
    size body text under about 50 px is unreadable. v2 sizes: body 56–62, finding and
    answer lines 68–90, hero lines 100–146. Payoff lines break onto two big lines ("Your
    memory / is ready", "Now your AI / knows you.") rather than shrinking to fit one.
- **How the scenes adapt:**
  - Film scenes that only needed resizing read `useTall()` and change size and position on a
    tall canvas: the word beats, scan, analyzing, topic map, 17×, Content World, the
    question, power-up, answer, "Post this next" and the prompts. The landscape film renders
    exactly as before.
  - Scenes whose layout had to change have vertical versions, `films/reel/scenes/R*`: the
    reveal (stacked), channels → memory → your AI (one tall board with a camera pan), found (post above, finding below), 247 (question, the
    number, rows), Hit DNA (helix across the top, headline below), the patterns, the chat,
    the recap (words stacked and right-aligned so the stops form a column) and the end card
    (stacked).
- **The patterns get one frame each** in the reel (phone-first; three rows don't fit 9:16), so
  the reel runs about 5 s longer than the film.
- The composer has a narrow, wrapping mode (`width`, `rows`, `fontSize`) for the reel.

### Images and psychographics: two scenes after the words (short cuts), 2026-09-25

Mustafa: it doesn't only learn "which words move people". It sees "which visuals move people…
what drives saves, what drives shares", and it's "a psychographics engine… the meaning behind the
words, the psychographics of an audience". He asked for two simple scenes after the words. Both
are tall-aware single components, in all four short cuts:

- `S06cImages`, "It sees which images travel.": the line alone, then it settles at the top. His
  three most-shared Instagram images land in a row with their real shares counting up (59,762 ·
  43,653 · 28,184). The first lifts, and Mysocial's read lands under it, verbatim: "Relatable pain
  point + universal visual metaphor".
- `S06dWhy`, "It understands why people respond.", is a 3D fly-through. Mustafa asked for it
  "much more like 3D… cinematic… the AI type of futuristic, simple", then to "think like a
  world-class motion designer… why it's boring". The critique of the flat version:
  - it captioned the idea instead of showing it;
  - too many small things were on screen at once;
  - the 3D was a tilted slide;
  - there was no rhythm;
  - the type was sentences at 50px.

  The fix: the post big, Mysocial's scan beam over it, "finalist" lighting up in the hook. Then
  the camera dives into the post to that word, huge in a glass layer ("The word that travels"),
  and holds with a push-in. That's where it ends. Mustafa: "keep it at… the finalist… we don't
  show anything other than that after it". Two more layers, "Stiff corporate press releases"
  struck through and "To see authentic, approachable founders succeed.", were built and cut;
  so was a pull-back to the whole stack. The word is verbatim from the post's analysis
  (`travelWord`). In CSS 3D, opacity and blur go on the planes only; on a group they flatten
  the shot.
- `S06eAsking`, "It knows what they're asking for.", in steps with a speed ramp. Mustafa asked
  to "really rethink the comments… step by step, like a motion designer"; the first version, a
  scrolling column of grey rows, read as a loading state. The steps:
  1. The line, then it settles at the top.
  2. One big comment icon pops in.
  3. Comment bubbles burst out of it and fan across the frame while the count runs to 13,930
     comments.
  4. Slow motion: the noise fades back and the bubbles that ask light up blue with a "?".
  5. The blue ones are pulled together into one giant speech bubble: "34 people keep asking
     for · Concrete examples of real effort in dating" (Mysocial's gap label,
     `find_content_gaps`).
  6. A tag lands: "You've covered it in 1 post".

  The small bubbles are shapes, never words: commenters are third parties. On a phone the cloud
  is 3 columns of big bubbles; at 5 columns they read as dots.
- `S06fAcross`, "It spots the gaps between channels.": two lanes, "Proven" (Instagram,
  Threads and LinkedIn marks) and TikTok. His proven topics drop in, the TikTok slots beside
  them glow "NEVER POSTED", lines carry them across, and "247 proven topics you've never taken
  to TikTok" lands (`tiktokGap`, Mustafa: "parallel understanding across channels… a content
  gap").
- In the music cut these two scenes put the first drop back on "Your memory is ready". The
  breakdown comes in under the comment card, and the song's silence falls under the 247 into
  the power-up.
- Data: `imagesThatTravel` and `linkedinPsychology` in `src/data/memory.ts` (`search_posts`
  top by shares, `read_post_brief`, pulled 2026-09-25).
- In the music cuts the song now starts 7 frames before its first drop, so the drop hits on
  "Meet Mysocial". The breakdown comes in exactly on the cut to "It understands why people
  respond.", and the song's silence holds its last beat into the power-up.

### The short cut in landscape, 2026-09-25

Mustafa: "I do love the short version the most because it's the clearest… a short version that
is landscape as well." `MySocialLaunchShort` (`src/films/launchShort.tsx`, `npm run
render:short-wide`) is the short reel's story in the launch film's own 16:9 scenes and lengths.
`MySocialLaunchShortMusic` (`npm run render:short-wide-music`) is the same with the song. Its
timeline is the one `CUT` in `src/films/reel/shortMusic.tsx`: each format fills the slots with
its own scenes, and the twins share their timing constants, so both formats stay locked to
the song.

### The ending: less on the card, one last beat (all versions), 2026-09-25

Mustafa: the end card was "too crowded"; he loves "Works with ChatGPT and Claude" but wanted to
end on "available on the web and iOS… just like a second". The end card (`S15EndCard`,
`R15EndCard`) keeps the mark, the name, the tagline and "Works with ChatGPT · Claude"; the
mysocial.io button moved to a new last beat, `S17Available` (about 1.5 s): the mark held exactly
where the end card settled it, "Available on the web and iOS.", and the mysocial.io button. The
mark stays put through the cut, so the two read as one ending. There is no Apple logo: Apple's
marketing rules allow the App Store badge, not its mark.

### The short reel with music, 2026-09-25

`MySocialReelShortMusic` (`src/films/reel/shortMusic.tsx`, `npm run render:short-music`, then
`review:short-music`) is the short reel over a music bed, synced to it. Mustafa asked for the
movements to follow the drops "as long as we don't disturb the understanding". The track is
the MP3 he supplied, "Upbeat Background Music For Videos (No Copyright)". He confirmed on
2026-09-25 that it is non-copyrighted and free to use. `public/music/` stays git-ignored for
size. To recreate it, run
`ffmpeg -i "Upbeat Background Music For Videos (No Copyright).mp3" -ar 48000 -ac 2 -c:a pcm_s16le public/music/upbeat-150bpm.wav`.

- **Reading the track without hearing it:** onset strength and loudness jumps with numpy
  (no librosa here). It is exactly 150 BPM, so a beat is 12 frames at 30 fps and a bar is 48.
  Landmarks: first drop 13.2 s; breakdown 38.8 s; a one-second silence at 44.2 s; a build from
  45.19 s; a breath at 49.1 s; the second drop at 50.0 s, where the bass comes in on the bar
  line (a broadband swell at 49.2 s fooled the first pass, and a bass-band profile found the
  real drop); final build 87.6 s; final hit 90.0 s.
- **Never cut the song.** The first version spliced the song in three places. Mustafa heard
  the splice at the power-up ("you're cutting the music… you can do the matching of the song
  much more perfectly"). Now the song plays straight through from 24.17 s, a point chosen so
  its structure fits the film. The quiet breakdown falls under the topic map and 17×. The song's
  own silence falls on the cut to the power-up, the build runs under the cards, and the second
  drop lands on the flash. The logo lands on a phrase downbeat, 12 bars later, and the music
  fades out under the end card.
- **The film is fitted to the song:** scene lengths put every cut on a beat and "Your memory
  is ready" on a downbeat. The alignment is computed from the scenes' own sync points (`FLASH`,
  `CLEAR`, `FLY`), and `check()` warns if a retimed scene knocks anything off.
- **The logo sound over music is "Beat" (sting D), not the choir.** The choir swells for 1.2 s
  into the landing, and over a 150 BPM track Mustafa found it "doesn't fit the speed of this new
  design". D is a quick swish as the dots fly, then a thump, a click and a small sparkle as they
  lock, on the song's phrase downbeat. The films without music keep the choir he picked.
- **Whooshes, sparingly:** real Mixkit recordings, downloaded with Mustafa's OK on 2026-09-25
  (1492 cinematic, 1490 fast, 1489 air, 2350 sparkle, each levelled to -20 LUFS; `whoosh` in
  `lib/asmr.ts` with each one's peak time). The music cuts put one on six moments, each peaking
  on its moment:
  1. into the topic map;
  2. the dive into the post;
  3. the comment burst;
  4. out of the power-up into "Understand.";
  5. the pan down to the follower curve;
  6. into the last beat.

  Never on a line being read.
- **Risers, sparingly** (Mustafa: "risers and whooshes… as long as it doesn't hurt the design").
  The real Mixkit riser (2589) builds under the scan into "Your memory is ready" and under the
  recap into the logo. The flash needs none; the song builds into it. Transition whooshes wait
  on real recordings (the kit's swishes are soft synthesized paper swishes, not whooshes).
- **A wrapper must fill its slot.** `S05cMemoryReady` had a fixed 70-frame length. The music
  cut gave it 72 frames, so the last 2 rendered empty: a black flash Mustafa caught. It now
  takes its length from the slot. Before sending, scan renders with ffmpeg `blackdetect`.
- **Mix and master:** the music bed is at 0.22 under the ASMR kit (one number, `BED`).
  `scripts/master-audio.mjs` applies one gain to -14 LUFS plus a -2 dB peak limiter. Not
  ffmpeg's loudnorm: when the gain pushes peaks past the ceiling it compresses the whole mix,
  and the first master came out with the drop quieter than the build.

### Connect is one shot in the film too, 2026-09-25

Mustafa, on the landscape film: "we have YouTube and Substack as well [in the reel]… animate
into showing how Mysocial is connected to Claude and ChatGPT instead of having it as a separate
scene… a fluid motion with the camera." `S04Link` and `S04bAI` are replaced by `S04Connect`.
It is one wide board: six sources on the left, the memory in the middle, the AIs on the right.
The camera opens on the sources and the memory (the old Link frame), then pans right to the
memory and the AIs (the old AI frame). Every card shows only its success state (no spinners or
"Connecting…": "imagine that it's connected already… just success states"). The source list,
the AIs, the timing and the rails live
in `src/lib/connect.ts`, shared with `R04Connect` in the reels. All three cuts show all six
(Mustafa: "add YouTube and Substack to the full reel too").

### The end state: "Make more of what wins." (film and both reels), 2026-09-25

Mustafa: "one thing that is missing… the value or the end result… you make more content that
wins, which leads to growing your followers and getting… views and… likes. That's the end
state of what all of this is all for." It sits after the prompts and before the recap in the
landscape film (`S16Grow`, the post beside its figures, the chart full width) and in both
reels (`R16Grow`, stacked). Both scenes are layouts over `src/lib/grow.tsx`, which owns the
timing, the sound, the counters and the curve, so the versions can't drift apart.

- The line "Make more of / what wins." is shown alone, then settles at the top of the frame.
  His top post (last 90 days, "Words are cute. Effort is cuter.", `ig-effort`) lands and its
  real views and likes count up (2,164,673 and 282,881). The camera pans down to his real
  Instagram follower curve, plotted by date from 8,166 (Oct 2025) to 34,261 (Sep 2026), with
  the y-axis from zero, and it ends on +319%.
- Data: `instagramFollowersYear` in `src/data/memory.ts` (`get_channel_analytics`, days 365,
  pulled 2026-09-25). The curve ends on the 2026-09-23 snapshot so it agrees with the
  follower counts shown in the connect scene.
- It shows his results. It doesn't say Mysocial caused them. Before this runs as a paid ad,
  confirm with him how the numbers are attributed (skill rule: in ads a number is the
  creator's, not the viewer's).
- The recap stays three words, because its three full stops become the three dots of the
  mark.

### The short reel (47 s with the end state), 2026-09-25

`MySocialReelShort` (`src/films/reel/short.ts`, `npm run render:short` / `review:short`) is
the reel cut down to its core, in Mustafa's order: Meet Mysocial → Remember. → connect → scan →
"Your memory is ready" → topic map → 17× → power-up → Understand. → what your hits have in
common → Create. → prompts → recap and end card. It drops the findings, the analysis rows,
Content World, the Instagram-vs-TikTok question and gap, the three patterns, the chat, the
answer and "Post this next" ("we should just focus on the different prompts you can send").
Every scene is the reel's own, so a fix in the reel reaches the short too.

- **Connect lists six:** his four connected accounts plus YouTube and Substack
  (`R04ConnectAll`, `SOURCES`). Those two aren't his accounts, so they carry no number and
  no "your". They say what Mysocial takes from them, "Transcripts" and "Newsletters", the same
  words the power-up uses.
- **"Your memory is ready" without the rows** is `S05cMemoryReady`: the analyzing scene
  entered on the frame the first copy appears.

## Storyline (direction approved; visuals approved — "this is really good")

"Every chat starts from zero." Positioning from the July 2026 strategy doc:
**the social media memory layer for AI** / *Bring your AI. We bring the memory.*

**Phone-first (Mustafa, 2026-09-24): one thing per frame.** Layered scenes were split into
sequential full frames with hard cuts, and every word the viewer must read is 40 px or more.
**Every line gets its reading time**: scene lengths are computed from their text with
`src/lib/read.ts` (0.4 s + 1 s per 20 characters). Then **speed ramping** (Mustafa: "it's
all about speed ramping"): everything around the text is fast and each line gets its read.
Entrances land in about 8 frames, typing runs at 1.6× reading speed, counters finish in about
0.7 s, and pauses between beats are short. That took the film from 97.9 s to about 79 s
without shortening any reading time. To make it shorter again, cut words or beats, not
reading time. Scene order and lengths live in `src/film.ts`.

2. **Reveal**: the film opens here. "Meet" is on screen from frame 0, then the mark assembles
   and "Mysocial" rises.
3. **Remember.**
4. **Link**: his 4 connected channels (big cards with real follower counts) rail into one
   memory.
   - 4b **Your AI**: the memory rails to Claude and ChatGPT, big ("Waiting for memory…" →
     "Memory connected").
5. **Scan**: a big tilted masonry wall of his real posts across Instagram, TikTok, Threads and
   LinkedIn, including the Startup Of The Year photo. The mobile app's scan beam sweeps it and
   each post turns from grey to colour with a check. No labels or panels.
   - 5b **Found**: one post per frame, big. Each gets its own scan pass, then one finding lands
     on the right. The order:
     1. His best LinkedIn post, drawn in LinkedIn's own post chrome: "Mysocial is a finalist in
        the category 'Startup Of The Year'…", 131 likes, 51 comments, 22.9× his channel median.
        Its emotion: "passive networking → inspired and supportive". Mustafa asked for LinkedIn
        here because the best-paying customers will be thought leaders and CEOs. The photo shows
        him and his co-founder Ali; the caption, which names Ali, isn't shown.
     2. The TikTok's transcript.
     3. The spinach image's pattern.

     The Threads emotion finding was cut to keep the reading time. Each finding holds for 70% of
     its reading time: Mustafa found the full rule too long for these one-liners.
   - 5c **Analyzing**: "Analyzing your content" as the app's stage rows, big and centred: posts
     and comments counting up, videos transcribed, patterns found. Then **"Your memory is
     ready" alone, kinetic.** The line duplicates in a fast stack, a copy every 3 frames, each
     bigger and bolder with a rising pop. The older copies fly off and the last lands huge in
     the mark's gradient. Mustafa cut the three facts that were under it ("I don't want this
     list"), and asked for "duplicating… growing and improving".
6. **Topic map**: "Every post teaches it which words move people." shows alone while his real
   topic map fills in. A cursor then visits emotional safety (118 posts, 21.48x) and calm
   (12 posts, 1.25x) with the product tooltip, big. The camera follows the cursor.
   - 6b: "emotional safety" moves people 17× more than "calm." on its own frame. The 17× is
     computed as floor(21.48 / 1.25).
7. **Content World**: "Every post, linked to the others." Three of his real groups with every
   post in them, linked. The Instagram "deep sleep" post lights its links, including its
   Threads twin.
   - 7b: "What's on my Instagram but never on TikTok?" typed in the composer, big.
   - 7c: the answer, linked to the prompt. The question sits at the top as the sent message
     (Mysocial mention). 247 counts up in the gradient with a run of ticks and lands with a
     chime and a ring. Then "proven topics you've never taken to TikTok" with the TikTok mark,
     and the strongest three as cards with their Instagram views: deep sleep, mystery, lies.
     Mustafa: "I like that it's simple, but make it much more impactful", linked to the
     prompt.
8. **Power up**: pairs of big cards feed ChatGPT and Claude, one on each side, faster each
   pair. In order: Instagram and TikTok; audience gender and countries with flags; posts and
   videos; images and webinars; Threads and LinkedIn; YouTube and Substack (sources, no
   numbers); likes and growth. The aura charges and the dark spreads, then a flash: "Now your
   AI knows you."
9. **Understand.**
10. **Hit DNA**: the strand, with one big headline, "What your hits have in common · 13 hits.
    Three patterns." It holds for 70% of its reading time ("can also be like 30% shorter").
    - 10b: the three patterns as big rows. Each has its name, its best multiple and the three
      real posts that proved it.
11. **Create.**
12. **Chat**: the composer types "What should I post next?" and sends. The question then sits
    at the top and Mysocial's two steps check off: "Analyzed your Hit DNA", "Checked it's new".
    - 12b: the answer, big and streaming: "Your strongest pattern right now is calm love over
      chaotic romance." Its evidence sentence was cut because the Hit DNA frame had just shown
      it.
    - 12c: "Post this next:" and the draft as a big quote, nothing else. It runs 2.5 s ("four
      seconds when it could be two and a half"). Mustafa cut the
      how-to line and the source pills: "just show the actual next step so it's much much
      clearer".
13. **Prompts**: just the chat box, zoomed in, three prompts. The first and last type at
    reading speed and hold; the middle one flies by. No answers.
14. **Recap**: "Remember. Understand. Create." alone and centred. The full stops fly into the
    logo.
15. **End card**: "Bring your AI. We bring the memory." plus the "Works with ChatGPT · Claude"
    and mysocial.io pills, big.

## Decisions made on 2026-09-24 (ask Mustafa if any should change)

- **"Understand." replaces "Decode."** (Mustafa: simple words a CEO would use).
- **Hit DNA replaces the spinach breakdown** as the insight scene; Instagram images is the
  report used (3 strands, 13 hits, built 2026-09-21). The chat's idea is new in the strongest
  strand: "Some people feel like a rollercoaster. The right one feels like a Sunday morning."
  (duplicate risk 37/100, safe_to_post). "Chemistry makes your heart race…" scored 66 and was
  dropped.
- **Recap has no chat under it** (Mustafa): just the three words, then the logo.
- **YouTube, Substack, webinars** appear in the power-up as sources Mysocial reads — not his
  accounts (neither is connected), so no numbers and no "your".
- **Content World links** are drawn per group from the real memberships; the individual lines
  are representative (the product's exact edges come from its embedding graph), the groups,
  posts and related-group pairs are real. The gap answer is get_topics absentFromChannel tiktok.
- **Clear over busy** (Mustafa): findings never overlap each other or the tiles; the leaderboard
  word board was replaced by the product's real topic map with a cursor.
- **Topic-map words need 8+ posts.** The map's extreme weights (915×, 899×) rest on 1–2 posts.
- **No answers in the prompts scene.** Mustafa rejected the answer grid ("Ask anything. It
  already knows you."): show only the prompt box, zoomed in.
- **The scan panel ends on "Your memory is ready"** so the power-up owns "Now your AI knows you."
- **No problem scene.** Mustafa cut the "Based on my top posts, what wins?" opener; the film
  starts on "Meet Mysocial". Scene files keep their numbers (S02 is first).
- **Scan wall** skips `threads-sharp` (a 3:1 strip) and any post whose image shows other people.
  Extracted values are fixed per post in `data/memory.ts` → `extracted`; the rest of the wall
  shows only its real view count.
- **"Top post · last 90 days", not "best post".** The spinach image is #1 from
  `get_top_performing_posts_with_patterns` (90-day window). By raw views the May 17 reel
  "Attractive is common. Self-control is elite." (3,682,124) is bigger but has no stored
  media and sits outside that window.
- **Highlighted TikTok = "Attractive is common. Self-control is elite."** (805,686 views),
  cover = its frame at 20s, which carries the same line as its transcript chip. Of the 7 stored TikToks: "divinely protected" (2.42M) is shirtless in bed;
  "wagwan alaykum" (2.21M) is off-niche; the rest are under 1.4K views; the gym one doesn't
  show his face.
- **Avatar** = a crop of TikTok's own stored cover for "Being beautiful without making others
  feel less." (`tt-beautiful.jpg`). No profile picture is stored in content memory.
- **LinkedIn post shown as text only.** Its image is a screenshot of two other people's
  Threads posts (their names, faces and words), which can't go in an ad. The LinkedIn
  document about Mysocial was skipped: it carries "Illustrative UI" captions.
- **"Mysocial"** on screen (repo-wide canonical casing since 2026-08-25), not "MySocial".
  Component ids (`MySocialLaunch`, `MySocial-0x-…`) are unchanged so render commands still work.

## Real media access

- Stored at `gs://production-media-scraper-bucket/content-memory/{profileId}/{vendor}/{postId}/{index}-{contentHash}.{ext}`
  (layout from `connect-api/.../feature-content-memory/lib/durable-media.lib.js`). Profile id `1`.
  Stored media counts: Instagram 367, Threads 219, LinkedIn 40, TikTok 7.
- `scripts/posts.manifest.json` lists the posts the film uses plus `derive` steps (cover
  frame, avatar crop) that `pull-assets.mjs` cuts with ffmpeg. The script uses the GCS JSON
  API with `gcloud auth print-access-token`: `gcloud storage cp` hangs forever on this Mac.
- The local Cloud SQL proxy (`127.0.0.1:5432`, `PG_STRING` in connect-api `.env.local`) is
  **mysocial-dev**, which does not contain these prod assets. Don't use it for this.
- MCP quirk: untyped tool schemas receive args as strings, so `get_channel_posts(accountId)`
  fails from Claude Code. Use `search_posts(query)` → `read_post_brief(ref, detail: full)` for
  metrics and `get_post_media(ref)` for assets.

## Mustafa's rules for this film

- Storyline before visuals, derived from the canonical positioning.
- **No invented numbers** (also the `mysocial-content-thumbnails` rule): every figure comes from
  memory with a source — add it to `data/memory.ts` first.
- **No raw camera footage of Mustafa.** Use real imagery from his content in the database.
- Real platform, Claude and ChatGPT marks; show only channels that are actually connected
  (YouTube is not).
- Per `AGENTS.md`, load `~/.codex/skills/mysocial-content-thumbnails/SKILL.md`. The chat scene
  follows `references/mcp-chat-composer.md` + `assets/mcp-chat-composer.png`: **one chat
  box, Mysocial as the blue mention inside the composer, no rear panel, no standalone
  top-left logo.** The thread above it is plain text on the canvas.
- Don't put third-party commenters' words, names or faces in the ad.
- The repo is on `sprint/2026-w36` with unrelated uncommitted work. Touch only `services/video`.

## Open

- Committed in `23517cd38` and `6de0c0ed6` (release 2.43.0); later sound and tooling changes
  may be uncommitted, so check `git status`.
- On-screen copy follows the 2026-09-24 copy rule (Mysocial analyzes and understands posts; it
  never "reads" them): "Analyzing your content", "Analyzed your Hit DNA", images carry "Text on
  them, too".
- Numbers are a 2026-09-24 snapshot; re-pull before publishing if it ships much later.

## Talking-head films (proposed 2026-10-11, ADR-005, MS-793)

Mustafa sent three reference reels (a presenter on camera, word-timed captions, one graphic per
sentence) and asked what it takes to make them here. The plan is
`docs/tracking/decisions/ADR-005-talking-head-films.md`: the speech transcript is the timeline,
an `edit.ts` of phrase-anchored beats picks graphics from a new `kit/talk`, captions come from
`@remotion/captions`, sound from the ASMR kit. What exists so far:

- `npm run transcribe -- <clip> [out.json] [--model medium.en]` (`scripts/transcribe.mjs`):
  whisper.cpp via `@remotion/install-whisper-cpp` (installed into `whisper.cpp/`, git-ignored,
  1.5 GB model on first run), word-level `Caption[]`. About 40 s for a 60 s clip on the M1 Pro.
  The three references transcribed cleanly (median word 190–220 ms).
- `scripts/personmatte.swift`: Apple Vision person segmentation, one frame in, RGBA out.
  Tested on a reference frame: clean on hat, fingers and sleeve. The per-frame video version
  is not built; it is only needed if a film wants him cut out of the background, which none
  of the references do.
- `takes/` is reserved (git-ignored) for recordings and their derived files.
- Mustafa, 2026-10-11: no music; split screen first ("the most important thing"); Claude
  centres him automatically (`scripts/facebox.swift`, Vision face boxes, tested on 3 frames);
  green screen is the goal ("game over") once split screen stands. Open: a real take and the
  caption style.
