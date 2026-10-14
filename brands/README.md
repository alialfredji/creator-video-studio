# Brand profiles

A brand profile is reusable context for an agent: audience, positioning, tone, visual preferences, asset sources and factual boundaries. Runtime settings stay inside each project's project.json so switching brands cannot silently change another video.

Start with brand-template.md. Save a named copy and reference it with a brandProfile field in the project. That field is context only in v0.1; it does not automatically merge settings into the renderer. An agent should copy approved values into the project and record the source. Different campaigns can intentionally use different styles.
