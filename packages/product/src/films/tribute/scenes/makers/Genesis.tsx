import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { logoGradient, ms } from '../../../../theme';
import { CX, Page, dotGlow, springs } from '../../look';

const clampX = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/**
 * The thesis image: a blank page floating in the dark, a cursor waiting on it, and on the downbeat the
 * cursor becomes the idea (the blue dot), born out of nothing.
 *
 * Frames are this component's own (0 = the line's downbeat). `on(f)` says whether the cursor is lit at
 * frame f (the scene's beat clock decides). CONDENSE frames before `born` the cursor comes back and
 * condenses into the dot, which is round on `born`.
 *
 * The page is look.tsx's `Page` with paper's corners (radius) and a soft key light instead of flat white.
 */
export type GenesisProps = {
  /** Page size and centre, canvas px (the page's size when it is at rest, z = 0). */
  w: number;
  h: number;
  y: number;
  radius?: number;
  /** Frame the idea lands: the cursor has condensed into the round dot (on the beat). */
  born: number;
  /** Cursor lit at frame f (before `born`). */
  on: (f: number) => boolean;
  /** Frames this shot runs (the float runs across it). */
  len: number;
  /** Cursor height and the dot's diameter, page px. */
  cursorH: number;
  dotD: number;
  /** The page's depth over the shot, translateZ px [start, end]: it floats toward the lens. */
  z?: [number, number];
};

export const PERSPECTIVE = 2200;
/** The page's on-screen scale at depth z (for layout checks: its top edge must stay clear of the line). */
export const depthScale = (z: number) => PERSPECTIVE / (PERSPECTIVE - z);

/** How far the page lifts toward the lens as the idea is born (translateZ px at the peak of its breath). */
export const BREATH = 22;
/** Frames before the beat that the cursor comes back and starts to condense into the dot. */
export const CONDENSE = 3;

export const Genesis: React.FC<GenesisProps> = ({ w, h, y, radius = 30, born, on, len, cursorH, dotD, z = [-140, 30] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const since = frame - born;

  // The page floats up out of the dark as the line lands, then drifts toward the lens for the whole shot.
  const rise = spring({ frame, fps, config: springs.settle, durationInFrames: 20 });
  // From a frame before the beat, so the cut frame already shows the sheet coming up.
  const fade = interpolate(frame, [-1, 3], [0, 1], { ...clampX, easing: Easing.out(Easing.quad) });
  const t = interpolate(frame, [0, len], [0, 1], clampX);
  const sway = Easing.inOut(Easing.sin);
  const rx = interpolate(t, [0, 1], [4, -2], { easing: sway }) + (1 - rise) * 8;
  const ry = interpolate(t, [0, 1], [-6, 4], { easing: sway });
  const rz = interpolate(t, [0, 1], [-0.8, 0.5], { easing: sway });
  const ty = (1 - rise) * 36;
  // The idea's breath: the sheet lifts a touch toward us as it is born, and settles.
  const breath = since < 0 ? 0 : interpolate(since, [0, 5, 30], [0, 1, 0], { ...clampX, easing: Easing.inOut(Easing.sin) });
  const tz = interpolate(t, [0, 1], z, { easing: Easing.inOut(Easing.quad) }) + breath * BREATH;

  // Light: a soft key from the upper left; as the sheet turns, the light slides across it.
  const lightX = interpolate(ry, [-6, 4], [18, 42]);
  const paper = `radial-gradient(ellipse 140% 110% at ${lightX}% 8%, #ffffff 0%, #ffffff 38%, #f1f2f5 100%)`;

  // The birth. The cursor comes back CONDENSE frames before the beat and condenses down onto its
  // baseline into a round dot (critically damped, so it never deforms), landing on `born`; then the
  // round dot pops (the house full stop's spring, as a uniform scale) and settles.
  const fromC = frame - (born - CONDENSE);
  const q = fromC < 0 ? 0 : spring({ frame: fromC, fps, config: { damping: 200, mass: 0.4, stiffness: 300 }, durationInFrames: 6 });
  const pop = fromC < 0 ? 1 : Math.max(1, spring({ frame: fromC, fps, config: springs.dot, durationInFrames: 16 }));
  const lit = fromC >= 0 || on(frame);
  const blue = interpolate(q, [0, 0.6], [0, 1], clampX);
  const cw = Math.max(4, Math.round(cursorH * 0.08));
  const bw0 = cw + (dotD - cw) * q;
  const bh0 = cursorH + (dotD - cursorH) * q;
  // The bar's foot stays on its baseline as it condenses; the dot ends centred on the page, and pops about its centre.
  const baseline = h / 2 + dotD / 2;
  const cy0 = baseline - bh0 / 2;
  const bw = bw0 * pop;
  const bh = bh0 * pop;

  // The bloom: a small breath of the idea's light on the page as it lands, which leaves a faint glow.
  const bloom = since < 0 ? 0 : interpolate(since, [0, 2, 32], [0, 1, 0.22], { ...clampX, easing: Easing.out(Easing.quad) });
  const bloomR = since < 0 ? 0 : interpolate(since, [0, 26], [dotD * 1.2, dotD * 3.6], { ...clampX, easing: Easing.out(Easing.cubic) });

  return (
    <AbsoluteFill style={{ opacity: fade }}>
      {/* A faint pool of light behind the sheet, so it reads as lit paper in a dark room. */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse ${w * 1.5 * depthScale(tz)}px ${h * 0.72 * depthScale(tz)}px at ${CX}px ${y + 30}px, rgba(255,255,255,0.045) 0%, rgba(255,255,255,0) 100%)`,
        }}
      />
      <AbsoluteFill style={{ perspective: PERSPECTIVE, perspectiveOrigin: `${CX}px ${y}px` }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: `${CX}px ${y}px`,
            transform: `translateY(${ty}px) translateZ(${tz}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`,
          }}
        >
          <Page w={w} h={h} x={CX} y={y} radius={radius} style={{ background: paper }}>
            {bloom > 0 ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: `radial-gradient(circle ${bloomR}px at ${w / 2}px ${h / 2}px, rgba(86,204,242,${0.3 * bloom}) 0%, rgba(61,155,249,${0.12 * bloom}) 45%, rgba(37,110,255,0) 100%)`,
                }}
              />
            ) : null}
            {lit ? (
              <div
                style={{
                  position: 'absolute',
                  left: w / 2 - bw / 2,
                  top: cy0 - bh / 2,
                  width: bw,
                  height: bh,
                  borderRadius: Math.min(bw, bh) / 2,
                  background: ms.ink,
                }}
              >
                {blue > 0 ? (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: 'inherit',
                      background: logoGradient,
                      opacity: blue,
                      boxShadow: dotGlow(dotD * pop * (0.5 + 0.5 * blue)),
                    }}
                  />
                ) : null}
              </div>
            ) : null}
          </Page>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
