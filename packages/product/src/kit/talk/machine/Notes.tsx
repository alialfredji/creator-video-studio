import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GraphicProps } from '../../../films/talk/lib';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { BrandGlyph } from '../../../lib/BrandGlyph';
import { LogoMark } from '../../../lib/Logo';
import { font, ms } from '../../../theme';
import { PANEL, Panel, Ring, clamp } from '../Panel';
import { LightSweep } from '../mk/common';
import { IdeaCard } from './common';
import { creator } from './data';

/**
 * notes: "like your shared notes app." (split, 60 frames, 2 s). One image: his idea as a shared note.
 *
 *   "like your"  his card (where `devices` left it) comes forward out of the depth, big enough to read again,
 *                tilted in light 3D on a soft bloom of the mark's light.
 *   "shared"     two round chips dock on the note's corner, the way a shared note shows who has it: his own
 *                photo (creator.avatar), then Claude's mark (BrandGlyph, exactly). Each lands with a ring.
 *   "notes"      the notes under his fan up out of the stack: his library, one note on top of the others.
 *   "app."       the stack squares up and locks with a click: the top note's edge lights, a ring leaves from
 *                behind the stack, a sweep of light crosses the note.
 *
 * Truth:
 * - The note is IdeaCard (common.tsx): his real next idea (data.ts IDEA). It is ILLUSTRATIVE as the output of
 *   this flow (it was not written from data.ts VIDEO).
 * - ILLUSTRATIVE: the sharing moment. Mysocial's idea cards carry no avatars; the chips stand for who the library
 *   is shared with. What is true: the same library is his on the phone and the desktop (the `devices` beat), and
 *   Claude reads and writes it through the Mysocial MCP (list_content_ideas, save_content_idea), which is how the
 *   idea got saved in this film. No other person, name or face is shown.
 * - ILLUSTRATIVE: the notes under his are blank, with the card's own header ("Idea" beside the mark) and no words
 *   of their own; his other ideas are not in data.ts. How they fan and stack is staging.
 */

const W = PANEL.width; // 940
const H = PANEL.height; // 670

/**
 * The top note: IdeaCard at this width, so its hook sets at 55 px and reads at 54–56 px on the canvas through the beat
 * (Mustafa on cut 1: readable on a phone, 56 for what carries the meaning). Its height: the hook (data.ts IDEA,
 * 86 characters) sets in three lines at any width (measured on a still, 2026-10-12), 329 per 800 + the border.
 */
const CW = 880;
const cardH = (w: number) => Math.round((329 * w) / 800) + 2;
const CH = cardH(CW);
const RADIUS = 30 * (CW / 800);
const CX = W / 2;
const CY = 448;
const LEFT = CX - CW / 2;
const TOP = CY - CH / 2;

/** The chips: his photo and Claude's mark, overlapping on the note's top-right corner, clear of its "Saved" chip. */
const CHIP = 120;
const CHIPS = [
  { x: LEFT + CW - 152, y: TOP - 36 },
  { x: LEFT + CW - 68, y: TOP - 36 },
];

/** The notes under his, nearest first: fanned up out of the stack on "notes", squared under it on "app.". */
/** Two of them, fanned far enough that each one's "Idea" header shows above the note in front of it. */
const BACKS = [
  { fan: { x: -16, y: -104, z: -40, rz: -3.5 }, square: { x: 0, y: -24, z: -28, rz: 0, s: 0.975 } },
  { fan: { x: 14, y: -194, z: -80, rz: 3 }, square: { x: 0, y: -44, z: -56, rz: 0, s: 0.95 } },
];

/** A note under his: IdeaCard's own chrome and header ("Idea" beside the mark), no words of its own. */
const NoteBack: React.FC<{ width: number }> = ({ width }) => {
  const u = width / 800;
  return (
    <div style={{ width, height: cardH(width), boxSizing: 'border-box', padding: `${40 * u}px ${48 * u}px`, borderRadius: 30 * u, background: ms.white, border: `1px solid ${ms.line}`, boxShadow: '0 24px 60px rgba(29,29,31,0.09), 0 5px 14px rgba(29,29,31,0.05)', fontFamily: font.sans }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 * u }}>
        <LogoMark size={44 * u} />
        <span style={{ fontSize: 30 * u, fontWeight: 600, color: ms.ink2, letterSpacing: '-0.01em' }}>Idea</span>
      </div>
    </div>
  );
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Everything stays in the panel: TalkFilm doesn't clip graphics, and his window is drawn under them. Soft top and foot. */
const MASK_Y = 'linear-gradient(to bottom, transparent 0px, #000 26px, #000 640px, transparent 670px)';

export const Notes: React.FC<GraphicProps> = ({ at, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tShared = at('shared');
  const tNotes = at('notes');
  const tApp = at('app');
  const sp = (from: number, config: { damping: number; mass: number; stiffness?: number }, d: number) => spring({ frame: frame - from, fps, config, durationInFrames: d });
  const settle = { damping: 200, mass: 0.5 };
  const pop = { damping: 13, mass: 0.55, stiffness: 190 };

  /* the top note comes forward (already on its way on frame 0: no empty frame after the cut) */
  const inP = sp(-5, { damping: 200, mass: 0.7 }, 18);

  /* camera: a slow orbit and push across the beat; a small knock on the lock */
  const life = interpolate(frame, [0, Math.max(1, frames)], [0, 1], clamp);
  const knock = Math.sin(Math.min(1, Math.max(0, (frame - tApp) / 10)) * Math.PI) * 0.014;
  // Gentle: the note is nearly the panel's width, so it turns only a few degrees (and stays inside the panel).
  const rx = lerp(8, 4, life) + 8 * (1 - inP);
  const ry = lerp(-4, -1, life) - 5 * (1 - inP);
  const scale = lerp(0.985, 1.02, life) + knock;

  /* the chips: his photo, then Claude's mark */
  const chipP = [sp(tShared, pop, 18), sp(tShared + 4, pop, 18)];

  /* the notes under his: fan up on "notes" (a riffle, nearest first), square up under it on "app." */
  const fanP = BACKS.map((_, k) => sp(tNotes + k * 3, settle, 7));
  const sqP = BACKS.map((_, k) => sp(tApp + k, settle, 8));

  /* light: a bloom that wakes on "shared" and flares on the lock; the top note's edge lights on the lock; a sweep */
  const bloom = 0.35 + 0.35 * interpolate(frame, [tShared, tShared + 10], [0, 1], clamp) + 0.45 * interpolate(frame, [tApp, tApp + 4, tApp + 22], [0, 1, 0.35], clamp);
  const lit = interpolate(frame, [tApp, tApp + 3, tApp + 20], [0, 1, 0.3], clamp);
  const sweep = interpolate(frame, [tApp + 1, tApp + 17], [0, 1], clamp);

  const sfx = (
    <>
      <Sfx src={asmr.swishSoft} at={0} volume={0.16} />
      <Sfx src={asmr.pop(2)} at={tShared + 3} volume={0.26} />
      <Sfx src={asmr.pop(4)} at={tShared + 7} volume={0.24} />
      <Sfx src={asmr.tap(0)} at={tNotes + 2} volume={0.2} />
      <Sfx src={asmr.tap(2)} at={tNotes + 5} volume={0.17} />
      <Sfx src={asmr.tap(3)} at={tApp + 1} volume={0.3} />
      <Sfx src={asmr.tick(1)} at={tApp + 3} volume={0.22} />
    </>
  );

  return (
    <Panel drift={false} sfx={sfx}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, overflow: 'hidden', WebkitMaskImage: MASK_Y, maskImage: MASK_Y }}>
        {/* the mark's light behind the stack, and the lock's ring leaving from behind it */}
        <div style={{ position: 'absolute', left: CX - 430, top: CY - 400, width: 860, height: 780, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(86,204,242,${0.2 * bloom}), rgba(61,155,249,${0.08 * bloom}) 52%, rgba(37,110,255,0))` }} />
        <div style={{ position: 'absolute', left: CX, top: CY - 40, width: 0, height: 0 }}>
          <Ring p={interpolate(frame, [tApp, tApp + 18], [0, 1], clamp)} radius={270} width={3} />
        </div>

        <div style={{ position: 'absolute', inset: 0, perspective: 1900, perspectiveOrigin: `${CX}px ${CY - 40}px` }}>
          <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: `${CX}px ${CY}px`, transform: `translateZ(${(1 - inP) * -420}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${scale})` }}>
            {/* the notes under his, deepest first */}
            {[1, 0].map((k) => {
              const b = BACKS[k];
              const f = fanP[k];
              const s = sqP[k];
              const x = lerp(lerp(0, b.fan.x, f), b.square.x, s);
              const y = lerp(lerp(0, b.fan.y, f), b.square.y, s);
              const z = lerp(lerp(b.square.z, b.fan.z, f), b.square.z, s);
              const rz = lerp(lerp(0, b.fan.rz, f), b.square.rz, s);
              const sc = lerp(lerp(b.square.s, 0.985, f), b.square.s, s);
              return (
                <div key={k} style={{ position: 'absolute', left: LEFT, top: TOP, width: CW, height: CH, transform: `translate3d(${x}px, ${y}px, ${z}px) rotateZ(${rz}deg) scale(${sc})`, opacity: interpolate(f, [0, 0.2], [0, 1], clamp) }}>
                  <NoteBack width={CW} />
                </div>
              );
            })}

            {/* his note on top */}
            <div style={{ position: 'absolute', left: LEFT, top: TOP, width: CW, height: CH, transform: 'translateZ(2px)', opacity: interpolate(inP, [0, 0.3], [0.35, 1], clamp) }}>
              <IdeaCard width={CW} saved={1} />
              <div style={{ position: 'absolute', inset: 0, borderRadius: RADIUS, padding: 4, background: 'linear-gradient(135deg, #56CCF2, #3D9BF9, #256EFF)', opacity: lit, WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude' }} />
              {/* light sweep removed: Mustafa on cut 3, "the amount of times you do the sweep … scanning all the time"; kept only where something is scanned or arrives */}
            </div>

            {/* the chips' shadows on the note, then the chips: his photo and Claude's mark, overlapping */}
            {CHIPS.map((c, i) => {
              const p = chipP[i];
              if (p <= 0.001) return null;
              return <div key={`sh${i}`} style={{ position: 'absolute', left: c.x - CHIP / 2 + 10, top: c.y - CHIP / 2 + 18, width: CHIP, height: CHIP, borderRadius: '50%', background: 'rgba(29,29,31,0.16)', filter: 'blur(10px)', transform: 'translateZ(4px)', opacity: Math.min(1, p) }} />;
            })}
            {CHIPS.map((c, i) => {
              const p = chipP[i];
              if (p <= 0.001) return null;
              const ring = interpolate(frame, [tShared + 2 + i * 4, tShared + 18 + i * 4], [0, 1], clamp);
              return (
                <div key={`c${i}`} style={{ position: 'absolute', left: c.x - CHIP / 2, top: c.y - CHIP / 2, width: CHIP, height: CHIP, transform: `translateZ(${40 + 50 * (1 - Math.min(1, p))}px) scale(${0.4 + 0.6 * p})`, opacity: Math.min(1, p * 2.2) }}>
                  <div style={{ position: 'absolute', inset: 0 }}>
                    <Ring p={ring} radius={CHIP * 0.62} width={3} />
                  </div>
                  <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', padding: 6, background: ms.white, boxSizing: 'border-box', boxShadow: '0 14px 30px rgba(29,29,31,0.16), 0 3px 8px rgba(29,29,31,0.08)' }}>
                    {i === 0 ? (
                      <Img src={staticFile(creator.avatar)} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block' }} />
                    ) : (
                      <BrandGlyph name="claude" size={CHIP - 12} uid="nt-claude" style={{ borderRadius: '50%' }} />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Panel>
  );
};
