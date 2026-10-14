import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Audio } from '@remotion/media';
import { Scene } from '../../lib/Scene';
import { readFrames } from '../../lib/read';
import { SAFE, SAFE_CY, useTall } from '../../lib/canvas';
import { Composer } from '../../scenes/ChatThread';
import { hitDna, nextIdea } from '../../data/memory';
import { font, ms } from '../../theme';
import { ConnectStory, STORY_FRAMES } from './Story';
import { ConnectStoryTall } from './StoryTall';

/*
 * The connect film with Mustafa's voiceover (public/vo/connect-channels.mp3,
 * 21.7 s; word timings in vo.captions.json, whisper medium.en). Three parts,
 * hard cuts between them:
 *
 *   0.0–11.6 s  the board (Story.tsx), timed to "If you create content across
 *               platforms … connect your channels to Mysocial. We analyze your
 *               transcripts, images, and comments, then bring that context into
 *               Claude and ChatGPT."
 *   11.6–17.8 s "Then ask your chat, 'Mysocial, based on my best performing
 *               videos, what should I create next?'" The approved composer;
 *               the mention and each word appear as they are spoken.
 *   17.8 s–end  "Watch it connect the dots and uncover ideas you hadn't
 *               considered." His top hits connect, then the idea Mysocial
 *               drew from them, held for its reading time.
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const at = (s: number) => Math.round(s * 30);
type Pt = [number, number];

// ---------- Ask ----------
const ASK_FROM = STORY_FRAMES; // 11.67 s, on "Then ask your chat"
const DOTS_FROM = at(17.8); // "Watch"
const ASK_LEN = DOTS_FROM - ASK_FROM;

/** The prompt's words with the second each is spoken (vo.captions.json). */
const SPOKEN: Array<[string, number, number]> = [
  ['based', 14.12, 14.43], ['on', 14.43, 14.55], ['my', 14.55, 14.68], ['best', 14.68, 14.95],
  ['performing', 14.95, 15.64], ['videos,', 15.64, 16.05], ['what', 16.27, 16.41], ['should', 16.41, 16.67],
  ['I', 16.67, 16.82], ['create', 16.82, 17.0], ['next?', 17.0, 17.4],
];
const PROMPT = SPOKEN.map((w) => w[0]).join(' ');
const MENTION_AT = at(13.24) - ASK_FROM;
const SEND_AT = at(17.52) - ASK_FROM;

/** Characters of PROMPT on screen at a global frame: each word types across the time it is spoken. */
const typedChars = (g: number) => {
  let n = 0;
  for (const [w, s, e] of SPOKEN) {
    const p = interpolate(g, [at(s), Math.max(at(s) + 1, at(e))], [0, 1], clamp);
    if (p <= 0) break;
    n += Math.round(p * w.length) + (p >= 1 ? 1 : 0);
    if (p < 1) break;
  }
  return Math.min(n, PROMPT.length);
};

const Ask: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = frame + ASK_FROM;
  const typed = typedChars(g) / PROMPT.length;
  const sent = spring({ frame: frame - SEND_AT, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 8 });
  const press = frame >= SEND_AT && frame < SEND_AT + 3 ? 0.9 : 1;
  const inP = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 10 });
  const tall = useTall();
  const push = tall ? interpolate(frame, [0, ASK_LEN], [1, 1.03]) : interpolate(frame, [0, ASK_LEN], [1.12, 1.2]);
  return (
    <Scene blur={0} tone={ms.ice} vignette={false}>
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', translate: tall ? `0px ${SAFE_CY - 960}px` : undefined }}>
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 45% 26% at 50% 62%, ${ms.logo.c}22 0%, ${ms.logo.c}00 70%)` }} />
        <Composer
          text={PROMPT}
          typed={frame < MENTION_AT ? 0 : typed}
          draft={frame < MENTION_AT ? 0 : 1}
          placeholder={frame < MENTION_AT ? 1 : 0}
          ready={typed >= 1}
          rows={tall ? 4 : 2}
          width={tall ? 860 : 1360}
          fontSize={tall ? 62 : 54}
          textStyle={{ opacity: 1 - sent, translate: `0px ${-sent * 36}px` }}
          sendStyle={{ scale: String(press) }}
          style={{ scale: String(push * (0.94 + 0.06 * inP)), opacity: inP }}
        />
      </AbsoluteFill>
    </Scene>
  );
};

// ---------- Connect the dots ----------
/** His top hits (get_hit_dna, Instagram images, built 2026-09-21): the dots. The first three are the strand the idea comes from. */
const HITS = [...hitDna.strands[0].evidence, ...hitDna.strands[1].evidence];
/** Truncates, never rounds up (52.73 → 52.7). */
const multiple = (m: number) => `${(Math.floor(m * 10) / 10).toFixed(1)}×`;
const WIDE = {
  card: { w: 276, h: 368 },
  centre: [960, 540] as Pt,
  spots: [[500, 300], [960, 250], [1420, 300], [1420, 770], [960, 820], [500, 770]] as Pt[],
};
/** 9:16: a 2×3 grid on the safe area, walked as a ring (left top, right top, right middle, right bottom, left bottom, left middle). */
const TALL = {
  card: { w: 250, h: 333 },
  centre: [540, SAFE_CY] as Pt,
  spots: [[310, SAFE_CY - 400], [770, SAFE_CY - 400], [770, SAFE_CY], [770, SAFE_CY + 400], [310, SAFE_CY + 400], [310, SAFE_CY]] as Pt[],
};
const L_CONNECT = at(18.31) - DOTS_FROM; // "connect"
const L_DOTS_DONE = at(19.18) - DOTS_FROM; // "dots"
const L_UNCOVER = at(19.38) - DOTS_FROM; // "uncover"
const IDEA_LABEL = 'Post this next:';
const QUOTE = `“${nextIdea.hook}”`;
const IDEA_AT = L_UNCOVER + 6;
const DOTS_LEN = IDEA_AT + readFrames(`${IDEA_LABEL} ${nextIdea.hook}`);
export const VOICED_FRAMES = DOTS_FROM + DOTS_LEN;

const Dots: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const tall = useTall();
  const { card: CARD, centre: [CX0, CY0], spots: SPOTS } = tall ? TALL : WIDE;
  const sp = (f: number, d = 8) => spring({ frame: frame - f, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: d });
  const gather = interpolate(frame, [L_UNCOVER - 2, IDEA_AT + 2], [0, 1], { ...clamp, easing: Easing.bezier(0.6, 0, 0.4, 1) });
  // The path through the dots, drawn from "connect" to "dots"; then it closes the loop.
  const segs = SPOTS.length;
  const drawn = interpolate(frame, [L_CONNECT - 4, L_DOTS_DONE], [0, segs], { ...clamp, easing: Easing.bezier(0.4, 0, 0.3, 1) });
  const label = sp(IDEA_AT), quote = sp(IDEA_AT + 2);

  return (
    <Scene blur={0} tone={ms.ice} vignette={false}>
      <AbsoluteFill style={{ fontFamily: font.sans, color: ms.ink }}>
        {gather < 1 && (
          <AbsoluteFill style={{ opacity: 1 - gather }}>
            <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
              <defs>
                {/* User space: a straight horizontal or vertical line has a zero-area box, and a bounding-box gradient would not draw on it */}
                <linearGradient id="dots-line" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={width} y2={height}>
                  <stop offset="0" stopColor="#08C0E6" />
                  <stop offset="1" stopColor="#2968FF" />
                </linearGradient>
              </defs>
              {SPOTS.map((a, i) => {
                const b = SPOTS[(i + 1) % segs];
                const p = Math.max(0, Math.min(1, drawn - i));
                if (p <= 0) return null;
                const m = (v: number, w: number) => v + (w - v) * gather;
                const ax = m(a[0], CX0), ay = m(a[1], CY0), bx = m(b[0], CX0), by = m(b[1], CY0);
                return <line key={i} x1={ax} y1={ay} x2={ax + (bx - ax) * p} y2={ay + (by - ay) * p} stroke="url(#dots-line)" strokeWidth={6} strokeLinecap="round" />;
              })}
            </svg>
            {SPOTS.map(([x, y], i) => {
              const h = HITS[i];
              const p = sp(1 + i * 2);
              const lit = drawn >= i ? 1 : 0;
              const cx = x + (CX0 - x) * gather, cy = y + (CY0 - y) * gather;
              return (
                <div key={h.key} style={{ position: 'absolute', left: cx - CARD.w / 2, top: cy - CARD.h / 2, width: CARD.w, height: CARD.h, opacity: p, scale: String((0.7 + 0.3 * p) * (1 - 0.6 * gather)) }}>
                  <div style={{ width: '100%', height: '100%', borderRadius: 22, overflow: 'hidden', background: ms.white, boxShadow: lit ? `0 0 0 5px rgba(37,110,255,0.75), 0 20px 44px rgba(37,110,255,0.28)` : '0 18px 40px rgba(29,29,31,0.14)' }}>
                    <Img src={staticFile(`posts/${h.key}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  </div>
                  <div style={{ position: 'absolute', left: '50%', bottom: -26, translate: '-50% 0', padding: '8px 22px', borderRadius: 999, background: ms.white, border: `2px solid ${ms.line}`, boxShadow: '0 8px 20px rgba(29,29,31,0.10)', fontSize: 36, fontWeight: 700, letterSpacing: '-0.03em', color: lit ? ms.logo.c : ms.ink, whiteSpace: 'nowrap' }}>
                    {multiple(h.multiple)}
                  </div>
                </div>
              );
            })}
          </AbsoluteFill>
        )}

        {frame >= IDEA_AT - 1 && (
          <AbsoluteFill style={{ justifyContent: 'center', padding: tall ? `0 ${1080 - SAFE.right + 30}px 0 ${SAFE.left + 30}px` : '0 200px', translate: tall ? `0px ${SAFE_CY - 960}px` : undefined }}>
            <div style={{ fontSize: tall ? 56 : 52, fontWeight: 600, color: ms.grey, opacity: label }}>{IDEA_LABEL}</div>
            <div style={{ marginTop: 28, borderLeft: `10px solid ${ms.logo.c}`, paddingLeft: tall ? 36 : 48, fontSize: tall ? 92 : 104, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.06, opacity: quote, translate: `0px ${(1 - quote) * 24}px` }}>
              {QUOTE}
            </div>
          </AbsoluteFill>
        )}
      </AbsoluteFill>
    </Scene>
  );
};

export const ConnectVoiced: React.FC = () => {
  const tall = useTall();
  return (
  <AbsoluteFill>
    <Sequence durationInFrames={STORY_FRAMES}>
      {tall ? <ConnectStoryTall /> : <ConnectStory />}
    </Sequence>
    <Sequence from={ASK_FROM} durationInFrames={ASK_LEN}>
      <Ask />
    </Sequence>
    <Sequence from={DOTS_FROM} durationInFrames={DOTS_LEN}>
      <Dots />
    </Sequence>
    <Audio src={staticFile('vo/connect-channels.mp3')} />
  </AbsoluteFill>
  );
};
