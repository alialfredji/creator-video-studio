import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { LEN, Nothing } from '../scenes/Nothing';

registerRoot(sceneRoot('Idea-Nothing', Nothing, LEN));
