# Media kit, faceless — storyline v2 (2026-10-11, MS-807)

Mustafa's calls (2026-10-11): no voice for now (he records a voice-over later, not TTS), so
the film must work **on mute**; the first frame and the first two seconds "have to be the most
crystal clear ever, not a lot, but very powerful"; his own kit with production data
(mysocial.io/mediakit/musti, public, published), not the reviewer's.

Nothing is built until he says the words are right (remotion skill rule).

## What the real product gives us (seen 2026-10-11, the public page and app.mysocial.io)

- The kit is **a live public page**: `mysocial.io/mediakit/musti`, "Updated 4h ago", "Figures as
  of 11 October 2026". The app's own line: "A live page you send to brands. It updates itself
  from your channels, and it tells you who opened it."
- Hero: Followers 61K (+5.1%), Total views 7M, Total interactions 650K, Interaction rate 8.8%,
  across 3 channels, with the chart. Audience: 60% women, mostly 25–34.
- Per channel: Instagram @mustafaalfredji 35K (+30% in 90 d), TikTok @memusti 20K, Threads
  @mustafaalfredji 5.3K (+22%).
- Top posts with their multiple of his typical post: "Some women are so divinely protected…"
  1.9M views, 385× typical; "You don't choose a baddie…" 1.3M, 264×; "Love is not adoption"
  782K, 648×; "Attractive is common. Self-control is elite." 809K, 670×.
- Making one: connect channels, it fetches everything; "New kit"; a link to copy.

Every figure above goes into `data.ts` with the source (the public page, pulled 2026-10-11)
before it goes on screen; re-pull on the day of the render so the frame matches the page.

## Mute-first: the first two seconds

The frame people see before anything moves, and what it says by 2 s. Three options, the
first recommended:

- **A. "One link. Every brand deal."** Frame 0: the kit's link pill, big, alone on the house
  ground: `mysocial.io/mediakit/musti`. By 1 s the words "One link." land above it; by 2 s
  "Every brand deal." below. The copy is the whole idea; the pill is the product.
- **B. The DM.** Frame 0: a brand's message bubble "Can you send your media kit?". By 1.5 s
  the reply: the link pill drops in and sends. Starts on the moment every creator knows.
- **C. "Updated 4h ago."** Frame 0: the kit's hero numbers, with "Updated 4h ago" lit. By 2 s:
  "A media kit that updates itself." Leads on the product's real difference.

A opens on the promise, B on the pain, C on the mechanism. A reads fastest on mute.

## The beats (about 36 s, 9:16, captions one word at a time once the VO exists, ASMR kit, no music)

Timing without a voice: each beat holds for its on-screen line's reading time
(`readFrames`, 70% for one-liners). When he records the voice-over, the same beats re-anchor
to his words and the film re-times; nothing is placed by frame.

| # | On screen (the words the viewer reads) | What moves | Craft |
|---|---|---|---|
| 1 | "One link." / "Every brand deal." | the link pill alone; the two lines land (option A) | 0–2.5 s, the promise |
| 2 | "Mysocial" | the mark locks (Kit `Mark`) | 2.5–4 s, the brand by 4 s |
| 3 | "A media kit that updates itself." | the real kit page rises in a browser frame; "Updated 4h ago" flips to "Updated just now" (the one invented tick, labelled illustrative) | the product by 6 s |
| 4 | "Can you send your media kit?" → the link | a brand DM bubble (a real mark from simple-icons, no person), the pill slides into the reply and sends with a swish | the moment |
| 5 | "Your numbers back you up." | push into the hero: 61K, 7M, 650K, 8.8% count up to the real figures, the follower chart draws (ported from `KitSparkline`/`KitHeroMetric`, or a capture) | proof, sourced |
| 6 | "Every channel." | the three channel cards fan in: Instagram 35K, TikTok 20K, Threads 5.3K, with their real deltas | proof |
| 7 | "Your best posts, with the proof." | top-post rows with their real view counts and "385× typical" chips popping in one by one | proof, the escalation starts |
| 8 | "Not even / the best part." | kinetic `Stack` | the turn, two-thirds in |
| 9 | "It tells you who opened it." | a quiet "Opened · Stockholm · 2 min ago"-style visit row appears under the kit (shape of the feature; real rows only if we pull them, otherwise labelled illustrative) | the feature nobody else has |
| 10 | "Copy. Send. Go get the deal." | the link pill copies ("Copied url" toast, exactly the product's), flies into a message, sends | outcome |
| 11 | "mysocial.io · Free to start" | the mark, the pill | tap |

Reading time per line is computed, never guessed. If the film runs long, cut words, not time.

## Pipeline additions (same code base as the talking-head films)

- `layout: 'none'`: no presenter; the panel is the whole safe area; captions optional.
- Beats with explicit `hold` (reading time) when there is no transcript; `from` phrases take
  over when the voice-over take arrives.
- `Browser` and `Phone` frames (a capture or stills with a drawn cursor), `Dm` (bubble + pill +
  send), `Hero` (the kit's hero strip ported from the website's components), `TopPosts`.
- `data.ts` with the sourced figures.

## For Mustafa

1. Opener A, B or C?
2. The on-screen lines above: right words, or change any?
3. Beat 9 ("who opened it"): show the real visit log from your kit, or a labelled illustration?
4. Music: none, as before?
