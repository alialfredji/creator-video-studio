# "The Idea": treatment (cut 3 of the tribute ad, 2026-10-13)

## Why a new film

The tribute ad (`src/films/tribute`) was rejected twice:
- **Cut 1, type on black:** "so boring, so bad, not visual, faster".
- **Cut 2, generated cinematic stills over his song:** "the music is very cheap almost. The graphics, I don't like the images".

His brief for this one: "make everything like visual animations, like you can make stick figures if you want. Showcase someone brainstorming, like imagine being creative, just be creative… I want you to win a Cannes award."

## The idea in one line

**A hand-drawn film about human creativity, in the age of machines that copy it.** The craft is the message: everything is drawn by hand, with ink that breathes on the paper, except the machine, which is drawn with a ruler. In the end the machine learns the creator's hand.

## The world

**One creator's notebook.** A dot-grid page: every dot on the grid is a possibility. Warm off-white paper and black ink.
- The creator is a stick figure, and its lines boil like real hand-drawn animation.
- **The only colour is the Mysocial blue, and it only ever means one thing: an idea.** A blue dot is an idea. It's the creator's, it's the brand, and at the end it's the three-dot mark.

**Style bible**
- **Paper:** `#f7f4ee`, very faint grain, dot grid in `#d8d2c6` every 48 px. A soft vignette and a page edge or binding where the camera shows it.
- **Ink:** `#1d1d1f`, a hand-drawn stroke with gentle width variation and round caps.
  - Characters and props boil on twos: the drawing holds 2 frames, then re-jitters 1.2–2 px. The camera stays smooth at 30 fps.
  - Lines draw themselves on when things appear.
- **Machine:** ruler-perfect lines with no boil, cold pencil grey `#8e8e93` and a light hatch fill. It looks like a technical drawing.
- **Idea:** the mark's gradient `#56CCF2 → #3D9BF9 → #256EFF`, a solid dot with a soft glow on paper. Never any other colour.
- **The creator:** a stick figure about 300 px tall at full body.
  - Circle head, a small cap worn backwards (a nod to the founder, who wears one), dot eyes, a line mouth.
  - Expressions carry the comedy: neutral, squint-thinking, frustrated, "!" surprise, joy, determined.
  - Animate with Disney principles: anticipation, squash and stretch, overshoot, follow-through, a smear frame on fast moves.
- **The audience:** smaller stick figures (about 120 px), the same ink.
- **Type:** BR Sonoma 700 in ink, set like a printed heading on the page in clear space. The blue dot is the full stop.
  - Supers are short and few; the drawing tells the story.
  - Reading time: `lib/read.ts`; 1–2 word supers hold at least 30 frames.

## The story (nominal 40 s, 1200 frames; re-timed to the final music with `lib/Warp`)

| # | Frames | Beat | Super |
|---|---|---|---|
| 1 | 0–75 | **Nothing.** Extreme close-up of an empty dot-grid page. One grid dot turns blue and wobbles. A line grows out of it and draws the creator, who stands up, dusts off and looks at the empty page. | "Here's to the creators." (lands about 20) |
| 2 | 75–270 | **The brainstorm.** The creator sits and thinks. A thought cloud fills with scribbles: tangles, arrows, question marks, a crossed-out light bulb (the cliché, rejected). Drafts get crumpled and tossed, and the paper balls pile into a mountain. It paces, stands on its head, lies flat on the page staring up. Then, ping: a tiny blue spark in the scribble cloud. It leaps and catches it. | "Something out of nothing." (at the catch) |
| 3 | 270–450 | **Making.** It shapes the blue idea into things: stretches it into a phone frame and films, draws a mic, writes. Each becomes a post card it pins to the page (hand-drawn cards, no numbers). Tiny stick-figure audiences pop up around the cards and react: hearts, laughing lines, a tear, a hand on a heart. The page fills; a quick riffle of pages is a career. | "Everything that moved people." |
| 4 | 450–645 | **The machine.** Thunk. A ruler-drawn grey machine slides in from the page edge. It scans a post and stamps copies on every beat: identical, perfect, empty (the frame copies, the inside comes out blank grey). Copies multiply and bury the page. The audience drifts to the copies, then yawns. The creator disappears under a paper avalanche. | "Machines can make anything now." |
| 5 | 645–735 | **The idea.** Silence. A hand pokes out of the pile holding the blue dot. The machine scans it and stamps: out comes an empty circle, an outline with nothing inside. It tries again, same result. It sputters. | "Except the idea." |
| 6 | 735–990 | **The memory.** The creator climbs out and flips open the notebook's earlier pages: every post it ever made and the audience reactions. They lift off the pages and swirl into one glowing blue memory. The creator hands it to the machine. The machine's ruler lines start to wobble: it takes on the creator's hand, its grey turns to ink, its lens becomes a blue dot. It stops copying. It holds up small blue sparks: suggestions, "try this?". They brainstorm together; the machine holds the phone while the creator performs. | "Mysocial remembers every idea." → "So your AI works for you." → "Not instead of you." |
| 7 | 990–1110 | **Next.** A page turns to a fresh dot-grid page. The creator and the machine sit side by side at its edge. The creator places one new blue dot. | "Here's to what you make next." |
| 8 | 1110–1200 | **The mark.** The dot is joined by two more: the Mysocial mark, with "Mysocial", "Bring your AI. We bring the memory." and mysocial.io, on the paper. | (end card) |

Why it can win:
- One simple truth: an idea starts from nothing, and a machine can copy everything except the idea.
- Comedy in the struggle (anyone who makes things knows the crumpled-paper mountain).
- A villain who becomes a partner.
- A brand that's the hero's tool, not the hero.
- The craft itself argues the point.

## Sound

The music is open (Mustafa's call). The score should tell the same story:
- warm, hand-made instruments (plucked bass, pizzicato, felt piano, claps, whistle) for the creator;
- a rigid mechanical rhythm taking over for the machine;
- dead silence for "the idea";
- the warm theme returning bigger with the machine's rhythm folded in as a groove (human and machine together);
- a soft button on the mark.

Foley from `lib/asmr.ts`: pencil-like ticks and taps, paper swishes, the machine's stamps (thump), the idea's pop.

## Build

- **Kit (`kit/`):** ink and boil, paper, the creator rig with a pose and expression library, the machine, props.
- **Scenes:** `scenes/`.
- **Timing:** `timeline.ts`, nominal frames, with each scene exporting sync points for the music warp.
- **Composition:** `TheIdea`, 1920×1080, 30 fps.
