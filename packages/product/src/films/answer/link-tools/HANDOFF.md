# Answer-LinkTools: handoff (cut 3, 2026-10-13)

The family's answer film for "how to create a deep link for instagram" (MS-881), 1080×1920, 30 fps, 1,068 frames (35.6 s), faceless, no voice, no music. Registered as `Answer-LinkTools` in `Root.tsx`; the generic text cut stays as `AnswerText-LinkTools` for comparison only.

The method, which is now the rule for every film ([[films-story-then-scene-agents]] in memory): the story fixed first in `BRIEF.md`, every word and figure frozen in `data.ts` with its source, one agent per scene file in parallel against an isolated preview (`preview/<Scene>.tsx`), then one assembly (`Film.tsx`), stills, render.

```bash
cd services/video
npx tsc --noEmit
node scripts/stills.mjs AL-<Scene> 0 30 60 --entry src/films/answer/link-tools/preview/<Scene>.tsx   # one scene alone
npm run stills -- Answer-LinkTools 0 72 312 432 552 672 768 918 1067                                # every scene start
npx remotion render src/index.ts Answer-LinkTools out/answer-link-tools-cut3.mp4 --crf=16
ffmpeg -v error -y -i out/answer-link-tools-cut3.mp4 -c:v libx264 -crf 25 -preset slow -c:a aac -b:a 160k -movflags +faststart out/answer-link-tools-cut3-review.mp4
```

## Why cut 3 looks the way it does

Cut 1 (one agent, text beats) was rejected as "just text". Cut 2 (ten cinematic scenes) was rejected for content: the wrong problem, skeleton profiles, a tracking beat with no chart, a free-link limit card, "yourhandle" on a generic screen. Cut 3 is an ad that teaches, built on the main use case: a creator's Instagram bio link sends people to YouTube, Instagram's in-app browser opens YouTube logged out, nobody can like or subscribe; a smart link opens the YouTube app.

- **Real accounts, real content.** The creator is Mustafa's own Instagram (`CREATOR` in data.ts: his kit figures from mysocial.io/mediakit/musti, his avatar, his post images from `public/posts/`). The destination is our own YouTube video (`VIDEO`: "5 Tips on how to gain more YouTube subscribers", 1.7K views, 79 likes, 453 subscribers, read 2026-10-13; thumbnail in `public/answer/link-tools/`). Nothing on screen is a placeholder bar.
- **Platform chrome drawn as the apps draw it.** Instagram's own profile, add-link form and story composer; YouTube's mobile web page, its sign-in dialogs and the app. Labels beyond data.ts are the platforms' own (Share profile, Professional dashboard, Add external link, LINK, Paste, Remix, Download, Comments, Add Friend); each scene's report lists its own.
- **The chart is the product's.** `Analytics.tsx` ports the Smart Links panel (window chips, clicks total, TrendChart, two signals). Its figures are props from `ANALYTICS` in data.ts, **marked illustrative**: the film must not be posted until Mustafa's own dashboard figures replace them (or he approves the figures shown).
- **Value, not limits.** No free-link cap, no login card; the end card closes on "Free. Unlimited when you sign in."

## The scenes (frame = 1/30 s)

| # | Scene | Starts | LEN | What it shows | SYNC |
|---|---|---|---|---|---|
| 1 | `Hook` | 0 | 72 | The question stacked lowercase ("deep link" in the gradient) complete on frame 0; his real Instagram profile on a 3D phone drifts in behind, out of focus | land 42, light 44 |
| 2 | `Problem` | 72 | 240 | His profile; the bio link tapped; Instagram's in-app browser sheet with YouTube's web page (our video); Like → "Sign in to like this video"; Subscribe → "Sign in to subscribe to this channel"; the sheet closed; the lost subscriber fades | tap 8, sheet 10, like 108, dialog1 116, subscribe 160, dialog2 168, close 202, lost 238 |
| 3 | `OpensApp` | 312 | 120 | The bio link is now a Smart Link with the mark; the YouTube app grows out of it; Subscribe lands with the choir sting; Like fills | tap 8, open 10, subscribe 30, landed 51, like 64 |
| 4 | `Generator` | 432 | 120 | The page's own generator: the YouTube URL typed at 20 cps, "Make it open the app", the sweep, the result, "Copy link" → "Copied"; three steps tick | typed 57, click 61, result 75, copied 88, done 90 |
| 5 | `Place` | 552 | 120 | Instagram's add-link form takes the smart link (iOS Paste); the profile's link row rolls over; cut to a story made from his post with the LINK sticker placed | pasted 14, roll 38, cut 60, link 80, placed 103 |
| 6 | `Destinations` | 672 | 96 | Five real app marks (YouTube, Instagram, TikTok, Snapchat, Spotify) fly in; the pill touches each and its real-chrome card blooms; they settle as a row | touches 8/25/40/54/67, row 84 |
| 7 | `Analytics` | 768 | 150 | The Smart Links panel: "7 days" chosen, the total counting to 48,291, the seven-day line drawing, "62% came from in-app browsers", "91% opened the app" (illustrative until replaced) | click 1, roll to 30, line 10–62, signals 68/76 |
| 8 | `Close` | 918 | 150 | "Your link opens the app." for its full budget, the dots lock on the sting, "Mysocial", the page pill, "Free. / Unlimited when you sign in.", held 45 frames | lock 72, name 81, pill 86, value 91, landed 105 |

## Known tensions and the next cut

- `Destinations`' headline (58 chars) is held for 80% of its budget at LEN 96; the full hold needs LEN 117. `Problem`'s two dialogs are on screen for about half their own budget (they are set up by the headline). Everything else holds its full `readFrames`.
- Our video's thumbnail shows the presenter of the 2017 video (our own channel). If Mustafa prefers another destination, change `VIDEO` in data.ts and re-run the scenes that read it (Hook, Problem, OpensApp, Generator, Destinations).
- data.ts carries no posts or following count and no bio text for his profile, so the counts row shows only "35K followers". The kit data (`films/talk/media-kit/data.ts`) has his bio line; add it to data.ts if the profile should carry it.
- The YouTube channel avatar is our mark; the Spotify card is the app's chrome with no title (no sourced album); the Snapchat chrome is an evocation, not a pixel port.
- Not built: the 16:9 cut (the scenes are 9:16), the voice (`scripts/tts.mjs link-tools --voice Lara` once `ELEVENLABS_API_KEY` is in the shell; the scenes export SYNC for a later alignment).

## Cut 2, for the record

Its ten scenes are in `cut2/` (DeadEnd, Replace, Devices, Targets, Free, Tracked, and the old Film) and are not registered; Hook, OpensApp, Generator and Close were revised in place for cut 3. Cut 2's lesson that still applies: no film-level signature overlay on cinematic scenes (it collided with every headline).
