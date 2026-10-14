# "Claude social media machine": handoff

Talking-head reel (MS-793 format) on Mustafa's **own A-roll** of 2026-10-12, cut by him from the raw
takes of IMG_8581.MOV (the oct12-b session's take cut was replaced by his). His ask: "transcribe it,
identify the different scenes, and then run different agents. That's gonna make cinematic high-end
motion graphics that supports my video. And then add nice captions." Built like "Stay consistent"
(`../consistent/`) and "No idea what to post" (`../no-idea/`): one agent per scene file (or two or
three short ones) in parallel from a shared brief (`BRIEF.md`).

```bash
cd services/video
node scripts/stills.mjs ZM-<beat> 0 30 60 --entry src/films/talk/claude-machine/preview/<Scene>.tsx      # one beat in context
node scripts/stills.mjs ZM-captions 22 100 352 600 --entry src/films/talk/claude-machine/preview/CaptionsPreview.tsx   # captions alone
npm run stills -- Talk-ClaudeMachine 0 100 300 450 600 750 900 1100 1300                                # the whole film
```

## The take

`C4A7102C-46ED-4BEC-B418-5B73399B83CD.MP4`: 1080×1920 HEVC 30 fps, 42.5 s, −26.6 LUFS in (levelled to
−16), face in 85/85 samples. Ingested with `--enhance`, but the film plays the original sound:
DeepFilterNet lowered the floor by only 2 dB (`takes/claude-machine/source-enhanced.mp4`, moved out of
`public/` so bundles stay small). Hand fixes: "my social" → "Mysocial" ×3. "connect to Mysocial MCP":
"to" in two of three whisper passes. `take.ts`: `tailMs` 1800 for the end card, `faceY` 0.55 (his hair
reaches source y 462–582 against a median face centre of 896; at 0.48 the window cut his head).

## Beats (`timeline.ts`) and scenes (`src/kit/talk/machine/`)

16 beats, 1.3–4.7 s, a camera move at the hook → machine pull-back, a push-in at "Then ask" (zoom, the
composer over his head) and a pull-back at "and how would I". Agents (2026-10-12): hook+machine,
connect+give, breakdown+transcript+comments, performance, ask+version, inputs, script+save,
devices+notes, cta. Motif: Claude is the engine of a machine; each beat is one part of it working.
Shared, frozen while they worked: `data.ts` (facts) and `common.tsx` (`VideoCard`, `IdeaCard`, `ClaudeMark`).

| Beat | Scene | What it does |
|---|---|---|
| hook (full) | `Hook` | One-line title "[Claude mark] social media machine" ("machine" in yellow, 83 px), its foot 40 px above his hair, complete on frame 0. On "turn" the mark turns like an ignition key; on "Claude" it spins up and a warm light runs through the words; riser into "into", where the title pops away (the pull-back whoosh lives here: machine's sound starts after the camera hold). |
| machine | `Machine` | Claude's mark as the hub of a precision turbine: the rotor unfolds on "social", his four connected channels are flung out and dock on "media", everything locks at full speed on "machine." |
| connect | `Connect` | Claude's "Add custom connector" dialog (Settings › Connectors) typing Name "Mysocial" and app.mysocial.io/mcp, Add, the Mysocial connector with Connect, which shrinks into a plug that clicks into the Claude engine ring on "MCP." ("Add" is from services/website mcp.astro; OAuth sign-in left out.) |
| give | `Give` | His niche feed (real outliers, anonymous `VideoCard`s) runs beside the engine; it stops on the 27× video on "video", which flies into the ring and is clamped on "niche". |
| breakdown | `Breakdown` | Frame 0 matches give's end; brackets grip the card on "ask", glass layers (sound, comments, numbers) peel off along rails on "break" and click into colour on "down." |
| transcript | `Transcript` | The waveform's sections fall into five lines of deliberately unreadable text (random letters, ≥10 px blur) while a clock runs to 1:46, on "transcript,". |
| comments | `Comments` | A storm of reaction bubbles thickens round a count that climbs to 1,997 with a shockwave on "comments," (own non-overshooting counter: the shared `Odometer` overshoots on a count-up). |
| performance | `Performance` | To scale: the video rides a column of light up to 1,041,100 views (camera cranes after it), the 21 usual posts rise as a skyline at the true median, a rail counts 1× → 27×, "27×" slams in on "posts.". |
| ask (zoom) | `Ask` | The approved composer comes out of the depth above his head and types "What can I learn from this" word by word as he says it; send arms on "this". The pull-back whoosh into `version` lives here. |
| version | `Version` | The question completes and sends on "make"; a print head with Claude's mark reads the niche card while it writes his version (his own TikTok cover, avatar, @memusti), stamped "own", locked on "version?". |
| inputs | `Inputs` | A glass turntable with Claude at the hub: a reticle finds his audience in a crowd and "Self-aware high-standard realists" lands on "audience,"; his Mysocial product card on "product,"; his avatar with his Brand Studio document titles and "42 documents" on "voice."; each drops into the turntable. |
| script | `Script` | Six research tiles (Transcript, Comments, 27×, Audience, Product, Voice) light on "research", then turn over column by column into the `IdeaCard`, which writes his hook (whole first sentence on "script"). |
| save | `Save` | "Saved" pops on "save"; a glass Mysocial dock arrives on "idea"; the card drops in and the dots light on "Mysocial.". |
| devices | `Devices` | The card drops into the mobile app's Ideas board on "phone" (real labels and layout from connect-mobile), then a comet of light carries it along a rail to the web app's Ideas board on a laptop on "desktop,". |
| notes | `Notes` | His avatar and Claude's mark dock on the card on "shared" (true: Claude reads and saves his ideas through the MCP), blank notes fan out on "notes", the stack squares up on "app.". |
| cta | `Cta` | A dial whose three sockets sit where the Mysocial dots sit: light on "try it", dots run in on "start", lock with the one chime on "Mysocial", fold into a generic bio row whose link is tapped on "link", unfold into the end card ("Start with Mysocial", "Link in bio") on "bio.", which glides to the safe-area centre after the recording and holds about 1 s. |

The agents' open worries: `connect` shows the connector card only ~0.3 s; `inputs` gives the segment label
and "42 documents" ~0.6 s each (Brand Studio's own UI says "sources", the film says "documents");
`script` types the 83-character hook at 20 chars/s, so the second sentence finishes on "Mysocial." in
`save`; `version` packs a lot into 1.7 s; the 27× holds ~0.8 s before the cut; the bio row is
Mysocial's (he says "our bio"), swap to his own avatar if it posts from his account.

## Captions (`Captions.tsx`, `lines.ts`)

"Nice captions": phrase lines instead of TalkFilm's one word at a time. 42 lines written by hand in his
phrasing (≤ ~20 characters, never breaking a phrase: "social media machine" stays whole), checked word
for word against the transcript (a mismatch throws with the line named). Each line builds as he speaks
it; the word he is saying sits on a #FFE800 highlighter (the title's yellow) that wipes in left to right
over 4 frames, ink on yellow. Split: BR Sonoma 800, 70 px, ink, centred on y 985. Over a full/zoom take:
80 px white with a shadow at y 1385. Around a camera move the line fades out and back in like
TalkFilm's. Film.tsx passes `captions={false}` to TalkFilm and draws `PhraseCaptions` on top; nothing
shared changed.

## Truth (`src/kit/talk/machine/data.ts`, pulled 2026-10-12 through the Mysocial MCP, workspace "musti")

- Connector: Claude custom connector "Mysocial", `https://app.mysocial.io/mcp` (plugin .mcp.json).
- The niche video: the same real outlier "No idea what to post" uses (TikTok, 1,041,100 views vs the
  creator's median 37,553 over 21 recent posts → 27×, 1:46, 1,997 comments; `get_universe_post`).
  Third-party: anonymous `VideoCard`; transcript and comments are never readable.
- His audience segment and territories (`get_audience`), his Brand Studio product card for Mysocial
  (tagline "Your social content and audience, understood by your AI.") and identity with 42 documents
  (`list_brand_products`, `get_brand_identity`). "Elite Standards" is not launched: never on screen.
- The idea is his real next idea (`check_if_idea_already_posted`, 2026-09-24): illustrative as the
  output of this flow.

## Shared changes made for this film

None to shared code. Ops: the disk filled to 189 MB at 03:08 (each stills bundle copies `public/`, and
`public/takes` had grown to 2.7 GB with raw takes; plus ~200 stale bundles from 2026-10-11 in
`$TMPDIR`). Stale bundles older than 40 min deleted (53 GB free); unused recordings moved from
`public/takes/` to `takes/<slug>/` by all three sessions (`public/takes` 465 MB).

## Cut 1 (2026-10-12)

`node scripts/stills.mjs Talk-ClaudeMachine --clip out/talk-claude-machine.mp4 --scale 1 --crf 16`
(1 m 56 s): 1080×1920, 30 fps, 1,329 frames (44.3 s with the 1.8 s tail), −16.4 LUFS, −1.4 dBTP, no
black frames, no trim needed. Review copy `out/talk-claude-machine-review.mp4` (crf 25), 11.8 MB, sent.

## Cut 2 notes (2026-10-12, Mustafa on cut 1: "absolutely amazing", then)

- **Real videos from the creator niche**: "use real thumbnails of videos and real stats … less about me,
  my type of content … real talking heads: brand deals, social media, influencer marketing, growing on
  Instagram", found with our own search tools, thumbnails downloaded. Done: `search_tiktok` (three
  queries) → eight creator-niche TikToks; covers from TikTok's public oEmbed into
  `public/talk/machine/niche/`. The hero is @leland.d's "how I get consistent paid brand deals with 6k":
  inspected with the Mysocial tool Claude would call (`transcribe_video_url`, save false), which
  returned her transcript, top comments, metrics and the comparison with her stored baseline (2,259
  median over 23 posts → 51×). SocialCrawl (4 credits) was used to look at creators' recent videos
  before the Mysocial comparison made it unnecessary. The anonymous-card rule is lifted for this film
  by him; commenters stay anonymous.
- **Claude doing it**: "show that we're sending an input to the chat context and then Claude responds
  … after a couple of tool calls … the transcript written out, and then the comments": give →
  breakdown → transcript → comments rebuilt as one Claude conversation (new agent).
- **Hook**: "Claude is too small … I want the icon to be big … spin in."
- **Captions**: "I don't like the yellow text captions … simple, basic … don't animate so much … like
  movie subtitles, but no background color": `Captions.tsx` is now plain subtitles (the whole line at
  once, 62 px ink on the band, 66 px white with a soft shadow over the take).
- **Inputs**: the turntable was "very hard to really read on mobile … text way too small": redesign,
  one input at a time, ≥ 48 px.
- Nothing about his relationship content: the idea is now his real creator-niche idea 1392 ("Before you
  write your next LinkedIn post, look at the ones that started conversations."), the audience is
  Mysocial's own product-card audience ("Creators, experts and founder-led brands").

## Cut 2 (2026-10-12)

Seven agents: a new one rebuilt give → breakdown → transcript → comments as one Claude.ai conversation
(a drum of real creator covers stops on her video; it drops into Claude's box as the attachment; "Break
it down" sends; the Mysocial `transcribe_video_url` call runs and ticks done; her transcript streams in
Claude's serif (Source Serif 4, from the website's fonts: the one departure from BR Sonoma); her top
comment lands with ♥ 197). The hook's Claude mark is a 184 px tile spinning in (settled by frame 10;
the cleanest cover frame is from ~12). Inputs is one flat input at a time (84–112 px). Version pairs
@leland.d's real card with a still of him from this take (`public/talk/machine/version/still.jpg`).
Performance opens on Claude's comparison row, then the to-scale tower (23 posts, 51×). Script, save,
devices and notes carry his LinkedIn idea; devices ends close on the laptop's Ideas board. `VideoCard`'s
pill, views and handle were enlarged (46/28/26 · u).
Render: 1,329 frames, 44.3 s, −16.4 LUFS, −1.4 dBTP, no black frames; review copy 11.4 MB, sent.

## Cut 3 (2026-10-12): a real machine, a calmer tone

His note on cut 2: "I don't want the machine to look like a fan … make it into a machine, something
powerful, but still simple powerful … super extreme graphics … feels … marketed for gamers … our
audience is marketing managers and CEOs and GTM teams … explosives, yes, but to a degree." A new agent
rebuilt `machine` and `connect` around one design (`ContentMachine`, exported from `Machine.tsx` with
`HERO` and `Stage3D`): a white unit with Claude's mark behind a rounded-square window on a production
line; real creator-niche covers go in on the left, platform cards ("Post", "Script", "Idea" with real
platform marks) step out on the right, one step every 6 frames at full speed, each with a click. In
`connect` the Mysocial connector folds into a cartridge that seats in the machine's top bay on "MCP."
and powers it on. `version` lost its sparks, glows and flash (a thin blue print line, a calm lock).
The talking-head skill now records the audience and tone rule.
Render: 1,329 frames, 44.3 s, −16.4 LUFS, −1.4 dBTP, no black frames; review copy 11.2 MB, sent.

## Cut 4 (2026-10-12): fewer sweeps

Mustafa on cut 3: "I love this video so much. The only thing that I hate … the amount of times you do
the sweep … the scanning sweep over different cards … use this very timely … when a card comes and it
feels like scanning or something fresh … But I do love everything." The light sweep was in 13 of 16
scenes (about 20 times). Kept three: the Mysocial tool row while Claude reads the video (`Give.tsx`
ToolRow, used by `transcript`), the idea card on "script" (`Script.tsx`) and the card landing on the
phone (`Devices.tsx`). Removed: the hook's glint through the title, the composer (`ask`), the link tile
and the picked card (`give`), the performance card, the product card (`inputs`), `version`, both in
`save`, the research tiles and the 51× pill (`script`), the web card, laptop screen and phone gloss
(`devices`, plus the glowing scan line on the web reveal), `notes`, and the end card (`cta`).
Render: 1,329 frames, 44.3 s, −16.4 LUFS, −1.4 dBTP, no black frames; review copy 11.1 MB, sent.

## Cut 5 (2026-10-12): the cinematic ending

Mustafa on cut 4: "I love it, but … the ending, I don't want it to be a bell-like hit. I want it to be
this cinematic ending we had … in the media kit video." `cta` keeps its speech part (app icon, "Start
with Mysocial", the bio row tapped on "link") without the chime or any sweep, and ends on the media-kit
close (`kit/talk/mk/Close.tsx`, copied): three dots leave depth on a helix at frame 119, the house choir
sting (`LogoSting` variant C, his pick for films without music) swells into the lock on frame 160, dead
centre of the safe area after his window has faded, a ring and a bloom leave the mark, and the camera
pulls back to the end card (mark, "Mysocial", "Link in bio") that holds from about 195. `take.ts`
tail 1.8 → 3.0 s for it.
Render: 1,365 frames, 45.5 s, −16.6 LUFS, −1.4 dBTP (the ending −19.9 LUFS, −7.0 dBTP), no black frames.

## Cut 6 (2026-10-12): his music, engineered

Mustafa, with "Majestic AMBIENT Background Music Free Download.mp3" (130 s): "what if we chose a nice
section from this sound to use as background music, and engineer the music." `Film.tsx` `Score`:

- **EQ for speech** (the bed file, git-ignored; the recreate command is in `Film.tsx`): high-pass 35 Hz,
  −2 dB at 300 Hz, −3.5 dB at 2.8 kHz (his presence band), bass and drop untouched; −15.9 LUFS.
- **One offset, never a cut**: the film starts 3.4 s into the song. Mapped with numpy (bass band,
  spectral flux): the bass enters on "and ask it to break it down" (song 13.2 s), the bass breathes
  just before "the link" (44.0–44.4 s), and the drop's downbeat lands on the logo lock. Measured on
  the render: the sub-bass is silent on frames 1291–1296, comes in on 1296.7 against the lock on 1296,
  and the full band swells in 0.4 s later (1–4 kHz +12 dB), exactly as the ring leaves the mark.
- **Levels**: under his voice the bed (0.12) sits 18–25 dB down, growing with the song (−41 → −35 LUFS
  against his −16). From the end of "bio." it swells over 20 frames to 0.5, the close at about
  −21 LUFS, the media-kit close's level (0.36 measured −23.7, 8 dB under his voice: a dip, not a
  finish), then fades over the last 0.8 s.
- **The lock's sound over music** (`Cta.tsx` `LockSound`, `StingVariantContext` 'D'): a soft swish
  into the lock, a thump and a click. The choir would fight the song's chord, and the crystal is the
  bell he turned down. The scene previews, without music, keep the choir (C).

Render: 1,365 frames, 45.5 s, −16.6 LUFS, −1.5 dBTP (the close −20.5 LUFS, −6.5 dBTP), no black
frames; review copy 11.4 MB, sent.

## Open

- His verdict on cut 6 (the music: the section, the level under his voice, the close).
- The music's licence: "Free Download" in a file name is not a licence. Find the track's source and
  its terms before posting (a boosted or paid post needs commercial use; credit if it asks).
- Whose bio: the cta's bio row is Mysocial's ("our bio"); if the reel posts from his own account, his
  avatar and name.
- Claude's reply is set in a serif (Source Serif 4, as Claude.ai draws it); his call if it should be sans.
- The creator in the example is @leland.d (a real video, real numbers); tagging or crediting them
  when posting is his call.
- The shared `Odometer` (`kit/talk/mk/common.tsx`) overshoots on a count-up (showed 8,05x on the way to
  1,997); `Comments` uses its own counter.
