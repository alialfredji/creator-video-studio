import React from 'react';
import { AbsoluteFill, Series } from 'remotion';
import { SceneTrack } from './lib/SceneTrack';
import { STING_NAMES, StingVariantContext, type StingVariant } from './lib/sting';
import { S14Recap } from './scenes/S14Recap';
import { END_LEN, S15EndCard } from './scenes/S15EndCard';
import { font, ms } from './theme';

/**
 * A/B/C audition of the logo reveal: each option is a label card, then the
 * recap and end card with that option's sound. For picking by ear on a phone.
 */
const LABEL = 36;
const RECAP = 56;
export const AUDITION_VARIANTS: StingVariant[] = ['A', 'B', 'C'];
export const AUDITION_LEN = AUDITION_VARIANTS.length * (LABEL + RECAP + END_LEN);

const Label: React.FC<{ v: StingVariant }> = ({ v }) => (
  <AbsoluteFill style={{ background: ms.ink, justifyContent: 'center', alignItems: 'center', fontFamily: font.sans, color: '#fff' }}>
    <div style={{ fontSize: 260, fontWeight: 800, letterSpacing: '-0.05em', lineHeight: 1 }}>{v}</div>
    <div style={{ fontSize: 72, fontWeight: 600, color: '#aeaeb2', marginTop: 20 }}>{STING_NAMES[v]}</div>
  </AbsoluteFill>
);

export const LogoRevealAudition: React.FC = () => (
  <Series>
    {AUDITION_VARIANTS.map((v) => (
      <React.Fragment key={v}>
        <Series.Sequence durationInFrames={LABEL}>
          <Label v={v} />
        </Series.Sequence>
        <Series.Sequence durationInFrames={RECAP + END_LEN}>
          <StingVariantContext.Provider value={v}>
            <SceneTrack
              scenes={[
                { id: `recap-${v}`, name: 'Recap', component: S14Recap, frames: RECAP },
                { id: `end-${v}`, name: 'End card', component: S15EndCard, frames: END_LEN },
              ]}
            />
          </StingVariantContext.Provider>
        </Series.Sequence>
      </React.Fragment>
    ))}
  </Series>
);
