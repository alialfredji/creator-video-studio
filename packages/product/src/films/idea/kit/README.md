# The Idea: the kit

Everything in "The Idea" is drawn with this kit. Import from `../kit` (the barrel, `kit/index.ts`).
The doc comment on each export has the details; this page is the map. **Exports are frozen while scenes
4–8 are animated: new exports may be added, none renamed or removed.**

The look on one sheet: `node scripts/stills.mjs Idea-Kit 0 10 20 30 40 50 60 70 80 90 --entry src/films/idea/preview/Kit.tsx`
(poses, expressions, strokes, props, the machine at hand 0 / 0.5 / 1, the audience, the super, page turns,
the machine at work).

## Conventions

- **World px, y down.** A scene draws on one infinite page in world px. In scenes 1–3 the floor (what
  characters stand on) is `y = 0`; above it is negative. Grid dots sit at multiples of `GRID` (48).
- **The camera.** `camera(frame, keys, handheld = 1, seed, clock)` → `Cam` films the page: keys
  `{ f, x, y, zoom, rot, ease }` (missing values carry over; zoom moves in log space; each key's `ease`
  shapes the move into it). The handheld float is always on; pass `seed = CAM_SEED` (11, from
  `scenes/Nothing`) and `clock = SCENES[key][0] + frame` (the film's frame) so it carries across cuts.
  `toScreen` / `toWorld` convert points (place a screen-space thing on a world thing, or the reverse).
- **On twos.** Drawings change every 2 frames: pose and move characters and props with `t = twos(frame)`.
  Lines boil (re-jitter 1–2 px) every 2 frames by themselves. The camera, glows, the idea dot and type run
  on ones. Under a `lib/Warp`, wrap the warped scene in `<BoilClock>` from outside the Warp to keep the
  boil at 15 Hz.
- **One pen.** `INK.w` (9 px) for characters and props at any scale; detail lines are fractions of it
  (`INK.face`, `INK.scribble`). Never scale line width with a figure.
- **Two hands.** `hand` 1 = the creator's ink, 0 = the machine's ruler (grey, still, even); any value
  between blends everything (colour, width, taper, boil). The machine learns the hand in scene 6.
- **One colour.** Blue (the mark's gradient) only ever means an idea: `IdeaDot`, `IdeaShape`, and the
  super's full stop. Nothing else is blue, ever.
- **Deterministic.** No `Math.random` / `Date`. Every stroke and prop takes a stable `seed` (its name);
  give each object its own.
- **The scene contract.** A scene is `<Paper cam screen={supers} sfx={sounds}>{world SVG}</Paper>`.
  Paper honours `lib/SceneTrack`'s audio/visual layers (sounds ring across the cut). Export
  `LEN = sceneLen(key)` and `SYNC` (scene-relative frames of key moments, for fitting to music with
  `lib/Warp`). Preview: `preview/<Scene>.tsx` → `sceneRoot('Idea-<Scene>', Scene, LEN)`.
- **Handoffs.** A scene's last frame is the next scene's first: export what the next one needs as
  `HANDOFF` (creator position, pose, camera, layouts). Scene 1 exports `HANDOFF`, `SUPER`, `CAM_SEED`;
  scene 2's are in `scenes/brainstorm/plan.ts`; scene 3's `HANDOFF` is in `scenes/Making.tsx`, and
  `<PageOfPosts cards={HANDOFF.page.cards} t={HANDOFF.pageTime(twos(frame))} frame={HANDOFF.pageTime(frame)} />`
  (`scenes/making/page.tsx`) draws its last page exactly, audience loops continuing. A super still up at a
  cut may finish its exit in the next scene (render the same `<Super>` with `at` shifted by the previous
  scene's `LEN` and `out={0}`).
- **Supers.** `<Super>` in Paper's `screen` slot, in clear space inside `SAFE`. `superReady(text, at)` is
  when it is fully legible; it must then stay `superHold(text)` frames (lib/read.ts). Scenes assert this
  at module load. Use `balance(text)` for a two-line setting.
- **Phone-first.** In acting moments the creator is about 40% or more of the frame height (zoom ≥ 1.45 for
  the 300 px figure); go wide only for reveals.

## Rig rules worth knowing

- Limb angles: from straight down, + toward screen right; the second number is the bend. `lean`, `rot`,
  `tilt`: + is clockwise. Library poses face right; `mirror(pose)` faces left (blending into the mirror is
  a turn).
- Keep `rot` continuous across a flip: after a headstand (180) or lying down (270 / -90) use
  `spin(pose, ±360)` for the next poses, or blends spin the wrong way.
- `plant` 1 rests the lowest point on the rig's `y`: move `y` along an arc for a jump, set it to a pile's
  top to stand on it.
- The head is opaque paper. An arm whose hand is above the head's middle is drawn behind the head. Raised
  hands (a catch, a hold-up) go up AND forward, under ~135°, or the head hides them.
- The cap hops up on surprise (`expr.bang`). Poses blend in angle space: `'over'` eases overshoot.

## API

### palette
- `PAPER` page colours (ground, grid, desk, shadow, graphite). `INK` the pen (colour, `w` 9, `face`, `scribble` ratios).
- `RULER` the machine's grey and hatch. `IDEA` the mark's gradient stops. `GRID` 48 px pitch, `GRID_DOT` its dot radius.
- `SCREEN` 1920×1080 and its centre. `SAFE` where readable type goes. `mixHex(a, b, u)` mix two colours.

### noise
- `seedOf(str)` string → seed. `hash(seed, i, j)` uniform [0, 1). `rnd(seed, i, a, b)`, `srnd(seed, i)` ranges.
- `noise1(x, seed)` smooth 1D noise, `fbm1` two octaves. `wander(t, seed)` a slow organic float (−1..1).

### geom (point lists, world px)
- `Pt`, `pt`, `add`, `sub`, `mul`, `dist`, `lerp`, `lerpPt`, `clamp01`, `rad`, `rotPt` vector basics.
- `place(pts, at, deg, scale)` move, rotate, scale a list. `polyLength`, `resample`, `pointAt` measure and sample.
- `chaikin` smooth, `fillet(pts, r)` round corners. `qbez`, `cbez`, `arc(c, rx, ry, a0, sweep)`, `circle`, `roundRect`, `seg` shapes.
- `parsePath(d)` an SVG path → point lists. `bounds(...lists)` bounding box.

### time
- `twos(frame)` the drawing's frame. `useInk()` → `{ frame, twos, boil }`. `BoilClock` keeps the boil on film time under a Warp.
- `EASE` named eases (`in`, `out`, `inOut`, `soft`, `snap`, `whip`, `over`, `pop`, `anticip`, `hold`, `linear`), `EaseFn`, `EaseName`, `easeOf`.
- `ramp(t, a, b, ease)` 0 → 1. `track(t, keys)` a keyframed number. `springAt(t, at, k, damp)` a damped spring 0 → 1. `jiggle(t, at, amp)` a decaying wobble.

### Ink
- `Stroke` one hand-drawn (or ruled) line: `pts`, `w`, `hand`, `draw`/`from` (reveal), `closed`, `fill`, `taper`, `boil`, `seed`.
- `Doodle` several strokes drawn on in pen order with one `draw` 0..1. `Blob` a filled, boiling ink shape.
- `doodlePenAt(paths, draw)` where the pen is at a Doodle's `draw`: put a hand (or the idea dot) on the tip of a line being drawn.
- `Hatch` parallel hatch clipped to a shape (shading, the machine's fill). `buildStroke` the outline maths (pure).
- `BOIL_PX` the boil amplitude (1.5). `InkDetail` the zoom context Paper provides. `StrokeStyle`, `StrokeProps` types.

### Paper
- `Paper` the filmed page: grid, grain, vignette, optional `page` bounds (desk outside, shadow), `hide` grid dots, `dotScale`; slots `screen`, `sfx`, `under`.
- `camera(frame, keys, …)` the camera. `Cam`, `CamKey` types. `FLAT_CAM` world = screen px (for sheets).
- `toScreen`, `toWorld`, `camTransform`, `visibleWorld(cam)` conversions and culling. `PageRect` type.
- `PageTurn` a page turning over its spine (`p` 0 → 1), its front printed with `children`.

### rig (the stick figure as numbers)
- `Pose`, `Limb`, `Build`, `Joints` types. `CREATOR_BUILD` the creator's proportions.
- `POSES` the library: stand, akimbo, think, crouch, doze, sit, sitThink, reach, crumple, windup, throw, headstand, lie, leap, catch, land, holdUp, celebrate, dust, slump. `PoseName`.
- `poseTrack(keys)` → `(t) => Pose`; keys `[frame, pose | name | (t) => Pose, ease]`. `PoseLike`, `PoseKey`, `resolvePose`.
- `blendPose(a, b, u)`, `addPose(p, offsets, k)`, `withPose(p, fields)`, `mirror(p)`, `spin(p, deg)` combine poses.
- `walk(phase, { from, arms })` a walk cycle (184 px a cycle). `breathe(t)` idle offsets.
- `armTo(pose, 'F' | 'B', target, bend)`, `legTo`, `ik2` aim a limb (rig px before plant). `chinOf(pose)` where a thinking hand goes.
- `jointsOf`, `settleOf`, `lowestY`, `posedJoints` the forward kinematics (most scenes use `creatorJoints`).

### face
- `EXPR` neutral, think, frustrated, surprised, joy, determined, blank, content, tired, grin. `Expr`, `ExprName`, `ExprLike`.
- `exprTrack(keys, blinks)` → `(t) => Expr`. `blendExpr`, `blinkAt`. `faceMarks` the face's marks (used by the rig).

### Creator
- `Creator` the hero: `x y scale pose expr|expression t track draw lead hand weight cap shadow`; multiples on fast moves when given `track`.
- `creatorJoints(pose, { x, y, scale })` world-px joints: hands, wrists, elbows, head, headR, crown, chin, hip, knees, feet, toes.
- `creatorParts`, `DrawParts`, `CreatorPart` draw the figure your own way (custom draw-on, hair, no face).

### Audience
- `Audience` a ~120 px figure with a reaction loop from `since`: idle, cheer, laugh, tear, heart, heartHands, clap, yawn, away. `Reaction`.
- `reactionAt(react, dt, seed, face)` the pose/face/extras of a reaction. `AUD_BUILD`, `AUD_W` its proportions and pen.

### Machine
- `Machine` the ruler-drawn copier: `x y scale hand roll arm|reach thump scan look smile draw t`. `MachineProps`.
- `machinePoints(x, y, scale, arm)` its lens, stamp face, shoulder and top in world px.

### Idea
- `IdeaDot` the idea: gradient dot, glow, wobble, bob; `born` pops it with ping lines, `fromGrid` grows it from a grid dot, `dies` drains it. `IdeaDotProps`.
- `Ping` ink dashes bursting from a point (`p` 0 → 1): appearances, realisations, impacts.
- `IdeaShape` the idea in any closed shape (gradient fill and glow), with an optional `hole` so a blob can open into a frame.

### Super
- `Super` a printed line with the blue full stop: `text at x y size out drift stopAt` (`stopAt`: something flew in and became the stop). `SuperProps`.
- `superReady`, `superHold` reading-time maths. `balance(text)` two balanced lines. `superWidth` an estimate.
- `measureWord`, `superStop(props, frame)` where the full stop is on screen (fly something into it). `WORD_STAGGER`, `WORD_IN` the arrival timing.

### props
- `ThoughtCloud` bumpy cloud with bubbles from `from`, `pop`, `crumple` into `to`, children scale with it. `ThoughtCloudProps`.
- `PaperBall` a crumpled draft. `pileSlots(n, opts)` where n balls settle into a mound (memoised). `pileTop`. `BallSpec`.
- `Phone` (children = its screen), `Mic`, `Pencil`, `PostCard` (photo / video / face / text, `empty` for a blank copy), `Heart`.
- `phonePaths`, `micPaths` those props' strokes in pen order (for `doodlePenAt`). `Pin` a pushpin with a `pop`.
- `LaughLines`, `Tear`, `Sparkle`, `DustPuff`, `SpeedLines` reactions and motion marks. `FloorShadow` a soft contact shadow.
- `settle(t, at, amp)` a dying wobble for something just landed.

### SCRIBBLE (namespace of generators → point lists)
- `tangle`, `spiral`, `zigzag`, `squiggle`, `textLines` (writing that says nothing), `question`, `exclaim`, `bulb`, `cross`, `arrow`, `rays`, `heart`, `sparkle`, `cloud`, `crumple` (a ball's outline and creases).

## Fixes and additions log

- 2026-10-13: the kit as delivered with scenes 1–2.
- 2026-10-13 (scene 3): added `IdeaShape`, `doodlePenAt`, `Pin`, `phonePaths`, `micPaths`. `Phone` and `Mic`
  now draw on through all their strokes in pen order (they used to draw the outline, then pop the rest);
  same props. `PageTurn` reads better at speed: a soft pencil line on the sheet's free edge, a darker
  shade toward that edge, and its shadow cast just past it (it used to sit at the spine); same props.
