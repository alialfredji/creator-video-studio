import React from 'react';
import {Composition} from 'remotion';
import {ProductFilm} from '../product/Film';
import {buildBeats} from '../product/config.mjs';
import raw from '../../../../projects/software-launch/project.json';
import {Narrative} from './Narrative';
import {TalkingHead} from './TalkingHead';
import type {Project} from './types';

const dimensions = (p: Project) => {const [width, height] = {vertical: [1080, 1920], wide: [1920, 1080], square: [1080, 1080]}[p.format]; return {width, height};};
const duration = (p: Project) => p.mode === 'product' ? buildBeats(p.config).reduce((sum, b) => sum + b.frames, 0) : p.mode === 'explainer' ? p.scenes!.reduce((sum, s) => sum + Math.round(s.seconds * 30), 0) : Math.ceil(p.recording!.seconds * 30);
const Film: React.FC<{project: Project}> = ({project}) => project.mode === 'product' ? <ProductFilm config={project.config}/> : project.mode === 'explainer' ? <Narrative project={project}/> : <TalkingHead project={project}/>;
const project = raw as Project;
export const CreatorRoot: React.FC = () => <Composition id="Creator-Video" component={Film} fps={30} {...dimensions(project)} durationInFrames={duration(project)} defaultProps={{project}} calculateMetadata={({props}) => ({...dimensions(props.project), durationInFrames: duration(props.project)})}/>;
