# Product and neutral collection

Read ../../AGENTS.md first. Its unified project workflow supersedes the original routing below. The active unified entry is src/studio/index.ts; use root project commands and projects/<id>/project.json instead of switching the legacy product.config.json. UPSTREAM_AGENTS.md preserves the original guidance. The inherited skills remain useful for craft, with paths resolved from this package. Brand profiles live under ../../brands and briefs under ../../projects. The following text describes the original standalone workflow only.

Read `product.config.json` before copy or scenes. Use the current product's audience, positioning, identity, claims and assets.

Read active `VIDEO_GUIDELINES.md` and `OPERATING_GUIDE.md` when present. Follow the latest user direction over stored defaults. If those files are absent or a product switch is requested, use the setup skill; do not repeat brand onboarding for an ordinary video request with usable context.

- Load `.agents/skills/setup-video-guidelines/SKILL.md` for first setup, guideline updates, product switches and the operating workflow. It asks only missing questions and writes reusable project context.
- Load `.agents/skills/product-video/SKILL.md` for product films, explainers, ads, B-roll and rendering.
- Also load `.agents/skills/talking-head-video/SKILL.md` for recordings, voice-overs and captions.
- Claude Code uses the same files linked under `.claude/skills/`; `CLAUDE.md` points here.

The active entry is `src/product/index.ts`. Add new films under `src/product/films/` and register them in `src/product/Root.tsx`. Default dev/render commands use that entry.

`src/films/`, `src/kit/`, `src/lib/`, `HANDOFF.md` and `dev:examples` preserve historical examples. Some contain old branding, personal preferences, private media and draft imports. Use techniques, not old product instructions. Adapt tokens/logos/data before reuse.

Run `check:product` and `typecheck`, inspect stills and a preview before declaring a finished film. Never invent proof/commit credentials. Keep sources, decisions and feedback with the new film. Respect authorization for external publication/sharing.
