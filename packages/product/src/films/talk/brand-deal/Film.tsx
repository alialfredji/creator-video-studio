import React from 'react';
import { TalkFilm, takeFrames } from '../TalkFilm';
import { BEATS, take } from './edit';

export const BRAND_DEAL_FRAMES = takeFrames(take);

export const BrandDeal: React.FC = () => <TalkFilm take={take} beats={BEATS} />;
