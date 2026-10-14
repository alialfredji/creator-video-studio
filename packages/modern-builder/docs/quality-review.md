# Production review

Reviewed 14 October 2026.

## Delivered outputs

`out/scattered-to-system.mp4` is the 1920 × 1080 H.264 master with stereo AAC. The video stream contains exactly 900 frames at 30 fps, giving 30 seconds of picture. The container reports about 30.016 seconds because of AAC framing. The render manifest records effective brand, closing copy, and audio props.

`out/poster.png` is a closing-shot cover. `out/stills/` contains fifteen review frames spanning the opening, dive, gathering, task flow, return, and final frame. Outputs are ignored by Git and recreated with the documented commands.

## Checks completed

- TypeScript and ESLint passed.
- Four production tests passed: contiguous story timing, valid review and cue positions, complete audible stereo audio without sample clipping, and local graphics and font availability.
- Both project-specific agent skills passed the skill-creator validator.
- Export verification passed duration, dimensions, 900 frames, frame rate, H.264 pixel format, stereo AAC, and a complete error-free decode.
- An export scan found no black intervals. The measured audio peak was −4.5 dBFS and average sample level was −20.4 dBFS; these are sample-level measurements, not LUFS targets.
- Remotion Studio loaded the composition and local fonts, with no failed images.
- Browser playback of the moving preview reached its end without a media error. The master’s closing section was also played in the browser.
- A fresh source archive installed with `npm ci` on Node 24.19.0, then passed setup, linting, and all four tests. The rebuilt soundtrack was byte-identical to the shipped audio.

## Visual review and corrections

Reviewed key rendered frames and a contact sheet across the moving preview. Corrected a background plate edge exposed during the dive, removed the surface ripple from the submerged view, and widened the final loop so its first label is fully visible. Re-rendered the master and review frames after these corrections.

The shared world preserves continuity across story beats. Task capsules collapse into the workflow; the traveling token reaches Done and the closing loop makes repeatability visible. The full-resolution closing frame retains the takeaway.

## Practical limits

The mascot is a layered cutout with translation, rotation, scale, water overlap, and lighting treatments. It has no articulated paddling or facial rig. Water motion combines a still plate, camera movement, particles, and surface overlays. These are the main differences from the more articulated reference.

The score was checked for duration, signal, and clipping. Subjective listening on speakers or headphones and playback on a phone were not performed. The included CI workflow was not run on GitHub; the clean-install check was performed locally on macOS.
