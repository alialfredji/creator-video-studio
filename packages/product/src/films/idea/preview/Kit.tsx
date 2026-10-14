import React from 'react';
import { registerRoot, useCurrentFrame } from 'remotion';
import { sceneRoot } from './harness';
import {
  Audience,
  Creator,
  Doodle,
  DustPuff,
  EXPR,
  FLAT_CAM,
  Heart,
  IdeaDot,
  LaughLines,
  Machine,
  Mic,
  PageTurn,
  machinePoints,
  POSES,
  Paper,
  PaperBall,
  Pencil,
  Phone,
  Ping,
  PostCard,
  type ExprName,
  type PoseName,
  type Reaction,
  SCRIBBLE,
  Sparkle,
  Stroke,
  Super,
  Tear,
  ThoughtCloud,
  arc,
  pileSlots,
  twos,
} from '../kit';

/**
 * The kit on one sheet, for the animators who build on it. page = floor(frame / 10):
 *   0 poses · 1 more poses · 2 expressions · 3 strokes (ruler → hand, draw-on) · 4 props · 5 the machine
 *   (hand 0, 0.5, 1) · 6 the audience's reactions · 7 the super and the idea dot · 8 a bounded page and two
 *   page turns · 9 the machine at work (scanning a card, stamping a copy)
 *
 *   node scripts/stills.mjs Idea-Kit 0 10 20 30 40 50 60 70 80 90 --entry src/films/idea/preview/Kit.tsx
 */
const POSE_PAGES: PoseName[][] = [
  ['stand', 'akimbo', 'think', 'crouch', 'doze', 'sit', 'sitThink', 'reach'],
  ['crumple', 'windup', 'throw', 'headstand', 'lie', 'leap', 'catch', 'holdUp'],
];

const Label: React.FC<{ x: number; y: number; children: React.ReactNode }> = ({ x, y, children }) => (
  <text x={x} y={y} textAnchor="middle" fontSize={26} fontFamily="BR Sonoma" fill="#8e8e93">
    {children}
  </text>
);

const Sheet: React.FC = () => {
  const frame = useCurrentFrame();
  const page = Math.floor(frame / 10);
  const t = twos(frame);
  if (page <= 1) {
    return (
      <Paper cam={FLAT_CAM}>
        {POSE_PAGES[page].map((n, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          return (
            <g key={n}>
              <Creator x={240 + col * 480} y={430 + row * 500} pose={POSES[n]} expr={n === 'think' || n === 'sitThink' ? 'think' : n === 'doze' ? { ...EXPR.content, smile: 0.1 } : 'neutral'} t={t} seed={`k${n}`} />
              <Label x={240 + col * 480} y={472 + row * 500}>
                {n}
              </Label>
            </g>
          );
        })}
      </Paper>
    );
  }
  if (page === 2) {
    const ex: ExprName[] = ['neutral', 'think', 'frustrated', 'surprised', 'joy', 'determined', 'blank', 'tired'];
    return (
      <Paper cam={{ x: 960, y: 470, zoom: 1, rot: 0 }}>
        {ex.map((n, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          return (
            <g key={n}>
              <Creator x={240 + col * 480} y={500 + row * 520} scale={1.5} pose={{ ...POSES.stand, face: i % 2 ? 0.55 : -0.3 }} expr={EXPR[n]} t={t} seed={`e${n}`} />
              <Label x={240 + col * 480} y={540 + row * 520}>
                {n}
              </Label>
            </g>
          );
        })}
      </Paper>
    );
  }
  if (page === 3) {
    return (
      <Paper cam={FLAT_CAM}>
        {[0, 0.25, 0.5, 0.75, 1].map((h, i) => (
          <g key={i}>
            <Stroke pts={[[200, 150 + i * 90], [900, 190 + i * 90]]} hand={h} seed={`l${i}`} />
            <Stroke pts={arc([1200 + i * 150, 300], 55, 55, -110, 360)} closed hand={h} seed={`c${i}`} />
          </g>
        ))}
        {[0.2, 0.5, 0.8, 1].map((d, i) => (
          <Stroke key={i} pts={arc([300 + i * 380, 800], 120, 70, 180, 300)} draw={d} seed="draw" w={14} />
        ))}
      </Paper>
    );
  }
  if (page === 4) {
    const pile = pileSlots(22, { x: 1640, y: 980, r: 30, spread: 170, seed: 'kitpile' });
    return (
      <Paper cam={FLAT_CAM}>
        <ThoughtCloud x={300} y={250} w={360} h={240} from={[120, 470]} seed="kc">
          <Doodle paths={[SCRIBBLE.tangle('t1', -60, 0, 70, 50)]} w={6} seed="kt" />
          <Doodle paths={SCRIBBLE.question(70, -30, 70)} w={6} seed="kq" />
          <Doodle paths={SCRIBBLE.arrow([30, 60], [110, 30], 0.3, 14)} w={6} seed="ka" />
        </ThoughtCloud>
        <Doodle paths={SCRIBBLE.bulb(700, 230, 150)} seed="kb" w={6} />
        <Doodle paths={SCRIBBLE.cross(700, 230, 150, 'kx')} seed="kx" w={8} />
        <PaperBall x={920} y={200} r={40} rot={20} seed="pb1" />
        <PaperBall x={1020} y={230} r={32} rot={120} seed="pb2" />
        <Phone x={1200} y={230} seed="ph" />
        <Mic x={1380} y={200} seed="mic" />
        <Pencil x={1500} y={330} rot={-40} seed="pen" />
        <PostCard x={250} y={720} kind="photo" seed="c1" />
        <PostCard x={500} y={720} kind="video" seed="c2" rot={-4} />
        <PostCard x={750} y={720} kind="face" seed="c3" rot={3} />
        <PostCard x={1000} y={720} kind="text" seed="c4" />
        <Heart x={1180} y={600} size={50} seed="h1" />
        <Heart x={1260} y={600} size={40} fill seed="h2" />
        <LaughLines x={1200} y={760} size={40} t={t} />
        <Tear x={1340} y={760} size={22} />
        <Sparkle x={1200} y={880} r={26} p={0.5} />
        <Ping x={1340} y={880} p={0.35} r0={14} r1={46} />
        <DustPuff x={1440} y={880} p={0.4} />
        {pile.map((b, i) => (
          <PaperBall key={i} x={b.x} y={b.y} r={b.r} rot={b.rot} seed={b.seed} />
        ))}
      </Paper>
    );
  }
  if (page === 5) {
    return (
      <Paper cam={{ x: 960, y: 560, zoom: 1, rot: 0 }}>
        {[0, 0.5, 1].map((h, i) => (
          <g key={i}>
            <Machine x={300 + i * 640} y={820} hand={h} t={frame} seed={`m${i}`} scan={i === 0 ? { x0: 470, x1: 600, y: 600, on: 1 } : undefined} smile={h >= 1 ? 1 : 0} />
            <Label x={300 + i * 640} y={900}>
              {`hand ${h}`}
            </Label>
          </g>
        ))}
      </Paper>
    );
  }
  if (page === 6) {
    const rs: Reaction[] = ['idle', 'cheer', 'laugh', 'tear', 'heart', 'heartHands', 'clap', 'yawn', 'away'];
    return (
      <Paper cam={{ x: 960, y: 540, zoom: 1.6, rot: 0 }}>
        {rs.map((r, i) => (
          <g key={r}>
            <Audience x={440 + i * 130} y={600} react={r} t={t + 6} since={0} seed={`au${i}`} />
            <text x={440 + i * 130} y={630} textAnchor="middle" fontSize={16} fontFamily="BR Sonoma" fill="#8e8e93">
              {r}
            </text>
          </g>
        ))}
      </Paper>
    );
  }
  if (page === 7) {
    return (
      <Paper cam={FLAT_CAM} screen={<Super text={'Something out\nof nothing.'} at={70} x={170} y={330} />}>
        <IdeaDot x={1500} y={540} r={22} t={frame + 40} born={frame + 30} />
        <IdeaDot x={1700} y={540} r={14} t={frame} born={frame - 4} />
      </Paper>
    );
  }
  if (page === 8) {
    const page2 = { x0: 980, y0: 140, x1: 1660, y1: 940 };
    return (
      <Paper cam={{ x: 960, y: 540, zoom: 0.92, rot: 0 }} page={{ x0: 260, y0: 140, x1: 1660, y1: 940 }}>
        <rect x={955} y={140} width={10} height={800} fill="#54422a" opacity={0.08} />
        <PageTurn page={page2} spine="left" p={0.32}>
          <PostCard x={1320} y={540} kind="photo" seed="pt1" />
        </PageTurn>
        <PageTurn page={page2} spine="left" p={0.78} />
      </Paper>
    );
  }
  const card = { x: 1260, y: -150 };
  const stampAt: [number, number] = [1500, -2];
  const lift = Math.max(0, Math.sin(((frame - 90) / 10) * Math.PI));
  return (
    <Paper cam={{ x: 1080, y: -230, zoom: 1.1, rot: 0 }}>
      <PostCard x={card.x} y={card.y} kind="face" seed="mc" />
      <Machine x={820} y={0} hand={0} t={frame} roll={frame * 6} reach={[stampAt[0], stampAt[1] - 120 * lift]} scan={{ x0: card.x - 110, x1: card.x + 110, y: card.y - 60 + (frame % 10) * 12, on: 1 }} seed="mw" />
      <PostCard x={1500} y={-120} kind="face" seed="copy" empty />
      <text x={820} y={60} textAnchor="middle" fontSize={22} fontFamily="BR Sonoma" fill="#8e8e93">
        {`lens ${machinePoints(820, 0).lens.map((v) => Math.round(v)).join(', ')}`}
      </text>
    </Paper>
  );
};

registerRoot(sceneRoot('Idea-Kit', Sheet, 100));
