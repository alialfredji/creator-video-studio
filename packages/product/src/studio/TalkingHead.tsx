import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Video} from '@remotion/media';
import type {Project} from './types';

export const TalkingHead: React.FC<{project: Project}> = ({project}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  const recording = project.recording!, ms = frame / fps * 1000;
  const caption = recording.captions.find(c => ms >= c.startMs && ms < c.endMs);
  const tall = height > width, b = project.config.brand;
  return <AbsoluteFill style={{background: b.background, color: b.textColor, fontFamily: b.fontFamily}}>
    <Video src={staticFile(recording.src)} objectFit="cover" style={{position: 'absolute', width: '100%', height: '100%', objectPosition: recording.objectPosition ?? '50% 50%'}} />
    <div style={{position: 'absolute', top: tall ? 180 : 70, left: 70, right: 70, display: 'flex'}}><span style={{background: b.background, padding: '16px 24px', borderLeft: `6px solid ${b.accent}`, fontSize: 32}}>{project.config.product.name}</span></div>
    {caption ? <div style={{position: 'absolute', bottom: tall ? 340 : 100, left: 80, right: 80, textAlign: 'center'}}><span style={{display: 'inline-block', background: 'rgba(0,0,0,0.85)', color: '#ffffff', padding: '20px 30px', borderRadius: 14, fontWeight: 700, fontSize: tall ? 58 : 52, lineHeight: 1.2}}>{caption.text}</span></div> : null}
  </AbsoluteFill>;
};
