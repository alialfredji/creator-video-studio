# "No idea what to post": handoff

Talking-head reel (MS-793 format) on Mustafa's **own A-roll** of 2026-10-12. This is the first
film in the new way of working (Mustafa: "I just give you the A-roll and then you continue by
making all of the graphics … and the captioning"): he cuts the takes frame-accurately himself, we
transcribe, split into scenes and build one scene per agent in parallel from a shared brief
(`BRIEF.md`), like "Stay consistent" (`../consistent/`). His style ask for it: "very simple, but
cinematic … it changes every two seconds, the graphics is moving."

```bash
cd services/video
node scripts/stills.mjs ZI-<beat> 0 30 60 --entry src/films/talk/no-idea/preview/<Scene>.tsx   # one beat in context
node scripts/stills.mjs ZI-<beat> --clip out/idea/<beat>.mp4 --entry src/films/talk/no-idea/preview/<Scene>.tsx
npm run stills -- Talk-NoIdea 0 200 400 600 800 1000 1200 1400                               # the whole film
npx remotion render src/index.ts Talk-NoIdea out/talk-no-idea.mp4 --crf=16
```

## The take

`F93AEFA8-A144-44CA-95E1-0848A6FC8EB4.MP4`: 1440×2560 HEVC 30 fps, 48.0 s, lav mic indoors, face
in 96/96 samples. Ingested with `npm run take -- <file> no-idea` (no `--enhance`: he says the
audio is already high quality; −28.5 LUFS in, levelled to −16). Whisper's times line up with the
DTW times within about 0.3 s (one take, no repeated lines, unlike oct12-a's raw takes). Hand fix:
"my social" → "Mysocial" twice (merged tokens). `take.ts` adds `tailMs: 1800` for the end card and
`faceY: 0.51` (he sits close: at 0.48 his hair touched the split window's top).

## Beats (`timeline.ts`) and scenes (`src/kit/talk/idea/`)

16 beats, one per clause, 1.7–4.7 s each; full/zoom for the type-over-head moments (`hook`,
`start`, `record`), split for the rest. Built by 8 agents (2026-10-12): hook+start+record (one
voice for the over-head type), show+open (Claude arrives, Mysocial connector on),
find+outliers, pick+ask, responding+questions, script+voice, save+apps, cta.

Shared, frozen while they worked: `data.ts` (facts) and `common.tsx` (`OutlierCard`, `IdeaCard`,
the two objects that travel between beats, drawn once).

| Beat | Scene | What it does |
|---|---|---|
| hook | `Hook` | Frame 0 = the thumbnail: "no idea" white 122 px over "what to post" `#FFE800` 144 px, foot above his hair (face boxes). On "no idea" a caret backspaces the yellow line to a blinking caret; it retypes on "what… to… post" (a key per letter). Riser peaks on the beat's last frame; the title lifts away. |
| show | `Show` | The Claude and Mysocial marks fly in and meet on "something." (ring, bloom); the composer bursts toward the camera from that point and settles empty ("Ask anything"). |
| open | `Open` | A cursor clicks "+", a "Connectors" menu grows; the Mysocial row lights on "Mysocial", toggles ON on "connected"; the menu folds and the blue mention lands in the composer by "say,". The composer's resting place for the film: `Composer width 940 rows 2 fontSize 46` at panel (0, 186). |
| find | `Find` | Types "Find creators in my niche", sends, the camera pushes through the box into a field of creators that lights from the centre on "niche"; his six Universe topics pop in; 17,652 creators rolls in. |
| outliers | `Outliers` | Flies through the field; the eight real outliers fly in from the vanishing point on "videos", rise and light (multiples) on "above", the "usual views" floor line lights on "usual", 4,273 outliers lands on "views." |
| pick | `Pick` | A focus bracket hops over a wall of outliers and locks on the 27× post on "one"; the rest fall back grey. Two circles, "firm boundaries and self-respect" and "relationship red flags", meet behind it; the overlap glows and a check pops on "audience". |
| ask | `Ask` | The composer with the post attached types "Read the transcript and the comments" and sends; on "transcript" a 1:46 pill and a waveform unroll and a scan lights them; on "comments" they wind back, bubbles stream out, 1,997 comments rolls. |
| responding | `Responding` | The card's progress bar unrolls into a 0:00–1:46 timeline with a heat curve; bubbles bend to one moment, which spikes on "responding" as the playhead snaps to it. |
| questions | `Questions` | On "questions" a share of the bubbles flip to "?" and stack; on "still" some go quiet, the rest pulse; three more arrive on "asking?". |
| start | `Start` | Over his head (zoom): "a starting" rises by a pulsing target; on "point" the 27× card drops in as a pin and plants, "point" slams in yellow. |
| script | `Script` | The composer types "Turn it into my own script" with the post attached, sends; the Claude mark swallows the post and the IdeaCard opens out of it, the hook streaming word by word onto "script". |
| voice | `Voice` | Five of his real posts fan in above the card and pour into it on "experience"; on "voice" his avatar and a waveform from his real take's loudness pulse, and the hook ripples into ink. |
| save | `Save` | "Saved" pops on "save"; the app icon rises on "idea"; the card flies into it and the dots snap shut on "Mysocial". |
| record | `Record` | Full frame: viewfinder brackets hunt focus, lock; on "record" the dot goes red, the brackets turn red and the timecode runs. |
| apps | `Apps` | The icon grows into the phone; the real Ideas tab with his card on "ideas"; the phone turns in 3D on "mobile phone"; a browser at app.mysocial.io with the web Ideas board slides in on "web app". |
| cta | `Cta` | Dots swirl into the app icon beside "Mysocial" (the film's one chime); a link pill is tapped on "link" and grows to "Link in bio"; after the recording ends the card glides to the safe-area centre and holds about 1.1 s. |

Illustrative, commented in each file: every staged moment (menu and cursor, the field and
lighting wave, rise heights, the bracket and the diagram, the waveform shape, which moment people
react to, which bubbles ask, the pin, the swallow and streaming, the pour, the save gesture, the
card being the only one on the boards, the tap).

## Truth (`src/kit/talk/idea/data.ts`, pulled 2026-10-12 through the Mysocial MCP, workspace "musti")

- Universe: 17,652 creators, 8,189 posts (`universe_status`); 4,273 posts in his For You feed at
  3× or more their creator's usual views (`universe_content minMultiple 3`).
- Eight real outliers (platform, views, creator median, multiple truncated). The picked one is a
  TikTok in "relationship red flags": 1,041,100 views vs a creator median of 37,553 → 27×; 1,997
  comments; 1:46 (`get_universe_post`). **Third-party**: no handle, face, thumbnail, caption,
  transcript or comment text on screen; `OutlierCard` is anonymous on purpose.
- The idea is his real next idea ("Some people feel like a rollercoaster…",
  `check_if_idea_already_posted`, 2026-09-24), shown as the result of the flow: illustrative, it
  was not written from the picked post. His saved ideas in Mysocial are mostly imports of other
  creators' posts (third-party words), so none of those are shown.

## Shared changes made for this film

- `lib.ts` `framing('split')`: pushes in just enough that centring the face leaves no edge of the
  take inside the window (this take's face sat 70 px left of centre and a black strip showed).
  Consistent's split scale goes 0.870 → 0.923 and brand-deal's 0.870 → 0.882 if re-rendered: they
  had small strips too. `Take.faceY` (optional, default 0.48).
- `scripts/stills.mjs`: deletes its temp bundle when it ends (341 leftover bundles, 36 GB, had
  filled $TMPDIR; the disk was at 7 GB free) and gained `--clip` to render a scene preview as a
  small clip from the same bundle.

## Cut 1 (2026-10-12)

Assembled from the 8 agents' scenes; stills both sides of every cut: the composer holds its place
show → open → find, find → outliers is one camera move, ask → responding → questions and
script → voice → save are continuous; outliers → pick and pick → ask are hard cuts (different
layouts). Rendered with `node scripts/stills.mjs Talk-NoIdea --clip out/talk-no-idea.mp4 --scale 1
--crf 16` (1 min 46 s): 1,497 frames, 49.9 s, −16.0 LUFS, −1.24 dBTP, no black frames. Review copy
`out/talk-no-idea-review.mp4`, 12.7 MB, sent.

## Cut 2 (2026-10-12): real covers, the idea made in a Claude chat

Mustafa on cut 1: "I love it", and two asks, both done:
- "Add real thumbnails, that would make it much more powerful when identifying outliers":
  `OUTLIERS` is now eight real outliers in his niche (Universe topic "shes a 10", 423 posts at
  5×+; relationship red flags, dating standards, dating memes) with their stored covers cropped 9:16
  into `public/talk/idea/outliers/`; `OutlierCard` draws the cover with a dark foot for the views.
  Never the creator's handle, name or caption. Left out: a cover naming a person, a wedding photo
  with children. The skill now records this as his rule for outlier research.
- "Show how Claude generated the idea and then you can ask a follow-up question to Claude in the
  chat to save the idea": `script` → `voice` → `save` are one Claude thread (one agent): his prompt
  with the 27× post attached; Claude's reply with Mysocial tool rows (`search_content` with his
  posts fanning out on "experience", `get_brand_identity` with his avatar and real-voice waveform
  on "voice"); `SCRIPT` streams (the hook at 56 px); then the follow-up "Save the idea in
  Mysocial", the `save_content_idea` row, "Saved to your Ideas in Mysocial.", and the card dives
  into the app icon. `SCRIPT` was written by Claude (this session) from the picked post's topic, his
  hook, his commenters' top ask and his posts' voice (data.ts says so); not saved in his Mysocial.
- His note on cut 2's chat: the `search_content` fan showed his Instagram quote cards, "not actual
  video reels, which is contradicting because we're speaking about reels": the fan is now his three
  TikTok reels (`posts/tt-*.mp4`, playing muted).

## Open

- His verdict on cut 2.
- Known soft spots: the multiples on the outlier lineup are small; the web-app state in `apps`
  is small and holds about 0.7 s; the fit labels in `pick` get about 1.4 s; 17,652 and 4,273 are
  fully landed for about 0.6–0.7 s each.
- No music (none supplied yet).
- `Questions` imports helpers from `Responding` (same agent; the cut is exact).
