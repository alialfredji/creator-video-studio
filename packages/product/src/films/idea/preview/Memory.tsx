import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Memory, LEN } from '../scenes/Memory';

registerRoot(sceneRoot('Idea-Memory', Memory, LEN));
