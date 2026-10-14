import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, interpolateColors, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { readFrames } from '../lib/read';
import { Aura } from '../lib/Aura';
import { BrandGlyph, type GlyphName } from '../lib/BrandGlyph';
import { full } from '../lib/format';
import { audience, channels, instagramDemographics, instagramFollowersSeries, topPostLikes } from '../data/memory';
import { font, ms } from '../theme';
import { SAFE_CY, useTall } from '../lib/canvas';

/*
 * SCENE 8 — Your AI, powered up. Everything Mysocial analyzes — six platforms,
 * images, videos, webinars, posts, likes, growth, who the audience is and
 * where they live — is fed to ChatGPT and Claude, two big cards at a time
 * (one each side), each pair swallowed faster than the last. Each one charges
 * the aura; the dark spreads out from them; a flash: "Now your AI knows you."
 * Phone-first: never more than two cards on screen, every word 32px or more.
 *
 * Honesty: his four connected channels carry their real follower counts.
 * YouTube, Substack and webinars are sources Mysocial analyzes, not his
 * accounts — they appear without numbers and without "your".
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const CENTRE_WIDE = { x: 960, y: 470 };
/** On a vertical reel the AIs sit in the middle of the safe area; cards come from above and below. */
const CENTRE_TALL = { x: 540, y: SAFE_CY };
const useCentre = () => (useTall() ? CENTRE_TALL : CENTRE_WIDE);
/** Tall: how far above/below the AIs a card waits, and how much every card is scaled. */
const TALL_Y = 385;
const TALL_K = 1.12;
const pct = (v: number) => `${Math.round(v)}%`;
const follows = (vendor: string) => `${full(channels.find((c) => c.vendor === vendor)!.followers)} followers`;

/* ---------------- card bodies ---------------- */

const Title: React.FC<{ title: string; sub: string }> = ({ title, sub }) => (
  <div style={{ minWidth: 0 }}>
    <div style={{ fontSize: 54, fontWeight: 700, letterSpacing: '-0.03em', color: ms.ink, whiteSpace: 'nowrap' }}>{title}</div>
    <div style={{ fontSize: 36, fontWeight: 500, color: ms.ink2, marginTop: 4, whiteSpace: 'nowrap' }}>{sub}</div>
  </div>
);

const Row: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 30, height: '100%', padding: '0 40px' }}>{children}</div>
);

const Chip: React.FC<{ glyph: GlyphName; title: string; sub: string }> = ({ glyph, title, sub }) => (
  <Row>
    <BrandGlyph name={glyph} size={100} uid={`feed-${glyph}`} />
    <Title title={title} sub={sub} />
  </Row>
);

const Thumb: React.FC<{ src: string; w: number; h: number; style?: React.CSSProperties }> = ({ src, w, h, style }) => (
  <div style={{ width: w, height: h, borderRadius: 14, overflow: 'hidden', flexShrink: 0, boxShadow: '0 6px 14px rgba(0,0,0,0.18)', ...style }}>
    <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
  </div>
);

const Play: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ width: size, height: size, borderRadius: '50%', background: 'rgba(255,255,255,0.92)', display: 'grid', placeItems: 'center', boxShadow: '0 6px 18px rgba(0,0,0,0.25)' }}>
    <svg width={size * 0.42} height={size * 0.42} viewBox="0 0 24 24">
      <path d="M7 4.5v15l12-7.5z" fill={ms.ink} />
    </svg>
  </div>
);

/** A media card: the picture fills it, a caption sits on a shade at the bottom. */
const MediaCard: React.FC<{ title: string; sub: string; children: React.ReactNode }> = ({ title, sub, children }) => (
  <div style={{ position: 'relative', width: '100%', height: '100%' }}>
    {children}
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,0.78) 100%)' }} />
    <div style={{ position: 'absolute', left: 34, right: 30, bottom: 28, color: '#fff' }}>
      <div style={{ fontSize: 54, fontWeight: 700, letterSpacing: '-0.03em' }}>{title}</div>
      <div style={{ fontSize: 34, fontWeight: 500, opacity: 0.9, marginTop: 2 }}>{sub}</div>
    </div>
  </div>
);

const Sparkline: React.FC<{ values: readonly number[]; w: number; h: number }> = ({ values, w, h }) => {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / (max - min)) * h}`).join(' ');
  return (
    <svg width={w} height={h} style={{ overflow: 'visible', flexShrink: 0 }}>
      <polyline points={`0,${h} ${pts} ${w},${h}`} fill={`${ms.logo.c}14`} stroke="none" />
      <polyline points={pts} fill="none" stroke={ms.logo.c} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={w} cy={0} r={10} fill={ms.logo.c} />
    </svg>
  );
};

const Donut: React.FC<{ parts: Array<{ v: number; color: string }>; size: number }> = ({ parts, size }) => {
  const r = size / 2 - 16;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <svg width={size} height={size} style={{ rotate: '-90deg', flexShrink: 0 }}>
      {parts.map((p, i) => {
        const len = (p.v / 100) * c;
        const el = (
          <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color} strokeWidth={32} strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} />
        );
        offset += len;
        return el;
      })}
    </svg>
  );
};

/** Flags drawn, not typed: the render machine has no emoji font. */
const Flag: React.FC<{ code: string }> = ({ code }) => (
  <svg width={72} height={48} viewBox="0 0 36 24" style={{ borderRadius: 6, flexShrink: 0, boxShadow: '0 0 0 1px rgba(0,0,0,0.08)' }}>
    {code === 'US' && (
      <>
        {Array.from({ length: 13 }, (_, i) => (
          <rect key={i} x={0} y={(i * 24) / 13} width={36} height={24 / 13 + 0.05} fill={i % 2 ? '#fff' : '#B22234'} />
        ))}
        <rect x={0} y={0} width={15} height={(7 * 24) / 13} fill="#3C3B6E" />
      </>
    )}
    {code === 'IN' && (
      <>
        <rect width={36} height={8} fill="#FF9933" />
        <rect y={8} width={36} height={8} fill="#fff" />
        <rect y={16} width={36} height={8} fill="#138808" />
        <circle cx={18} cy={12} r={3} fill="none" stroke="#000080" strokeWidth={0.9} />
      </>
    )}
    {code === 'SE' && (
      <>
        <rect width={36} height={24} fill="#006AA7" />
        <rect x={10} width={5} height={24} fill="#FECC00" />
        <rect y={9.5} width={36} height={5} fill="#FECC00" />
      </>
    )}
  </svg>
);

/* ---------------- the cards, in pairs ---------------- */

/** `tw`/`th`: a landscape size for a tall media card on the vertical reel, where cards wait above and below the AIs. */
type Card = { w: number; h: number; tw?: number; th?: number; feed: string; media?: boolean; body: React.ReactNode };

const d = instagramDemographics;
const growth = instagramFollowersSeries[instagramFollowersSeries.length - 1] - instagramFollowersSeries[0];
const CHIP = { w: 600, h: 190 };
const TALL = { w: 440, h: 580, tw: 640, th: 360 };

const chip = (glyph: GlyphName, title: string, sub: string, feed: string): Card => ({ ...CHIP, feed, body: <Chip glyph={glyph} title={title} sub={sub} /> });

/** Left card, right card. The first pairs stay longest; then it speeds up. */
const PAIRS: Array<[Card, Card]> = [
  [chip('instagram', 'Instagram', follows('instagram'), 'your Instagram'), chip('tiktok', 'TikTok', follows('tiktok'), 'your TikTok')],
  [
    {
      w: 620,
      h: 380,
      feed: 'who they are',
      body: (
        <div style={{ padding: '34px 40px' }}>
          <div style={{ fontSize: 50, fontWeight: 700, letterSpacing: '-0.03em', color: ms.ink }}>Your audience</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 36, marginTop: 26 }}>
            <Donut
              size={200}
              parts={[
                { v: d.gender.women, color: ms.logo.c },
                { v: d.gender.men, color: ms.logo.a },
                { v: d.gender.other, color: '#d9dce3' },
              ]}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 38, fontWeight: 600 }}>
              {[
                ['Women', d.gender.women, ms.logo.c],
                ['Men', d.gender.men, ms.logo.a],
                ['Other', d.gender.other, '#b8bcc6'],
              ].map(([label, v, color]) => (
                <div key={label as string} style={{ display: 'flex', alignItems: 'center', gap: 14, color: ms.ink2 }}>
                  <div style={{ width: 22, height: 22, borderRadius: 5, background: color as string }} />
                  {label as string} <span style={{ color: ms.ink }}>{pct(v as number)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ),
    },
    {
      w: 620,
      h: 380,
      feed: 'where they live',
      body: (
        <div style={{ padding: '34px 40px' }}>
          <div style={{ fontSize: 50, fontWeight: 700, letterSpacing: '-0.03em', color: ms.ink }}>Where they live</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 26, marginTop: 30 }}>
            {d.countries.map((c) => (
              <div key={c.code} style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                <Flag code={c.code} />
                <div style={{ flex: 1, height: 18, borderRadius: 9, background: ms.fill, overflow: 'hidden' }}>
                  <div style={{ width: `${(c.pct / d.countries[0].pct) * 100}%`, height: '100%', borderRadius: 9, background: ms.logo.c }} />
                </div>
                <div style={{ width: 90, textAlign: 'right', fontSize: 40, fontWeight: 700, color: ms.ink }}>{pct(c.pct)}</div>
              </div>
            ))}
          </div>
        </div>
      ),
    },
  ],
  [
    {
      w: 620,
      h: 230,
      feed: 'your posts',
      body: (
        <Row>
          <div style={{ display: 'flex', width: 170 }}>
            {['ig-effort', 'ig-grocery', 'ig-pattern'].map((k, i) => (
              <Thumb key={k} src={`posts/${k}.jpg`} w={84} h={112} style={{ marginLeft: i ? -40 : 0, rotate: `${(i - 1) * 7}deg` }} />
            ))}
          </div>
          <Title title="Your posts" sub={`${full(audience.postsRead)} posts`} />
        </Row>
      ),
    },
    {
      ...TALL,
      feed: 'your videos',
      media: true,
      body: (
        <MediaCard title="Videos" sub="Every word transcribed">
          <Img src={staticFile('posts/tt-selfcontrol-cover.jpg')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ position: 'absolute', left: '50%', top: '40%', translate: '-50% -50%' }}>
            <Play size={110} />
          </div>
        </MediaCard>
      ),
    },
  ],
  [
    {
      ...TALL,
      feed: 'your images',
      media: true,
      body: (
        <MediaCard title="Images" sub="Text on them, too">
          <Img src={staticFile('posts/ig-butterflies.jpg')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </MediaCard>
      ),
    },
    {
      w: 600,
      h: 400,
      th: 360,
      feed: 'webinars',
      media: true,
      body: (
        <MediaCard title="Webinars" sub="Slides and speech">
          {/* A presentation frame: a slide with a title and a chart, and the play control */}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #1c2a5e, #0d1433)' }}>
            <div style={{ position: 'absolute', left: 40, top: 40, width: 240, height: 24, borderRadius: 12, background: 'rgba(255,255,255,0.85)' }} />
            <div style={{ position: 'absolute', left: 40, top: 82, width: 170, height: 16, borderRadius: 8, background: 'rgba(255,255,255,0.4)' }} />
            <div style={{ position: 'absolute', right: 44, top: 40, display: 'flex', alignItems: 'flex-end', gap: 12, height: 110 }}>
              {[44, 68, 56, 96].map((h, i) => (
                <div key={i} style={{ width: 24, height: h, borderRadius: 6, background: i === 3 ? ms.logo.a : 'rgba(255,255,255,0.35)' }} />
              ))}
            </div>
          </div>
          <div style={{ position: 'absolute', left: '50%', top: '42%', translate: '-50% -50%' }}>
            <Play size={96} />
          </div>
        </MediaCard>
      ),
    },
  ],
  [chip('threads', 'Threads', follows('threads'), 'your Threads'), chip('linkedin', 'LinkedIn', follows('linkedin'), 'your LinkedIn')],
  [chip('youtube', 'YouTube', 'Transcripts', 'YouTube'), chip('substack', 'Substack', 'Newsletters', 'Substack')],
  [
    {
      w: 620,
      h: 210,
      feed: 'your likes',
      body: (
        <Row>
          <svg width={96} height={96} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path fill="#ff3040" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 2.9 4.5 6.6 4.5c2.1 0 3.6 1.1 4.4 2.6.8-1.5 2.3-2.6 4.4-2.6 3.7 0 5.7 3.8 4.2 7.2C18.5 16.4 12 21 12 21z" />
          </svg>
          <Title title="Your likes" sub={`${full(topPostLikes)} on one post`} />
        </Row>
      ),
    },
    {
      w: 620,
      h: 210,
      feed: 'your growth',
      body: (
        <Row>
          <Sparkline values={instagramFollowersSeries} w={130} h={80} />
          <Title title="Your growth" sub={`+${full(growth)} in 28 days`} />
        </Row>
      ),
    },
  ],
];

/** Frames each pair stays before it is swallowed. */
const DWELL = [28, 46, 12, 9, 7, 6, 5];
const PULL = 5;
const FIRST = 4;
type Slot = { card: Card; side: -1 | 1; appear: number; pullAt: number; key: string };
const SLOTS: Slot[] = [];
{
  let t = FIRST;
  PAIRS.forEach(([l, r], k) => {
    const pullAt = t + DWELL[k];
    SLOTS.push({ card: l, side: -1, appear: t, pullAt, key: `${k}L` });
    SLOTS.push({ card: r, side: 1, appear: t + 2, pullAt: pullAt + 1, key: `${k}R` });
    // The next pair arrives once this one is mostly swallowed: never four cards at once.
    t = pullAt + PULL - 1;
  });
}
const ABSORB = SLOTS.map((s) => s.pullAt + PULL).sort((a, b) => a - b);
/** The flash: the power-up peak. The music cut lands its drop here. */
export const FLASH = ABSORB[ABSORB.length - 1] + 4;
export const POWER_LEN = FLASH + 10 + readFrames('Now your AI knows you.');
/** Where each side's card waits: either side of the pair of AIs. */
const SIDE_X = 575;

const FeedCard: React.FC<{ slot: Slot }> = ({ slot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tall = useTall();
  const CENTRE = useCentre();
  const { card, side, appear: at0, pullAt } = slot;
  const w = tall ? card.tw ?? card.w : card.w;
  const h = tall ? card.th ?? card.h : card.h;
  if (frame < at0) return null;
  const appear = spring({ frame: frame - at0, fps, config: { damping: 15, mass: 0.5, stiffness: 190 }, durationInFrames: 12 });
  const pull = interpolate(frame, [pullAt, pullAt + PULL], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  if (pull >= 1) return null;

  // Slide in from its side, wait, then a curved dive into the centre.
  const wobble = Math.sin((frame + (side > 0 ? 11 : 0)) / 9) * 5;
  const cx0 = tall ? CENTRE.x : CENTRE.x + side * SIDE_X + side * (1 - appear) * 160;
  const cy0 = tall ? CENTRE.y + side * TALL_Y + side * (1 - appear) * 140 : CENTRE.y;
  const midX = tall ? CENTRE.x + side * 140 : (cx0 + CENTRE.x) / 2;
  const midY = tall ? (cy0 + CENTRE.y) / 2 : CENTRE.y - 140;
  const bx = (1 - pull) ** 2 * cx0 + 2 * (1 - pull) * pull * midX + pull ** 2 * CENTRE.x;
  const by = (1 - pull) ** 2 * cy0 + 2 * (1 - pull) * pull * midY + pull ** 2 * CENTRE.y;

  return (
    <div
      style={{
        position: 'absolute',
        left: bx - w / 2,
        top: by - h / 2 + wobble * (1 - pull),
        width: w,
        height: h,
        overflow: 'hidden',
        opacity: Math.min(1, appear * 1.6) * (1 - pull * 0.6),
        scale: String(interpolate(appear, [0, 1], [0.8, 1]) * (1 - pull * 0.85) * (tall ? TALL_K : 1)),
        borderRadius: 36,
        background: card.media ? '#000' : ms.white,
        border: card.media ? 'none' : `1px solid ${ms.line}`,
        boxShadow: `0 30px 80px rgba(37,110,255,${0.12 + pull * 0.4}), 0 8px 22px rgba(29,29,31,0.1)`,
        fontFamily: font.sans,
        filter: pull > 0 ? `blur(${pull * 5}px)` : undefined,
      }}
    >
      {card.body}
    </div>
  );
};

export const S08PowerUp: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tall = useTall();
  const CENTRE = useCentre();
  const focusPct = tall ? (CENTRE.y / 1920) * 100 : 44;

  // Power: an equal share per card swallowed, eased in over 6 frames each.
  const fed = ABSORB.reduce((n, at) => n + interpolate(frame, [at, at + 6], [0, 1], clamp), 0);
  const power = interpolate(frame, [FLASH - 2, FLASH + 4], [fed / ABSORB.length, 1], clamp);
  // The charge spreads outward from the AI: a navy disc whose edge grows with
  // the power, so text near the centre turns white before text further out.
  const spread = interpolate(power, [0.08, 1], [0, 135], clamp);
  const darkAt = (radiusPct: number) => interpolate(spread, [radiusPct - 6, radiusPct + 8], [0, 1], clamp);
  const flash = interpolate(frame, [FLASH - 1, FLASH + 1, FLASH + 12], [0, 0.85, 0], clamp);
  const shake = frame >= FLASH && frame < FLASH + 10 ? (1 - (frame - FLASH) / 10) * 12 : 0;
  const sx = (random(`sx-${frame}`) - 0.5) * shake;
  const sy = (random(`sy-${frame}`) - 0.5) * shake;
  const done = spring({ frame: frame - FLASH - 3, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const text = interpolateColors(darkAt(20), [0, 1], [ms.ink, '#ffffff']);
  const rings = ABSORB.map((at) => interpolate(frame, [at, at + 16], [0, 1], clamp)).filter((r) => r > 0 && r < 1);

  return (
    <Scene
      blur={0}
      tone={ms.ice}
      vignette={false}
      sfx={
        <>
          {/* each pair arriving */}
          {SLOTS.filter((s) => s.side < 0).map((s, k) => (
            <Sfx key={`in${s.key}`} src={asmr.tap(k)} at={s.appear} volume={0.4} />
          ))}
          {/* each one swallowed: a pop, climbing in pitch as the charge builds */}
          {ABSORB.map((at, i) => (
            <Sfx key={`${at}-${i}`} src={asmr.pop(Math.min(5, Math.floor((i * 6) / ABSORB.length)))} at={at} volume={0.45 + i * 0.012} />
          ))}
          <Sfx src={asmr.rise} at={FLASH - 66} volume={0.7} />
          <Sfx src={asmr.thump} at={FLASH} volume={0.75} />
          <Sfx src={asmr.sparkle} at={FLASH + 2} volume={0.55} />
        </>
      }
    >
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% ${focusPct}%, #0b1a4d 0%, #050a1c ${spread * 0.75}%, rgba(5,10,28,0) ${spread}%)`,
          opacity: spread > 0 ? 1 : 0,
        }}
      />
      {/* A cyan rim riding the edge of the charge */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% ${focusPct}%, rgba(8,192,230,0) ${Math.max(0, spread - 9)}%, rgba(8,192,230,0.28) ${Math.max(0, spread - 2)}%, rgba(8,192,230,0) ${spread + 5}%)`,
          opacity: spread > 0 && spread < 130 ? 1 : 0,
        }}
      />

      <AbsoluteFill style={{ translate: `${sx}px ${sy}px` }}>
        <Aura cx={CENTRE.x} cy={CENTRE.y} rx={300} ry={190} power={power} frame={frame} />

        {rings.map((r, k) => (
          <div
            key={k}
            style={{
              position: 'absolute',
              left: CENTRE.x - (140 + r * 320),
              top: CENTRE.y - (140 + r * 320),
              width: 2 * (140 + r * 320),
              height: 2 * (140 + r * 320),
              borderRadius: '50%',
              border: `3px solid ${ms.logo.a}`,
              opacity: (1 - r) * 0.8,
            }}
          />
        ))}

        {/* ChatGPT and Claude, charging */}
        <div style={{ position: 'absolute', left: CENTRE.x, top: CENTRE.y, translate: '-50% -50%', display: 'flex', gap: tall ? 48 : 40, scale: String(1 + power * 0.1) }}>
          {(['openai', 'claude'] as const).map((g) => (
            <div key={g} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
              <BrandGlyph name={g} size={tall ? 180 : 150} uid={`power-${g}`} style={{ boxShadow: `0 0 ${20 + power * 90}px ${power * 20}px rgba(86,204,242,${0.15 + power * 0.55})` }} />
              <div style={{ fontFamily: font.sans, fontSize: tall ? 48 : 40, fontWeight: 700, letterSpacing: '-0.02em', color: text }}>{g === 'openai' ? 'ChatGPT' : 'Claude'}</div>
            </div>
          ))}
        </div>

        {SLOTS.map((slot) => (
          <FeedCard key={slot.key} slot={slot} />
        ))}

        {/* What it now is */}
        {frame >= FLASH && (
          <div style={{ position: 'absolute', top: tall ? CENTRE.y + 175 : 850, width: '100%', textAlign: 'center', fontFamily: font.sans }}>
            {/* On a phone it breaks onto two big lines rather than shrinking to fit one. */}
            <div style={{ fontSize: tall ? 116 : 104, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.02, whiteSpace: 'pre', color: '#fff', opacity: done, translate: `0px ${(1 - done) * 24}px` }}>
              {tall ? 'Now your AI\nknows you.' : 'Now your AI knows you.'}
            </div>
          </div>
        )}
      </AbsoluteFill>

      <AbsoluteFill style={{ background: '#ffffff', opacity: flash, pointerEvents: 'none' }} />
    </Scene>
  );
};
