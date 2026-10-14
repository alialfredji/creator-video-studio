import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { HomeAudience, HomePerformance } from './Film';
import { FPS, FRAMES } from './data';

const Root: React.FC = () => React.createElement(React.Fragment, null,
  ...([
    ['Home-Performance-Desktop', HomePerformance, 1200, 900],
    ['Home-Performance-Mobile', HomePerformance, 900, 900],
    ['Home-Audience-Desktop', HomeAudience, 1200, 900],
    ['Home-Audience-Mobile', HomeAudience, 900, 900],
  ] as const).map(([id, component, width, height]) => React.createElement(Composition, { key: id, id, component, width, height, fps: FPS, durationInFrames: FRAMES })),
);

registerRoot(Root);
