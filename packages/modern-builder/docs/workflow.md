# Recreating and extending the studio

## First run

Use Node 24 or newer, then run:

```sh
npm ci
npm run setup
npm run dev
```

Studio requests port 3210 and prints the actual address. The main composition is `ScatteredToSystem`; the Scene Reviews folder contains all five beats for isolated review. Assets, fonts, and soundtrack are tracked, so normal rendering requires no image generation service, keys, or remote media. The first renderer run may download Remotion's headless browser.

## Output commands

| Command           | Result                                                             |
| ----------------- | ------------------------------------------------------------------ |
| `npm run check`   | TypeScript plus timeline, asset, and soundtrack checks             |
| `npm run stills`  | Fifteen representative PNGs in `out/stills/`                       |
| `npm run preview` | Half-size draft in `out/preview.mp4`                               |
| `npm run render`  | 1920 × 1080 master in `out/scattered-to-system.mp4` and poster     |
| `npm run verify`  | Frame count, duration, dimensions, audio, and full decoding checks |
| `npm run audio`   | Rebuild original score from the current timing and cues            |

`npm run verify` needs FFmpeg and ffprobe on PATH. Render scripts also accept `REMOTION_BROWSER_EXECUTABLE` for a preinstalled compatible browser. Otherwise Remotion manages its browser. On Linux, install the system libraries required by headless Chrome as documented by Remotion.

## Changing the film

For brand and closing copy, edit the inline default props in `src/Root.tsx`; Studio and exports share those defaults. For an export-only variation, set `REMOTION_PROPS_FILE` to a JSON file with the props to override. `examples/alternate-props.json` is a ready example. For headlines, edit the individual scene files. For color and task labels, edit `src/story.mjs`. The moving background, duck, and particles live in `World.tsx`; rail and task transformations live in `WorkObjects.tsx`.

```sh
REMOTION_PROPS_FILE=examples/alternate-props.json npm run preview
```

The example changes the brand and closing thought, leaving the shot design intact. Do not change the shipped master unless you intend to replace it. Render manifests record the effective props.

Keep the chapter plan aligned with the authored sequences and standalone scene durations. The shared world uses seconds on the master clock. Scene copy uses seconds since its own sequence started. This distinction is essential for coherent continuous transitions.

For a new film, write its visual transformation first, create the strongest three stills, and solve the main movement in a short prototype. Reuse the asset-loading and render workflow; choose the visuals around the new idea. A new topic does not need to inherit the duck.

## Review before delivery

Inspect rendered stills for typography, object placement, safe areas, edge cropping, and unexpected overlaps. Watch the moving preview for camera continuity, task gathering, rail drawing, token travel, and readable holds. Listen to the score and compare it with the motion events. Inspect the final frame as well as the closing hold.

Render the final master after corrections, then run verification. Record what passed and any subjective or playback checks that remain unperformed in `docs/quality-review.md`.

## Agent prompts

For a new topic: “Use the studio-motion skill in this repo to make a 30 second film about [idea]. Begin with a visual transformation, reuse the production tooling, and render and review the result.”

For a reference: “Use reference-to-motion to analyze [local video]. Adapt its visual language to [topic], preserve the intended meaning, and create an original Remotion film.”

For a small edit: “Change [specific copy or timing] while preserving the approved visual style. Render the affected frames and update the master.”
