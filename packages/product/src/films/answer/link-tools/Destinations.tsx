import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { siSnapchat, siSpotify, type SimpleIcon } from 'simple-icons';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { readFrames } from '../../../lib/read';
import { BrandGlyph, type GlyphName } from '../../../lib/BrandGlyph';
import { Dot, LogoMark } from '../../../lib/Logo';
import { ms } from '../../../theme';
import { BOX, Bloom, Stage, clamp, keys, springs } from '../../../kit/talk/mk/common';
import { CREATOR, UI, VIDEO, WORDS } from './data';

/**
 * Destinations: "YouTube, Instagram, TikTok, Snapchat, Spotify: it opens the app."
 *
 * The smart link pill (the mark on it, UI.shortLink) sits in the middle of a 3D stage from frame 0.
 * Five real app marks fly in from the depth one after another, each a little sooner than the last,
 * and dock against the pill's top edge. On the touch the pill kicks, a ring leaves the contact point
 * and the app blooms open out of its mark: a brief card of that app's real chrome with our own
 * content (our YouTube video, his Instagram profile, his TikTok profile, a Snapchat profile, a
 * Spotify album page with no album), hinging up from the mark toward the lens. The card then
 * shrinks into the row at the foot and becomes the mark there, so the row builds left to right
 * while the next app is already arriving. With the fifth in, the pill and the row gather up under
 * the headline and the camera eases in: one link, five apps.
 *
 * The headline is the caption to the picture: its three lines rise on frame 0 and are complete by
 * HEAD_DONE; each app's name lifts a touch as its mark is touched. readFrames(WORDS.destinations)
 * is 107 frames, more than LEN (96, the brief's number), so the line is complete as early as it can
 * be and holds to the cut: 86 frames from HEAD_DONE (10), 80% of the full budget (craft.md's
 * ceiling for a headline is 70%; the five names are also the five marks on screen).
 *
 *   0        the pill, centred; the headline's first line rising; the YouTube mark leaving the depth (swish)
 *   8        YouTube docks: pop, ring; its video card blooms (our thumbnail, title, channel, Subscribe)
 *   25       Instagram docks: his profile (avatar, handle, 35K followers, Follow, his posts)
 *   40       TikTok docks: his profile (avatar, @memusti, Follow)
 *   54       Snapchat docks: a profile (the ghost on yellow, his avatar, his name, Add Friend)
 *   67       Spotify docks: an album page with no album (the art square, the green play)
 *   25…84    each card shrinks into the row: a tick as the mark lands
 *   82–95    the pill and the row gather up; the camera eases in; the row holds under the headline
 *
 * Marks: YouTube, Instagram and TikTok through BrandGlyph; Snapchat and Spotify are not in it, so
 * they are drawn from simple-icons (the CC0 set kit/talk/Tiles.tsx uses) in the same tile style,
 * never freehand. Words: WORDS.destinations, UI.shortLink, CREATOR (name, handle, followers,
 * avatar, grid), VIDEO (thumb, title, channel, subscribers), UI.youtube.subscribe. Labels beyond
 * data.ts, each the platform's own: Instagram "Follow" and "Message", TikTok "Follow" and his
 * TikTok handle (TIKTOK_HANDLE, from the coordinator's brief), Snapchat "Add Friend".
 * ILLUSTRATIVE: the YouTube channel's avatar is our mark (the channel's own is not in data.ts);
 * the Spotify art square is the brand's green with its mark (no sourced album, so no title);
 * TikTok's grid shows his own post images (CREATOR.grid), not TikTok uploads; nothing on any card
 * is a number that is not in data.ts.
 *
 * Every moving layer reads the frame itself, so the Stage's motion blur (on while things fly) sees
 * it; it is off for the gather so the row and the pill land crisp.
 */

/* ---------------------------------------------------------------- timeline */

/** The headline's lines are already rising on frame 0 (no empty first frame after the cut), a line every HEAD_GAP frames, each in HEAD_SPRING frames. */
const HEAD_AT = -4;
const HEAD_GAP = 3;
const HEAD_SPRING = 8;
const HEAD_DONE = HEAD_AT + 2 * HEAD_GAP + HEAD_SPRING;
/** The gradient full stop lands. */
const STOP_AT = 12;
/** Each mark leaves the depth: a little sooner than the last (abundance accelerates, craft.md). */
const FLY: readonly number[] = [1, 18, 33, 47, 60];
/** Its flight to the dock against the pill. */
const FLY_LEN = 7;
/** The touch: the pop, the ring, the pill's kick, the word's lift. */
const touchAt = (k: number) => FLY[k] + FLY_LEN;
/** The card has bloomed and held; it starts to shrink into the row. */
const colAt = (k: number) => touchAt(k) + 10;
const COL_LEN = 7;
/** The mark lands in its row slot. */
const landAt = (k: number) => colAt(k) + COL_LEN;
/** The pill and the row gather up under the headline. */
const GATHER: readonly [number, number] = [82, 95];

export const LEN = 96;
/** Its moments, for a later voice alignment (lib/Warp). */
export const SYNC = {
  headline: HEAD_DONE,
  youtube: touchAt(0),
  instagram: touchAt(1),
  tiktok: touchAt(2),
  snapchat: touchAt(3),
  spotify: touchAt(4),
  row: landAt(4),
  gathered: GATHER[1],
} as const;
/** The headline's hold after it is complete, against its full reading budget (107 > LEN: see above). */
export const HEAD_HOLD = LEN - HEAD_DONE;
export const HEAD_BUDGET = readFrames(WORDS.destinations);
if (HEAD_HOLD < Math.ceil(0.7 * HEAD_BUDGET)) throw new Error(`Destinations: the headline holds ${HEAD_HOLD} frames, under 70% of its ${HEAD_BUDGET}-frame budget`);
if (landAt(4) + 6 > LEN) throw new Error(`Destinations: the last mark lands at ${landAt(4)}, too late for LEN ${LEN}`);

/* ---------------------------------------------------------------- the apps */

/** His TikTok handle, from the coordinator's brief (2026-10-13); not in data.ts. */
export const TIKTOK_HANDLE = 'memusti';

type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number };
type App = {
  name: string;
  /** The mark: BrandGlyph where it has one, else simple-icons in the same tile style. */
  glyph?: GlyphName;
  icon?: SimpleIcon;
  tile?: string;
  ink?: string;
  /** Where the mark starts, relative to the dock (px; z away from the lens) and how it is turned. */
  from: Pose;
};

const APPS: readonly App[] = [
  { name: 'YouTube', glyph: 'youtube', from: { x: -520, y: 170, z: -1500, rx: 12, ry: -34, rz: -9 } },
  { name: 'Instagram', glyph: 'instagram', from: { x: 540, y: 120, z: -1600, rx: 10, ry: 32, rz: 8 } },
  { name: 'TikTok', glyph: 'tiktok', from: { x: -500, y: -40, z: -1500, rx: -8, ry: -28, rz: -7 } },
  { name: 'Snapchat', icon: siSnapchat, tile: '#FFFC00', ink: '#000000', from: { x: 520, y: -20, z: -1600, rx: -10, ry: 30, rz: 8 } },
  { name: 'Spotify', icon: siSpotify, tile: '#1ED760', ink: '#000000', from: { x: -540, y: 150, z: -1500, rx: 12, ry: -32, rz: -9 } },
];

/** A simple-icons mark in BrandGlyph's tile: the brand's colour, the mark at 64%, radius 0.29. */
const IconTile: React.FC<{ icon: SimpleIcon; tile: string; ink: string; size: number }> = ({ icon, tile, ink, size }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.29, background: tile, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
    <svg viewBox="0 0 24 24" width={size * 0.64} height={size * 0.64} role="img" aria-label={icon.title}>
      <path d={icon.path} fill={ink} />
    </svg>
  </div>
);

const Mark: React.FC<{ k: number; size: number; uid: string }> = ({ k, size, uid }) => {
  const a = APPS[k];
  return a.glyph ? <BrandGlyph name={a.glyph} size={size} uid={uid} /> : <IconTile icon={a.icon!} tile={a.tile!} ink={a.ink!} size={size} />;
};

/* ---------------------------------------------------------------- geometry (box px) */

/** The headline: three lines, BR Sonoma 700 at −0.045em (about 0.46 em a character: 26 × 0.46 × 72 ≈ 860 px, inside the 940 box). */
const HEAD = { size: 72, lh: 81, max: 26 } as const;
/** The face every app blooms into: a phone screen's width at about 0.8×, cropped to its top (its chrome is laid out in these px). */
const FACE = { w: 680, h: 540 } as const;
/** The mark's size at the dock and where it docks: just above the pill, so the card grows out of it upward. */
const DOCK = { x: BOX.width / 2, y: 755, size: 150, z: 40 } as const;
/** The mark's bottom edge at the dock: the card grows out of it, so its bottom sits here (the pill's top is just under). */
const DOCK_BOTTOM = DOCK.y + DOCK.size / 2;
/** The card on the stage: the face at 660/680, so its top clears the headline (bottom 243) by about 45 px. */
const CARD = { w: 660, h: Math.round((FACE.h * 660) / FACE.w), r: 40, left: (BOX.width - 660) / 2, top: DOCK_BOTTOM - Math.round((FACE.h * 660) / FACE.w) } as const;
const CARD_CY = CARD.top + CARD.h / 2;
/** The pill: centred under the dock; it gathers up to y1 at the end. */
const PILL = { y0: 884, y1: 610, h: 96, mark: 64, url: 40, padX: 30, gap: 18, z: 20 } as const;
/** Five slots across the box (pitch 172 keeps the last mark left of the reels rail, canvas x 960), under the pill; it gathers up with it. */
const ROW = { y0: 1064, y1: 810, size: 140, pitch: 172 } as const;
const slotX = (k: number) => BOX.width / 2 + (k - 2) * ROW.pitch;
/** The cards' lens: short, so depth reads as depth. */
const LENS = 1500;

const pillY = (frame: number) => keys(frame, [[GATHER[0], PILL.y0], [GATHER[1], PILL.y1]]);
const rowY = (frame: number) => keys(frame, [[GATHER[0], ROW.y0], [GATHER[1], ROW.y1]]);

/** A damped kick (a decaying sine): smooth, so motion blur smears it like a real knock. */
const kick = (f: number, at: number, amp: number, period: number, decay: number) =>
  f < at ? 0 : amp * Math.exp(-(f - at) / decay) * Math.sin(((f - at) / period) * Math.PI * 2);

/* ---------------------------------------------------------------- the words */

/** Greedy line breaks at HEAD.max characters: "YouTube, Instagram," / "TikTok, Snapchat, Spotify:" / "it opens the app." */
const breakLines = (text: string, max: number): string[][] => {
  const lines: string[][] = [[]];
  for (const w of text.split(' ')) {
    const cur = lines[lines.length - 1];
    if (cur.length && [...cur, w].join(' ').length > max) lines.push([w]);
    else cur.push(w);
  }
  return lines;
};

/** Which app a headline word names (the word lifts as that mark is touched), else −1. */
const appOfWord = (w: string) => APPS.findIndex((a) => w.replace(/[^a-z]/gi, '').toLowerCase() === a.name.toLowerCase());

/** The headline: lines rise out of their masks and are complete by HEAD_DONE; the full stop pops; each app's name lifts on its touch. */
const Headline: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = breakLines(text, HEAD.max);
  const stop = spring({ frame: f - STOP_AT, fps, config: springs.dot, durationInFrames: 14 });
  const creep = interpolate(f, [0, LEN - 1], [1, 1.012], clamp);
  const lift = (k: number) => {
    if (k < 0) return 0;
    const at = touchAt(k);
    if (f < at || f > at + 10) return 0;
    return Math.sin((Math.PI * (f - at)) / 10);
  };
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, transformOrigin: '50% 0%', scale: String(creep.toFixed(4)) }}>
      {lines.map((words, i) => {
        const p = spring({ frame: f - HEAD_AT - i * HEAD_GAP, fps, config: { damping: 200, mass: 0.5, stiffness: 200 }, durationInFrames: HEAD_SPRING });
        const last = i === lines.length - 1;
        return (
          <div key={i} style={{ height: HEAD.lh, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                height: HEAD.lh,
                fontSize: HEAD.size,
                fontWeight: 700,
                letterSpacing: '-0.045em',
                lineHeight: `${HEAD.lh}px`,
                whiteSpace: 'pre',
                color: ms.ink,
                translate: `0 ${((1 - p) * HEAD.lh).toFixed(2)}px`,
              }}
            >
              {words.map((w, j) => {
                const isLast = last && j === words.length - 1;
                const shown = isLast && w.endsWith('.') ? w.slice(0, -1) : w;
                const l = lift(appOfWord(w));
                return (
                  <React.Fragment key={j}>
                    <span style={{ display: 'inline-block', translate: `0 ${(-8 * l).toFixed(2)}px`, scale: String((1 + 0.03 * l).toFixed(4)), transformOrigin: '50% 100%' }}>{shown}</span>
                    {/* a flex row drops whitespace-only text, so each space is its own item */}
                    {j < words.length - 1 ? <span style={{ whiteSpace: 'pre' }}> </span> : null}
                  </React.Fragment>
                );
              })}
              {last ? <Dot size={HEAD.size * 0.2} style={{ marginLeft: HEAD.size * 0.06, scale: String(Math.max(0, stop)), opacity: Math.min(1, stop * 2) }} /> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ---------------------------------------------------------------- app chrome (the apps' own type: the system font; BR Sonoma stays ours) */

const SYS = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, 'Helvetica Neue', Arial, sans-serif";

const Chevron: React.FC<{ color?: string; size?: number; style?: React.CSSProperties }> = ({ color = '#1d1d1f', size = 30, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ position: 'absolute', ...style }}>
    <path d="M15 4l-8 8 8 8" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const More: React.FC<{ color?: string; style?: React.CSSProperties }> = ({ color = '#1d1d1f', style }) => (
  <div style={{ position: 'absolute', display: 'flex', gap: 7, ...style }}>
    {[0, 1, 2].map((k) => (
      <div key={k} style={{ width: 7, height: 7, borderRadius: '50%', background: color }} />
    ))}
  </div>
);

const Avatar: React.FC<{ src: string; size: number; ring?: string; style?: React.CSSProperties }> = ({ src, size, ring, style }) => (
  <Img
    src={staticFile(src)}
    style={{ position: 'absolute', width: size, height: size, borderRadius: '50%', objectFit: 'cover', display: 'block', boxShadow: ring ? `0 0 0 ${Math.max(2, size * 0.045)}px ${ring}` : undefined, ...style }}
  />
);

/** A row of three post images (his own), the way a profile grid starts. */
const Grid: React.FC<{ images: readonly string[]; top: number; tileH: number }> = ({ images, top, tileH }) => {
  const gap = 3;
  const tw = (FACE.w - 2 * gap) / 3;
  return (
    <>
      {images.slice(0, 3).map((src, i) => (
        <Img key={src} src={staticFile(src)} style={{ position: 'absolute', left: i * (tw + gap), top, width: tw, height: tileH, objectFit: 'cover', display: 'block', background: '#eee' }} />
      ))}
    </>
  );
};

/** The profile tabs' grid icon (active) and two quieter ones; `tabs` draws them at thirds. */
const GridIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8}>
    <rect x="3" y="3" width="18" height="18" rx="1.5" />
    <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
  </svg>
);
const HeartIcon: React.FC<{ color: string; size?: number }> = ({ color, size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinejoin="round">
    <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 2.9 4.5 6.6 4.5c2.1 0 3.6 1.1 4.4 2.6.8-1.5 2.3-2.6 4.4-2.6 3.7 0 5.7 3.8 4.2 7.2C18.5 16.4 12 21 12 21z" />
  </svg>
);
const PersonIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8}>
    <path d="M12 3L4 9v12h16V9z" />
    <circle cx="12" cy="12" r="2.4" />
    <path d="M7.5 19c.8-2.4 2.4-3.6 4.5-3.6s3.7 1.2 4.5 3.6" />
  </svg>
);
const RepostIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 2l4 4-4 4" />
    <path d="M3 11V9a4 4 0 0 1 4-4h14" />
    <path d="M7 22l-4-4 4-4" />
    <path d="M21 13v2a4 4 0 0 1-4 4H3" />
  </svg>
);

const Tabs: React.FC<{ top: number; icons: React.ReactNode[]; ink: string; line: string }> = ({ top, icons, ink, line }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top, height: 46, borderBottom: `1.5px solid ${line}` }}>
    {icons.map((icon, k) => {
      const cx = (FACE.w / 6) * (2 * k + 1);
      return (
        <div key={k} style={{ position: 'absolute', left: cx - 18, top: 5, width: 36, height: 36, opacity: k === 0 ? 1 : 0.4 }}>
          {icon}
        </div>
      );
    })}
    <div style={{ position: 'absolute', left: FACE.w / 6 - 60, bottom: -1.5, width: 120, height: 3, background: ink }} />
  </div>
);

/** YouTube's app, light: the player on our video, its title, the channel row with Subscribe. */
const YT = { ink: '#0f0f0f', grey: '#606060', red: '#ff0033' } as const;
const YouTubeCard: React.FC<{ video: typeof VIDEO }> = ({ video }) => (
  <div style={{ position: 'absolute', inset: 0, background: '#fff', fontFamily: SYS, color: YT.ink }}>
    <div style={{ position: 'absolute', left: 0, top: 0, width: FACE.w, height: 382, overflow: 'hidden', background: '#000' }}>
      <Img src={staticFile(video.thumb)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      {/* the player's progress, a little way in */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, background: 'rgba(255,255,255,0.35)' }} />
      <div style={{ position: 'absolute', left: 0, bottom: 0, width: '14%', height: 4, background: YT.red }} />
      <div style={{ position: 'absolute', left: 'calc(14% - 7px)', bottom: -5, width: 14, height: 14, borderRadius: '50%', background: YT.red }} />
    </div>
    <div style={{ position: 'absolute', left: 24, right: 24, top: 396, fontSize: 30, fontWeight: 600, lineHeight: '36px', letterSpacing: '-0.01em', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
      {video.title}
    </div>
    <div style={{ position: 'absolute', left: 24, right: 24, top: 476, height: 52, display: 'flex', alignItems: 'center', gap: 14 }}>
      <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#fff', border: '1px solid #e5e5e5', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
        <LogoMark size={30} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 24, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{video.channel}</div>
        <div style={{ fontSize: 20, color: YT.grey, marginTop: 2 }}>{video.channelSubscribersText}</div>
      </div>
      <div style={{ height: 40, padding: '0 22px', borderRadius: 20, background: YT.ink, color: '#fff', fontSize: 22, fontWeight: 600, display: 'flex', alignItems: 'center', flexShrink: 0 }}>{UI.youtube.subscribe}</div>
    </div>
  </div>
);

/** Instagram's profile, as a visitor sees his: the handle, his avatar, 35K followers, his name, Follow / Message, the tabs, his posts. */
const IG = { ink: '#262626', grey: '#737373', line: '#dbdbdb', fill: '#efefef', blue: '#0095f6' } as const;
const InstagramCard: React.FC<{ creator: typeof CREATOR }> = ({ creator }) => (
  <div style={{ position: 'absolute', inset: 0, background: '#fff', fontFamily: SYS, color: IG.ink }}>
    <Chevron style={{ left: 20, top: 18 }} />
    <div style={{ position: 'absolute', left: 62, top: 14, height: 40, lineHeight: '40px', fontSize: 32, fontWeight: 700, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>{creator.handle}</div>
    <More style={{ right: 24, top: 30 }} />
    <Avatar src={creator.avatar} size={112} ring={IG.line} style={{ left: 24, top: 82 }} />
    <div style={{ position: 'absolute', left: 168, top: 100, width: 488, textAlign: 'center' }}>
      <div style={{ fontSize: 32, fontWeight: 700, lineHeight: '36px' }}>{creator.followersText}</div>
      <div style={{ fontSize: 22, lineHeight: '28px', marginTop: 2 }}>{UI.instagram.followers}</div>
    </div>
    <div style={{ position: 'absolute', left: 24, top: 208, fontSize: 24, fontWeight: 600, whiteSpace: 'nowrap' }}>{creator.name}</div>
    <div style={{ position: 'absolute', left: 24, top: 250, display: 'flex', gap: 10 }}>
      <div style={{ width: 296, height: 40, borderRadius: 10, background: IG.blue, color: '#fff', fontSize: 22, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Follow</div>
      <div style={{ width: 262, height: 40, borderRadius: 10, background: IG.fill, fontSize: 22, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Message</div>
      <div style={{ width: 54, height: 40, borderRadius: 10, background: IG.fill, display: 'grid', placeItems: 'center' }}>
        <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={IG.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 9l7 7 7-7" />
        </svg>
      </div>
    </div>
    <Tabs top={304} ink={IG.ink} line={IG.line} icons={[<GridIcon key="g" color={IG.ink} />, <HeartIcon key="h" color={IG.ink} />, <PersonIcon key="p" color={IG.ink} />]} />
    <Grid images={creator.grid.slice(0, 3)} top={352} tileH={226} />
  </div>
);

/** TikTok's profile, light: his avatar, @memusti, Follow, the tabs, his content. */
const TT = { ink: '#161823', grey: '#75797f', line: '#e5e5e5', red: '#fe2c55' } as const;
const TikTokCard: React.FC<{ creator: typeof CREATOR; handle: string }> = ({ creator, handle }) => (
  <div style={{ position: 'absolute', inset: 0, background: '#fff', fontFamily: SYS, color: TT.ink }}>
    <Chevron style={{ left: 20, top: 18 }} />
    <More style={{ right: 24, top: 30 }} />
    <Avatar src={creator.avatar} size={120} style={{ left: FACE.w / 2 - 60, top: 70 }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 200, textAlign: 'center', fontSize: 34, fontWeight: 700, letterSpacing: '-0.01em' }}>@{handle}</div>
    <div style={{ position: 'absolute', left: FACE.w / 2 - 148, top: 258, display: 'flex', gap: 10 }}>
      <div style={{ width: 240, height: 46, borderRadius: 6, background: TT.red, color: '#fff', fontSize: 24, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Follow</div>
      <div style={{ width: 46, height: 46, borderRadius: 6, border: `1.5px solid ${TT.line}`, boxSizing: 'border-box', display: 'grid', placeItems: 'center' }}>
        <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={TT.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 9l7 7 7-7" />
        </svg>
      </div>
    </div>
    <Tabs top={328} ink={TT.ink} line={TT.line} icons={[<GridIcon key="g" color={TT.ink} />, <RepostIcon key="r" color={TT.ink} />, <HeartIcon key="h" color={TT.ink} />]} />
    <Grid images={creator.grid.slice(6, 9)} top={376} tileH={300} />
  </div>
);

/** Snapchat's profile: the ghost on its yellow, his avatar, his name, Add Friend. */
const SC = { yellow: '#FFFC00', ink: '#000000', line: '#ededed' } as const;
const SnapchatCard: React.FC<{ creator: typeof CREATOR }> = ({ creator }) => (
  <div style={{ position: 'absolute', inset: 0, background: '#fff', fontFamily: SYS, color: SC.ink }}>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 196, background: SC.yellow }}>
      <svg width={56} height={56} viewBox="0 0 24 24" style={{ position: 'absolute', left: 26, top: 22 }} role="img" aria-label={siSnapchat.title}>
        <path d={siSnapchat.path} fill={SC.ink} />
      </svg>
      <More color={SC.ink} style={{ right: 24, top: 46 }} />
    </div>
    <Avatar src={creator.avatar} size={140} ring="#fff" style={{ left: FACE.w / 2 - 70, top: 126 }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 286, textAlign: 'center', fontSize: 34, fontWeight: 700, letterSpacing: '-0.01em' }}>{creator.name}</div>
    <div style={{ position: 'absolute', left: FACE.w / 2 - 150, top: 344, width: 300, height: 52, borderRadius: 26, background: SC.yellow, fontSize: 24, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
      <svg width={26} height={26} viewBox="0 0 24 24">
        <path d={siSnapchat.path} fill={SC.ink} />
      </svg>
      Add Friend
    </div>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 432, height: 1.5, background: SC.line }} />
  </div>
);

/** Spotify's album page with no album: the art square (the brand's green, its mark), the controls, the green play. */
const SP = { bg: '#121212', top: '#1d4a32', ink: '#ffffff', grey: '#b3b3b3', green: '#1ED760' } as const;
const SpotifyCard: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${SP.top} 0%, ${SP.bg} 64%)`, fontFamily: SYS, color: SP.ink }}>
    <Chevron color={SP.ink} style={{ left: 20, top: 18 }} />
    <div style={{ position: 'absolute', left: FACE.w / 2 - 140, top: 68, width: 280, height: 280, borderRadius: 8, background: SP.green, boxShadow: '0 30px 60px rgba(0,0,0,0.5)', display: 'grid', placeItems: 'center' }}>
      <svg width={150} height={150} viewBox="0 0 24 24" role="img" aria-label={siSpotify.title}>
        <path d={siSpotify.path} fill="#000" />
      </svg>
    </div>
    <div style={{ position: 'absolute', left: 24, top: 404, display: 'flex', alignItems: 'center', gap: 26 }}>
      <HeartIcon color={SP.grey} size={34} />
      <svg width={34} height={34} viewBox="0 0 24 24" fill="none" stroke={SP.grey} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9.5" />
        <path d="M12 7.5v8M8.5 12.5l3.5 3.5 3.5-3.5" />
      </svg>
      <More color={SP.grey} style={{ position: 'relative' }} />
    </div>
    <div style={{ position: 'absolute', right: 24, top: 386, display: 'flex', alignItems: 'center', gap: 26 }}>
      <svg width={34} height={34} viewBox="0 0 24 24" fill="none" stroke={SP.grey} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 3l4 4-4 4" />
        <path d="M3 7h5c3 0 4 2 6 5s3 5 6 5h0" />
        <path d="M16 13l4 4-4 4" />
        <path d="M3 17h5c1.5 0 2.5-.6 3.4-1.6" />
      </svg>
      <div style={{ width: 70, height: 70, borderRadius: '50%', background: SP.green, display: 'grid', placeItems: 'center' }}>
        <svg width={30} height={30} viewBox="0 0 24 24">
          <path d="M7 4.5v15l13-7.5z" fill="#000" />
        </svg>
      </div>
    </div>
  </div>
);

const CardFace: React.FC<{ k: number; creator: typeof CREATOR; video: typeof VIDEO; handle: string }> = ({ k, creator, video, handle }) => {
  switch (k) {
    case 0:
      return <YouTubeCard video={video} />;
    case 1:
      return <InstagramCard creator={creator} />;
    case 2:
      return <TikTokCard creator={creator} handle={handle} />;
    case 3:
      return <SnapchatCard creator={creator} />;
    default:
      return <SpotifyCard />;
  }
};

/* ---------------------------------------------------------------- the moving layers */

/** A ring that pulses out from a point (the talk kit's Ring): render absolutely around it. */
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

/** The Smart Link pill: the mark, then the short link. It kicks on every touch and gathers up at the end. */
const Pill: React.FC<{ url: string }> = ({ url }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  // already on the glass on frame 0 (the cut from the story lands on it); a breath of settle so the first frames are alive
  const arrive = spring({ frame: f + 6, fps, config: springs.settle, durationInFrames: 10 });
  const kicks = APPS.reduce((a, _, k) => a + kick(f, touchAt(k), 12, 4.5, 3.5), 0);
  const pulse = APPS.reduce((a, _, k) => {
    const s = f < touchAt(k) ? 0 : spring({ frame: f - touchAt(k), fps, config: springs.pop, durationInFrames: 12 });
    return a + 0.14 * Math.sin(Math.PI * Math.min(1, s));
  }, 0);
  const y = pillY(f);
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: y - PILL.h / 2,
        height: PILL.h,
        display: 'flex',
        justifyContent: 'center',
        transform: `translate3d(0px, ${(-kicks).toFixed(2)}px, ${PILL.z}px)`,
        opacity: Math.min(1, arrive * 2),
        scale: String((0.92 + 0.08 * arrive).toFixed(4)),
      }}
    >
      <div
        style={{
          position: 'relative',
          display: 'inline-flex',
          alignItems: 'center',
          gap: PILL.gap,
          height: PILL.h,
          padding: `0 ${PILL.padX}px`,
          boxSizing: 'border-box',
          borderRadius: 999,
          background: ms.white,
          border: `1.5px solid ${ms.line}`,
          boxShadow: '0 24px 56px rgba(37,110,255,0.16), 0 4px 12px rgba(29,29,31,0.08)',
          fontSize: PILL.url,
          fontWeight: 600,
          letterSpacing: '-0.02em',
          color: ms.ink,
          whiteSpace: 'nowrap',
        }}
      >
        <LogoMark size={PILL.mark} style={{ scale: String((1 + pulse).toFixed(4)) }} />
        {url}
        {/* the touch's ring leaves the pill's top edge */}
        {APPS.map((_, k) => {
          const p = interpolate(f, [touchAt(k), touchAt(k) + 14], [0, 1], clamp);
          return p > 0 && p < 1 ? (
            <div key={k} style={{ position: 'absolute', left: '50%', top: 0, width: 0, height: 0 }}>
              <Ring p={p} radius={64} />
            </div>
          ) : null;
        })}
      </div>
    </div>
  );
};

/** Mark k out of the depth to the dock: it rushes in, overshoots a touch on the touch, then the card covers it. */
const FlyingMark: React.FC<{ k: number }> = ({ k }) => {
  const f = useCurrentFrame();
  const F0 = FLY[k];
  const T = touchAt(k);
  if (f < F0 || f > T + 6) return null;
  const a = APPS[k];
  const p = interpolate(f, [F0, F0 + FLY_LEN], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const q = 1 - p;
  const swell = f < T ? 0 : Math.sin(Math.PI * Math.min(1, (f - T) / 8));
  const s = 1 + 0.1 * swell;
  const hide = interpolate(f, [T + 2, T + 5], [1, 0], clamp);
  const blur = 6 * q * q;
  return (
    <div
      style={{
        position: 'absolute',
        left: DOCK.x - DOCK.size / 2,
        top: DOCK.y - DOCK.size / 2,
        width: DOCK.size,
        height: DOCK.size,
        transform: `translate3d(${(a.from.x * q).toFixed(1)}px, ${(a.from.y * q).toFixed(1)}px, ${(a.from.z * q + DOCK.z).toFixed(1)}px) rotateX(${(a.from.rx * q).toFixed(2)}deg) rotateY(${(a.from.ry * q).toFixed(2)}deg) rotateZ(${(a.from.rz * q).toFixed(2)}deg) scale(${s.toFixed(4)})`,
      }}
    >
      <div style={{ width: '100%', height: '100%', opacity: Math.min(1, p * 3) * hide, filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined }}>
        <Mark k={k} size={DOCK.size} uid={`dest-fly-${k}`} />
      </div>
    </div>
  );
};

/** App k's card: it hinges up out of the docked mark toward the lens, holds, then shrinks into its row slot. */
const Card: React.FC<{ k: number; creator: typeof CREATOR; video: typeof VIDEO; handle: string }> = ({ k, creator, video, handle }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const T = touchAt(k);
  const C = colAt(k);
  if (f < T + 1 || f > C + COL_LEN) return null;
  const b = spring({ frame: f - (T + 1), fps, config: springs.pop, durationInFrames: 12 });
  // fast off the dock (the next mark is landing there), soft into the slot
  const e = interpolate(f, [C, C + COL_LEN], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const light = APPS[k].name !== 'Spotify';
  let origin: string;
  let transform: string;
  let opacity: number;
  if (e <= 0) {
    // blooming out of the mark: scale about the dock point, hinging up
    const bb = Math.min(1, b);
    origin = `${DOCK.x - CARD.left}px ${DOCK.y - CARD.top}px`;
    transform = `translate3d(0px, 0px, ${(50 * bb).toFixed(1)}px) rotateX(${(16 * (1 - bb)).toFixed(2)}deg) scale(${(0.22 + 0.78 * b).toFixed(4)})`;
    opacity = Math.min(1, b * 2.5);
  } else {
    // shrinking into the row slot (the row may be gathering up): scale about its centre, travelling there
    const dx = slotX(k) - (CARD.left + CARD.w / 2);
    const dy = rowY(f) - CARD_CY;
    const s = 1 - (1 - ROW.size / CARD.w) * e;
    origin = '50% 50%';
    transform = `translate3d(${(dx * e).toFixed(1)}px, ${(dy * e).toFixed(1)}px, ${(50 * (1 - e)).toFixed(1)}px) scale(${s.toFixed(4)})`;
    opacity = 1 - interpolate(e, [0.62, 1], [0, 1], clamp);
  }
  return (
    <div style={{ position: 'absolute', left: CARD.left, top: CARD.top, width: CARD.w, height: CARD.h, transformOrigin: origin, transform }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: CARD.r,
          overflow: 'hidden',
          background: light ? ms.white : SP.bg,
          border: light ? '1px solid rgba(29,29,31,0.08)' : '1px solid rgba(255,255,255,0.06)',
          boxShadow: '0 44px 90px rgba(29,29,31,0.24), 0 10px 24px rgba(29,29,31,0.10)',
          opacity,
        }}
      >
        {/* the face is laid out at a phone screen's 680 px and shown at the card's width */}
        <div style={{ position: 'absolute', left: 0, top: 0, width: FACE.w, height: FACE.h, transformOrigin: '0 0', transform: `scale(${(CARD.w / FACE.w).toFixed(5)})` }}>
          <CardFace k={k} creator={creator} video={video} handle={handle} />
        </div>
      </div>
    </div>
  );
};

/** Mark k in its row slot: it pops in as its card arrives, with a ring, and gathers up with the row. */
const RowMark: React.FC<{ k: number }> = ({ k }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = landAt(k);
  if (f < L - 2) return null;
  const pop = spring({ frame: f - (L - 2), fps, config: springs.pop, durationInFrames: 14 });
  const ring = interpolate(f, [L, L + 14], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', left: slotX(k) - ROW.size / 2, top: rowY(f) - ROW.size / 2, width: ROW.size, height: ROW.size, scale: String(Math.max(0, pop).toFixed(4)), opacity: Math.min(1, pop * 2) }}>
      <Mark k={k} size={ROW.size} uid={`dest-row-${k}`} />
      <Ring p={ring} radius={ROW.size * 0.62} />
    </div>
  );
};

/** The 3D stage under a slow camera: a touch of tilt that eases out, a creep in, a push on the gather. */
const World: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  const ry = keys(f, [[0, 3.5], [LEN - 1, -2.5]]);
  const rx = keys(f, [[0, 1.8], [LEN - 1, 0.6]]);
  const s = keys(f, [[0, 0.985], [GATHER[1], 1.015]]);
  return (
    <div style={{ position: 'absolute', inset: 0, perspective: LENS, perspectiveOrigin: `${DOCK.x}px ${CARD_CY}px` }}>
      <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: `${DOCK.x}px ${CARD_CY}px`, transform: `rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) scale(${s.toFixed(4)})` }}>
        {children}
      </div>
    </div>
  );
};

/** The accent's light behind each card as it blooms (the back layer, canvas px). */
const CardLight: React.FC = () => {
  const f = useCurrentFrame();
  const o = APPS.reduce((a, _, k) => a + keys(f, [[touchAt(k), 0], [touchAt(k) + 4, 1], [colAt(k) + 4, 0]]), 0);
  if (o <= 0) return null;
  return <Bloom x={BOX.left + DOCK.x} y={BOX.top + CARD_CY} r={520} o={Math.min(1, o) * 0.55} />;
};

/* ---------------------------------------------------------------- the scene */

export const Destinations: React.FC<{ headline?: string; url?: string; creator?: typeof CREATOR; video?: typeof VIDEO; tiktokHandle?: string }> = ({
  headline = WORDS.destinations,
  url = UI.shortLink,
  creator = CREATOR,
  video = VIDEO,
  tiktokHandle = TIKTOK_HANDLE,
}) => {
  const frame = useCurrentFrame();
  // Motion blur while the marks fly and the cards shrink into the row; off for the gather, so the row and the pill land crisp.
  const moving = frame < GATHER[0];
  const sfx = (
    <>
      {/* the full stop lands */}
      <Sfx src={asmr.tick(1)} at={STOP_AT + 1} volume={0.22} />
      {/* five swishes: each mark out of the depth */}
      {APPS.map((_, k) => (
        <Sfx key={`swish-${k}`} src={k % 2 ? asmr.swishSoft : asmr.swish} at={FLY[k]} volume={0.22 + 0.02 * k} />
      ))}
      {/* five pops, rising: each touch */}
      {APPS.map((_, k) => (
        <Sfx key={`pop-${k}`} src={asmr.pop(k)} at={touchAt(k)} volume={0.32} />
      ))}
      {/* a quiet tick as each mark lands in the row */}
      {APPS.map((_, k) => (
        <Sfx key={`tick-${k}`} src={asmr.tick(k % 4)} at={landAt(k)} volume={0.16} />
      ))}
      {/* the gather */}
      <Sfx src={asmr.swishSoft} at={GATHER[0]} volume={0.16} />
    </>
  );
  return (
    <Stage drift={false} blur={moving ? 3 : 0} back={<CardLight />} sfx={sfx}>
      <World>
        {APPS.map((_, k) => (
          <RowMark key={`row-${k}`} k={k} />
        ))}
        <Pill url={url} />
        {APPS.map((_, k) => (
          <FlyingMark key={`fly-${k}`} k={k} />
        ))}
        {APPS.map((_, k) => (
          <Card key={`card-${k}`} k={k} creator={creator} video={video} handle={tiktokHandle} />
        ))}
      </World>
      <Headline text={headline} />
    </Stage>
  );
};
