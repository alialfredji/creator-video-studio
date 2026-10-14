import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { OpensApp, LEN } from '../OpensApp';

registerRoot(sceneRoot('AL-OpensApp', OpensApp, LEN));
