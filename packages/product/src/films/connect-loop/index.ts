import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { ConnectLoop } from './Film';
import { ConnectLoopCinematic } from './Cinematic';
import { FPS, FRAMES } from './data';
import { ConnectStory, STORY_FRAMES } from './Story';
import { ConnectVoiced, VOICED_FRAMES } from './Voiced';
import { ConnectLoopReel, REEL_FRAMES } from './Reel';
import { SafeGuides } from '../reel/SafeGuides';

const ConnectVoicedSafeCheck: React.FC = () =>
  React.createElement(React.Fragment, null, React.createElement(ConnectVoiced), React.createElement(SafeGuides));

const ConnectLoopReelSafeCheck: React.FC = () =>
  React.createElement(React.Fragment, null, React.createElement(ConnectLoopReel), React.createElement(SafeGuides));

const common = { fps: FPS, durationInFrames: FRAMES, width: 1920, height: 1080 };
registerRoot(() =>
  React.createElement(
    React.Fragment,
    null,
    React.createElement(Composition, { id: 'ConnectLoop', component: ConnectLoop, ...common }),
    React.createElement(Composition, { id: 'ConnectLoopReel', component: ConnectLoopReel, ...common, width: 1080, height: 1920, durationInFrames: REEL_FRAMES }),
    React.createElement(Composition, { id: 'ConnectLoopReel-SafeCheck', component: ConnectLoopReelSafeCheck, ...common, width: 1080, height: 1920, durationInFrames: REEL_FRAMES }),
    React.createElement(Composition, { id: 'ConnectVoiced', component: ConnectVoiced, ...common, durationInFrames: VOICED_FRAMES }),
    React.createElement(Composition, { id: 'ConnectVoicedTall', component: ConnectVoiced, ...common, width: 1080, height: 1920, durationInFrames: VOICED_FRAMES }),
    React.createElement(Composition, { id: 'ConnectVoicedTall-SafeCheck', component: ConnectVoicedSafeCheck, ...common, width: 1080, height: 1920, durationInFrames: VOICED_FRAMES }),
    React.createElement(Composition, { id: 'ConnectStory', component: ConnectStory, ...common, durationInFrames: STORY_FRAMES }),
    React.createElement(Composition, { id: 'ConnectLoopCinematic', component: ConnectLoopCinematic, ...common }),
  ),
);
