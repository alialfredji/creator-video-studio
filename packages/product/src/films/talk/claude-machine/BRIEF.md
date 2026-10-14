# "Claude social media machine": brief for the scene agents (2026-10-12)

Mustafa cut this A-roll himself (42.5 s) and hands it over; we make everything after it. His ask,
verbatim: **"transcribe it, identify the different scenes, and then run different agents. That's gonna
make cinematic high-end motion graphics that supports my video. And then add nice captions."** The
take is ingested and transcribed and the beats are fixed (`timeline.ts`). Captions are drawn by the
film, not by you. Land things on phrases with `at('…')`, never on fixed frames.

> This is how you turn Claude into a social media machine. First, connect to Mysocial MCP. Now give
> Claude a video from your niche and ask it to break it down. Here's the transcript, here is the
> comments, and here is how it performed compared to that creator's usual posts. Then ask, what can I
> learn from this and how would I make my own version? Give it your audience, your product, and your
> voice. It can turn that research into a script and save the idea in Mysocial. Available both on your
> phone and on your desktop, like your shared notes app. If you wanna try it, start with Mysocial
> through the link in our bio.

## Read first

1. `.claude/skills/mysocial-talking-head/SKILL.md` (the approved style, his verdicts, the title rules)
   and its `references/what-moved-people.md`.
2. `.claude/skills/mysocial-remotion/SKILL.md` and `references/craft.md`, `formats.md`,
   `truth-and-assets.md`, `sound.md`.
3. `services/video/src/films/talk/consistent/HANDOFF.md` and the scenes in `src/kit/talk/zero/`:
   **the film he called "brutally good"; it is the bar.** Copy its techniques freely (copy code into
   your file; don't import another scene).
4. This film: `timeline.ts`, `src/kit/talk/machine/data.ts` (the facts) and
   `src/kit/talk/machine/common.tsx` (the shared objects).
5. Another session is building "No idea what to post" (`src/kit/talk/idea/`) on a similar story
   (Claude, an outlier, its comments, a saved idea). Both films will be posted: **don't reuse its
   concepts**; make yours distinct.

## The film (frame = 1/30 s; word@frame counted from the beat's start)

| Beat | Layout | Start | Frames | Words |
|---|---|---|---|---|
| hook | full | 0 | 48 | This@2 is@9 how@13 you@19 turn@26 Claude@34 |
| machine | split | 48 | 71 (graphic visible from 16) | into@0 a@11 social@14 media@32 machine.@46 |
| connect | split | 119 | 88 | First,@0 connect@19 to@37 Mysocial@49 MCP.@75 |
| give | split | 207 | 71 | Now@0 give@5 Claude@18 a@27 video@29 from@41 your@50 niche@59 |
| breakdown | split | 278 | 54 | and@0 ask@7 it@13 to@18 break@24 it@32 down.@36 |
| transcript | split | 332 | 38 | Here's@0 the@7 transcript,@13 |
| comments | split | 370 | 39 | here@0 is@6 the@11 comments,@18 |
| performance | split | 409 | 140 | and@0 here@3 is@10 how@13 it@17 performed@21 compared@36 to@58 that@67 creator's@75 usual@98 posts.@117 |
| ask | zoom | 549 | 74 | Then@0 ask,@8 what@23 can@31 I@38 learn@40 from@53 this@62 |
| version | split | 623 | 68 (graphic visible from 16) | and@0 how@6 would@13 I@24 make@26 my@35 own@41 version?@45 |
| inputs | split | 691 | 109 | Give@0 it@9 your@13 audience,@21 your@46 product,@54 and@78 your@82 voice.@90 |
| script | split | 800 | 83 | It@0 can@3 turn@10 that@18 research@28 into@48 a@59 script@62 |
| save | split | 883 | 79 | and@0 save@6 the@17 idea@26 in@38 Mysocial.@46 |
| devices | split | 962 | 114 | Available@0 both@22 on@33 your@38 phone@48 and@63 on@71 your@78 desktop,@90 |
| notes | split | 1076 | 60 | like@0 your@9 shared@18 notes@32 app.@43 |
| cta | split | 1136 | 193 | If@0 you@2 wanna@9 try@19 it,@25 start@34 with@46 Mysocial@56 through@75 the@92 link@108 in@109 our@114 bio.@121 (the recording ends at frame 139; the tail, 1.8 s, holds the end card) |

The camera moves over 16 frames where the layout changes: it **pulls back** from the full-frame hook
into the split on "into", **pushes in** on him at "Then ask" (zoom), and **pulls back** into the split
at "and how would I". A split graphic after a full/zoom beat is held back those 16 frames by the film
(`machine` and `version` have 16 fewer visible frames, and their `at()` is already shifted for it).

**Every two seconds something changes** (his note on the film before this one: "very simple, but
cinematic … it changes every two seconds, the graphics is moving"): a new state at least every ~60
frames, each landing on a word he says, and nothing ever still (drift, sweeps, counters, parallax). A
1.3-second beat (`transcript`, `comments`) gets one strong move; a 4-second beat gets two or three.

## The motif, so the cuts rhyme: the machine

"Turn Claude into a social media machine." **Claude is the engine** (`ClaudeMark` / `BrandGlyph
name="claude"`, exactly; never redrawn). Each beat is one part of the machine working:

- `machine`: Claude's mark spins up into the machine (the engine starts).
- `connect`: Mysocial plugs into it (the connector is its power).
- `give`: a video from his niche is fed in (`VideoCard`, always this one card).
- `breakdown`: the machine takes the video apart into three parts that the next three beats each
  own: the transcript, the comments, the performance.
- `ask` / `version`: his question goes in; "my own version" comes out.
- `inputs`: three more inputs feed it: his audience, his product, his voice.
- `script`: the machine writes the script (`IdeaCard` typing). `save`: the idea drops into Mysocial.
- `devices` / `notes`: the idea is there on his phone and his desktop, a shared library like a notes app.
- `cta`: the machine resolves into the Mysocial mark and the end card.

Make the machine **high-end, not cartoon**: precision, depth, light running along rails, glass,
things locking into place with a click; think product-launch film, not gears and smoke. The house look
holds (light ground, white cards, BR Sonoma, one gradient accent per frame). The motif is a rhyme,
not a cage: if a beat reads better without a machine part, drop it.

## Your files, and only your files

- Write `services/video/src/kit/talk/machine/<Scene>.tsx` for each scene you own, exporting
  `export const <Scene>: React.FC<GraphicProps>` (GraphicProps from `films/talk/lib`: `at(phrase)` =
  frame of that phrase's first word relative to the beat start, must be inside your beat; `frames` =
  beat length). The stub there now returns null; replace it. Use phrases long enough to be unique in
  your beat (`at('your voice')`, not `at('your')`).
- Wrap each in `Panel` (`src/kit/talk/Panel.tsx`): it routes sound (`sfx` prop, rendered in the audio
  layer so it rings across the cut) and gives a gentle 3D drift (`drift={false}` if you run your own
  camera). Sounds: `<Sfx src={asmr.…} at={frame} volume={…} />` from `src/lib/Sfx` and `src/lib/asmr`.
- Assets you add go in `services/video/public/talk/machine/<scene>/` (small files only).
- **Do not edit any other file**: not `lib.ts`, `TalkFilm.tsx`, `Panel.tsx`, `data.ts`, `common.tsx`,
  `timeline.ts`, the preview harness, `scripts/`, or another agent's scene. Put any helper inside your
  own file. If you truly need a shared change, say so in your report instead. Importing stable pieces
  is fine: `src/lib/*` (Sfx, asmr, Logo `Dot`/`LogoMark`, `BrandGlyph`, icons, Scan, format
  `compact`/`full`, read `readFrames`/`revealFrames`), `src/theme`, `src/kit/talk/Panel` (`Panel`,
  `PANEL`, `block`, `flyIn`, `Ring`, `card`, `headline`, `clamp`), `src/kit/talk/mk/common.tsx`
  (`keys`, `springs`, `useSpring`, `Camera`, `dof`, `shake`, `LightSweep`, `Bloom`, `Flash`,
  `Odometer`; its `Stage` is full-canvas, so in a split beat use `Panel`), `src/scenes/ChatThread.tsx`
  (`Composer`, `Mention`), and `src/kit/talk/machine/{data,common}`.
- Claude prompts use the approved composer only (`Composer` from `src/scenes/ChatThread.tsx`, as
  `src/kit/talk/Prompt.tsx` uses it: one white composer, the blue Mysocial mention inside, no rear
  window, no answer grid). A prompt only ever types **his words** from the transcript.

## Geometry (1080×1920)

- **Split beats**: your component renders inside the panel, 940×670 at canvas (70, 250). Under it the
  captions sit on a band centred on canvas y 985 (up to three words, ink); his window starts at y 1050.
  Everything readable stays inside the panel; nothing is drawn over the window or the caption band.
- **Full (`hook`)**: his take fills the canvas at scale 1. His hair reaches canvas y ≈ 480 during the
  hook (face boxes in `take.json`), so readable things sit above y 440: panel-local y 0–190. A title
  there is one line, by the title rule in the talking-head skill.
- **Zoom (`ask`)**: pushed in 1.15×; his hair reaches canvas y ≈ 560, so readable things sit in
  panel-local y 0–270 (canvas 250–520). Captions over a full/zoom take are white at canvas y 1385.
- On full/zoom beats atmosphere may bleed to the full canvas (position at left −70, top −250,
  1080×1920) but **nothing over his face**: no scrim, blur, grade, flash or leak across it.
- Light theme: the film's ground is light; the panel paints none of its own. Type sizes follow
  `formats.md` (watched on a phone). One thing per frame.

## His style notes (verbatim where quoted)

- "Cinematic high-end motion graphics that supports my video."
- "Much more visual, cinematic, almost motion graphic, as if it was an ad agency … instead of just
  regular checklists … visuals and motion graphics and UI elements." Depth, drift, a scan, things
  flying in, product UI being used, kinetic type.
- "Instead of making a tip list, each thing should have its own visual that explains."
- No placeholder skeleton bars, no generic silhouettes, no stock faces. Real things: Claude's mark,
  his avatar (`creator.avatar`), his posts (`public/posts`, `WINNERS`), the app icon (`APP.icon`), his
  Brand Studio documents and product card (`BRAND`), his idea (`IdeaCard`).
- No music. The ASMR kit (pops, ticks, keys, one chime on the logo lock at the end) under his voice; a
  whoosh only on a camera move (`machine` at its frame 0, `ask` at 0, `version` at 0). The hook gets a
  riser into its turn (his note on "Stay consistent": "some kind of riser … suspenseful in the
  beginning").

## Truth

Nothing invented. On-screen words are his (from the transcript) or a product's labels (Claude's,
Mysocial's). Numbers come only from `src/kit/talk/machine/data.ts` (each traced to a Mysocial tool and
date); show a multiple truncated ("27×"). Third-party posts (`VIDEO`, `NICHE`): never a handle, name,
face, caption, thumbnail, transcript line or comment words; a transcript or a comment may be suggested
(a waveform, lines of text out of focus, reaction badges) but never readable. Anything drawn for
illustration (a staged moment, bar heights for "usual posts", which comments react) gets a comment in
your file saying so. "Mysocial" is spelled that way on screen; Mysocial **analyzes** and
**understands**, it never "reads".

## Work like this

1. For each scene: brainstorm three distinct concepts (one line each). Pick the one that is most
   cinematic **and** reads in its seconds on a phone. Build it.
2. Typecheck: `cd services/video && source ~/.nvm/nvm.sh && nvm use 24 && npx tsc --noEmit`. Only your
   files matter; errors elsewhere are someone else's.
3. Stills in context (frame 0 = your beat's first frame):
   `node scripts/stills.mjs ZM-<id> <frames…> --entry src/films/talk/claude-machine/preview/<Scene>.tsx`
   then **look** at `out/stills/ZM-<id>/sheet.jpg` and single frames. Check readability, the panel
   bounds, the caption band, nothing over the window or his face. Iterate at least twice.
   To judge motion and sound, one small clip per scene at most:
   `node scripts/stills.mjs ZM-<id> --clip out/machine/<id>.mp4 --entry src/films/talk/claude-machine/preview/<Scene>.tsx`
4. **The machine is shared and the disk filled up an hour ago**: every stills run bundles a copy of
   `public/`. Run **one stills job at a time** (never in parallel), at most 8 frames a run, always
   through `scripts/stills.mjs` (it deletes its bundle), never `npx remotion render` or a full film.
5. Never: commit, stash, checkout, reset or stage anything (the checkout is shared with other
   sessions); `npm install`; Secret Manager, production databases, gcloud or kubectl; any MCP call (the
   facts are already in data.ts); downloads. If you think you need an asset that isn't in the repo, say
   so in your report.

## Report (under 250 words)

Per scene: the three concepts and which you built and why; what lands on which phrase; what is
illustrative; the path of your final stills sheet; anything that worries you (a beat too short for
what it must say, a shared change you'd want).

## Cut 2 (2026-10-12): his notes on cut 1, read these first

He called cut 1 "absolutely amazing", then:

1. **Real videos from the creator niche.** "When we show the video that we found, we want to use real
   thumbnails of videos and real stats … less about me, my type of content … more like real talking
   heads: brand deals, social media, influencer marketing, growing on Instagram." `data.ts` now holds
   them and `VideoCard` draws them (real cover, handle, platform, views as TikTok shows them, the
   multiple pill when lit):
   - `VIDEO`: @leland.d, "how I get consistent paid brand deals with 6k", 115,949 views, 527 comments,
     49 s; her usual is 2,259 views (median of her 23 most recent posts, Mysocial's own baseline), so
     **51×**. Real `TRANSCRIPT` and top `COMMENTS` from the Mysocial tool Claude calls.
   - `NICHE`: eight more real creator-niche TikToks with covers, handles and views.
   - The anonymous-card rule is lifted for this film (his call): covers, handles and counts are fine.
     Commenters stay anonymous: their words (`COMMENTS`), never their names or avatars.
2. **Claude actually doing it.** "When we give it to Claude, we need to show that we're sending an input
   to the chat context, and then Claude responds back … after a couple of tool calls, like getting the
   transcript, then show the transcript written out, and then getting the comments." `give` →
   `breakdown` → `transcript` → `comments` are one continuous Claude conversation: the video link and
   "Break it down" go into the chat; Claude calls `Mysocial` · `transcribe_video_url` (`TOOL`), the call
   completes, Claude writes the transcript out, then the comments. `performance` follows with the
   comparison (51× her usual).
3. **Nothing about his relationship content.** The idea is now his real creator-niche idea
   (`IDEA.hook`: "Before you write your next LinkedIn post, look at the ones that started
   conversations."); the audience is `BRAND.audience` ("Creators, experts and founder-led brands");
   his relationship posts and covers (`public/posts/ig-*`, `tt-*`) don't appear.
4. **Readable on a phone.** On the inputs turntable: "very hard to really read on mobile … this text is
   way too small". Every word meant to be read is at least **48 px** on the 1080×1920 canvas (56+ for
   anything that carries meaning), never on a spinning or steeply tilted surface, one thing per frame.
5. **Hook:** "Claude is too small … I want the icon to be big. I want it to spin in."
6. **Captions** are now plain subtitles drawn by the film (62 px ink on the band centred on y 985 in the
   split; 66 px white over a full/zoom take at y 1385). Keep the band clear, as before.

## Cut 3 (2026-10-12): the machine, and the audience

His note on cut 2, verbatim: "I don't want the machine to look like a fan. This isn't a machine. I need
you to really make it into a machine, something powerful, but still simple powerful … the more we make
it like these super extreme graphics, the more it feels like maybe even marketed for gamers, when in
reality our audience is marketing managers and CEOs and GTM teams. So they like these explosives, yes,
but to a degree, and a fan isn't really the metaphor."

- **Who it's for**: marketing managers, CEOs, GTM teams. Premium, calm, confident, product-like: an
  Apple product film or a Stripe / Linear launch, not a game trailer. Clean geometry, precise motion,
  light materials, one accent. Energy comes from timing and things locking into place, not effects:
  no spinning blades, sparks, lightning, particle bursts, heavy glow, neon, big shake.
- **The machine reads as a machine that makes content**, instantly: something goes in, something comes
  out, steadily and with force. For example a precise production line where the research goes in one
  side and finished posts come out the other, a press that stamps them, or a clean appliance-like unit
  with an intake and an output tray. Claude's mark (exact) is its core. What comes out is content for
  the platforms (real platform marks) using product labels or his idea card, never invented posts,
  captions or numbers.
