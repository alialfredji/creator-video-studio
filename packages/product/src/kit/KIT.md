# The scene kit (`src/kit`)

These are reusable Mysocial motion scenes. Each one is a single choreography that you set
with a word (`text`) and a look (`theme`). They run on any canvas: in 9:16 they centre on
the platform-safe area, and in 16:9 they centre on the frame. They were built on
2026-09-26/27 from the showreel.

## Looks (`theme`)

| Theme | Ground | Type | Accent |
|---|---|---|---|
| `light` | the house ground `#f5f5f7` with the crosshair grid | ink `#1d1d1f` | the mark's gradient on the full stop |
| `night` | near-black `#0c0d12` with a radial lift | `#f5f5f7` | the gradient full stop, glowing (the power-up's dark exception used as a whole look) |
| `electric` | the mark's gradient as the ground | white | a white full stop |

Tokens are in `theme.ts` (`KIT_THEMES`). A scene reads only these tokens, so a new look is
one new entry.

## Scenes

| Scene | Default | Frames | Craft | Use it for |
|---|---|---|---|---|
| `Drop` | Physics. | 52 | the full stop bounces in on real parabolas with squash and stretch, and the letters kick up | an opener with energy |
| `Pulse` | Rhythm. | 46 | a dot field pulses in rings on the beat, and the letters land on a grid | a beat that marks a rhythm or a cadence |
| `Tunnel` | Depth. | 48 | a CSS-3D fly-through of turned frames that brakes onto the word | going "inside" something, or depth |
| `Stack` | Type. | 42 | the launch film's kinetic stack: copies grow bigger and bolder, then the last one lands | a payoff word ("Ready.", "Done.") |
| `Slam` | Speed. | 44 | slams in, drifts in slow motion, snaps out; it leans with its velocity and streaks follow | speed or momentum, and exits into the next cut |
| `Flip` | Flip. | 56 | a tile wall flips in a diagonal wave with the word painted across the backs | a reveal or a transformation |
| `Draw` | Draw. | 52 | the outline traces on in the accent, the fill floods in, the full stop pops | "Create" or "Make" moments |
| `Orbit` | Orbit. | 58 | the three dots orbit the word in 3D, then collapse into its full stop | connection, gravity, "everything around you" |
| `Split` | Idea. → Post. (`to`) | 56 | a line slices the word, the halves slide apart, the next word rises | before/after, A becomes B |
| `Count` | 2026 | 56 | an odometer with the digits spinning down, plus an optional `label` | a real figure from a facts file (see below) |
| `Lines` | Bring your AI. / We bring / the memory. | `linesFrames(text)` | an editorial headline: masked lines rise, hold for 70% of their reading time, then leave | taglines, a payoff sentence (lines split on `\n`) |
| `Mark` | Mysocial | 68 | the three dots spiral in and lock into the mark, a ring pulses out, the name rises | the end card (pass `text: ''` for the mark alone) |

Every scene holds or stretches to the length of its Sequence (exits are pinned to the end),
so give it more frames for a longer hold. A word ending in "." gets the accent full stop;
leave the dot off and there is no accent. Hero type shrinks to fit long words (`fitHero`).

## Using them

```tsx
import { beat, Drop, Mark, Split, DROP_LEN, SPLIT_LEN } from '../../kit';
import { SceneTrack } from '../../lib/SceneTrack';

const FILM = [
  beat('Hook', Drop, { text: 'Remember.', theme: 'night' }, DROP_LEN),
  beat('Turn', Split, { text: 'Idea.', to: 'Post.', theme: 'night' }, SPLIT_LEN),
  beat('End', Mark, { theme: 'night' }, 70),
];
export const MyFilm = () => <SceneTrack scenes={FILM} />;
```

In Studio (`npm run dev`), the **Kit** folder holds:
- `Kit-<Scene>` (9:16) and `Kit-<Scene>-Wide` (16:9), with editable props (`text`, `theme`,
  `to`, `label`)
- `Kit-Catalogue-light|night|electric`: all 12 scenes back to back in one look

The showreels in `films/showreel/` are built only from the kit. That makes them the
reference for cutting kit scenes together.

## Rules the kit keeps (from the mysocial-remotion skill)

- **Truth.** `Count` shows whatever `text` it's given. In a film, that value comes from the
  film's facts file with its source, never typed in by hand. The catalogue shows the year
  because it makes no claim.
- **Reading time.** Single words are rhythm beats and are exempt. `Lines` budgets its own
  length with `linesFrames` (70% of `readFrames`, the headline rule).
- **One accent per frame**, and hard cuts. Motion blur is used only on big type and mark
  moves.
- **Sound** comes only from the house ASMR kit and whooshes in `public/sfx`, and stays
  outside the blur (the `KitScene` wrapper handles this).
- **Words, not captions.** These are beats, not layouts for information. Product UI, posts
  and data belong in the film's own scenes.
