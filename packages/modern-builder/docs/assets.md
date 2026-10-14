# Local assets and provenance

## Generated artwork

`public/images/duck.png` and `public/images/water.png` were generated with the built-in imagegen tool on 14 October 2026 and copied into this project. Both are shipped locally. Regeneration is optional; identical generation from the same prompt is not guaranteed. Rendering the committed artwork is reproducible without any generator account.

### Duck prompt

Use case: stylized-concept. Asset type: transparent cinematic mascot cutout for a motion graphics explainer inspired by a playful duck-on-teal-water website. Generate a single original plush yellow duck wearing hot-pink rounded sunglasses with very dark aubergine glossy lenses, orange beak, tiny orange webbed feet visible underneath. Three-quarter side view facing LEFT, with its near wing visible and lifted slightly, expressive confident relaxed smile. Luxurious physically based 3D studio rendering, tactile fine soft yellow fur, rich dimensional shading, bright softbox rim light upper right, reflected cool teal light below. Whole body and both feet fully inside image; centered single subject fills about 85 percent of square frame. Silhouette wide rounded body, small tapered tail pointing right. Absolutely transparent background, no water, no scenery, no text, no logo, no watermark, no separate props, no shadow plane. Not a real animal photo; high-end cute CG character.

### Water prompt

Use case: stylized-concept. Asset type: landscape 16:9 cinematic water background plate for a high-end motion graphics video. No characters, no objects, no text. Split-level water photography, viewed at the surface of a pristine turquoise pool with calm glowing teal studio sky in the upper 45 percent and clear deep blue-green water in lower 55 percent. A thin naturally rippled waterline across the middle, gorgeous light caustics on the distant pool floor, sunbeams descending from top right, gentle soft white reflections along the surface. Very restrained luxurious photographic CG render. Upper half has smooth misty desaturated teal gradient negative space suitable for white typography; underwater left side gently darker for overlay legibility, underwater right side luminous turquoise. The water fills the frame all the way to edges with no pool walls or horizon land. Sharp high quality physically based water refraction, soft atmospheric depth, no particles close to camera. Filmic clean light, wide composition. Must not have any UI, typography, ducks, animals, brand marks or grids.

## Typography

Instrument Serif and Inter are bundled from Google Fonts. Their SIL Open Font License files are shipped in `public/fonts/`. `scripts/setup.mjs` records source URLs and downloads only missing files. Remotion blocks rendering until the local fonts are loaded.

## Sound

The stereo PCM soundtrack is synthesized from deterministic code in `scripts/audio.mjs`. It uses no recorded samples or external music. Rebuild with `npm run audio`; cue times are in `src/story.mjs`.

## Portrait style artwork and sound

The diagrams and phone are original code-native graphics in `src/styles/`. The supplied builder character replaces the earlier vector cat in both portrait films. No reference-video artwork or audio is extracted. The blue phone displays a stylized publication preview with real Modern Builder article titles; it is not a separate app screenshot.

IBM Plex Mono is bundled from Google Fonts, with its SIL Open Font License in `public/fonts/IBMMono-OFL.txt`. The portrait films use **Swish Swed by Arulo**, [Mixkit's Tech House collection](https://mixkit.co/free-stock-music/tech-house/), track 201, under the [Stock Music Free License](https://mixkit.co/license/modal/musicFree/). Its listed categories include EDM, powerful, bass, and drums. Source: `https://assets.mixkit.co/music/201/201.mp3`. Retrieved 14 October 2026. This is a licensed electronic track, not a verified chart-trending song. The edit starts at 48 seconds, in the fuller section of the track; a short fade finishes each video. `scripts/prepare-music.mjs` downloads and prepares the track locally. Raw music is excluded from source distribution; each new checkout downloads its own copy. Do not claim it as original music. See the provider's [terms](https://mixkit.co/terms/) for scope.

### Builder character

`public/characters/jdev-poses.png` is a six-pose transparent sheet derived from Ali's supplied character sheet with the built-in imagegen tool. It preserves the short swept brown hair, warm skin, large dark eyes, black outfit, and off-white sneakers. The source attachment stays outside the repo; the asset ships locally. The earlier edition animated it as posed cutouts. The current films instead use the articulated avatar described below and in `docs/living-avatar.md`.

Generation prompt: Create an identity-faithful transparent six-pose sprite sheet from the supplied character reference. Three equal columns and two rows; wave, thinking and pointing on the first row; sitting with laptop, thumbs up and celebrating on the second. Preserve face, hair, clothing and shoes. No labels, captions, grid or backdrop. Cleanup prompt: Preserve all six figures and layout; remove every background, halo, vignette, glow and ground shadow so all pixels outside each figure are fully transparent.

Mode: image edit with `referenced_image_paths`, transparent background true. Final imagegen output: `exec-190953c4-2402-4900-88b8-fb13b1d9dcd4.png`, copied into the repo. Rendered stills verified clean transparency on both pale and blue backgrounds.

## Articulated avatar assets

The current avatar uses `public/characters/jdev-head-plate.png`, generated with the built-in imagegen tool from the approved character. It retains the same hair, skin, brows, ears, nose, mouth and head outline. Eyes are composited separately so gaze and blinking do not leave old outlines behind. Sleeves, hands, fingers, trousers, sneakers and the laptop are native vector artwork in `BuilderCharacter.tsx`. `jdev-head.png` is the intermediate complete head reference; `jdev-poses.png` preserves the earlier supplied-identity pose sheet.

Head prompt: Create one isolated front-facing head and short neck from the exact supplied character, preserving swept textured dark brown hair, warm skin, thick brows, large dark eyes, ears and small nose. Neutral closed-mouth friendly smile; straight symmetrical front view, whole hair and ears inside square, same clean outlined chibi style. No body, arms, props, text, backdrop, halo or shadow; transparent background.

Plate cleanup prompt: Preserve the exact head outline, scale, hair, brows, ears, neck, nose, mouth, skin shading and pixel layout. Remove only the white sclera, black pupils, highlights and eye outlines. Replace the eye areas with seamless surrounding skin matching the existing gradient, with no visible patches or sockets. This is an animation plate; eyes are composited separately. Preserve the closed-mouth smile and transparent background.

Mode: image edits with local `referenced_image_paths`, transparent background true. Complete-head result: `exec-fe72f1e1-c5ba-4e0f-99b8-3a34445267d1.png`; animation plate: `exec-35b43432-9f83-4de0-b223-51794df56455.png`. Rendering uses the committed local plate and needs no generation account. See `docs/living-avatar.md` for the jointed performance and review process.

## Agent skills

Official Remotion skills were installed locally from [remotion-dev/skills](https://github.com/remotion-dev/skills), version 4.0.535. Their tracked files and `skills-lock.json` preserve the installed snapshot. Project-specific skills provide art direction, reference adaptation and avatar performance. No global agent configuration is changed.
