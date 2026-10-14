---
name: setup-video-guidelines
description: Set up or update a product's reusable video guidelines and operating workflow in this project through a short adaptive interview. Use when onboarding a brand/product, defining video style or audience, setting guidelines, switching products, saving preferences, or deciding how agents should create and revise videos later. Do not launch an onboarding interview for an ordinary video request when usable guidelines already exist.
---

# Set up video guidelines

Turn the user's answers and supplied brand material into a practical operating context for future agents. Support any product, service or publication. Create the guidelines when this skill is invoked; adding the skill alone is not an instruction to interview the user now.

## Start with what is known

1. Read `AGENTS.md`, `product.config.json`, `VIDEO_GUIDELINES.md` and `OPERATING_GUIDE.md` if present. Read the chosen product's `products/<slug>/setup.json` when present. Review only supplied/authorized reference material. Treat template placeholders as unknown; don't mistake them for the brand's real preferences.
2. Identify whether the request is first setup, a narrow update, or a product switch. For updates, ask about the changed area only. Never repeat answered questions without a concrete conflict or changed circumstances. For a switch, preserve the old product's context before activating a new one.
3. Summarize known facts and essential gaps in a few lines. Use [interview.md](references/interview.md) to choose questions, not as a form to recite.

## Ask only what matters

Ask at most three short questions per round. Offer two or three clear options plus a free-text path when choices help. Accept a single messy paragraph as answers; extract the useful decisions yourself. Ask the most consequential questions first:

- Product, audience, useful benefit and desired viewer action.
- Brand identity, tone and visual references/constraints.
- Main video formats, supplied assets/recordings, and editing/review preferences.

Make each question easy to answer. Read [examples.md](references/examples.md) for sample answers and video possibilities. For each question, include one short answer example; when the user is unsure, offer two or three concrete alternatives tailored to the known product, explain their practical difference, and suggest a starting point with a reason. Show how to answer, not just a list of abstract labels. Say that copying/adapting an example or answering "not sure—suggest a starting point" is enough.

Ask about outcomes and impressions rather than requiring design/marketing terminology. Translate answers such as "simple, no flashy stuff" into draft operational rules. Present illustrative options as suggestions, not supplied facts or evidence. Never turn an example metric, feature, testimonial, asset or preference into the user's real guideline without grounding it. Don't dump the whole examples library into the interview.

Use existing answers and supplied sources before asking. Offer a sensible draft default for optional choices, label it as provisional, and continue if the user skips them. Don't force a logo, music track, platform, presenter or testimonial. Separate actual facts from preferences and assumptions. Missing proof means omit the claim, not invent it. Ask a follow-up only if an unresolved answer changes the result materially.

If the user asks to proceed with defaults, write a usable draft immediately. If product identity or purpose is still missing, create the neutral documents with explicit unresolved fields and request that essential information; don't market an invented product.

## Create the operating context

Read [outputs.md](references/outputs.md). Write actual project files, not just a chat recap:

1. **`product.config.json`** — current runtime copy, audience, URL, brand tokens, optional real asset paths, language/direction and starter copy. Match the existing schema in `src/product/config.mjs`; don't add unsupported config keys. Keep proof null unless a sourced record exists. Check that required text lengths fit; preserve the longer positioning in the guidelines. Copy/declare supplied local assets only when available.
2. **`VIDEO_GUIDELINES.md`** — durable product/audience/positioning, voice, visual identity, motion/story principles, factual boundaries, format choices and real references. Mark supplied decisions separately from provisional defaults and unresolved needs.
3. **`OPERATING_GUIDE.md`** — the repeatable brief → facts/assets → storyboard → build → visual/audio review → export → feedback cycle, with tested project commands and clear skill routing. Include what's needed from the user, what the agent may infer, and what requires a question.
4. **`products/<slug>/setup.json`** — setup state: stable slug, source/decision provenance, answered topics, unresolved questions, provisional defaults, capabilities/limits and changed date. Use a safe lowercase/digit/hyphen slug. Never store secrets.

Preserve unrelated user edits. Use concise, actionable rules, not generic motivational copy. Don't create a long style questionnaire or redundant documents. Never claim the user approved an agent-chosen default.

For a product switch, first snapshot the current config and the two active guides under `products/<old-slug>/` when identity is known. Load/update the chosen profile, then write its config/guides into the root active files and update its setup record. The renderer reads the root `product.config.json`; saved profiles are not automatically selected by runtime code. Preserve old films/assets and don't overwrite another product's profile. If active/profile copies conflict, use the current user direction and known file provenance; ask if the correct identity is ambiguous.

## Validate and hand over

- Run `npm run check:product` after a config change; resolve unsupported keys/paths/invalid proof, or state precisely what is still missing. A configuration check is not evidence that a claim is true.
- Run `npm run typecheck` after code changes. For an actual film, load `product-video` and follow still/motion/audio review. Don't imply a render succeeded if it did not.
- Verify internal links, active product identity and the commands in the operating guide. Confirm the style rules don't depend on an archived brand's logo, presenter, bucket, account or marketing claims.
- Give a short handover: what is ready, any consequential gaps, and one next prompt. Stop interviewing once there is enough context for a first trial.
- Include two or three relevant video ideas in the handover, with a one-line example brief for each. Distinguish immediately possible previews from ideas needing photos, recordings or verified proof. These are optional possibilities, not required campaigns.
- Save/update the project's files within the requested destination. Commit only task files when authorized; follow the host's persistence rules and report any unavailable remote save. Don't install skills globally or publish anything unless asked.

## Operate later

Future agents should read the active guides before creating a video, ask only for that video's purpose/format/available material, and use `product-video` (plus `talking-head-video` for recordings). Keep per-film facts, decisions and feedback in that film's handoff.

Treat a one-off exception as film-specific. When feedback clearly describes an ongoing preference, update the relevant guideline and setup record with the user's wording/source/date; ask whether it should become a default only when scope is ambiguous. Don't change the whole brand from one experimental hook. Use the latest user direction over stored guidelines and avoid contradicting active config silently.
