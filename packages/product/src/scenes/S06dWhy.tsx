import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Scene } from '../lib/Scene';
import { Sfx } from '../lib/Sfx';
import { asmr } from '../lib/asmr';
import { readFrames } from '../lib/read';
import { BrandGlyph } from '../lib/BrandGlyph';
import { full } from '../lib/format';
import { passProgress, ScanBeam } from '../lib/Scan';
import { SAFE_CY, useTall } from '../lib/canvas';
import { creator, linkedinPsychology, linkedinTopPost, wall } from '../data/memory';
import { font, logoGradient, ms } from '../theme';

/*
 * SCENE 6d — It understands why people respond: the psychographics, as one
 * fly-through (Mustafa, 2026-09-25: "much more like 3D, like the camera is
 * moving and it's cinematic… the AI type of futuristic, simple… how we break
 * everything down", then "think like a world-class motion designer… why it's
 * boring… make it much easier").
 *
 * The first 3D pass captioned the idea (a post, two labels, two cards of
 * sentences) and moved like a tilted slide. This one shows it: the post big,
 * Mysocial's scan beam over it, the word that travels lights in the hook, and
 * the camera dives into the post to that word, huge, and holds on it with a
 * slow push-in. It ends there (Mustafa: "keep it at… the finalist… we don't
 * show anything other than that after it"); the audience's rejected pattern
 * and hidden desire were cut. "finalist" is Mysocial's read, verbatim
 * (read_post_brief travelWord).
 *
 * CSS 3D: a perspective box, a camera rig, flat planes; opacity and blur only
 * on the planes (on a group they would flatten the shot).
 */

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const glide = Easing.bezier(0.65, 0, 0.35, 1);

export const WHY_LINE = 'It understands why people respond.';
const { travelWord: WORD } = linkedinPsychology;

// Timing: the line, the post and its scan, the dive to the word, the hold.
const LINE_OUT = Math.round(readFrames(WHY_LINE) * 0.5);
const POST_IN = LINE_OUT - 8;
const SCAN = [POST_IN + 10, 18] as const; // start, duration
const MARK_AT = SCAN[0] + SCAN[1] - 2;
export const DIVE_AT = MARK_AT + 4;
const WORD_AT = MARK_AT + 20;
/** The word holds for a steady look while the camera keeps pushing in. */
export const WHY_LEN = WORD_AT + 42;

/** Depth of each layer: the post, then the three reads, one per step into the space. */
const STEP = 900;
const Z = { post: 0, word: -STEP };

/** The camera's focus depth, frame by frame: the post, then the word. */
const lookZ = (f: number) => interpolate(f, [DIVE_AT, WORD_AT], [Z.post, Z.word], { ...clamp, easing: glide });

/** How a layer reads from where the camera is: clear in focus, soft ahead, gone once passed. */
const presence = (z: number, focus: number) => {
  const rel = z - focus; // > 0: between the focus and the camera (being flown through)
  const opacity = rel > 0 ? interpolate(rel, [0, 420], [1, 0], clamp) : interpolate(rel, [-STEP, 0], [0.22, 1], clamp);
  const blur = rel > 0 ? interpolate(rel, [0, 420], [0, 18], clamp) : interpolate(rel, [-STEP, 0], [9, 0], clamp);
  return { opacity, blur };
};

const Pane: React.FC<{ w: number; h: number; z: number; focus: number; shown: number; children: React.ReactNode }> = ({ w, h, z, focus, shown, children }) => {
  const p = presence(z, focus);
  const opacity = p.opacity * shown;
  const blur = p.blur;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: w,
        height: h,
        transform: `translate(-50%, -50%) translate3d(0px, 0px, ${z}px)`,
        borderRadius: 44,
        background: 'rgba(255,255,255,0.9)',
        border: `1.5px solid ${ms.logo.c}40`,
        boxShadow: `0 40px 100px rgba(29,29,31,0.08), 0 0 90px rgba(86,204,242,0.22)`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        textAlign: 'center',
        padding: '0 70px',
        opacity,
        filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
        visibility: opacity < 0.01 ? 'hidden' : 'visible',
      }}
    >
      {children}
    </div>
  );
};

const Kicker: React.FC<{ children: React.ReactNode; size: number }> = ({ children, size }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: size, fontWeight: 700, letterSpacing: '0.16em', color: ms.logo.c }}>
    <div style={{ width: size * 0.42, height: size * 0.42, borderRadius: '50%', background: ms.logo.b, boxShadow: `0 0 14px ${ms.logo.a}` }} />
    {children}
  </div>
);

export const S06dWhy: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const tall = useTall();
  const cy = tall ? SAFE_CY : 540;

  const line = spring({ frame, fps, config: { damping: 200, mass: 0.6 }, durationInFrames: 8 });
  const lineOut = interpolate(frame, [LINE_OUT - 6, LINE_OUT + 2], [1, 0], clamp);
  const postIn = spring({ frame: frame - POST_IN, fps, config: { damping: 200, mass: 0.8 }, durationInFrames: 14 });
  const scan = passProgress(frame, SCAN[0], SCAN[1]);
  const mark = spring({ frame: frame - MARK_AT, fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 10 });

  // The camera: a slow push on the post, the dive, a gentle sway through the layers, then a slow push on the payoff.
  const focus = lookZ(frame);
  const camZ = frame < DIVE_AT ? interpolate(frame, [POST_IN, DIVE_AT], [-260, 0], clamp) : interpolate(frame, [WORD_AT, WHY_LEN], [0, 110], clamp);
  const ry = interpolate(frame, [POST_IN, WHY_LEN], [-10, 6], clamp);
  const rx = interpolate(frame, [POST_IN, WHY_LEN], [5, 2], clamp);
  /** The layers exist only once the camera dives. */
  const shown = interpolate(frame, [DIVE_AT - 4, DIVE_AT + 6], [0, 1], clamp);

  // Sizes per format.
  const pane = tall ? { w: 920, h: 820 } : { w: 1360, h: 720 };
  const postK = tall ? 1.02 : 0.88;
  const type = tall ? { kicker: 34, word: 210 } : { kicker: 34, word: 220 };
  const postPresence = presence(Z.post, focus);

  // The post, LinkedIn's own chrome.
  const LI_W = 780;
  const IMG_H = Math.round(LI_W / wall['li-finalist'].aspect);
  const POST_H = 270 + IMG_H + 76;
  const [before, after] = linkedinTopPost.hook.split(WORD);

  return (
    <Scene
      blur={0}
      tone={ms.ice}
      vignette={false}
      sfx={
        <>
          <Sfx src={asmr.swishSoft} at={0} volume={0.4} />
          <Sfx src={asmr.tap(1)} at={POST_IN + 2} volume={0.45} />
          <Sfx src={asmr.beam} at={SCAN[0]} volume={0.55} />
          <Sfx src={asmr.tick(0)} at={MARK_AT} volume={0.55} />
          <Sfx src={asmr.swishLong} at={DIVE_AT} volume={0.45} />
          <Sfx src={asmr.pop(5)} at={WORD_AT - 2} volume={0.5} />
          <Sfx src={asmr.chimeLow} at={WORD_AT} volume={0.35} />
        </>
      }
    >
      <AbsoluteFill style={{ perspective: '1600px', perspectiveOrigin: `${width / 2}px ${cy}px`, fontFamily: font.sans, color: ms.ink }}>
        <div
          style={{
            position: 'absolute',
            left: width / 2,
            top: cy,
            transformStyle: 'preserve-3d',
            transform: `translateZ(${camZ}px) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(0px, 0px, ${-focus}px)`,
          }}
        >
          {/* a faint dotted floor running the length of the space */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 4200,
              height: 5200,
              transform: `translate(-50%, -50%) translate3d(0px, ${tall ? 620 : 470}px, ${-1.5 * STEP}px) rotateX(90deg)`,
              backgroundImage: `radial-gradient(circle, ${ms.logo.c}80 1.8px, transparent 2.4px)`,
              backgroundSize: '64px 64px',
              maskImage: 'radial-gradient(ellipse 45% 50% at 50% 50%, black 35%, transparent 80%)',
              WebkitMaskImage: 'radial-gradient(ellipse 45% 50% at 50% 50%, black 35%, transparent 80%)',
              opacity: 0.7,
            }}
          />

          {/* the beam the layers hang on */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: STEP + 400,
              height: 5,
              transformOrigin: '0 50%',
              transform: `translate3d(0px, ${pane.h / 2 + 50}px, 200px) rotateY(90deg)`,
              background: `linear-gradient(90deg, ${ms.logo.a}00, ${ms.logo.a}aa 12%, ${ms.logo.c} 100%)`,
              boxShadow: `0 0 20px ${ms.logo.a}`,
              opacity: interpolate(frame, [DIVE_AT - 6, DIVE_AT + 6], [0, 0.85], clamp),
            }}
          />

          {/* the post */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: LI_W,
              height: POST_H,
              transform: `translate(-50%, -50%) translate3d(0px, ${(1 - postIn) * 60}px, ${Z.post}px) scale(${postK})`,
              borderRadius: 30,
              overflow: 'hidden',
              background: ms.white,
              boxShadow: '0 50px 110px rgba(29,29,31,0.16), 0 12px 30px rgba(29,29,31,0.08)',
              opacity: postIn * postPresence.opacity,
              filter: postPresence.blur > 0.3 ? `blur(${postPresence.blur}px)` : undefined,
              visibility: postIn * postPresence.opacity < 0.01 ? 'hidden' : 'visible',
            }}
          >
            <div style={{ height: 150, display: 'flex', alignItems: 'center', gap: 22, padding: '0 34px' }}>
              <Img src={staticFile(creator.avatar)} style={{ width: 92, height: 92, borderRadius: '50%', objectFit: 'cover' }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.02em' }}>{creator.name}</div>
                <div style={{ fontSize: 28, fontWeight: 500, color: ms.grey, marginTop: 2 }}>{creator.headline}</div>
              </div>
              <BrandGlyph name="linkedin" size={64} uid="why-li" />
            </div>
            <div style={{ height: 120, padding: '0 34px', fontSize: 31, fontWeight: 500, lineHeight: 1.3 }}>
              {before}
              <span style={{ position: 'relative', whiteSpace: 'nowrap', color: mark > 0.5 ? ms.logo.c : ms.ink, fontWeight: mark > 0.5 ? 700 : 500 }}>
                <span style={{ position: 'absolute', left: -6, right: -6, top: 2, bottom: -2, borderRadius: 8, background: `${ms.logo.a}40`, transformOrigin: '0 50%', scale: `${mark} 1` }} />
                <span style={{ position: 'relative' }}>{WORD}</span>
              </span>
              {after}
            </div>
            <Img src={staticFile(wall['li-finalist'].media!)} style={{ width: '100%', height: IMG_H, objectFit: 'cover', display: 'block' }} />
            <div style={{ height: 76, display: 'flex', alignItems: 'center', gap: 28, padding: '0 34px', fontSize: 28, fontWeight: 500, color: ms.ink2 }}>
              <span>{full(linkedinTopPost.likes)} likes</span>
              <span>{full(linkedinTopPost.comments)} comments</span>
            </div>
            <ScanBeam progress={scan} height={POST_H} beamHeight={POST_H * 0.3} />
          </div>

          {/* 1 · the word that travels */}
          <Pane w={pane.w} h={pane.h} z={Z.word} focus={focus} shown={shown}>
            <Kicker size={type.kicker}>THE WORD THAT TRAVELS</Kicker>
            <div
              style={{
                fontSize: type.word,
                fontWeight: 800,
                letterSpacing: '-0.05em',
                lineHeight: 1,
                marginTop: 26,
                backgroundImage: logoGradient,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
              }}
            >
              {WORD}
            </div>
          </Pane>

        </div>
      </AbsoluteFill>

      {/* the line, alone, before the post takes the frame */}
      {lineOut > 0 && (
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', translate: tall ? `0px ${SAFE_CY - 960}px` : undefined }}>
          <div
            style={{
              fontFamily: font.sans,
              fontSize: tall ? 104 : 116,
              fontWeight: 700,
              letterSpacing: '-0.045em',
              lineHeight: 1.02,
              textAlign: 'center',
              whiteSpace: 'pre',
              color: ms.ink,
              opacity: line * lineOut,
              scale: String(0.96 + 0.04 * line + (1 - lineOut) * 0.06),
            }}
          >
            {tall ? 'It understands why\npeople respond.' : WHY_LINE}
          </div>
        </AbsoluteFill>
      )}
    </Scene>
  );
};
