import React from 'react';
import { Beat, Take } from '../lib';
import { Board, Contact, End, OverTitle, Prompt, Reasons, Tiles } from '../../../kit/talk';
import { siAirbnb, siNike, siSpotify } from 'simple-icons';
import takeJson from './take.json';

/**
 * Brand deal (take of 2026-10-11, "Edits_Brand_deal_20261011_011646.MP4", 45 s).
 *
 * The edit: one graphic per sentence, each anchored to the phrase it starts
 * on. Every word on screen is either his own (from the transcript) or a
 * product label; no brand, person or number is invented.
 */
/** Cut 3 plays the DeepFilterNet-enhanced audio (take.mjs --enhance); the picture is the same file. */
export const take = { ...(takeJson as Take), source: 'takes/brand-deal/source-enhanced.mp4' };

export const BEATS: Beat[] = [
  // The hook: him, full frame, as recorded, the title over him. The camera then pulls back into the split.
  { id: 'hook', from: 'If I wanted', layout: 'full', graphic: (p) => <OverTitle {...p} text={'A brand deal\nthis week.'} /> },
  { id: 'fit', from: "I'd find brands", graphic: (p) => <Tiles {...p} title="Brands that fit" brands={[siSpotify, siNike, siAirbnb]} scan="actually" checks={['content', 'audience']} /> },
  { id: 'person', from: "Then I'd find the person", graphic: (p) => <Contact {...p} title="The right person" role="Influencer partnerships" found="responsible" on="influencer" tag="Decision maker" photo="talk/avatar-professional.jpg" /> },
  // The point of the video: push in on him for it, the two lines over him.
  { id: 'pair', from: 'Because knowing', layout: 'zoom', graphic: (p) => <OverTitle {...p} text="Which company" then="Who to talk to." on="who to talk" /> },
  { id: 'steps', from: 'With Mysocial', graphic: (p) => <Board {...p} title="With Mysocial" query="brands that fit" brands={[siSpotify, siNike, siAirbnb]} photo="talk/avatar-professional.jpg" search="research" contacts="find contacts" shortlist="build" /> },
  { id: 'pitch', from: 'Then you can prepare', graphic: (p) => <Prompt {...p} title="Then the pitch" text="Prepare a pitch around what I could actually create for them" on="prepare" /> },
  {
    id: 'reach',
    from: 'Imagine reaching out',
    graphic: (p) => (
      <Reasons
        {...p}
        title="Reach out with"
        items={[
          { text: 'A clear idea', on: 'clear idea', metaphor: 'idea' },
          { text: 'Audience insights', on: 'audience insights', metaphor: 'audience' },
          { text: 'Why it makes sense', on: 'reason', metaphor: 'fit' },
        ]}
      />
    ),
  },
  { id: 'end', from: "That's how", graphic: (p) => <End {...p} /> },
];
