# "Stay consistent": brief for the scene agents (2026-10-11)

Mustafa is recording a talking-head reel from this script. While he records, one agent per
scene builds the graphics. When his take lands it is ingested and every beat re-times to his
real words, so **land things on phrases, never on fixed frames**.

> You can be good at creating content and still hate what it takes to stay consistent.
> You find an idea, film it, post it, reply to everyone, check the numbers — and tomorrow you
> start all over again.
> That's why I built Mysocial. Connect your social accounts, and it helps you understand what
> worked, what your audience actually cares about, and what to make next.
> Search Mysocial: Social Intelligence on the App Store, connect your accounts, and stop
> starting from zero every morning.

## Read first

1. `.claude/skills/mysocial-talking-head/SKILL.md` (the approved style and his verdicts) and
   its `references/what-moved-people.md`.
2. `.claude/skills/mysocial-remotion/SKILL.md` and `references/craft.md`, `formats.md`,
   `truth-and-assets.md`, `sound.md`.
3. `services/video/src/films/talk/HANDOFF.md` (his notes per cut) and
   `services/video/src/films/talk/media-kit/HANDOFF.md` (the cinematic toolkit, motion-blur
   findings).

## The film

| Beat | Layout | Words (estimated frame of each word, from the beat's start) |
|---|---|---|
| hook | full | You@8 can@15 be@23 good@30 at@39 creating@46 content@62 and@76 still@84 hate@95 what@104 it@114 takes@120 to@132 stay@138 consistent.@147 (177 frames) |
| grind | split | You@0 find@8 an@18 idea,@24 film@38 it,@48 post@59 it,@69 reply@80 to@91 everyone,@98 check@118 the@129 numbers@137 (162) |
| again | split | and@0 tomorrow@8 you@24 start@32 all@43 over@51 again.@61 (82) |
| built | zoom | That's@0 why@13 I@21 built@26 Mysocial.@37 (64) |
| connect | split | Connect@0 your@14 social@23 accounts,@36 (57) |
| worked | split | and@0 it@8 helps@14 you@25 understand@33 what@52 worked,@62 (79) |
| audience | split | what@0 your@10 audience@19 actually@35 cares@51 about,@62 (78) |
| next | split | and@0 what@8 to@17 make@24 next.@33 (53) |
| store | split | Search@0 Mysocial:@13 Social@40 Intelligence@52 on@74 the@81 App@89 Store,@97 connect@113 your@127 accounts,@136 (157) |
| close | split | and@0 stop@8 starting@18 from@33 zero@43 every@52 morning.@63, then the end card holds to 132 (132) |

These timings are estimates (`script.ts`). His real take will differ by ±30%: a scene must
work at any length, land its parts with `at('phrase')`, and hold its final state if the beat
runs long. The camera moves over 16 frames wherever the layout changes (into `hook` →
`grind`, `again` → `built`, `built` → `connect`); a split graphic after a full/zoom beat is
already held back 16 frames by the film.

The face in the window is a **stand-in** (his brand-deal take, muted) until the real take.

## Your file, and only your file

- Write `services/video/src/kit/talk/zero/<Scene>.tsx`, exporting
  `export const <Scene>: React.FC<GraphicProps>` (GraphicProps from `films/talk/lib`:
  `at(phrase)` = frame of that phrase's first word relative to the beat start, must be a phrase
  inside your beat; `frames` = beat length).
- Wrap it in `Panel` (`src/kit/talk/Panel.tsx`): it routes sound (`sfx` prop, rendered in the
  audio layer so it rings across the cut) and gives a gentle 3D drift (`drift={false}` if you
  run your own camera). Sounds: `<Sfx src={asmr.…} at={frame} volume={…} />` from
  `src/lib/Sfx` and `src/lib/asmr`.
- Assets you add go in `services/video/public/talk/zero/<scene>/`.
- **Do not edit any other file**: not `lib.ts`, `TalkFilm.tsx`, `Panel.tsx`,
  `kit/talk/mk/common.tsx`, `kit/talk/zero/data.ts`, `timeline.ts`, the preview harness, or
  another scene. Put any helper inside your own file. Copy and adapt code from other films
  rather than importing a scene file that someone may be changing. Importing stable library
  pieces is fine: `src/lib/*` (Sfx, asmr, Logo `Dot`/`LogoMark`, `BrandGlyph`, icons, Scan),
  `src/theme` (`ms`, `font`, `logoGradient`), `src/kit/talk/Panel` (`Panel`, `PANEL`, `block`,
  `flyIn`, `Ring`, `card`, `headline`, `clamp`), `src/kit/talk/mk/common.tsx` helpers (`keys`,
  `springs`, `useSpring`, `Camera`, `dof`, `shake`, `LightSweep`, `Bloom`, `Flash`, `Odometer`;
  its `Stage` is full-canvas, so in a split beat use `Panel`), and `src/kit/talk/zero/data.ts`.

## Geometry (1080×1920)

- **Split beats**: your component renders inside the panel, 940×670 at canvas (70, 250).
  Directly under it the captions (one word at a time, ink, 76 px) sit centred on canvas
  y 985; his window starts at y 1050. Everything readable stays inside the panel; nothing is
  drawn over the window or the caption band.
- **Full / zoom beats** (`hook`, `built`): the same panel box, but his take fills the canvas.
  Readable things only in the top band (panel-local y 0–340): on the zoom his head starts
  about 330 px into the panel. Captions there are white at canvas y 1385. Atmosphere may
  bleed to the full canvas (position at left −70, top −250, 1080×1920: light leaks, vignette,
  flashes) but never hides his face.
- Light theme: the film's ground (`Backdrop`) is light; the panel paints none of its own.
- Type sizes follow `formats.md` (it's watched on a phone).

## His style notes (verbatim where quoted)

- "Much more visual, cinematic, almost motion graphic, as if it was an ad agency … instead of
  just regular checklists … visuals and motion graphics and UI elements." Depth, drift, a
  scan, things flying in, product UI being used, kinetic type.
- "Instead of making a tip list, each thing should have its own visual that explains."
- No placeholder skeleton bars, no generic silhouettes or tiles: real assets (brand marks via
  `BrandGlyph`/`simple-icons`, his own posts in `public/posts`, the app icon in `data.ts`).
- No music. The ASMR kit (pops, ticks, keys, one chime) under his voice; a whoosh only on a
  camera move.

## Truth

Nothing invented. On-screen words are his (from the script) or a product's labels. Numbers
come only from `kit/talk/zero/data.ts` (each traced to a Mysocial tool and date). Anything
drawn for illustration (a staged moment, a generic UI state) gets a comment in your file
saying so. Commenters' own words stay off screen (third parties).

## The motif, so the cuts rhyme

- `grind` is a **loop**: the five actions are stations on one ring or track, clockwise from
  12 o'clock: idea, film, post, reply, numbers. It ends with that loop running.
- `again` picks up the same ring, rewinds it on "tomorrow" and resets everything to **0**; it
  ends on a big `0` (BR Sonoma 700, `ms.ink`, tight tracking).
- `close` brings that `0` back on "zero" and turns it into the three dots of the Mysocial mark.

## Work like this

1. Brainstorm three distinct concepts for your scene (one line each). Pick the one that is
   most cinematic **and** reads in its seconds on a phone. Build it.
2. Typecheck: `cd services/video && source ~/.nvm/nvm.sh && nvm use 24 && npx tsc --noEmit`
   (errors in `src/films/connect-loop/StoryTall.tsx` are someone else's; ignore them).
3. Stills in context (frame 0 = your beat's first frame):
   `node scripts/stills.mjs ZC-<id> <frames…> --entry src/films/talk/consistent/preview/<Scene>.tsx`
   then **look** at `out/stills/ZC-<id>/sheet.jpg` and single frames. Check readability, the
   panel bounds, the caption band, nothing over the window. Iterate at least twice.
   A clip if you want to judge motion:
   `npx remotion render src/films/talk/consistent/preview/<Scene>.tsx ZC-<id> out/zero/<id>.mp4 --bundle-cache=false`
4. Never: commit, stash, checkout, reset or stage anything (the checkout is shared with other
   sessions); `npm install`; Secret Manager, production databases, gcloud or kubectl; writes
   through any MCP. Downloading a CC0 or Unsplash-licensed asset is fine if truly needed:
   record the source and licence in a comment.

## Report (under 250 words)

The three concepts and which you built and why; what lands on which phrase; what is
illustrative; the path of your final stills sheet; anything that worries you (length
sensitivity, a word Whisper may transcribe differently).
