import { registerRoot } from 'remotion';
import { scenePreview } from './harness';
import { Outliers } from '../../../../kit/talk/idea/Outliers';

registerRoot(scenePreview('outliers', Outliers));
