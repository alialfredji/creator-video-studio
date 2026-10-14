import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Hero, LEN } from '../../../../kit/talk/mk/Hero';

registerRoot(sceneRoot('MK-Hero', Hero, LEN));
