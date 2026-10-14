import React from 'react';
import { Beat, GraphicProps } from '../lib';
import { Warp } from '../../../lib/Warp';
import { StingVariantContext } from '../../../lib/sting';
import * as Hook from '../../../kit/talk/mk/KitPage';
import * as OneLink from '../../../kit/talk/mk/Opener';
import * as Dm from '../../../kit/talk/mk/Dm';
import * as Hero from '../../../kit/talk/mk/Hero';
import * as Channels from '../../../kit/talk/mk/Channels';
import * as Turn from '../../../kit/talk/mk/Turn';
import * as Opened from '../../../kit/talk/mk/Opened';
import * as Send from '../../../kit/talk/mk/Send';
import * as Close from '../../../kit/talk/mk/Close';
import { BEAT_FRAMES, beatAfter, beatFrame, nearestBeat } from './music';

/**
 * Media kit, faceless, on the voice-over (cut 6, 2026-10-11). Mustafa's ElevenLabs read of
 * SCRIPT.md is the timeline: each scene starts on its line and is fitted to it (lib/Warp), so its
 * moments land on the words and its holds stretch or shrink. The music's beat grid (music.tsx)
 * places the hits where a word is near a beat. Rates in the comments are scene frames per film
 * frame; moves stay between about 0.8 and 1.8.
 *
 * Earlier cuts, all on the silent timeline: order v4 (Mustafa: "the best hook is the brand chat
 * bubble… can you send your media kit? And then the one link"), cut 5 ("brand managers… are looking
 * for… the views they're gonna get, like average or median"): Followers, Avg. views, Engagement rate.
 */

/** "When a brand asks for your media kit," (the question, voice only), "you can now send": the reply goes. */
const DmBeat: React.FC<GraphicProps> = ({ at, frames, start }) => (
  <Warp
    keys={[
      [0, 0],
      // The question holds (0.6×) until the band comes in on "kit" (the song's comeback), then the camera leaves it.
      [Dm.SYNC.leave, beatFrame(0) - start],
      // Tap send on "send" (1.1×), the reply lands as the line reaches "one link" (1.3×).
      [Dm.SYNC.send, at('send')],
      [Dm.SYNC.landed, frames],
    ]}
  >
    <Dm.Dm />
  </Warp>
);

/** "one link": the pill pops, "One link." slams in. The voice says "that updates itself" where the silent cut had "Every brand deal.", so that line is dropped. */
const OneLinkBeat: React.FC<GraphicProps> = ({ at, frames, start }) => (
  <Warp
    keys={[
      [OneLink.SYNC.impact - 2, 0],
      // The pill pops on the beat under "one", "One link." lands on "link".
      [OneLink.SYNC.impact, nearestBeat(start) - start],
      [OneLink.SYNC.landed, at('link')],
      // A short hold (the light glints across the pill), then the dive into the kit page on "updates".
      [OneLink.SYNC.exit, frames - (OneLink.LEN - OneLink.SYNC.exit)],
      [OneLink.LEN, frames],
    ]}
  >
    <OneLink.Opener b="" />
  </Warp>
);

/** "updates itself. Every new post. Every shift in your audience." Nearly its own pace (0.9–1.3×). */
const UpdatesBeat: React.FC<GraphicProps> = ({ at, frames }) => (
  <Warp
    keys={[
      [0, 0],
      [Hook.SYNC.postA, at('Every new post')],
      [Hook.SYNC.scroll, at('Every shift')],
      [Hook.SYNC.swept, at('audience') + 2],
      [Hook.SYNC.exit, frames - (Hook.LEN - Hook.SYNC.exit)],
      [Hook.LEN, frames],
    ]}
  >
    <Hook.KitPage />
  </Warp>
);

/** "Your reach. Your average views. Your engagement. Exactly what brands look for." Each figure locks just after its word; the title is the voice's line. */
const HeroBeat: React.FC<GraphicProps> = ({ at, frames, start }) => {
  // The pull back to all three lands on the downbeat under "what brands".
  const pulled = nearestBeat(start + at('what brands')) - start;
  return (
    <Warp
      keys={[
        [0, 0],
        [Hero.SYNC.locks[0], at('reach') + 4],
        [Hero.SYNC.leaves[0], at('Your average') - 1],
        // 27K, the number a brand manager prices on, locks on the downbeat under "views".
        [Hero.SYNC.locks[1], nearestBeat(start + at('views')) - start],
        [Hero.SYNC.leaves[1], at('Your engagement') - 1],
        [Hero.SYNC.locks[2], at('engagement') + 6],
        [Hero.SYNC.pull, pulled - (Hero.SYNC.pulled - Hero.SYNC.pull)],
        [Hero.SYNC.pulled, pulled],
        [Hero.LEN, frames],
      ]}
    >
      <Hero.Hero title="Exactly what brands look for." />
    </Warp>
  );
};

/** "Every channel in one place." The cards land on the song's eighth notes (1.8×) and lie flat on the downbeat under "one place". */
const ChannelsBeat: React.FC<GraphicProps> = ({ frames, start }) => {
  const first = nearestBeat(start + Channels.SYNC.hits[0], 2) - start;
  const eighth = BEAT_FRAMES / 2;
  return (
    <Warp
      keys={[
        [0, 0],
        ...Channels.SYNC.hits.map((h, k) => [h, first + k * eighth] as const),
        [Channels.SYNC.flat, first + Channels.SYNC.hits.length * eighth],
        [Channels.SYNC.settled, first + Channels.SYNC.hits.length * eighth + (Channels.SYNC.settled - Channels.SYNC.flat)],
        [Channels.LEN, frames],
      ]}
    >
      <Channels.Channels />
    </Warp>
  );
};

/** "…not even the best part." The music stops on the cut to night; the punch-through lands with it coming back. */
const TurnBeat: React.FC<GraphicProps> = ({ at, frames }) => (
  <Warp
    keys={[
      [0, 0],
      [Turn.SYNC.hits[1], at('the best part') - 1],
      [Turn.SYNC.light, at('the best part') + 1],
      // The read and its heartbeat (1.5×), then the inhale and punch at their own pace into the cut.
      [Turn.SYNC.inhale, frames - (Turn.LEN - Turn.SYNC.inhale)],
      [Turn.LEN, frames],
    ]}
  >
    <Turn.Turn />
  </Warp>
);

/** "It tells you who opened it, so you know exactly when to follow up." */
const OpenedBeat: React.FC<GraphicProps> = ({ at, frames, start }) => (
  <Warp
    keys={[
      [0, 0],
      // The line holds while it's said (0.8×); the camera flies to the kit on "so you know".
      [Opened.SYNC.push, at('so you know')],
      [Opened.SYNC.pushed, at('so you know') + (Opened.SYNC.pushed - Opened.SYNC.push)],
      // The newest visit lands on the beat under "follow up".
      [Opened.SYNC.lands[1], nearestBeat(start + at('follow up')) - start],
      [Opened.LEN, frames],
    ]}
  >
    <Opened.Opened />
  </Warp>
);

/** "Copy it. Send it. Go get the deal." Copy and Send are on the song's beats; the payoff hits on the downbeat under "Go" (1.7×). */
const SendBeat: React.FC<GraphicProps> = ({ at, frames, start }) => (
  <Warp
    keys={[
      [Send.SYNC.hover + 2, 0],
      [Send.SYNC.tap, 2],
      [Send.SYNC.launch, at('Send it')],
      [Send.SYNC.hit, nearestBeat(start + at('Go get')) - start],
      [Send.SYNC.hand, frames - (Send.LEN - Send.SYNC.hand)],
      [Send.LEN, frames],
    ]}
  >
    <Send.Send />
  </Warp>
);

/**
 * "Mysocial. Get yours at mysocial.io." The mark locks on the first beat after "Mysocial" (its dots
 * fly at 1.5×), with the short "Beat" sting: over music the choir drags (sound.md). The card's line
 * is the voice's, "Get yours", in place of the unconfirmed "Free to start".
 */
const CloseBeat: React.FC<GraphicProps> = ({ frames, start }) => {
  const lock = beatAfter(start + 12) - start;
  return (
    <StingVariantContext.Provider value="D">
      <Warp
        keys={[
          [0, 0],
          [Close.SYNC.lock, lock],
          [Close.SYNC.landed, lock + (Close.SYNC.landed - Close.SYNC.lock)],
          [Close.LEN, frames],
        ]}
      >
        <Close.Close cta="Get yours" />
      </Warp>
    </StingVariantContext.Provider>
  );
};

export const BEATS: Beat[] = [
  { id: 'dm', from: 'When a brand asks', layout: 'none', graphic: DmBeat },
  { id: 'one-link', from: 'one link', layout: 'none', graphic: OneLinkBeat },
  { id: 'updates', from: 'updates itself', layout: 'none', graphic: UpdatesBeat },
  { id: 'hero', from: 'Your reach', layout: 'none', graphic: HeroBeat },
  { id: 'channels', from: 'Every channel', layout: 'none', graphic: ChannelsBeat },
  { id: 'turn', from: 'not even the best part', layout: 'none', graphic: TurnBeat },
  { id: 'opened', from: 'It tells you who opened', layout: 'none', graphic: OpenedBeat },
  { id: 'send', from: 'Copy it', layout: 'none', graphic: SendBeat },
  { id: 'close', from: 'Mysocial Get yours', layout: 'none', graphic: CloseBeat },
];

/** Each scene at its own pace, for Studio (the MediaKit-Scenes folder). */
export const SCENES: Array<{ id: string; component: React.FC; frames: number }> = [
  { id: 'dm', component: () => <Dm.Dm />, frames: Dm.LEN },
  { id: 'one-link', component: () => <OneLink.Opener />, frames: OneLink.LEN },
  { id: 'updates', component: () => <Hook.KitPage />, frames: Hook.LEN },
  { id: 'hero', component: () => <Hero.Hero />, frames: Hero.LEN },
  { id: 'channels', component: () => <Channels.Channels />, frames: Channels.LEN },
  { id: 'turn', component: () => <Turn.Turn />, frames: Turn.LEN },
  { id: 'opened', component: () => <Opened.Opened />, frames: Opened.LEN },
  { id: 'send', component: () => <Send.Send />, frames: Send.LEN },
  { id: 'close', component: () => <Close.Close />, frames: Close.LEN },
];
