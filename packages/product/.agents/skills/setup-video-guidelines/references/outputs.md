# Output contracts

Write the two active guides at the project root when this skill is invoked. These templates describe content; don't leave their bracketed placeholders in a claimed completed setup. Omit sections with no useful information or label unknowns plainly.

## VIDEO_GUIDELINES.md

```markdown
# [Product] video guidelines

Updated: [date]. State: [draft / ready for first trial].

## Product and audience
[What it does, for whom, useful benefit, scope and current positioning.]

## Message and voice
[Natural tone, naming, vocabulary, languages, do/avoid examples.]

## Identity and assets
[Colors, typography, accurate logo usage, media paths, aspect ratios, real references.]

## Story and motion
[What to show, one idea per beat, pacing/readability, camera/metaphors, appropriate energy.]

## Formats and sound
[Preferred output/length, layout defaults, caption style and audio preferences.]

## Claims and boundaries
[Known facts/sources, permission limits, illustrative mockups, what must not be promised.]

## Decisions and remaining gaps
[Supplied decisions; clearly provisional defaults; unresolved consequential inputs.]
```

Don't promote one film's copy, hook or anecdotal outcome into a universal brand rule. Don't label a product "ready" if its identity, benefit or assets needed for the requested first film are missing; say "draft" or "ready for template preview".

## OPERATING_GUIDE.md

Include these concrete operations:

1. Read current `product.config.json` and `VIDEO_GUIDELINES.md`; load `product-video`, and `talking-head-video` for recordings. Don't re-interview the brand.
2. Ask only for the new video's objective, format/length, CTA and missing media/facts. Infer reversible style choices from guidelines.
3. Write beat list and facts file. Follow the saved storyboard-review preference, with no extra approval stop unless requested.
4. Build under `src/product/films/<slug>/`, register in `src/product/Root.tsx`, and use local supplied assets. The generic entry is `src/product/index.ts`.
5. Run `check:product`/`typecheck`, inspect stills, watch/listen to a preview and export. List actual relevant commands from `package.json`, not invented scripts.
6. Capture timestamped feedback in a film handoff. Change the global guide only for explicit ongoing preferences; record their source/date.
7. Explain profile switching: root files are active, `products/<slug>/` holds records/snapshots. Update active copies deliberately; this is not an automatic multi-product runtime.

List dependencies/limitations separately from product style: Node/npm and FFmpeg; whisper/model downloads for transcription; macOS/Xcode for inherited video face detection; actual recordings; any optional authorized services. System fonts and the neutral preview require no private services. Visual review must be reported as pending if a renderer cannot launch.

## setup.json

Use a compact record like:

```json
{
  "schemaVersion": 1,
  "productSlug": "trailcup",
  "updatedAt": "YYYY-MM-DD",
  "status": "draft",
  "answeredTopics": ["product", "audience", "visual-style"],
  "decisions": [
    {"topic": "visual-style", "value": "cream and green", "origin": "user", "source": "Current setup answers", "date": "YYYY-MM-DD"}
  ],
  "provisionalDefaults": ["silent preview"],
  "unresolved": ["Actual product photograph"],
  "capabilities": {"configChecked": false, "renderChecked": false},
  "limitations": []
}
```

Use actual dates and provenance. Status refers to completeness, not user approval. Use "user", "supplied-source" or "agent-default" origins. Record validations only after they run. Preserve useful earlier answers and unrelated profile keys. Don't store API tokens, full private recordings, or credentials in this record.

## Runtime mapping

`product.config.json` supports `product` (name, audience, description, url), `brand` (background, textColor, mutedColor, accent, fontFamily, logo), and `video` (hook, featureHeadline, featureDescription, featureImage, proof, cta, locale, direction, secondsPerBeat). The current schema/limits in `src/product/config.mjs` are authoritative.

Brand colors need six-digit hex strings. Logo/featureImage need an existing image under `public/products/<slug>/`, or null. Set proof null when unsupported; otherwise include text, source and checkedAt. Preserve long positioning, additional facts, sound/review preferences and references in the guides/profile, not invented runtime keys.
