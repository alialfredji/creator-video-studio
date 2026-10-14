import React from 'react';
import { useCurrentFrame } from 'remotion';
import { Sfx } from '../../../lib/Sfx';
import { asmr } from '../../../lib/asmr';
import { CAM_SEED } from './Nothing';
import { Creator, DustPuff, IdeaDot, Machine as MachineDrawing, Paper, Super, camera, lerp, twos } from '../kit';
import { CopyCard, RuledLines, RuledPing, ScanBeam } from './machine/cards';
import { Wall } from './machine/wall';
import {
  CARDS,
  COVERED_AT,
  FILM0,
  HEAP,
  LEN as PLAN_LEN,
  LENS,
  ORIGINAL,
  MS,
  MX,
  MX0,
  PAGE,
  PAGE_T0,
  PIVOT,
  SCRIPTS,
  SHOTS,
  STAMPS,
  STATION,
  SUPER,
  SYNC as PLAN_SYNC,
  TRIPS,
  body,
  bodyAt,
  face,
  handFAt,
  lookAt,
  machineX,
  pitchAt,
  restAt,
  rootAt,
  scanAt,
  shakeAt,
  stampAt,
} from './machine/plan';

/**
 * 4 · THE MACHINE (195 frames). On Making's last page (every post pinned, every little person cheering),
 * a ruler-drawn machine thunks in and copies everything: perfectly, and with nothing inside. All timing,
 * places and tracks: machine/plan.ts (SYNC). The page and its people: machine/wall.tsx.
 *
 *   0    Making's last frame: the page cheering, the creator proud, the idea at its chest; the camera eases in
 *   9    its eyes flick back over its shoulder
 *   12   the machine bursts in from the page's left edge (off the desk), ruler-straight and even (on ones)
 *   20   THUNK: it stops dead behind the creator, pitching forward on its treads, its stamp hanging over the
 *        creator's head (the camera snaps in). The cheering stops dead; every head on the page turns to it
 *   22   the take: "!", the cap hops, it spins round and scrambles back, clutching the idea
 *   28   the lens snaps to it (tick)… 32 …and up to the post above where it stood (tick)
 *   34   the scan sweeps that post top to bottom
 *   45   the stamp ratchets back: three clicks
 *   54   STAMP: thump, the page shakes. Where the creator stood: the post's copy. Identical, perfect, empty
 *   56   every head on the page cranes toward the copy; the creator's double take (the copy, its post, the copy)
 *   66   the copy flies up, ruler-straight, and lands exactly on its own original. Then every stamp sends a
 *        copy onto the next post, nearest first (12, 10, 8, 6, 6 frames apart, then a hammering 4): the page
 *        goes grey card by card. Its people look down at their copy… and yawn, a yawn that ripples out over
 *        the page the way Making's ovation did (77 →); then they turn their backs (111 →)
 *   80   the creator turns from post to post, a hand on its cap
 *   90   copies pile up at its feet: waist-deep (96), it holds the idea up out of the paper (98), chest-deep
 *        (108) while a tower of copies rises on its right
 *   110  it looks up at the teetering tower; 112–121 the avalanche: the tower slides down over it, its head
 *        (117), and last of all the idea (121): the screen's last colour goes under
 *   118  the camera pulls back to Making's own wide framing of the page: grey copies, backs turned, a heap
 *        where the creator was, the machine still stamping. 124 "Machines can make anything now."
 *   195  the cut: the stamping stops dead (the Idea scene opens in silence, on the reverse angle). The line
 *        leaves over Idea's first frames (legible 145 → 204).
 */
export const LEN = PLAN_LEN;
export const SYNC = PLAN_SYNC;

/** Where a trip is at frame f (ones): ruler-straight from the station at an even speed, turning to its angle. */
const tripAt = (tr: (typeof TRIPS)[number], f: number) => {
  const u = (f - tr.eject) / (tr.land - tr.eject);
  return { x: lerp(tr.from[0], tr.to[0], u), y: lerp(tr.from[1], tr.to[1], u), rot: lerp(0, tr.rot, Math.min(1, u * 1.4)), u };
};

/** The perched copies teeter (deg) between landing and their slide: the tower about to go. */
const teeter = (tr: (typeof TRIPS)[number], f: number) => {
  if (!tr.slide || f >= tr.slide.at || f < tr.land) return 0;
  return Math.sin((f - tr.land) * 1.3) * 2.5 * Math.min(1, (f - tr.land) / 3);
};

/** A copy in the air: ruler-straight from the station, ruled motion lines behind it. */
const Flying: React.FC<{ tr: (typeof TRIPS)[number]; frame: number }> = ({ tr, frame }) => {
  const p = tripAt(tr, frame);
  const dir = (Math.atan2(tr.to[1] - tr.from[1], tr.to[0] - tr.from[0]) * 180) / Math.PI;
  return (
    <g>
      <RuledLines x={p.x} y={p.y} dir={dir} len={150} spread={70} count={3} o={Math.min(1, p.u * 4)} />
      <CopyCard x={p.x} y={p.y} rot={p.rot} seed={tr.id} />
    </g>
  );
};

export const Machine: React.FC = () => {
  const frame = useCurrentFrame();
  const t = twos(frame);
  const shake = shakeAt(frame);
  const base = camera(frame, SHOTS, 1, CAM_SEED, FILM0 + frame);
  const cam = { ...base, x: base.x + shake.dx / base.zoom, y: base.y + shake.dy / base.zoom, rot: base.rot + shake.dr };

  const mx = machineX(frame);
  const stamp = stampAt(frame);
  const root = rootAt(t);
  const pose = bodyAt(t);
  const hand = handFAt(t);
  const stationUp = frame >= STAMPS[0];
  const flying = TRIPS.filter((tr) => frame >= tr.eject && frame < tr.land);
  // copies bound for the wall fly in the wall's plane: behind the machine and the creator (both stay readable);
  // copies bound for the pile fly in front
  const toWall = flying.filter((tr) => tr.onCard || tr.back);
  const toPile = flying.filter((tr) => !tr.onCard && !tr.back);
  const landedHeap = HEAP.trips.filter((tr) => frame >= tr.land);
  // the tower on its right rests behind the creator; once its top slides it comes over everything (the avalanche)
  const isSliding = (tr: (typeof TRIPS)[number]) => !!tr.slide && frame >= tr.slide.at;
  const backPile = landedHeap.filter((tr) => tr.back && !isSliding(tr));
  const settled = landedHeap.filter((tr) => !tr.back && !tr.slide);
  const sliders = landedHeap.filter((tr) => isSliding(tr)).sort((a, b) => a.slide!.at - b.slide!.at);
  const sliding = frame >= SYNC.arrive && frame < SYNC.thunk + 2;
  const scan = scanAt(frame);

  const sfx = (
    <>
      <Sfx src={asmr.swish} at={SYNC.arrive} volume={0.24} />
      <Sfx src={asmr.thump} at={SYNC.thunk} volume={0.44} />
      <Sfx src={asmr.tap(1)} at={SYNC.thunk} volume={0.22} />
      <Sfx src={asmr.tick(0)} at={SYNC.lensYou} volume={0.2} />
      <Sfx src={asmr.tick(2)} at={SYNC.lensPost} volume={0.2} />
      <Sfx src={asmr.beam} at={SYNC.scan} volume={0.2} />
      {[0, 1, 2].map((i) => (
        <Sfx key={`r${i}`} src={asmr.tick(i + 1)} at={SYNC.ratchet + Math.round(i * 2.5)} volume={0.17} />
      ))}
      {STAMPS.slice(0, 6).map((f, i) => (
        <Sfx key={`s${f}`} src={asmr.thump} at={f} volume={[0.46, 0.34, 0.3, 0.26, 0.22, 0.2][i]} />
      ))}
      <Sfx src={asmr.tap(2)} at={STAMPS[0]} volume={0.26} />
      {STAMPS.slice(6).map((f, i) => (i % 2 === 0 ? <Sfx key={`h${f}`} src={asmr.tick(i)} at={f} volume={0.1} /> : null))}
      <Sfx src={asmr.swishLong} at={SYNC.flood - 4} volume={0.24} />
      <Sfx src={asmr.thump} at={SYNC.bury} volume={0.16} />
    </>
  );

  const screen = <Super text={SUPER.text} at={SUPER.at} x={SUPER.x} y={SUPER.y} size={SUPER.size} />;

  return (
    <Paper cam={cam} page={PAGE} screen={screen} sfx={sfx}>
      {/* the creator's page, its people scripted, its posts going grey */}
      <Wall cards={CARDS} scripts={SCRIPTS} coveredAt={COVERED_AT} t={t} frame={frame} pageT0={PAGE_T0} />

      {toWall.map((tr) => (
        <Flying key={tr.id} tr={tr} frame={frame} />
      ))}
      {backPile.map((tr) => (
        <CopyCard key={tr.id} x={tr.to[0]} y={tr.to[1]} rot={tr.rot + teeter(tr, frame)} pop={frame - tr.land < 2 ? 1.03 : 1} seed={tr.id} />
      ))}

      {/* the creator and its idea (the pile covers both) */}
      {t < SYNC.bury + 4 ? (
        <>
          <Creator x={root[0]} y={root[1]} pose={pose} expr={face(t)} t={t} track={body} shadow={0} seed="creator" />
          <IdeaDot x={hand[0]} y={hand[1] - 4} r={12} t={PAGE_T0 + frame} glow={1.15} bob={0} seed={7} />
        </>
      ) : null}

      {/* the pile of copies in the gap */}
      {settled.map((tr) => (
        <CopyCard key={tr.id} x={tr.to[0]} y={tr.to[1]} rot={tr.rot} pop={frame - tr.land < 2 ? 1.03 : 1} seed={tr.id} />
      ))}
      {sliders.map((tr) => {
        const r = restAt(tr, frame);
        return <CopyCard key={tr.id} x={r.x} y={r.y} rot={r.rot + teeter(tr, frame)} pop={frame - tr.land < 2 ? 1.03 : 1} seed={tr.id} />;
      })}

      {/* the station: the copy waiting under the stamp (a new one at every stamp); the pile banks up behind it */}
      {stationUp ? <CopyCard x={STATION[0]} y={STATION[1]} marks={frame < SYNC.cover ? 1 : 0} seed="station" /> : null}



      {/* the machine: on ones, smooth and even; it never boils */}
      {sliding ? <RuledLines x={mx - 185 * MS} y={-130} dir={0} len={320} spread={190} count={4} o={frame < SYNC.thunk ? 1 : 0.4} /> : null}
      {scan ? (
        <ScanBeam
          from={[LENS[0] + lookAt(frame)[0] * 6 * MS, LENS[1] + lookAt(frame)[1] * 5 * MS]}
          x0={scan.x0}
          x1={scan.x1}
          y={scan.y}
          top={ORIGINAL.y - ORIGINAL.h / 2 + 6}
          on={scan.on}
        />
      ) : null}
      <g transform={`rotate(${pitchAt(frame)} ${PIVOT[0]} ${PIVOT[1]})`}>
        <MachineDrawing x={mx} y={0} scale={MS} hand={0} roll={mx - MX0} reach={stamp.at} thump={stamp.thump} scan={scan ?? undefined} look={lookAt(frame)} t={frame} seed="machine" />
      </g>
      <DustPuff x={MX - 150} y={-6} p={(frame - SYNC.thunk) / 12} seed="mdust1" size={16} count={5} dir={-20} />
      <DustPuff x={MX + 150} y={-6} p={(frame - SYNC.thunk) / 12} seed="mdust2" size={14} count={4} dir={20} />
      <RuledPing x={STATION[0]} y={STATION[1]} r0={118} r1={170} p={(frame - STAMPS[0]) / 8} count={8} tilt={22.5} />

      {/* copies in the air: ruler-straight, even, ruled motion lines behind */}
      {toPile.map((tr) => (
        <Flying key={tr.id} tr={tr} frame={frame} />
      ))}
    </Paper>
  );
};

