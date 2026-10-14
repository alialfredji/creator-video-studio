import React from 'react';
import {AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Project, Scene} from './types';

const Beat: React.FC<{project: Project; scene: Scene; index: number; count: number}> = ({project, scene, index, count}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  const tall = height > width, square = height === width;
  const entrance = spring({frame, fps, config: {damping: 200}});
  const b = project.config.brand;
  return <AbsoluteFill style={{padding: tall ? '210px 90px 320px' : square ? '100px 80px' : '110px 150px', justifyContent: 'center', gap: 40, opacity: entrance, transform: `translateY(${(1 - entrance) * 25}px)`}}>
    <div style={{fontSize: tall ? 32 : 28, color: b.mutedColor, letterSpacing: 3, textTransform: 'uppercase'}}>{project.config.product.name} / {String(index + 1).padStart(2, '0')}</div>
    <h1 style={{fontSize: tall ? 88 : square ? 68 : 96, lineHeight: 1.05, letterSpacing: '-0.045em', margin: 0, maxWidth: 1500}}>{scene.headline}</h1>
    <p style={{fontSize: tall ? 42 : 38, lineHeight: 1.4, color: b.mutedColor, margin: 0, maxWidth: 1400}}>{scene.body}</p>
    {scene.steps?.length ? <div style={{display: 'flex', flexDirection: tall || square ? 'column' : 'row', gap: 20, marginTop: 25}}>{scene.steps.map((step, i) => {
      const show = interpolate(frame - i * 8, [8, 20], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
      return <div key={i} style={{flex: 1, borderTop: `4px solid ${b.accent}`, padding: '24px 0', opacity: show, fontSize: 34, lineHeight: 1.25}}><span style={{color: b.accent, marginRight: 20}}>{i + 1}</span>{step}</div>;
    })}</div> : null}
    <div style={{display: 'flex', gap: 12, marginTop: 20}}>{Array.from({length: count}, (_, i) => <div key={i} style={{height: 6, width: i === index ? 100 : 32, background: i === index ? b.accent : b.mutedColor, opacity: i === index ? 1 : 0.3}} />)}</div>
  </AbsoluteFill>;
};
export const Narrative: React.FC<{project: Project}> = ({project}) => {
  const {fps} = useVideoConfig(); let from = 0;
  return <AbsoluteFill style={{background: project.config.brand.background, color: project.config.brand.textColor, fontFamily: project.config.brand.fontFamily}} lang={project.config.video.locale} dir={project.config.video.direction}>
    {project.scenes!.map((scene, index) => {const start = from, frames = Math.round(scene.seconds * fps); from += frames; return <Sequence key={index} from={start} durationInFrames={frames}><Beat project={project} scene={scene} index={index} count={project.scenes!.length}/></Sequence>;})}
  </AbsoluteFill>;
};
