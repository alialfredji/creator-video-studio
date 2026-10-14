# Connect loop

Created 2026-10-11 on Mustafa's ask: a 5–6 s looping version of the launch film's connect board
(`src/scenes/S04Connect.tsx`). Instagram, TikTok, YouTube, LinkedIn, Threads and Substack rail into
Mysocial; the intelligence rails out to Claude and ChatGPT.

v2 (same day, his note): the middle is a checkout line. Content rides a belt and stops under a
scanner beam one item every 10 frames (Reel, Long-form, Post, Short, Article, Thread), gets a green
check, and a counter climbs to 3,786 posts / 13,930 comments analyzed (`get_audience`, model built
2026-09-21, via `src/data/memory.ts`). v1's cycling findings line (Psychographics → Hit DNA) was
replaced by this. Reel/Short/Post images are his own posts; Long-form, Article and Thread are drawn
(YouTube and Substack aren't his accounts; his Threads images crop to unreadable text).

- 1920×1080, 30 fps, 180 frames, silent. One board, no camera move, no numbers.
- Seamless belt: periodic in 180 frames (packets every 30, an item every 10, 6 types). The counter
  climbs over ~5 s and resets with an 8-frame fade at the loop point.
- Own entry point (`index.ts`), not in Root.tsx.

Render: `npx remotion render src/films/connect-loop/index.ts ConnectLoop out/connect-loop.mp4 --crf=16 --muted`
Stills: `node scripts/stills.mjs ConnectLoop 0 30 90 --entry src/films/connect-loop/index.ts`

## Cinematic cut (`ConnectLoopCinematic`, `Cinematic.tsx`)

Mustafa loved the clean loop ("absolutely fantastic") and asked for "much more cinematic". Same board
and words, at night: a 3D camera that orbits ±8° once per loop and breathes in twice, depth of field
from each card's depth after the orbit (max 1.6 px so names stay readable), glowing light-trail rails
with comet packets, a volumetric bloom and slow god-rays behind the core, an anamorphic flare across
the logo once per finding, bokeh drifting through depth, vignette and grain.

- First pass had DOF up to 3.2 px (source names unreadable) and an 11° orbit plus push-in that cropped
  the left column. Both toned down.
- The grain re-seeds every frame (`frame % 24`), so it is noise rather than part of the seam.

Render: `npx remotion render src/films/connect-loop/index.ts ConnectLoopCinematic out/connect-loop-cinematic.mp4 --crf=16 --muted`

v3 (same day, his notes): it ships as a looping GIF, so **nothing fades**. The counter races up
over 3.5 s, holds the totals, and restarts from 0 on frame 0 with a hard cut. The board is
mirror-symmetric and the card, scanner and wordmark sit on the frame's centre line (x 960): he
said the scanner must be centred. Claude and ChatGPT are their marks alone, big, with no white
tile and no "Knows your content". Long-form is a horizontal 16:9 video; the scanner window
reshapes to each item as it rides in.

GIF: `ffmpeg -i out/connect-loop.mp4 -vf "fps=30,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=192:stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle" -loop 0 out/connect-loop.gif` (~10 MB).

`Cinematic.tsx` (ConnectLoopCinematic) is a parallel night cut by another session; it still uses
`FINDINGS` from data.ts.

v4 (same day): items zoomed 1.36× (`ZOOM`, faces drawn at base size and scaled) so three show
at a time with the next ones peeking at the edges; the card is 744 px tall to fit them.

## ConnectStory (Story.tsx), 2026-10-11

His brief: a 3D camera move. Close on the channels as they arrive; zoom out as the arrows and a
mesh draw in; each channel shoots out its content (Instagram a Reel, TikTok a Short, YouTube a
long-form video, LinkedIn a Post, Threads a Thread, Substack an Article) along its rail onto the
belt; zoom out to the scanner, which breaks each item down (Hook / Topic / Audience chips for the
first round, plain dots once the line is at full speed); full board, the breakdown flows into
Claude and ChatGPT. 11 s (330 frames), motion blur 5 samples, silent.

- Imports the loop's layout from Film.tsx, so its last frames are the loop's board at zoom 1 and
  the loop can follow it.
- Camera: CSS perspective 1900; keyframes in `CAM` (focus x, zoom, yaw, pitch) plus `camY`, which
  tracks down the column in step with the tiles popping in.
- Belt schedule `T`: the first scans are slow enough to follow (24, 21, 18… frames), then the
  loop's pace of 10. Item k lands in the waiting slot while item k-1 is under the beam.

Render: `npx remotion render src/films/connect-loop/index.ts ConnectStory out/connect-story.mp4 --crf=16 --muted` (~2.5 min).

ConnectStory v2 (same day, his notes): each channel writes its name beside its logo as it lands
(one every 10 frames), and the names wipe away before the rails draw, so the board stays
logos-only like the loop. The mesh is gone: he found the extra lines to the card's top and
bottom too many, so it's one rail per channel into the centre. Everything after the intro moved
28 frames later; 358 frames (~12 s).

## ConnectVoiced (Voiced.tsx), 2026-10-11

His voiceover (`public/vo/connect-channels.mp3`, from ~/Downloads/Connect channels.mp3, 21.7 s),
transcribed word by word with `scripts/transcribe.mjs` (whisper medium.en) into
`vo.captions.json`. What he actually says: "If you create content across platforms, you can now
connect your channels to Mysocial. We analyze your transcripts, images, and comments, then bring
that context into Claude and ChatGPT. Then ask your chat, 'Mysocial, based on my best performing
videos, what should I create next?' Watch it connect the dots and uncover ideas you hadn't
considered."

- 0–11.67 s: the board (Story.tsx, retimed to the VO): tiles on "content across platforms",
  rails on "connect", the card on "Mysocial", the first three beams on "transcripts", "images",
  "comments" (each gives off that word as a chip out of the item), AIs on "Claude" / "ChatGPT",
  then a push toward the AIs.
- 11.67–17.8 s: the approved composer (scenes/ChatThread Composer). "Ask anything" until the
  mention appears on "Mysocial" (13.24 s); each word types across the time it is spoken; sends.
- 17.8 s–end: his six top hits (hitDna strands 0–1, multiples truncated) connect on "connect the
  dots", gather on "uncover", and the idea lands: nextIdea.hook ("Post this next:"), held for its
  reading time. 24.8 s total.
- Note: the VO says "videos"; the hit cards are his Instagram image posts (that's where Hit DNA's
  evidence is).

## ConnectVoicedTall (9:16, StoryTall.tsx), 2026-10-11

His ask: the voiced film as a Reel. Same composition component (`ConnectVoiced` switches on
`useTall()`), same VO timing (StoryTall imports the schedule from Story.tsx). Re-laid out, not
resized: channels as a 2×3 grid of cards (logo + name, so the names stay), rails down the centre
gutter into Mysocial's top, the belt inside a 960-wide card, Claude and ChatGPT side by side below.
Camera: tilted close on the grid as the cards land, pull out (channels + Mysocial), push in on
the scanner for the three words, pan down to Mysocial + AIs, push toward the AIs. Ask: composer
860 wide (send button clear of the right button rail), 4 rows at 62 px. Dots: a 2×3 grid on the
safe area walked as a ring. Idea: 92 px.

- Safe check: `ConnectVoicedTall-SafeCheck` (reel/SafeGuides overlay). During the scanner push the
  last row of channel cards sits in the top band behind the platform header; that's context, not
  something to read.
- Fixed for both formats: the dots' gradient is userSpaceOnUse, because a perfectly horizontal or
  vertical line has a zero-area box and a bounding-box gradient doesn't draw on it.

Render: `npx remotion render src/films/connect-loop/index.ts ConnectVoicedTall out/connect-voiced-vertical.mp4 --crf=16`

## Feeder physics (both formats), 2026-10-11

His note: items going from the channels into the scanner weren't seamless; in the Reel they came
in at the top centre and swerved left into their spot, "very unphysics-like".

- The rule now (Story.tsx `flightStart` / `flightAt`): item k flies along its rail (RAIL_T 12
  frames, speeding up), then slides from the belt's entry into the empty spot before the scanner
  (SLIDE_T 5 frames, settling), arriving exactly at T[k], when the belt takes it. The spot is
  always free: item k-1 moved under the scanner at T[k-1]. The rail ends pointing the way the belt
  runs, so nothing turns and nothing passes through anything. Items join the belt at T[k].
- Landscape: the rails meet the card's left edge at belt height (`INTAKE`); items slide in from
  the left. The card no longer clips (overflow visible) and the item layer reaches past its left
  edge (`ENTRY_PAD`), so an item half outside the card still draws.
- Reel: the belt is VERTICAL (StoryTall.tsx, `centreOfT` by heights, ZOOM_T 1.2, GAP_T 40): items
  drop straight down through the intake at the top centre into the spot above the scanner, ride
  down through it, and leave through the bottom toward Claude and ChatGPT. The beam sweeps across
  (left to right). Wordmark top-left; counters either side of the scanner, the right one kept left
  of x 960 for the button rail. Card 960×1060; AIs 230 px below it.

## ConnectLoopReel (Reel.tsx), 2026-10-11

His ask: the loop as a 10 s looping Reel with a bold hook title at the top ("Bring your social
media data to Claude and ChatGPT, or something like that… like a rolling title"). The title is
fixed at the top of the safe area: "Bring your / <platform> / to Claude & ChatGPT." The platform
line rolls like a slot reel through the six channels (glyph + name, 50 frames each, a 10-frame
roll with vertical motion blur), and the channel it names lights up in the row below.

- 1080×1920, 300 frames, silent. Re-laid out top to bottom, not resized: channels in one row,
  rails into the card's top, the same belt and scanner as Film.tsx at zoom 1.1, rails out of
  the card's bottom to the Claude and ChatGPT marks side by side (no names: the title says them).
- No counters: the title is the frame's one line.
- Seamless: the belt repeats every 60 frames, packets every 30, the title 6 × 50. Each roll sits
  at the END of its word's slot, so frame 0 shows "Instagram" settled.
- Safe check: `ConnectLoopReel-SafeCheck`. The AI marks end at ~y 1442, on the safe line.

v2 (same day, his notes): the scanner's top corners touched the wordmark and the item labels were
cut off by the card's bottom edge, so the card is 490 tall (belt at 392). The hook is shorter:
"Your <logo> <platform> / inside Claude & ChatGPT." on two lines. "Your" sits on the same line
as the rolling platform and slides to keep the line centred; the widths are measured in BR Sonoma
after it loads (`useTitleWidths`, behind delayRender). AI marks 148, ending ~y 1421.

Render: `npx remotion render src/films/connect-loop/index.ts ConnectLoopReel out/connect-loop-reel.mp4 --crf=16 --muted` (~5.5 MB)
