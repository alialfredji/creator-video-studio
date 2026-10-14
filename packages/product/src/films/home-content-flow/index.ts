import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { HomeContent, HomeRepurpose } from './Film';
import { FPS, FRAMES } from './data';

const compositions = [
  { id: 'Home-Content-Desktop', component: HomeContent, width: 1200, height: 900 },
  { id: 'Home-Content-Mobile', component: HomeContent, width: 900, height: 900 },
  { id: 'Home-Repurpose-Desktop', component: HomeRepurpose, width: 1200, height: 900 },
  { id: 'Home-Repurpose-Mobile', component: HomeRepurpose, width: 900, height: 900 },
];
registerRoot(() => React.createElement(React.Fragment, null, compositions.map((props) =>
  React.createElement(Composition, { ...props, key: props.id, fps: FPS, durationInFrames: FRAMES }),
)));
