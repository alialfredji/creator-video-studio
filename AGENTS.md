# Creator Video Studio

This is a multi-brand workspace. Modern Builder is one collection, never the default identity for another project.

## Start each job

1. Read README.md, docs/IMPLEMENTATION_PLAN.md and the chosen project's project.json and BRIEF.md.
2. Use `npm run examples` to discover working projects. Preserve unrelated projects and source collections.
3. Read the referenced brand profile if present. Ask only for missing facts that affect the requested video. A fictional demo is not evidence for real marketing claims.
4. Choose a mode: product, explainer, talking-head or modern-builder. Use `npm run create -- <slug> --from <example>` for a separate project. Never switch brands by silently overwriting root configuration.
5. Keep story, assets, source evidence, decisions and feedback with that project. No fabricated metrics, endorsements or product capabilities.

## Capabilities and boundaries

The neutral renderer is packages/product/src/studio/index.ts. Product-specific legacy code and examples remain intact. The Modern Builder collection has its own entry and assets to preserve its visual identity. Root commands route projects to the correct entry; there is no shared browser project dashboard yet.

Use packages/product/.agents/skills/product-video for production craft and packages/product/.agents/skills/talking-head-video for recordings. Use packages/modern-builder/.agents/skills/studio-motion, reference-to-motion and avatar-performance for that collection. These inherited skills describe their original package: translate paths relative to the package and use the root project commands. Their old active-config switching rules do not replace the project isolation above. Historical HANDOFF files are reference material, not current instructions.

## Delivery

Run `npm run check`, render a still and a preview, inspect the output, and run `npm run verify -- <slug> --preview` (or without --preview for a final export). Report exactly which compositions were rendered and which visual/audio review remains. Successful bundling is not a finished-video claim.

Record new work and remaining milestones in docs/IMPLEMENTATION_PLAN.md. Keep licenses and asset provenance. Do not publish videos or call paid generation services without authorization. GitHub changes and video distribution are separate actions.

Use Node 24+, npm and FFmpeg. Agent-side RTK/context-mode are optional for other users; follow local workspace rules when installed. Never commit credentials or private recordings. Raw takes and rendered output are ignored by default.
