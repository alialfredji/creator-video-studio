# "The Idea": handoff

A 40 s hand-drawn brand film (1920×1080, 30 fps, composition `TheIdea`), the third take on the tribute ad
(ticket MS-861). The story, style bible and beat sheet are in `TREATMENT.md`; the score brief is in
`MUSIC_BRIEF.md`.

## Why it exists

The tribute ad (`src/films/tribute`) was rejected twice:
- **Cut 1, type on black:** "so boring, so bad, not visual, faster".
- **Cut 2, generated photo stills over his ambient track:** "the music is very cheap almost. The graphics,
  I don't like the images. I would rather just make everything like visual animations, like you can make
  stick figures… showcase someone brainstorming… be creative… I want you to win a Cannes award."

## The film

A stick-figure creator in a dot-grid notebook. Ink boils on twos; the machine is drawn with a ruler. The
only colour is the Mysocial blue, and it always means an idea.

| # | Scene | Frames | What happens |
|---|---|---|---|
| 1 | Nothing | 0–75 | A grid dot turns blue and draws the creator. "Here's to the creators." |
| 2 | Brainstorm | 75–270 | Scribbles, crumpled drafts in a mountain, a headstand, lying flat, then a spark. "Something out of nothing." |
| 3 | Making | 270–450 | The idea becomes a phone (it films itself), a mic and writing; cards pinned with tiny audiences; a riffle of pages; an ovation. "Everything that moved people." |
| 4 | Machine | 450–645 | The ruler-drawn machine thunks in and stamps blank grey copies; the page goes grey, the audience yawns and turns away, and the creator is buried. "Machines can make anything now." |
| 5 | Idea | 645–735 | Silence; a hand holds up the dot; the machine stamps empty circles twice and sputters; the creator climbs out. "Except the idea." |
| 6 | Memory | 735–990 | Old pages flipped back; every post becomes a blue dot and swirls into one memory, which becomes the machine's eye. Ink spreads over its ruler lines; it offers a spark, then films the creator. "Mysocial remembers every idea." / "So your AI works for you." / "Not instead of you." |
| 7 | Next | 990–1110 | A fresh page; the two sit facing each other; the creator touches a grid dot, which turns blue. "Here's to what you make next." |
| 8 | Mark | 1110–1200 | The dot plus two more become the exact mark (`LOGO_DOTS`), then "Mysocial", the tagline and the mysocial.io pill; the friends wave in the corner. |

Every cut is seamless: each scene exports `HANDOFF`, the next opens on it, and pixel checks were done at
each cut. 4→5 is a deliberate reverse angle on the cut to silence.

## How it was built

- **The kit** (`kit/`, see `kit/README.md`): ink and boil, paper, the creator rig (poses, expressions,
  walk), the audience, the ruler→hand machine, props and supers. Built by the lead animator with scenes 1–3.
- **Scenes:** four more animators built scenes 4–8 in parallel on the kit; each scene's plan and helpers
  sit in its own folder (`brainstorm/`, `making/`, `machine/`, `idea/`, `memory/`, `close/`).
- **Previews:** `preview/<Scene>.tsx` per scene, `preview/Opening.tsx` (1–3), `preview/Film.tsx` (the
  whole film on its own entry, so it renders even when another film in `src/Root.tsx` is mid-edit).

## Commands

```bash
cd services/video
node scripts/stills.mjs TheIdea 0 75 270 450 645 735 990 1110 1199 --entry src/films/idea/preview/Film.tsx
npx remotion render src/films/idea/preview/Film.tsx TheIdea out/idea/the-idea.raw.mp4 --crf=18 --concurrency=6
```

## Open

- **The score:** Mustafa is generating it in ElevenLabs Music from `MUSIC_BRIEF.md`. When it lands:
  1. map its beats and sections (numpy, as in `../tribute/grid.ts`);
  2. fit each scene's `SYNC` points to the music with `lib/Warp`;
  3. advance the render's audio 2048 samples before `scripts/master-audio.mjs` (Remotion's AAC lag; see
     `../tribute/HANDOFF.md`).
- **Kit wishes the animators logged:**
  - Machine: a built-in facing option, a rounded body fill, an arm `bend`, a stronger scan beam.
  - Audience: pose blends.
  - `PageTurn`: dotted page backs.
  - One shared empty-copy card.
- **Then:** the 30 s cut-down and the 9:16 version.
