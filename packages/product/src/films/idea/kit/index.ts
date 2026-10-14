/**
 * THE IDEA: the film's kit. Everything in the film is drawn with this; import from here.
 *
 *   import { Paper, camera, Creator, poseTrack, exprTrack, twos, IdeaDot, Super, ThoughtCloud } from '../kit';
 *
 * THE LOOK (TREATMENT.md "Style bible")
 * - One notebook page (`Paper`): warm paper, a printed dot grid every 48 px, grain and a vignette on the
 *   lens. The page lives in WORLD px; a 2D `camera()` films it (pan, zoom in log space, a gentle
 *   handheld float). The grid moves with the world.
 * - One pen (`Stroke`, INK.w = 9 px): pressure, taper, round caps, boil. Characters and props share it.
 * - Two hands: `hand` 1 is the creator's ink, 0 the machine's ruler (grey, still, even). Blend between.
 * - One colour (`IdeaDot`, the mark's gradient): only ever an idea.
 * - Type (`Super`): BR Sonoma 700 in ink, printed in clear space, the idea dot for its full stop.
 *
 * TIME
 * - Drawings run ON TWOS: pose and move characters/props with `twos(frame)`. Lines boil every 2 frames
 *   (useInk().boil). The camera, glows and type run on ones.
 * - Under a lib/Warp, wrap the scene in <BoilClock> outside the Warp to keep the boil at 15 Hz.
 *
 * CHARACTERS
 * - `Creator`: the hero (~300 px, a backwards cap). Pose library `POSES` (facing right; `mirror` for
 *   left), expression set `EXPR`, `poseTrack` / `exprTrack` keyframe them, `walk` / `breathe` are
 *   procedural, `armTo` / `legTo` aim a limb, `creatorJoints` gives hands/head in world px for props.
 * - `Audience`: ~120 px figures with reaction loops (cheer, laugh, tear, heart, heartHands, clap, yawn, away).
 * - `Machine`: the ruler-drawn copier (treads, lens, stamp arm, scanner) with `hand` 0 → 1.
 *
 * PROPS: ThoughtCloud (+ scribbles: tangle, question, arrow, bulb, cross…), PaperBall + pileSlots,
 * Phone, Mic, Pencil, PostCard, Heart, LaughLines, Tear, Ping, Sparkle, DustPuff, SpeedLines,
 * FloorShadow. All world-space SVG, all taking a stable `seed`.
 *
 * SCENE CONTRACT: build a scene as <Paper cam={…} screen={supers} sfx={sounds}>{world}</Paper>; Paper
 * honours lib/SceneTrack's audio/visual layers. Export LEN (sceneLen) and SYNC (named scene frames).
 */
export * from './palette';
export * from './noise';
export * from './geom';
export * from './time';
export * from './Ink';
export * from './Paper';
export * from './rig';
export * from './face';
export * from './Creator';
export * from './Audience';
export * from './Machine';
export * from './Idea';
export * from './Super';
export * from './props';
export * as SCRIBBLE from './scribbles';
