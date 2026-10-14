# "No idea what to post": brief for the scene agents (2026-10-12)

Mustafa cut this A-roll himself (48.1 s, his own frame-accurate edit) and from now on hands over
the A-roll; we make everything after it. His ask, verbatim: **"very simple, but cinematic … it
changes every two seconds, the graphics is moving."** The take is ingested and transcribed; the
beats are fixed (`timeline.ts`). Land things on phrases with `at('…')`, never on fixed frames.

> If you're a content creator and you have no idea what to post right now, let me show you
> something. Open Claude with Mysocial connected and say, find creators in my niche and show me
> the videos that performed above their usual views. Pick one that fits your audience and then
> ask, read the transcript and the comments, what are people responding to and what questions are
> they still asking? Now you have a starting point. Ask Claude to turn it into your own script
> using your experience and your voice and save the idea in Mysocial. Next time you sit down to
> record, open your saved ideas directly from the mobile phone or the web app. Try it through the
> link in our bio.

## Read first

1. `.claude/skills/mysocial-talking-head/SKILL.md` (the approved style, his verdicts, the title
   rules) and its `references/what-moved-people.md`.
2. `.claude/skills/mysocial-remotion/SKILL.md` and `references/craft.md`, `formats.md`,
   `truth-and-assets.md`, `sound.md`.
3. `services/video/src/films/talk/consistent/HANDOFF.md` and the scenes in
   `src/kit/talk/zero/` — **the film he called "brutally good"; it is the bar.** Copy its
   techniques freely (copy code into your file; don't import another scene).
4. This film: `src/films/talk/no-idea/timeline.ts`, `src/kit/talk/idea/data.ts` (facts),
   `src/kit/talk/idea/common.tsx` (shared objects).

## The film (frame = 1/30 s; word@frame from the beat's start)

| Beat | Layout | Start | Frames | Words |
|---|---|---|---|---|
| hook | full | 0 | 126 | If@2 you're@4 a@14 content@16 creator@29 and@42 you@46 have@49 no@55 idea@64 what@80 to@89 post@94 right@102 now,@113 |
| show | split | 126 | 52 | let@0 me@5 show@9 you@18 something.@24 |
| open | split | 178 | 94 | Open@0 Claude@7 with@21 Mysocial@31 connected@50 and@75 say,@84 |
| find | split | 272 | 68 | find@0 creators@13 in@39 my@44 niche@50 |
| outliers | split | 340 | 124 | and@0 show@4 me@12 the@16 videos@24 that@38 performed@47 above@68 their@80 usual@92 views.@103 |
| pick | split | 464 | 69 | Pick@0 one@9 that@16 fits@26 your@38 audience@47 |
| ask | split | 533 | 108 | and@0 then@8 ask,@21 read@31 the@41 transcript@50 and@78 the@80 comments,@89 |
| responding | split | 641 | 67 | what@0 are@11 people@18 responding@33 to@59 |
| questions | split | 708 | 92 | and@0 what@6 questions@17 are@38 they@46 still@56 asking?@68 |
| start | zoom | 800 | 72 | Now@0 you@7 have@15 a@25 starting@28 point.@49 |
| script | split | 872 | 93 | Ask@0 Claude@7 to@24 turn@32 it@40 into@49 your@56 own@67 script@75 |
| voice | split | 965 | 100 | using@0 your@15 experience@28 and@60 your@69 voice@81 |
| save | split | 1065 | 96 | and@0 save@9 the@23 idea@33 in@59 Mysocial.@59 |
| record | full | 1161 | 63 | Next@0 time@8 you@17 sit@25 down@32 to@41 record,@46 |
| apps | split | 1224 | 141 | open@0 your@10 saved@22 ideas@36 directly@53 from@69 the@73 mobile@80 phone@95 or@111 the@113 web@119 app.@125 |
| cta | split | 1365 | 132 | Try@0 it@5 through@10 the@27 link@35 in@49 our@50 bio.@56 — the recording ends at frame 81; the tail (1.8 s) holds the end card |

The camera moves over 16 frames wherever the layout changes (hook → show, questions → start,
start → script, save → record, record → apps). A split graphic after a full/zoom beat is held
back those 16 frames by the film, so `show`, `script` and `apps` have 16 fewer visible frames.

**"Changes every two seconds"** means: a new state at least every ~60 frames, each landing on a
word he says, and nothing ever still (drift, sweeps, counters, parallax). A 2-second beat gets
one strong move; a 4-second beat gets two.

## The motif, so the cuts rhyme

- **Claude is home base.** `show` brings in Claude; `open`, `find`, `outliers`, `ask` and
  `script` come back to the **same composer**: the approved Mysocial composer
  (`Composer` from `src/scenes/ChatThread.tsx`, as used by `src/kit/talk/Prompt.tsx`: one white
  composer, the blue Mysocial mention inside it, no rear window, no answer grid). The Claude mark
  is `BrandGlyph name="claude"`. A prompt only ever types **his words** from the transcript.
- **The outlier travels**: `outliers` (a wall of `OutlierCard`s) → `pick` (one, `OUTLIERS[0]` =
  `PICKED`, lit) → `ask` / `responding` / `questions` (the same card, its comments and
  transcript) → `start` (it locks into the starting point). Always `OutlierCard` from
  `common.tsx`, never your own version.
- **His idea travels**: `script` (Claude writes it: `IdeaCard`) → `voice` (his posts feed it) →
  `save` (Saved, into Mysocial) → `apps` (on his phone and the web app). Always `IdeaCard`.
- Full-frame beats (`hook`, `start`, `record`) are type over his head, owned by one agent so
  they read as one voice.

## Your files, and only your files

- Write `services/video/src/kit/talk/idea/<Scene>.tsx` for each scene you own, exporting
  `export const <Scene>: React.FC<GraphicProps>` (GraphicProps from `films/talk/lib`: `at(phrase)`
  = frame of that phrase's first word relative to the beat start, must be inside your beat;
  `frames` = beat length). The stub that is there now returns null; replace it.
- Wrap each in `Panel` (`src/kit/talk/Panel.tsx`): it routes sound (`sfx` prop, rendered in the
  audio layer so it rings across the cut) and gives a gentle 3D drift (`drift={false}` if you run
  your own camera). Sounds: `<Sfx src={asmr.…} at={frame} volume={…} />` from `src/lib/Sfx` and
  `src/lib/asmr`.
- Assets you add go in `services/video/public/talk/idea/<scene>/`.
- **Do not edit any other file**: not `lib.ts`, `TalkFilm.tsx`, `Panel.tsx`, `data.ts`,
  `common.tsx`, `timeline.ts`, the preview harness, `scripts/`, or another agent's scene. Put any
  helper inside your own file. If you truly need a shared change, say so in your report instead.
  Importing stable pieces is fine: `src/lib/*` (Sfx, asmr, Logo `Dot`/`LogoMark`, `BrandGlyph`,
  icons, Scan, format `compact`/`full`, read `readFrames`/`revealFrames`), `src/theme`,
  `src/kit/talk/Panel` (`Panel`, `PANEL`, `block`, `flyIn`, `Ring`, `card`, `headline`, `clamp`),
  `src/kit/talk/mk/common.tsx` (`keys`, `springs`, `useSpring`, `Camera`, `dof`, `shake`,
  `LightSweep`, `Bloom`, `Flash`, `Odometer`; its `Stage` is full-canvas, so in a split beat use
  `Panel`), `src/scenes/ChatThread.tsx` (`Composer`), and `src/kit/talk/idea/{data,common}`.

## Geometry (1080×1920)

- **Split beats**: your component renders inside the panel, 940×670 at canvas (70, 250).
  Directly under it the captions (one word at a time, ink, 76 px) sit centred on canvas y 985;
  his window starts at y 1050. Everything readable stays inside the panel; nothing is drawn over
  the window or the caption band.
- **Full / zoom beats** (`hook`, `start`, `record`): the same panel box, but his take fills the
  canvas. Readable things only above his head: use the take's face boxes
  (`take.faces` in `src/films/talk/no-idea/take.json`; this take is 1440×2560, scale it to the
  1080×1920 canvas) and the title rule in the talking-head skill (highest hair point = face top −
  45% of the face height; the title's foot 40 px above it). Captions there are white at canvas
  y 1385. Atmosphere may bleed to the full canvas (position at left −70, top −250, 1080×1920)
  but **nothing over his face**: no scrim, blur, grade, flash or leak across it (his cut-4 note).
- Light theme: the film's ground is light; the panel paints none of its own.
- Type sizes follow `formats.md` (it's watched on a phone). One thing per frame.

## His style notes (verbatim where quoted)

- "Very simple, but cinematic … it changes every two seconds, the graphics is moving."
- "Much more visual, cinematic, almost motion graphic, as if it was an ad agency … instead of
  just regular checklists … visuals and motion graphics and UI elements." Depth, drift, a scan,
  things flying in, product UI being used, kinetic type.
- "Instead of making a tip list, each thing should have its own visual that explains."
- No placeholder skeleton bars, no generic silhouettes. The outlier cards are anonymous on
  purpose (third-party posts); everything else is real: Claude's mark, his posts
  (`public/posts`, `WINNERS`, `topPost`), his avatar (`creator.avatar`), the app icon
  (`APP.icon`), his idea (`IdeaCard`).
- No music. The ASMR kit (pops, ticks, keys, one chime on the logo lock at the end) under his
  voice; a whoosh only on a camera move. The hook gets a riser into its turn (his cut-3 note on
  "Stay consistent").

## Truth

Nothing invented. On-screen words are his (from the transcript), a product's labels, or Claude's
reply in `data.ts` (`SCRIPT`, `SAVE`). Numbers come only from `src/kit/talk/idea/data.ts` (each
traced to a Mysocial tool and date). Third-party posts (cut 2, his call: "just add real
thumbnails"): their real covers show (`OutlierCard` draws `thumb`), but never a handle, name,
caption, transcript line or comment text. Anything drawn for illustration (a staged moment, which
comments ask, where people react) gets a comment in your file saying so.

## Work like this

1. For each scene: brainstorm three distinct concepts (one line each). Pick the one that is most
   cinematic **and** reads in its seconds on a phone. Build it.
2. Typecheck: `cd services/video && source ~/.nvm/nvm.sh && nvm use 24 && npx tsc --noEmit`.
   Only your files matter; errors elsewhere are someone else's.
3. Stills in context (frame 0 = your beat's first frame; at most 8 frames a run, the machine is
   shared):
   `node scripts/stills.mjs ZI-<id> <frames…> --entry src/films/talk/no-idea/preview/<Scene>.tsx`
   then **look** at `out/stills/ZI-<id>/sheet.jpg` and single frames. Check readability, the panel
   bounds, the caption band, nothing over the window or his face. Iterate at least twice.
   To judge motion and sound, one small clip per scene at most:
   `node scripts/stills.mjs ZI-<id> --clip out/idea/<id>.mp4 --entry src/films/talk/no-idea/preview/<Scene>.tsx`
   (always go through `scripts/stills.mjs`: it deletes its temp bundle; the disk is nearly full).
4. Never: commit, stash, checkout, reset or stage anything (the checkout is shared with other
   sessions); `npm install`; Secret Manager, production databases, gcloud or kubectl; any MCP
   call (the facts are already pulled into data.ts); downloads. If you think you need an asset
   that isn't in the repo, say so in your report.

## Report (under 250 words)

Per scene: the three concepts and which you built and why; what lands on which phrase; what is
illustrative; the path of your final stills sheet; anything that worries you (a beat too short
for what it must say, a shared change you'd want).
