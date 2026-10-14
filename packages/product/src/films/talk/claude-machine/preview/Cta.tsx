import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Cta } from '../../../../kit/talk/machine/Cta';

registerRoot(scenePreview('cta', Cta));
