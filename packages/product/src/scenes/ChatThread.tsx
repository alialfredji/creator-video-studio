import React from 'react';
import { LogoMark } from '../lib/Logo';
import { Mic, Plus, SendButton } from '../lib/icons';
import { font, ms } from '../theme';

/**
 * The chat pieces every chat scene shares: the approved composer (one white
 * box, Mysocial as the blue mention inside it) and the mention itself.
 * Phone-first, a chat is shown as separate frames: the question and
 * Mysocial's steps (S12), the answer (S12b), the post to make (S12c).
 */

export const QUESTION = 'What should I post next?';

const BOX = { w: 1400, h: 232 };

/** The connector mention: the three-dot mark and "Mysocial" in the mark's blue. */
export const Mention: React.FC<{ size: number }> = ({ size }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.32, color: ms.logo.c, fontWeight: 600, marginRight: size * 0.5, verticalAlign: 'top' }}>
    <LogoMark size={size} />
    Mysocial
  </span>
);

/**
 * The one chat box from the approved reference: Mysocial as the blue mention,
 * the prompt typing in after it, plus / mic / send. Used by the chat scene and,
 * zoomed in, by the prompts scene.
 *
 *   typed        0→1  how much of `text` is in the box (caret shows while typing)
 *   draft        0→1  opacity of the mention + text (fades out once sent)
 *   placeholder  0→1  opacity of "Ask anything"
 *   ready        send button live
 *   width, rows, fontSize  a narrower box whose prompt wraps over `rows`
 *                lines at a bigger size: the vertical reel's composer
 */
export const Composer: React.FC<{
  text: string;
  typed: number;
  draft?: number;
  placeholder?: number;
  ready?: boolean;
  /** Extra transform for the text line, e.g. lifting it away as it sends. */
  textStyle?: React.CSSProperties;
  sendStyle?: React.CSSProperties;
  style?: React.CSSProperties;
  width?: number;
  rows?: number;
  fontSize?: number;
}> = ({ text, typed, draft = 1, placeholder = 0, ready = false, textStyle, sendStyle, style, width = BOX.w, rows = 1, fontSize = 44 }) => {
  const typing = typed > 0 && typed < 1;
  const lineH = Math.round(fontSize * 1.36);
  const wraps = rows > 1;
  return (
    <div
      style={{
        width,
        height: BOX.h + (rows - 1) * lineH + (lineH - 60),
        borderRadius: 64,
        background: ms.white,
        border: '2px solid #e4e6eb',
        boxShadow: '0 30px 70px rgba(37,110,255,0.10), 0 8px 20px rgba(29,29,31,0.05)',
        padding: '44px 44px 30px 56px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: font.sans,
        color: ms.ink,
        ...style,
      }}
    >
      <div style={{ position: 'relative', height: rows * lineH, fontSize, fontWeight: 500, letterSpacing: '-0.015em', lineHeight: `${lineH}px`, whiteSpace: wraps ? 'normal' : 'nowrap' }}>
        <div style={{ position: 'absolute', inset: 0, opacity: draft, display: wraps ? 'block' : 'flex', alignItems: 'center' }}>
          <Mention size={Math.round(fontSize * 1.05)} />
          <span style={{ display: wraps ? 'inline' : 'inline-flex', alignItems: 'center', ...textStyle }}>
            {text.slice(0, Math.round(typed * text.length))}
            {(typing || typed === 0) && <span style={{ width: 3, height: Math.round(fontSize * 1.1), marginLeft: 4, background: ms.ink, display: 'inline-block', verticalAlign: 'middle' }} />}
          </span>
        </div>
        <div style={{ position: 'absolute', inset: 0, opacity: placeholder, color: ms.grey }}>Ask anything</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Plus size={46} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 30 }}>
          <Mic size={44} />
          <SendButton size={78} style={{ opacity: ready ? 1 : 0.25, ...sendStyle }} />
        </div>
      </div>
    </div>
  );
};
