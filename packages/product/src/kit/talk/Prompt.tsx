import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../lib/Sfx';
import { asmr, typingFrames } from '../../lib/asmr';
import { revealFrames } from '../../lib/read';
import { Dot } from '../../lib/Logo';
import { Composer } from '../../scenes/ChatThread';
import { GraphicProps } from '../../films/talk/lib';
import { PANEL, Panel, block, clamp, headline } from './Panel';

/**
 * Prompt: the approved Mysocial composer, narrow and wrapping, typing a prompt
 * from `on` at 1.6× reading speed. When the typing is done the prompt sends:
 * the text lifts away with a swish and the three dots think under the box.
 * No answer is shown (the answer is what he says next).
 */
export const Prompt: React.FC<GraphicProps & { title?: string; text: string; on: string }> = ({ at, title, text, on }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = at(on);
  const typeLen = Math.ceil(revealFrames(text, fps) / 1.6);
  const typed = interpolate(frame, [t, t + typeLen], [0, 1], clamp);
  const sendAt = t + typeLen + 10;
  const sent = spring({ frame: frame - sendAt, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const land = spring({ frame: frame - 4, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 14 });
  const head = spring({ frame: frame - 2, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 12 });
  const keys = typingFrames(t, t + typeLen, 2, 'prompt');
  const { head: headTop, object: top } = block(340 + 70, Boolean(title));
  const think = (i: number) => Math.max(0, Math.sin((frame - sendAt) / 5 - i * 0.9));
  return (
    <Panel
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={4} volume={0.22} />
          {keys.map((f, i) => <Sfx key={i} src={asmr.key(i)} at={f} volume={0.2} />)}
          <Sfx src={asmr.tap(1)} at={sendAt} volume={0.32} />
          <Sfx src={asmr.swish} at={sendAt + 1} volume={0.28} />
        </>
      }
    >
      {title ? <div style={{ position: 'absolute', left: 0, right: 0, top: headTop, textAlign: 'center', opacity: head, translate: `0 ${(1 - head) * 30}px`, transform: 'translateZ(40px)', ...headline }}>{title}</div> : null}
      <div style={{ position: 'absolute', left: 0, top, opacity: land, translate: `0 ${(1 - land) * 40}px` }}>
        <Composer text={text} typed={typed} ready={typed >= 1} draft={1 - sent} placeholder={sent} width={PANEL.width} rows={2} fontSize={46} textStyle={{ translate: `0 ${-sent * 40}px` }} sendStyle={{ scale: String(1 + 0.25 * Math.sin(Math.min(1, sent) * Math.PI)) }} />
        <div style={{ position: 'absolute', left: 56, top: 340 + 24, display: 'flex', gap: 14, opacity: sent }}>
          {[0, 1, 2].map((i) => (
            <Dot key={i} size={22} style={{ translate: `0 ${-8 * think(i)}px`, opacity: 0.55 + 0.45 * think(i) }} />
          ))}
        </div>
      </div>
    </Panel>
  );
};
