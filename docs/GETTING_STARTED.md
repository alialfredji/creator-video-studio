# Getting started

## The quickest way

Open this repository with your coding agent and say:

> Help me make my first video. Check the setup, show me which examples are ready, then duplicate the closest example. Ask only for the missing facts. Give me a short preview before making a final export.

You supply the idea, real product facts, any logo/screenshots/footage, and feedback. The agent handles files, timing and rendering. You can still edit the project yourself.

## One-time setup

1. Install Node 24 or newer. If you use nvm, run `nvm install` and `nvm use` in this folder. Check `node --version` if the doctor reports an older version.
2. Install FFmpeg, including ffprobe. On macOS with Homebrew, `brew install ffmpeg` supplies both.
3. Run `npm ci` in the repository root. This installs both collections using one lockfile.
4. Run `npm run doctor`. It checks the runtime, installed renderer, FFmpeg and each example's required assets.
5. Run `npm start`. Pick a ready example. If the menu is not interactive, use `npm run studio -- software-launch` directly.

No cloud credentials are needed for the neutral examples. A browser download on the first render needs internet access. Basic previews are intentionally silent.

## Optional setup

| Want to use | Setup |
|---|---|
| Modern Builder portrait films | `npm run setup:modern-builder`; downloads the recorded music source and prepares audio |
| Your recorded speech | FFmpeg; see RECORDINGS.md for import and caption timing |
| Automatic transcription | whisper.cpp and a model downloaded by inherited ingest; allow disk space and first-run time |
| Automatic face analysis | macOS with Xcode command-line tools; used by inherited ingest, not the basic manually framed composition |
| AI voice, audio enhancement, generated media | Optional inherited/advanced tools; no universal integration configured in v0.1 |

## Start a real project

Run `npm run create -- my-launch --from software-launch`. This creates `projects/my-launch/project.json` and `BRIEF.md`. Fill in audience, one outcome, real facts, CTA and assets. Change the fictional product name and demo URL before distribution.

The project can use `vertical`, `wide` or `square` format. Always inspect the new layout; changing dimensions is not a substitute for editorial review. Modern Builder's existing compositions have fixed authored formats.

Place logos and product images under `packages/product/public/products/<your-slug>/`. In JSON, use a path such as `products/my-launch/logo.png`, without `public/`. Supported product images are PNG, JPEG, WebP or SVG. Fonts must actually be installed or loaded by the composition; a font name alone does not bundle a font.

## Review loop

1. Open Studio and scrub the full timeline.
2. Export a preview: `npm run preview -- my-launch`.
3. Check text size, cropping, transitions, final CTA and sound if present.
4. Record specific feedback in the brief: “hold the benefit longer” or “replace scene two with the actual screen.”
5. Export the final file and run verification.

Technical verification checks the encoded file. It cannot judge whether the story is good or the narration sounds right. Inspect the video before posting it.

## Common problems

- **Node version error:** activate Node 24+ in the same terminal running npm.
- **Missing recording:** the recording starter is deliberately empty. Supply your own footage and update the path/duration.
- **Missing portrait music:** run the Modern Builder setup command with network access.
- **Old copy in Studio:** stop and restart the root Studio command; project props are passed as a saved snapshot.
- **Missing images:** check the package's public folder and the project-relative asset path.
- **Browser launch error:** capture the exact renderer error and run the dependency/browser check on the same machine. The upstream product repo had a Chromium SIGTRAP failure in its preparation environment; do not assume it reflects your current machine.
- **An archived film fails:** it may reference private source media or draft imports. Start with the supported catalog and adapt archived techniques deliberately.
