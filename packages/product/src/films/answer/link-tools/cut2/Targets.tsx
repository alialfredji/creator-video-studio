import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { readFrames } from '../../../lib/read';
import { Dot } from '../../../lib/Logo';
import { ms } from '../../../theme';
import { BOX, LinkPill, Stage, clamp, springs } from '../../../kit/talk/mk/common';
import { UI, WORDS } from './data';

/**
 * Targets: "It works for profiles, posts, Reels and Stories highlights."
 *
 * The headline is complete by frame 8 and holds for a one-liner's reading budget
 * (70% of readFrames, craft.md), so the line is the thing and the product is the
 * picture under it. Four generic Instagram object cards fly in from the depth of a
 * 3D stage, one every 12 frames, each hovering a touch in front of the list before
 * it stamps down into its row: the card shrinks and falls flat into a thumbnail of
 * itself, and a smart-link pill (the kit's `LinkPill`, `UI.shortLink`) unfurls out of
 * the thumbnail with a pop and a ring. The four rows stack top to bottom; each
 * stamp nudges the list and bumps its own word in the headline (profiles, posts,
 * Reels, Stories highlights). The stack then holds while the stage drifts.
 *
 * ILLUSTRATIVE, drawn generically (no real account, face, post or name):
 * - the profile (an avatar circle, three stat bars, "yourhandle" from UI.instagramUrl,
 *   a Follow button, a grid of grey tiles), the post (a sun-and-hills placeholder with
 *   the heart / comment / share row), the Reel (a dark 9:16 placeholder with a play
 *   button and the side rail), the Stories highlight (segment bars, a ring avatar, a
 *   reply field). Placeholder bars stand in for every word Instagram would show.
 * - the four pills read the same placeholder key (data.ts has one short link, and the
 *   key is "a placeholder, not a claim"); the thumbnail at the left of each row is what
 *   tells them apart.
 *
 * Every moving layer reads the frame itself, so the Stage's motion blur (on while the
 * cards fly, off once the stack has landed) samples it per sub-frame.
 */

/* ---------------------------------------------------------------- timeline */

/** The headline's lines are already rising on frame 0 (no empty first frame after the cut) and are complete here; the full stop lands. */
const HEAD_AT = -3;
const HEAD_DONE = 5;
const STOP_AT = HEAD_DONE;
/** Each card leaves the depth. */
const FLY: readonly number[] = [6, 18, 30, 42];
/** Its flight to the hover in front of its row … */
const FLY_LEN = 7;
/** … a breath, sharp and big … */
const HOLD = 2;
/** … then the stamp down into the row. */
const STAMP_LEN = 6;
const stampAt = (k: number) => FLY[k] + FLY_LEN + HOLD;
/** The pill pops out of the thumbnail: the pop sound, the headline's word bump. */
const popAt = (k: number) => stampAt(k) + 3;
/** All four rows are in; the stack holds from here. */
const LANDED = stampAt(FLY.length - 1) + STAMP_LEN + 3;

/**
 * 78 frames (the brief's number): the headline is complete by HEAD_DONE and then holds
 * for a one-liner's budget, 70% of readFrames (craft.md): 5 + ceil(0.7 × 99) = 75 ≤ 78.
 * READ_BUDGET is that sum, so a copy change in data.ts shows up against LEN.
 */
export const LEN = 78;
export const READ_BUDGET = HEAD_DONE + Math.ceil(0.7 * readFrames(WORDS.targets));
/** Its moments, for a later voice alignment (lib/Warp). */
export const SYNC = { headline: HEAD_DONE, profile: popAt(0), post: popAt(1), reel: popAt(2), highlight: popAt(3), landed: LANDED } as const;

/* ---------------------------------------------------------------- the words */

/** Greedy line breaks at MAX characters: "It works for profiles," / "posts, Reels and" / "Stories highlights." */
const breakLines = (text: string, max: number): string[][] => {
  const lines: string[][] = [[]];
  for (const w of text.split(' ')) {
    const cur = lines[lines.length - 1];
    if (cur.length && [...cur, w].join(' ').length > max) lines.push([w]);
    else cur.push(w);
  }
  return lines;
};
const HEAD_MAX_CHARS = 22;
const LINES = breakLines(WORDS.targets, HEAD_MAX_CHARS);
/** BR Sonoma 700 at −0.045em runs about 0.43–0.46 em a character: 22 × 0.46 × 86 ≈ 870 px, inside the 940 box. */
const HEAD_SIZE = 86;
const HEAD_LH = Math.round(HEAD_SIZE * 1.16);
const HEAD_BOTTOM = LINES.length * HEAD_LH;

/** Which card each object word belongs to (the word bumps when that card stamps). */
const OBJECT_WORDS: ReadonlyArray<readonly [number, string]> = [
  [0, 'profile'],
  [1, 'post'],
  [2, 'reel'],
  [3, 'stories'],
  [3, 'highlight'],
];
const cardOfWord = (w: string) => {
  const l = w.toLowerCase();
  const hit = OBJECT_WORDS.find(([, stem]) => l.startsWith(stem));
  return hit ? hit[0] : -1;
};

/* ---------------------------------------------------------------- geometry (box px) */

const STAGE_TOP = HEAD_BOTTOM + 30;
const THUMB = 96;
const THUMB_GAP = 22;
const PILL_SIZE = 54;
const ROW_H = 118;
const ROW_PITCH = 148;
/** The rows are left-aligned here; the pill (about 700 px at this size, measured on a still) then ends near x 870, left of the reels rail (x 890 in the box). */
const ROW_X = 48;
const STACK_H = ROW_H + 3 * ROW_PITCH;
/** The stack sits a little below the middle of the stage, so the frame is not top-heavy under the headline. */
const STACK_TOP = STAGE_TOP + Math.round((BOX.height - STAGE_TOP - STACK_H) * 0.55);
const rowTop = (k: number) => STACK_TOP + k * ROW_PITCH;
const rowCy = (k: number) => rowTop(k) + ROW_H / 2;
const THUMB_CX = ROW_X + THUMB / 2;
/** Where a card hovers before its stamp: right of centre, a touch toward the lens, so the thumbnails and the start of the earlier pills stay in view beside it. */
const LAND_X = BOX.width / 2 + 90;
const HOVER_Z = 80;
/** The cards' lens: short, so depth reads as depth. */
const LENS = 1400;
const STAGE_CY = STAGE_TOP + (BOX.height - STAGE_TOP) / 2;

type Kind = 'profile' | 'post' | 'reel' | 'highlight';
type CardDef = {
  kind: Kind;
  w: number;
  h: number;
  /** Where it starts, relative to its hover point (px; z away from the lens) and how it is turned. */
  from: { x: number; y: number; z: number; rx: number; ry: number; rz: number };
};

const CARDS: readonly CardDef[] = [
  { kind: 'profile', w: 400, h: 460, from: { x: -480, y: -60, z: -1500, rx: 10, ry: -28, rz: -8 } },
  { kind: 'post', w: 400, h: 500, from: { x: 520, y: 40, z: -1600, rx: 8, ry: 30, rz: 7 } },
  { kind: 'reel', w: 330, h: 580, from: { x: -500, y: 120, z: -1500, rx: -8, ry: -26, rz: -7 } },
  { kind: 'highlight', w: 320, h: 540, from: { x: 540, y: 140, z: -1600, rx: -10, ry: 28, rz: 8 } },
];

/** A card hovers over its own row, kept clear of the headline and inside the safe box. */
const landAt = (k: number) => {
  const c = CARDS[k];
  const y = Math.min(Math.max(rowCy(k), HEAD_BOTTOM + c.h / 2 + 16), BOX.height - c.h / 2 - 8);
  return { x: LAND_X, y };
};

/** A damped kick (a decaying sine): smooth, so motion blur smears it like a real knock. */
const kick = (f: number, at: number, amp: number, period: number, decay: number) =>
  f < at ? 0 : amp * Math.exp(-(f - at) / decay) * Math.sin(((f - at) / period) * Math.PI * 2);

/* ---------------------------------------------------------------- drawing: generic Instagram chrome */

const IG_BLUE = '#0095F6';
const AVATAR_BG = 'linear-gradient(160deg, #e5e5ea, #c7c7cc)';
const STORY_RING = 'linear-gradient(45deg, #FFC94B 0%, #F7643B 30%, #D62976 60%, #962FBF 85%, #4F5BD5 100%)';

const surface: React.CSSProperties = {
  position: 'relative',
  background: ms.white,
  borderRadius: 28,
  border: `1.5px solid ${ms.line}`,
  boxShadow: '0 40px 90px rgba(29,29,31,0.22), 0 10px 24px rgba(29,29,31,0.09)',
  boxSizing: 'border-box',
  overflow: 'hidden',
};

const Bar: React.FC<{ w: number | string; h?: number; c?: string; style?: React.CSSProperties }> = ({ w, h = 12, c = '#d1d1d6', style }) => (
  <div style={{ width: w, height: h, borderRadius: h / 2, background: c, flexShrink: 0, ...style }} />
);

const AvatarCircle: React.FC<{ s: number; ring?: string }> = ({ s, ring }) => (
  <div style={{ width: s, height: s, borderRadius: '50%', background: AVATAR_BG, flexShrink: 0, boxShadow: ring ? `0 0 0 ${Math.max(2, s * 0.05)}px ${ring}` : undefined }} />
);

/** A generic picture: a sun and hills, in three tones. */
const Scenery: React.FC<{ tone?: 'light' | 'dark' | 'warm' }> = ({ tone = 'light' }) => {
  const t =
    tone === 'dark'
      ? { bg: 'linear-gradient(180deg, #3a3a3f 0%, #232326 100%)', sun: '#6e6e73', far: '#4a4a4f', near: '#303034' }
      : tone === 'warm'
        ? { bg: 'linear-gradient(180deg, #e6dfd3 0%, #c9bfae 100%)', sun: '#f0e2c8', far: '#b3a894', near: '#9c917d' }
        : { bg: 'linear-gradient(180deg, #ececf0 0%, #dcdce2 100%)', sun: '#c7c7cc', far: '#c7c7cc', near: '#b4b4bb' };
  return (
    <div style={{ position: 'absolute', inset: 0, background: t.bg }}>
      <div style={{ position: 'absolute', left: '62%', top: '18%', width: '18%', aspectRatio: '1', borderRadius: '50%', background: t.sun }} />
      <svg viewBox="0 0 100 60" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: '55%' }}>
        <path d="M0 60V38l22-20 18 16 16-12 44 26v12z" fill={t.far} />
        <path d="M0 60V48l30-14 26 12 20-8 24 10v12z" fill={t.near} />
      </svg>
    </div>
  );
};

const Heart: React.FC<{ s: number; c: string }> = ({ s, c }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <path fill="none" stroke={c} strokeWidth={2} strokeLinejoin="round" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 2.9 4.5 6.6 4.5c2.1 0 3.6 1.1 4.4 2.6.8-1.5 2.3-2.6 4.4-2.6 3.7 0 5.7 3.8 4.2 7.2C18.5 16.4 12 21 12 21z" />
  </svg>
);
const Bubble: React.FC<{ s: number; c: string }> = ({ s, c }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <path fill="none" stroke={c} strokeWidth={2} strokeLinejoin="round" d="M20.5 11.6a8.4 8.4 0 0 1-12.2 7.5L3.5 20.5l1.4-4.6A8.4 8.4 0 1 1 20.5 11.6z" />
  </svg>
);
const Plane: React.FC<{ s: number; c: string }> = ({ s, c }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <path fill="none" stroke={c} strokeWidth={2} strokeLinejoin="round" d="M21.5 3 3 10.2l7.3 2.6L21.5 3zm0 0-8.6 17.5-2.6-7.7" />
  </svg>
);
const Bookmark: React.FC<{ s: number; c: string }> = ({ s, c }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <path fill="none" stroke={c} strokeWidth={2} strokeLinejoin="round" d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" />
  </svg>
);
const More: React.FC<{ s: number; c: string }> = ({ s, c }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={c} style={{ flexShrink: 0 }}>
    <circle cx="5" cy="12" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="19" cy="12" r="1.8" />
  </svg>
);
const Play: React.FC<{ s: number; style?: React.CSSProperties }> = ({ s, style }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" style={{ flexShrink: 0, ...style }}>
    <path d="M7 4.5v15l13-7.5z" fill="#fff" />
  </svg>
);

/** A profile: avatar, stats, the handle, a Follow button, a row of tiles. */
const ProfileCard: React.FC<{ w: number; h: number; handle: string }> = ({ w, h, handle }) => (
  <div style={{ ...surface, width: w, height: h, padding: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
      <AvatarCircle s={96} />
      <div style={{ flex: 1, display: 'flex', justifyContent: 'space-around' }}>
        {[0, 1, 2].map((k) => (
          <div key={k} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <Bar w={44} h={14} c="#48484a" />
            <Bar w={58} h={9} />
          </div>
        ))}
      </div>
    </div>
    <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.15, color: ms.ink }}>{handle}</div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
      <Bar w="74%" h={10} />
      <Bar w="48%" h={10} />
    </div>
    <div style={{ height: 58, borderRadius: 14, background: IG_BLUE, color: ms.white, fontSize: 30, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>Follow</div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4, flex: 1, minHeight: 0 }}>
      {[0, 1, 2].map((k) => (
        <div key={k} style={{ position: 'relative', overflow: 'hidden', borderRadius: 4, background: ms.fill }}>
          {k === 1 ? <Scenery /> : null}
        </div>
      ))}
    </div>
  </div>
);

/** A feed post: header, the picture, the heart / comment / share row, a likes bar, a caption bar. */
const PostCard: React.FC<{ w: number; h: number }> = ({ w, h }) => (
  <div style={{ ...surface, width: w, height: h, display: 'flex', flexDirection: 'column' }}>
    <div style={{ height: 64, display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px', flexShrink: 0 }}>
      <AvatarCircle s={40} />
      <Bar w={130} h={12} c="#aeaeb2" />
      <div style={{ marginLeft: 'auto', display: 'flex' }}>
        <More s={28} c={ms.ink} />
      </div>
    </div>
    <div style={{ position: 'relative', height: 330, background: ms.fill, flexShrink: 0 }}>
      <Scenery />
    </div>
    <div style={{ padding: '14px 16px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <Heart s={34} c={ms.ink} />
        <Bubble s={32} c={ms.ink} />
        <Plane s={32} c={ms.ink} />
        <div style={{ marginLeft: 'auto', display: 'flex' }}>
          <Bookmark s={32} c={ms.ink} />
        </div>
      </div>
      <Bar w={120} h={11} c="#48484a" />
      <div style={{ display: 'flex', gap: 8 }}>
        <Bar w={90} h={10} c="#aeaeb2" />
        <Bar w={160} h={10} />
      </div>
    </div>
  </div>
);

/** A Reel: a dark 9:16 picture, a play button, the side rail, the caption at the foot. */
const ReelCard: React.FC<{ w: number; h: number }> = ({ w, h }) => (
  <div style={{ ...surface, width: w, height: h, background: '#1c1c1e', borderColor: '#2c2c2e' }}>
    <Scenery tone="dark" />
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)' }} />
    <div style={{ position: 'absolute', left: '50%', top: '42%', width: 96, height: 96, marginLeft: -48, marginTop: -48, borderRadius: '50%', background: 'rgba(255,255,255,0.22)', border: '2px solid rgba(255,255,255,0.65)', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Play s={44} style={{ marginLeft: 6 }} />
    </div>
    <div style={{ position: 'absolute', right: 18, top: h * 0.5, display: 'flex', flexDirection: 'column', gap: 24, alignItems: 'center' }}>
      <Heart s={38} c="#fff" />
      <Bubble s={36} c="#fff" />
      <Plane s={36} c="#fff" />
      <More s={34} c="#fff" />
    </div>
    <div style={{ position: 'absolute', left: 22, bottom: 26, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <AvatarCircle s={40} ring="#fff" />
        <Bar w={110} h={12} c="rgba(255,255,255,0.92)" />
      </div>
      <Bar w={200} h={10} c="rgba(255,255,255,0.7)" />
      <Bar w={150} h={10} c="rgba(255,255,255,0.5)" />
    </div>
  </div>
);

/** A Stories highlight, open: the segment bars, the ring avatar, the picture, the reply field. */
const HighlightCard: React.FC<{ w: number; h: number }> = ({ w, h }) => (
  <div style={{ ...surface, width: w, height: h, background: '#d6d0c6', borderColor: '#c9c2b6' }}>
    <Scenery tone="warm" />
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.38) 100%)' }} />
    <div style={{ position: 'absolute', left: 14, right: 14, top: 14, display: 'flex', gap: 6 }}>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} style={{ flex: 1, height: 6, borderRadius: 3, background: i === 0 ? '#fff' : 'rgba(255,255,255,0.42)' }} />
      ))}
    </div>
    <div style={{ position: 'absolute', left: 18, top: 34, display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 54, height: 54, borderRadius: '50%', background: STORY_RING, padding: 3, boxSizing: 'border-box', flexShrink: 0 }}>
        <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: AVATAR_BG, border: '2.5px solid #fff', boxSizing: 'border-box' }} />
      </div>
      <Bar w={120} h={12} c="#fff" />
    </div>
    <div style={{ position: 'absolute', left: 18, right: 18, bottom: 22, display: 'flex', alignItems: 'center', gap: 16 }}>
      <div style={{ flex: 1, height: 52, borderRadius: 26, border: '2px solid rgba(255,255,255,0.85)', boxSizing: 'border-box', display: 'flex', alignItems: 'center', padding: '0 18px' }}>
        <Bar w={100} h={10} c="rgba(255,255,255,0.7)" />
      </div>
      <Heart s={34} c="#fff" />
      <Plane s={34} c="#fff" />
    </div>
  </div>
);

const Card: React.FC<{ def: CardDef; handle: string }> = ({ def, handle }) => {
  switch (def.kind) {
    case 'profile':
      return <ProfileCard w={def.w} h={def.h} handle={handle} />;
    case 'post':
      return <PostCard w={def.w} h={def.h} />;
    case 'reel':
      return <ReelCard w={def.w} h={def.h} />;
    default:
      return <HighlightCard w={def.w} h={def.h} />;
  }
};

/** What a card leaves behind at the head of its row: a thumbnail of itself. */
const Thumb: React.FC<{ kind: Kind }> = ({ kind }) => {
  const base: React.CSSProperties = { position: 'absolute', inset: 0, overflow: 'hidden', boxShadow: '0 10px 24px rgba(29,29,31,0.16)' };
  if (kind === 'profile') return <div style={{ ...base, borderRadius: '50%', background: AVATAR_BG }} />;
  if (kind === 'post')
    return (
      <div style={{ ...base, borderRadius: 22 }}>
        <Scenery />
      </div>
    );
  if (kind === 'reel')
    return (
      <div style={{ ...base, borderRadius: 22 }}>
        <Scenery tone="dark" />
        <Play s={32} style={{ position: 'absolute', left: '50%', top: '50%', translate: '-42% -50%' }} />
      </div>
    );
  return (
    <div style={{ ...base, borderRadius: '50%', background: STORY_RING }}>
      <div style={{ position: 'absolute', inset: 4, borderRadius: '50%', background: ms.white }} />
      <div style={{ position: 'absolute', inset: 7, borderRadius: '50%', overflow: 'hidden' }}>
        <Scenery tone="warm" />
      </div>
    </div>
  );
};

/** A ring that pulses out from the thumbnail on the stamp (the talk kit's Ring). */
const Ring: React.FC<{ p: number; radius: number; color?: string; width?: number }> = ({ p, radius, color = ms.logo.b, width = 4 }) =>
  p <= 0 || p >= 1 ? null : (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: radius * 2,
        height: radius * 2,
        marginLeft: -radius,
        marginTop: -radius,
        borderRadius: '50%',
        border: `${width}px solid ${color}`,
        scale: String(0.6 + p * 1.1),
        opacity: (1 - p) * 0.8,
        pointerEvents: 'none',
      }}
    />
  );

/* ---------------------------------------------------------------- the moving layers */

/** The headline: three lines rise in and are complete by HEAD_DONE; the full stop pops; each object word bumps as its card stamps. */
const Headline: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stop = spring({ frame: f - STOP_AT, fps, config: springs.dot, durationInFrames: 14 });
  /** The object word lifts a little as its card stamps (a lift, not a scale: a scaled word would overlap its neighbour). */
  const bump = (k: number) => {
    if (k < 0) return 0;
    const at = popAt(k);
    if (f < at || f > at + 9) return 0;
    return Math.sin((Math.PI * (f - at)) / 9);
  };
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0 }}>
      {LINES.map((words, i) => {
        const p = spring({ frame: f - HEAD_AT - i, fps, config: { damping: 200, mass: 0.5, stiffness: 200 }, durationInFrames: 6 });
        const last = i === LINES.length - 1;
        return (
          <div key={i} style={{ height: HEAD_LH, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                height: HEAD_LH,
                fontSize: HEAD_SIZE,
                fontWeight: 700,
                letterSpacing: '-0.045em',
                lineHeight: `${HEAD_LH}px`,
                whiteSpace: 'pre',
                color: ms.ink,
                translate: `0 ${((1 - p) * HEAD_LH).toFixed(2)}px`,
              }}
            >
              {words.map((w, j) => {
                const isLast = last && j === words.length - 1;
                const text = isLast && w.endsWith('.') ? w.slice(0, -1) : w;
                const lift = bump(cardOfWord(w));
                return (
                  <React.Fragment key={j}>
                    <span style={{ display: 'inline-block', translate: `0 ${(-7 * lift).toFixed(2)}px`, scale: String(1 + 0.025 * lift), transformOrigin: '50% 100%' }}>{text}</span>
                    {/* a flex row drops whitespace-only text, so each space is its own item */}
                    {j < words.length - 1 ? <span style={{ whiteSpace: 'pre' }}> </span> : null}
                  </React.Fragment>
                );
              })}
              {last ? <Dot size={HEAD_SIZE * 0.2} style={{ marginLeft: HEAD_SIZE * 0.06, scale: String(Math.max(0, stop)), opacity: Math.min(1, stop * 2) }} /> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Row k: the thumbnail pops where the card lands, the pill unfurls out of it, a ring leaves it. */
const Row: React.FC<{ k: number; url: string }> = ({ k, url }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const S = stampAt(k);
  if (f < S + 1) return null;
  const pop = spring({ frame: f - (S + 2), fps, config: springs.pop, durationInFrames: 14 });
  const q = spring({ frame: f - (S + 3), fps, config: springs.pop, durationInFrames: 14 });
  const open = Math.min(1, Math.max(0, q));
  const ring = interpolate(f, [S + 3, S + 15], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', left: ROW_X, top: rowTop(k), height: ROW_H, display: 'flex', alignItems: 'center', gap: THUMB_GAP }}>
      <div style={{ position: 'relative', width: THUMB, height: THUMB, flexShrink: 0, scale: String(Math.max(0, pop)), opacity: Math.min(1, pop * 2) }}>
        <Thumb kind={CARDS[k].kind} />
        <Ring p={ring} radius={THUMB * 0.62} />
      </div>
      {open > 0 ? (
        <div style={{ display: 'inline-flex', filter: 'drop-shadow(0px 20px 30px rgba(37,110,255,0.14)) drop-shadow(0px 4px 10px rgba(29,29,31,0.08))', translate: `${((1 - open) * -24).toFixed(1)}px 0` }}>
          <LinkPill url={url} size={PILL_SIZE} style={{ boxShadow: 'none', clipPath: `inset(0 ${((1 - open) * 100).toFixed(2)}% 0 0 round 999px)` }} />
        </div>
      ) : null}
    </div>
  );
};

/** The stack of rows, knocked a little by every stamp. */
const Stack: React.FC<{ url: string }> = ({ url }) => {
  const f = useCurrentFrame();
  const nudge = CARDS.reduce((a, _, k) => a + kick(f, popAt(k), 6, 3.2, 3), 0);
  return (
    <div style={{ position: 'absolute', inset: 0, translate: `0 ${nudge.toFixed(2)}px` }}>
      {CARDS.map((_, k) => (
        <Row key={k} k={k} url={url} />
      ))}
    </div>
  );
};

/** Card k: out of the depth to a hover in front of its row, a breath, then the stamp down into its thumbnail. */
const FlyingCard: React.FC<{ k: number; handle: string }> = ({ k, handle }) => {
  const f = useCurrentFrame();
  const c = CARDS[k];
  const F0 = FLY[k];
  const S = stampAt(k);
  if (f < F0 || f > S + STAMP_LEN) return null;
  const p = interpolate(f, [F0, F0 + FLY_LEN], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const e = interpolate(f, [S, S + STAMP_LEN], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const q = 1 - p;
  const land = landAt(k);
  const x = land.x + (THUMB_CX - land.x) * e;
  const y = land.y + (rowCy(k) - land.y) * e;
  const z = c.from.z * q + HOVER_Z * (1 - q) * (1 - e);
  const s = 1 - (1 - THUMB / c.w) * e;
  const rx = c.from.rx * q + 72 * e;
  const ry = c.from.ry * q;
  const rz = c.from.rz * q;
  const opacity = interpolate(p, [0, 0.3], [0, 1], clamp) * (1 - interpolate(e, [0.5, 0.9], [0, 1], clamp));
  const blur = 5 * q * q;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - c.w / 2,
        top: y - c.h / 2,
        width: c.w,
        height: c.h,
        transform: `translate3d(${(c.from.x * q).toFixed(1)}px, ${(c.from.y * q).toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${s.toFixed(4)})`,
      }}
    >
      <div style={{ width: '100%', height: '100%', opacity, filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined }}>
        <Card def={c} handle={handle} />
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- the scene */

const HANDLE = UI.instagramUrl.split('/').pop() ?? UI.instagramUrl;

export const Targets: React.FC<{ url?: string; handle?: string }> = ({ url = UI.shortLink, handle = HANDLE }) => {
  const frame = useCurrentFrame();
  // Motion blur while the cards fly and stamp; off once the stack holds, so the links are crisp.
  const moving = frame < LANDED;
  const sfx = (
    <>
      {/* the full stop lands */}
      <Sfx src={asmr.tick(1)} at={STOP_AT + 1} volume={0.24} />
      {/* four swishes: each card out of the depth (a touch ahead of the motion, so it is heard arriving) */}
      {CARDS.map((_, k) => (
        <Sfx key={`swish-${k}`} src={asmr.swishSoft} at={Math.max(0, FLY[k] - 3)} volume={0.22 + 0.02 * k} />
      ))}
      {/* four pops, rising: each pill out of its thumbnail */}
      {CARDS.map((_, k) => (
        <Sfx key={`pop-${k}`} src={asmr.pop(k + 1)} at={popAt(k)} volume={0.3} />
      ))}
    </>
  );
  return (
    <Stage blur={moving ? 3 : 0} sfx={sfx}>
      <Headline />
      <Stack url={url} />
      <div style={{ position: 'absolute', inset: 0, perspective: LENS, perspectiveOrigin: `${BOX.width / 2}px ${STAGE_CY}px` }}>
        {CARDS.map((_, k) => (
          <FlyingCard key={k} k={k} handle={handle} />
        ))}
      </div>
    </Stage>
  );
};
