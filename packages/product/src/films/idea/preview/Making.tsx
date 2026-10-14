import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Making, LEN } from '../scenes/Making';

registerRoot(sceneRoot('Idea-Making', Making, LEN));
