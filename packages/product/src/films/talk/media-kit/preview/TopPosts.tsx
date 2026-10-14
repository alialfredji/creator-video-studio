import { registerRoot } from 'remotion';
import { sceneRoot } from './harness';
import { TopPosts, LEN } from '../../../../kit/talk/mk/TopPosts';

registerRoot(sceneRoot('MK-TopPosts', TopPosts, LEN));
