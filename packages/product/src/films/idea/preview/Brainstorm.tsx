import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { Brainstorm, LEN } from '../scenes/Brainstorm';

registerRoot(sceneRoot('Idea-Brainstorm', Brainstorm, LEN));
