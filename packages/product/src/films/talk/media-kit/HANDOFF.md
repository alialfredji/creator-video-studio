# Media kit, faceless — handoff

Built 2026-10-11 (MS-807) from STORYLINE.md v2 after Mustafa's go ("do it, do it"): opener A,
the lines as written, beat 9 illustrated, no music. No voice yet; he records a voice-over
later (not TTS).

```bash
cd services/video
npm run stills -- Talk-MediaKit 0 60 230 350 440 560 700 740 870 1000 1070
npx remotion render src/index.ts Talk-MediaKit out/talk-media-kit.mp4 --crf=16
```

## How it is built

- `edit.tsx`: eleven beats, every one `layout: 'none'` (no presenter) with a `hold` of its
  on-screen line's reading time (70% of `readFrames`) plus its motion. `Film.tsx` plays them on
  `silentTake` (no captions), 1,104 frames, 36.8 s. Each beat also carries the `from` phrase
  it will anchor to once his voice-over take is ingested; then the holds are ignored and the
  film re-times to his words.
- `data.ts`: every figure from the public kit `mysocial.io/mediakit/musti` on 2026-10-11
  ("Figures as of 11 October 2026"). `hero-chart.json` is the real hero path the page rendered
  (32 points). `public/talk/kit/avatar.jpg` is his kit avatar (his own photo).
- Graphics in `src/kit/talk/mk/`: `Opener` (pill alone on frame 0, two lines), `KitPage` (the
  page drawn the way it draws itself, in a browser frame), `Dm`, `Hero` (tiles count up, the
  real chart draws), `Channels` (Instagram, TikTok, Threads marks from `BrandGlyph`),
  `TopPosts` (views and the page's "×typical" chips), `Opened`, `Send` ("Copied url" toast,
  the pill flies into a message, then "Go get the deal."), `Close`. The brand beat is the
  kit's `Mark`, the turn is the kit's `Lines`. `common.tsx` holds the stage (the safe area,
  drifting), `Headline` (fits the width, breaks on "\n"), the link pill and counters.

## Illustrative, labelled here (not on screen)

- `KitPage`: "Updated 4h ago" flips to "Updated just now". The page said 4h.
- `Opened`: the two visit rows ("Someone at a brand · Stockholm · 2 min ago") are the shape
  of the feature; no real visit was pulled.
- `Dm`: the brand is a grey "B" avatar, nobody in particular.

## First stills (2026-10-11)

- Long headlines overflowed the width ("Every brand deal.", "A media kit that updates
  itself.", "Your best posts, with the proof."): `Headline` now sizes to the width and the
  long ones break onto two lines; content under them is placed by `headlineHeight`.

## Cut 2 (2026-10-11): open on the hook, every scene more impactful, cinematic

Mustafa on cut 1: "We need to make each scene more impactful. Also 'One Link'. I think we
should start with 'A Mediakit that updates itself'. Also it should be more cinematic. Boot up
multiple agents where each agent just works in a specific scene file."

- **New order** (`edit.tsx`): hook "A media kit that updates itself." (KitPage) → brand
  (kit `Mark`) → "One link." (Opener) → DM → hero numbers → channels → top posts → "Not even
  the best part." (Turn, the one dark beat) → who opened it → send / "Go get the deal." →
  end card. "One link" stays as a beat and was flagged for more impact; it no longer opens.
- **One scene per file, one agent per file.** Every scene in `src/kit/talk/mk/` exports
  `LEN` (its own length) and a component whose props all have defaults; `edit.tsx` holds each
  beat for its scene's `LEN`. Ten agents rebuilt the ten scene files in parallel, each told
  to touch only its own file.
- **Isolated stills per scene**: `src/films/talk/media-kit/preview/<Scene>.tsx` registers one
  scene on the film's ground (`harness.tsx`), and
  `node scripts/stills.mjs MK-<Scene> <frames…> --entry src/films/talk/media-kit/preview/<Scene>.tsx`
  bundles only that scene, with webpack caching off, so parallel runs don't collide.
- **Cinematic toolkit** in `common.tsx` (frozen while agents worked): `Stage` with full-canvas
  `back`/`front` layers, `drift` and optional camera motion blur; `Camera` (keyframed 3D shots);
  `keys`, `springs`/`useSpring`, `dof` (rack focus), `shake`, `LightSweep`, `Bloom`, `Flash`,
  `Odometer` (rolling digits, with `from` for an honest update), `headlineSize`.
- **Facts added** (`data.ts`, all from the public kit on 2026-10-11): the cover stats (61K
  total audience, 26K avg. views, 11.37% engagement rate, 3 channels); the 29-day follower
  move 58K → 61K (the page's own chart description), so the hook's roll is honest; channel
  avatars; six top posts with the page's multiples ("670× typical", the page uses ×).
- **Images**: his three channel avatars and four post thumbnails in `public/talk/kit/`. Four
  of the strongest posts' thumbnails were left out because he is shirtless or in bed in them
  (house rule: not for an ad). Those posts (2.4M / 2013×, 782K / 648×) are in `data.ts` with
  `thumb: null` and may only appear as text. "Wagwan Alaykum" (2.2M, 1852×) was left out on
  purpose: a religious-greeting joke is a judgement call for an ad, so it's his call.

### What each scene became (cut 2)

| # | Scene (file, LEN) | What it does |
|---|---|---|
| 1 | Hook (`KitPage`, 120) | Frame 0 is already the line "A media kit / that updates itself." over his kit card at 58K, "Updated 4h ago". A light runs down the card: "Updated just now", 58K rolls to 61K (the page's real 29-day move), the chart climbs, "+3K"; then the camera punches into a giant 61K. |
| 2 | Brand (kit `Mark`, 68) | The house mark lock and "Mysocial". |
| 3 | One link (`Opener`, 83) | 19 generic file cards (PDF, PNG, XLS, an email thread) rush the lens, spiral into one point and collapse into his link pill; "One link." slams, "Every brand deal." rises. |
| 4 | DM (`Dm`, 128) | Close-up on a brand's typing dots, "Can you send / your media kit?", then a pull-back: his link pasted, unfurling into a preview card (his avatar, 61K Total audience, 11.37% Engagement rate), sent, "Delivered" → "Seen", a push into 61K. |
| 5 | Numbers (`Hero`, 145) | 61K, 7M, 650K, 8.8% each fill the frame in turn with whip pans; only the rising delta (+5.1%) is shown; pull-back to the four under "Your numbers back you up." |
| 6 | Channels (`Channels`, 109) | Threads, TikTok, Instagram marks fly in and open into their cards on a turning drum, then settle under "Every channel." Never summed. |
| 7 | Top posts (`TopPosts`, 140) | 225× and 670× fly-bys on his own post images, then a "Typical post" dot and a tower 2013 dots tall for "Some women are so divinely protected…" (2.4M views, text only). |
| 8 | Turn (`Turn`, 50) | The one dark beat: "Not even / the best part." slams in white, the full stop beats, the camera punches through it into daylight. |
| 9 | Opened (`Opened`, 136) | "It tells you / who opened it.", a fly-through to his kit on a dot globe, pings and signal arcs, and the product's real Viewers list rows (When · Company · Location · Read · Time · From). |
| 10 | Send (`Send`, 115) | Tap on the pill, "✓ Link copied", it whips into a sent bubble, stillness, "Go get / the deal." slams; its full stop flies to where the end card's dots appear. |
| 11 | Close (`Close`, 98) | Three dots spiral in from depth and lock into the mark on Mustafa's choir sting, "Mysocial", the mysocial.io pill, "Free to start". |

Total 1,192 frames, 39.7 s. The last 0.5 s of audio is faded in the master so the choir doesn't
stop mid-note.

### Illustrative (drawn for the film, not real data)

- Hook: "Updated just now" (the page said 4h); the 58K → 61K roll is real (the page's 29-day change).
- One link: every file card and file name.
- DM: the brand (a grey "B"), the exchange, "Delivered"/"Seen", the preview card's design.
- Opened: the two Viewers rows (generic company cells, the cities, times, sources and which
  sections were read), the globe, pings and arcs. The rows are drawn in the product's own
  Viewers-list shape; the product has no push notification for an open, so none is drawn.
- Send: the tap and the bubble; "Link copied" is the product's real toast (connect-web and mobile).
- Top posts: the "Typical post" dot and the tower (to scale with the page's multiple; no typical
  view count is drawn).

### Truth fixes made during the build

- "Copied url" (old webapp copy) → "Link copied", what today's apps toast.
- Lock-screen "Your media kit was opened" notifications → the product's Viewers list.
- The hero chart path was the page's fill path; its two closing points are removed
  (`hero-chart.json` now holds the 30-point line).

### Motion-blur findings (now in the mysocial-remotion skill)

- `CameraMotionBlur` only blurs motion computed in components that call `useCurrentFrame()`
  inside it; a scene that computes positions at its top level gets no blur but pays for it.
- Each sample is drawn at opacity 1/n, stored in 8 bits: only n = 3, 5, 15 (and 17, 51…) sum
  to exactly 100%. At 6 or 8 the frame lifts 4–6 levels and toggling blur pumps. `Stage` now
  rounds to 3 or 5.
- Soft, faint gradients (glows, floods, shadows) band into rings under multi-sample blur; keep
  them outside the blur or switch blur off on those frames.
- A CSS `filter` on an element that also carries a 3D transform cuts its drop shadow into
  seams in Chrome: put the transform outside and the filter on a child.

## Cut 3 (2026-10-11): the DM is the hook

Mustafa on cut 2: "the hook isn't so good… the best hook is the brand chat bubble… can you send
your media kit? And then… the one link, every brand deal type of animation that was clean. I
feel like the first two scenes are the weakest."

- **Order v4** (`edit.tsx`): DM → One link → "A media kit that updates itself" → numbers →
  channels → top posts → "Not even the best part" → who opened it → "Go get the deal" → end
  card. 1,106 frames, 36.9 s.
- **The DM opens mid-exchange** (`Dm.tsx`): the exchange is shifted `HOOK_START` = 18 frames
  in, so frame 0 (the thumbnail) is the question bubble already landed, big, with the camera
  on it. The landing tick fell before frame 0, so a tick and a pop now sit on frame 0–1.
  `start={0}` brings back the typing dots. The exit defaults to `'hold'` (ends on "Seen"),
  because the file storm of "One link" follows.
- **The brand-mark beat is cut.** His link (mysocial.io/mediakit/musti) is on screen from about
  1.5 s, and the end card closes on the mark.
- **"Updates itself" moved to third**: it explains what the link is, and its punch into his
  61K now match-cuts into the numbers scene, whose first figure arrives already set (no
  re-roll; `Odometer` with `from` equal to the text) and racks into focus.
- **If "updates itself" is still weak in the middle**, it's one line to remove in `edit.tsx`;
  the numbers scene would then follow "One link" directly.

## Cut 4 (2026-10-11): "updates itself" rebuilt around posts and audience

Mustafa on cut 3: "'A media kit that updates itself' — I don't like that it's showing
followers. I want to show… every time a new post gets uploaded, it gets in there. Audience
demographics, how the audience demographics is changing… start off from scratch… it can be
clearer."

- **`KitPage.tsx` rebuilt from scratch (LEN 140)** by one agent: the line stays as a header;
  his kit's Posts card gets two newly published posts (his Instagram 468K, then TikTok 347K)
  flying in with "✓ New post added" while the grid reflows; a scroll to the Audience card,
  which refreshes ("● Updated just now"): the kit's gender ring fills to 60% Women (Men 18%,
  Other 22%) and three countries tick in with the page's own change figures (United States
  26% +1.8%, Sweden 10% −22%, United Kingdom 5% +7.7%); a whip pan exits into the numbers.
  No follower counts or hero figures (the numbers scene owns them), so its first figure spins
  in again.
- **Facts re-pulled at ~17:30** (the kit had updated itself since the morning): views 7.1M,
  interactions 655K, followers +5.2%, cover 27K avg. views and 11.33% engagement, channel
  deltas, and the typical-post multiples re-based (e.g. 670× → 607×, 2013× → 1824×). The
  audience demographics (gender, age, countries, cities) were added to `data.ts`.
- **Illustrative** (add to the list above): the two posts being "published" and landing (real
  posts, real views, staged moment), "New post added", "Updated just now" (page: "Updated 10m
  ago"), the empty Audience card before it fills, the posts grid (the real kit lists posts as
  rows inside each channel card). Emoji flags don't render in headless Chrome, so countries
  show names only.
- 1,126 frames, 37.5 s.

## Cut 5 (2026-10-11): think like a brand manager

Mustafa: "remove the scene 'your best posts with proof' because brand managers don't really
care about the best posts. They're looking for… the views that they're gonna get, like average
or median… we need to think like brand managers as well."

- **Top posts cut** from the edit (`TopPosts.tsx` stays in the kit, unused).
- **The numbers scene now shows what a brand manager reads** (applying his note; easy to
  revert): Followers 61K (+5.2%, the hero strip), Avg. views 27K and Engagement rate 11.33%
  (the kit's cover card), as `brandFigures` in `data.ts`. The 30-day totals (7.1M views, 655K
  interactions) and the interaction rate are out. Layout: two tabs on the top row, the wide
  rate across the bottom row; three supers, then the card. LEN 129.
- The kit shows no median; "Avg. views" is the kit's own label, verbatim.
- Still showing outlier-ish things a brand manager might discount: none now. The DM's preview
  card shows 61K total audience and 11.33% engagement, consistent with the numbers scene.
- **Next with the same lens**: "Every channel." shows followers per channel; a brand manager
  would also want average views per channel (Instagram 59K, TikTok 23K, Threads 5K on the
  page). Not changed yet.
- 970 frames, 32.3 s.

## Cut 6 (2026-10-11): on the voice-over, with music

Mustafa sent his ElevenLabs read of SCRIPT.md (voice "Lara") and a music track: "try to… sync
everything".

```bash
npm run take -- takes/media-kit-vo.mp3 media-kit      # audio in → public/takes/media-kit/voice.wav + take.json
npm run stills -- Talk-MediaKit 0 58 88 99 106 124 164 201 235 268 301 337 382 433 463 503 544 600 645 668 686 706 748 766 820
npx remotion render src/index.ts Talk-MediaKit out/talk-media-kit-vo.raw.mp4 --crf=16
node scripts/master-audio.mjs out/talk-media-kit-vo.raw.mp4 out/talk-media-kit-vo.mp4
```

- **The voice is the timeline.** `take.mjs` now takes an audio file as a voice-over (no picture:
  `voice.wav`, PCM so no encoder delay moves the words, no faces, no sheet). The read is SCRIPT.md
  word for word, 28.3 s. One hand fix in `take.json` (`fixes`): whisper heard "the The deal!".
  Whisper's starts drifted up to 0.2 s on the words the beats cut on ("And", "Every", "It"), so
  ingest now snaps the first word after each pause to where the voice comes back
  (`snapToOnsets`, from the loudness envelope at 10 ms).
- **Each scene is fitted to its line** (`src/lib/Warp.tsx`): keys pin a scene's moments to words
  or to the music's beats, the holds between them stretch or shrink, and moves stay within about
  0.8–1.8× their built speed. Its sounds move with it: each Sfx moves its anchor (its start, or
  `peak` for whooshes and sting layers) through the same keys and plays at normal speed; cues in
  a stretch the fitted scene doesn't show stay silent. Scenes export their moments as `SYNC`.
- **What lands where** (film seconds): the question holds through "…your media kit," and the
  camera leaves it on "kit" (1.95, the music's entry); the reply is sent on "send" (2.92); the
  pill pops on the beat under "one" (3.30) and "One link." lands on "link" (3.54); the kit page
  starts on "updates itself" (4.14), the new post enters on "Every new post" (5.45), the scroll to
  the audience on "Every shift" (6.70), the audience refresh finishes on "audience"; 61K locks on
  "reach", 27K on the downbeat under "views" (10.04), 11.33% on "engagement", the pull back to all
  three lands on the downbeat under "what brands" (12.74); the channel cards land on eighth notes
  and lie flat on the downbeat under "one place" (15.44); the turn cuts to night on "not"
  (16.74), "the best part." slams on "the best part", and the punch-through is the cut into "It
  tells you who opened it" (18.13, a downbeat); the fly-through to the kit on "so you know", the
  newest visit lands on the beat under "follow up" (21.50); copy on "Copy" (a beat), the whip on
  "Send" (a beat), "Go get the deal." on the downbeat under "Go" (23.53); the mark locks on the
  first beat after "Mysocial" (25.55); the card holds 1.1 s past "mysocial.io".
- **Changes the voice forced**: "Every brand deal." is dropped from the One link beat (the voice
  says "that updates itself" there; the Opener takes `b=""`); the numbers' title is the voice's
  line, "Exactly what brands look for."; the end card says "Get yours" (the voice's words) in place
  of the unconfirmed "Free to start"; the logo sound is sting D ("Beat"), since the choir drags
  over music (sound.md). No word captions: the graphics carry the words (TalkFilm's `captions`
  defaults off for a faceless film).
- **Music** (`music.tsx`): "Cool Background Music For Videos - Funky Hip-Hop [Royalty Free -
  Commercial Use].mp3" from his Downloads. **Its title is the only licence evidence; confirm the
  source before posting.** 89.0 BPM, kick on 1 and snare on 2 and 4, one stop in the whole song
  (silence that ends on a downbeat at 10.92 s). It plays straight through from that comeback,
  never cut: the question is cold (voice only), the band comes in on "kit"; the voice happens to
  sit on the song's grid ("Copy", "Send", "not" on beats, "It tells you" on a downbeat); the music
  stops dead on the turn's cut to night and comes back on the downbeat with the punch-through;
  after the last word it lifts, then fades out over the end card. Placement is computed from the
  take (`TRIM`, `beatFrame`), so a re-read re-places it.
- **Mix, measured on the render**: the voice plays at unity and sits 10.4–13.6 dB over everything
  else (music bed 0.1, SFX as built) in every spoken stretch; the cold open is voice and the DM's
  tick only; the turn is the slams, the heartbeat and the whoosh; the music is back at 18.1 s. The
  raw mix is already -14 LUFS (a mono voice at -17 LUFS reads 3 dB louder once it plays on both
  channels), so the master only adds 0.2 dB and limits: -14.1 LUFS, peak -1.8 dBFS.
- 882 frames, 29.4 s; render 5 min 25 s; review copy 6 MB (`out/talk-media-kit-vo-review.mp4`).

## Open

- His verdict on cut 6, with sound.
- The music's licence (above) before anything posts.
- Re-pull `data.ts` on the day of the real render.
- With the brand-manager lens: average views per channel on "Every channel." (Instagram 59K,
  TikTok 23K, Threads 5K on the page). Not changed yet.
