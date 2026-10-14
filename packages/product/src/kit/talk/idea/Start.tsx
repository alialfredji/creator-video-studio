import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FRAMING_MOVE, GraphicProps, framing } from '../../../films/talk/lib';
import { take } from '../../../films/talk/no-idea/take';
import { Sfx } from '../../../lib/Sfx';
import { asmr, whoosh } from '../../../lib/asmr';
import { ms } from '../../../theme';
import { PANEL, Panel, clamp } from '../Panel';
import { LightSweep, shake } from '../mk/common';
import { OutlierCard } from './common';
import { OUTLIERS } from './data';

/**
 * "No idea what to post", beat 10 (start, layout zoom): "Now you have a starting point."
 *
 * The camera pushes in on his face (the film's 16-frame move) and the type sits in the band above
 * his head, in the hook's voice (BR Sonoma 900, lowercase, −0.06em, line-height 0.86, the loud word
 * in #FFE800, a tight shadow, nothing over his face). The outlier he picked comes back as a map pin
 * and plants itself: the starting point.
 *
 *   push-in     nothing but the move while "Now you have" is said.
 *   "starting"  "a starting" rises letter by letter beside an empty spot where a target pulses on the
 *               ground line: something is about to land there.
 *   "point"     the picked outlier (OutlierCard, OUTLIERS[0] = PICKED, lit, as in pick/ask/questions)
 *               drops from above as a pin and plants its tip on the target exactly as "point" slams
 *               in yellow beside it: a ring, a squash, a little sway, the lockup shakes once.
 *   → the cut   a slow push; the lockup lifts away on the last frames as the camera pulls back.
 *
 * ILLUSTRATIVE (Truth): the pin, the target and the drop are staged; the card is the same anonymous
 * outlier card as in the earlier beats (platform mark, views, its 27× multiple, no third-party words).
 */

const W = PANEL.width; // 940
const YELLOW = '#FFE800';
const LH = 0.86;
const TRACK = '-0.06em';
const SHADOW = '0 2px 6px rgba(0,0,0,0.45), 0 10px 32px rgba(0,0,0,0.35)';

/** The push covers the band with his take by about frame 10 (as in "Stay consistent"'s Built). */
const ENTER = Math.round(FRAMING_MOVE * 0.62);

/** His hair during this beat on the zoom, in canvas px (face top − 45% of the face height); the band's foot stays CLEAR above it. */
const CLEAR = 40;
const ZOOM = framing(take, 'zoom', { width: 1080, height: 1920 });
const headTop = (fromMs: number, toMs: number) => {
  const tops = take.faces.filter((f) => f.face && f.ms >= fromMs && f.ms <= toMs).map((f) => ZOOM.y + (f.face!.y - 0.45 * f.face!.h) * ZOOM.scale);
  return tops.length ? Math.min(...tops) : PANEL.top + 330;
};

/** BR Sonoma Black advance widths (em, hmtx of BRSonoma-Black.otf) with the −0.06 em tracking, for the lockup's width. */
const ADV: Record<string, number> = { a: 0.606, s: 0.528, t: 0.44, r: 0.445, i: 0.282, n: 0.638, g: 0.65, p: 0.652, o: 0.62, ' ': 0.21 };
const widthEm = (s: string) => [...s].reduce((n, c) => n + (ADV[c] ?? 0.6) - 0.06, 0);

const LINE1 = 'a starting';
const LINE2 = 'point';
const RATIO = 0.85;
const MAX_SIZE = 160;

/** The pin: the outlier card with a tail, its tip on the ground line. */
const CW = 144;
const CH = (CW * 16) / 9; // 256
const TAIL_W = 40;
const TAIL_H = 24;
const GAP = 40;

const blurOf = (px: number) => (px > 0.05 ? `blur(${px.toFixed(2)}px)` : undefined);

export const Start: React.FC<GraphicProps> = ({ at, frames, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const F = frames;

  /* ---------------------------------------------------------------- timing, from his words */
  const a = Math.max(at('a starting'), ENTER + 4);
  const starting = Math.max(at('starting'), a + 2);
  const point = Math.max(at('point'), starting + 10);
  const land = Math.min(point + 1, F - 12);
  const FALL = 9;
  const drop0 = land - FALL;
  const X = F - 5;

  /* ---------------------------------------------------------------- layout (panel px) */
  const foot = headTop(((start - 8) / fps) * 1000, ((start + F + 8) / fps) * 1000) - CLEAR - PANEL.top;
  const size = Math.min(MAX_SIZE, Math.floor((foot - 10) / (LH * (1 + RATIO))), Math.floor((W - 80 - CW - GAP) / Math.max(widthEm(LINE1) * RATIO, widthEm(LINE2))));
  const size1 = Math.round(size * RATIO);
  const top2 = foot - LH * size;
  const top1 = top2 - LH * size1;
  const baseline = top2 + 0.7975 * size;
  const typeW = Math.max(widthEm(LINE1) * size1, widthEm(LINE2) * size);
  const left = (W - (CW + GAP + typeW)) / 2;
  const tip = { x: left + CW / 2, y: baseline };
  const typeX = left + CW + GAP;

  /* ---------------------------------------------------------------- the camera on the lockup */
  const push = interpolate(frame, [ENTER, X], [0.985, 1.025], clamp);
  const exit = interpolate(frame, [X, F], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const hit = shake(frame, land, 7, 9, 'start-plant');

  /* ---------------------------------------------------------------- the pin */
  const fallP = interpolate(frame, [drop0, land], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const pinY = (p: number) => (1 - p) * -(tip.y + 120);
  const u = frame - land;
  const squash = u >= 0 ? 0.1 * Math.exp(-u / 3) * Math.cos((Math.PI * u) / 3.5) : 0;
  const sway = u >= 0 ? 4.5 * Math.exp(-u / 7) * Math.sin((Math.PI * u) / 6.5) : -7 * (1 - fallP);
  const pinOn = frame >= drop0;

  /* ---------------------------------------------------------------- the target and its rings */
  const target = spring({ frame: frame - starting - 3, fps, config: { damping: 14, mass: 0.5, stiffness: 200 }, durationInFrames: 12 });
  const waitPulse = frame < land ? ((frame - starting - 3) % 14) / 14 : -1;
  const ring = interpolate(u, [0, 16], [0, 1], clamp);

  const sfx = (
    <>
      {/* the push in on his face: a pass-by whoosh peaking mid-move */}
      <Sfx src={whoosh.air.src} at={Math.round(FRAMING_MOVE / 2) - Math.round(whoosh.air.peak * fps)} volume={0.22} />
      {/* "a starting" rises; the target wakes */}
      <Sfx src={asmr.swishSoft} at={a - 1} volume={0.14} />
      <Sfx src={asmr.tick(0)} at={starting + 3} volume={0.14} />
      {/* the pin falls and plants on "point" */}
      <Sfx src={asmr.swish} at={drop0} volume={0.14} />
      <Sfx src={asmr.thump} at={land} volume={0.36} />
      <Sfx src={asmr.pop(2)} at={land} volume={0.3} />
      <Sfx src={asmr.tick(3)} at={land + 7} volume={0.12} />
      {/* the pull back into the split */}
      <Sfx src={whoosh.air.src} at={F + 8 - Math.round(whoosh.air.peak * fps)} volume={0.2} />
    </>
  );

  const typeLine: React.CSSProperties = { position: 'absolute', left: typeX, whiteSpace: 'pre', fontWeight: 900, letterSpacing: TRACK, lineHeight: LH, display: 'flex' };

  return (
    <Panel drift={false} sfx={sfx}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: W,
          height: foot + 40,
          transformOrigin: `50% ${foot}px`,
          scale: String(push * (1 + 0.06 * exit)),
          translate: `${hit.x.toFixed(2)}px ${(hit.y - 24 * exit).toFixed(2)}px`,
          opacity: 1 - exit,
        }}
      >
        {/* the ground spot: a soft shadow, the target dot, its waiting pulse, the rings on the plant */}
        <div style={{ position: 'absolute', left: tip.x, top: tip.y, width: 0, height: 0 }}>
          <div
            style={{
              position: 'absolute',
              left: -46,
              top: -9,
              width: 92,
              height: 18,
              borderRadius: '50%',
              background: 'radial-gradient(closest-side, rgba(0,0,0,0.42), rgba(0,0,0,0))',
              opacity: target * (frame < land ? 0.4 + 0.6 * fallP : 1),
              scale: String(frame < land ? 0.55 + 0.45 * fallP : 1 + 0.25 * squash),
            }}
          />
          {waitPulse >= 0 && target > 0.2 ? (
            <>
              <div style={{ position: 'absolute', left: -64, top: -21, width: 128, height: 42, borderRadius: '50%', border: `4px solid ${ms.white}`, boxShadow: '0 2px 8px rgba(0,0,0,0.25)', opacity: (1 - waitPulse) * 0.85 * target, scale: String(0.35 + 0.85 * waitPulse) }} />
              <div style={{ position: 'absolute', left: -64, top: -21, width: 128, height: 42, borderRadius: '50%', border: `3px solid ${ms.logo.a}`, opacity: (1 - waitPulse) * 0.5 * target, scale: String(0.2 + 0.7 * waitPulse) }} />
            </>
          ) : null}
          <div
            style={{
              position: 'absolute',
              left: -14,
              top: -14,
              width: 28,
              height: 28,
              border: `3px solid ${ms.white}`,
              boxSizing: 'border-box',
              borderRadius: '50%',
              background: `radial-gradient(circle at 30% 28%, ${ms.logo.a}, ${ms.logo.b} 55%, ${ms.logo.c})`,
              boxShadow: '0 2px 8px rgba(0,0,0,0.45)',
              scale: String(target),
            }}
          />
          {ring > 0 && ring < 1 ? (
            <>
              <div style={{ position: 'absolute', left: -90, top: -30, width: 180, height: 60, borderRadius: '50%', border: `${(6 - 4 * ring).toFixed(2)}px solid ${ms.logo.b}`, opacity: Math.pow(1 - ring, 1.4), scale: String(0.3 + 1.2 * Easing.out(Easing.cubic)(ring)) }} />
              <div style={{ position: 'absolute', left: -90, top: -30, width: 180, height: 60, borderRadius: '50%', border: `2px solid ${ms.white}`, opacity: 0.6 * Math.pow(1 - ring, 2), scale: String(0.2 + 1.6 * Easing.out(Easing.cubic)(ring)) }} />
            </>
          ) : null}
        </div>

        {/* the pin: ghosts behind it while it falls, then the card itself */}
        {pinOn
          ? [3, 2, 1, 0].map((g) => {
              const gp = interpolate(frame - g * 0.6, [drop0, land], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
              if (g > 0 && (frame >= land || gp <= 0)) return null;
              return (
                <div
                  key={g}
                  style={{
                    position: 'absolute',
                    left: tip.x - CW / 2,
                    top: tip.y - TAIL_H - CH,
                    width: CW,
                    height: CH + TAIL_H,
                    transformOrigin: '50% 100%',
                    translate: `0 ${pinY(gp).toFixed(2)}px`,
                    rotate: `${sway.toFixed(3)}deg`,
                    scale: `${(1 + 0.6 * squash).toFixed(4)} ${(1 - squash).toFixed(4)}`,
                    opacity: g === 0 ? 1 : 0.22 / g,
                    filter: g === 0 ? undefined : blurOf(2 + g),
                  }}
                >
                  <OutlierCard o={OUTLIERS[0]} width={CW} lit={1} seed={0} />
                  {g === 0 && u >= 2 && u <= 18 ? (
                    <div style={{ position: 'absolute', left: 0, top: 0, width: CW, height: CH, borderRadius: (26 * CW) / 300, overflow: 'hidden' }}>
                      <LightSweep p={interpolate(u, [2, 18], [0, 1], clamp)} color="255,255,255" opacity={0.4} width={0.6} />
                    </div>
                  ) : null}
                  <svg width={TAIL_W} height={TAIL_H + 2} viewBox={`0 0 ${TAIL_W} ${TAIL_H + 2}`} style={{ position: 'absolute', left: (CW - TAIL_W) / 2, top: CH - 2, overflow: 'visible' }}>
                    <defs>
                      <linearGradient id={`start-tail-${g}`} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor={ms.logo.a} />
                        <stop offset="0.52" stopColor={ms.logo.b} />
                        <stop offset="1" stopColor={ms.logo.c} />
                      </linearGradient>
                    </defs>
                    <path d={`M0 0 H${TAIL_W} L${TAIL_W / 2 + 2.5} ${TAIL_H} Q${TAIL_W / 2} ${TAIL_H + 2.5} ${TAIL_W / 2 - 2.5} ${TAIL_H} Z`} fill={`url(#start-tail-${g})`} />
                  </svg>
                </div>
              );
            })
          : null}

        {/* "a starting": letters rise with his voice */}
        <div style={{ ...typeLine, top: top1, height: LH * size1, fontSize: size1, color: ms.white }}>
          {[...LINE1].map((ch, i) => {
            const landAt = i === 0 ? a : starting + (i - 2) * 1.2;
            const p = spring({ frame: frame - landAt, fps, config: { damping: 200, mass: 0.5, stiffness: 180 }, durationInFrames: 12 });
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  textShadow: SHADOW,
                  translate: `0 ${((1 - p) * 0.35).toFixed(4)}em`,
                  opacity: interpolate(p, [0, 0.4], [0, 1], clamp),
                  filter: blurOf((1 - p) * 6),
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>

        {/* "point": slams in yellow as the pin plants */}
        {(() => {
          const p = spring({ frame: frame - (land - 2), fps, config: { damping: 200, mass: 0.5 }, durationInFrames: 7 });
          if (p <= 0.001) return null;
          return (
            <div
              style={{
                ...typeLine,
                top: top2,
                height: LH * size,
                fontSize: size,
                color: YELLOW,
                textShadow: `${SHADOW}, 0 0 ${(18 + 30 * (1 - ring)).toFixed(1)}px rgba(255,232,0,${(0.3 + 0.3 * (1 - ring)).toFixed(3)})`,
                transformOrigin: `0px ${0.8 * size}px`,
                scale: String(1.55 - 0.55 * p),
                opacity: interpolate(p, [0, 0.35], [0, 1], clamp),
                filter: blurOf((1 - p) * 10),
              }}
            >
              {LINE2}
            </div>
          );
        })()}
      </div>
    </Panel>
  );
};
