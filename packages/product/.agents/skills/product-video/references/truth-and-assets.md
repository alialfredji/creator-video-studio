# Facts and assets

Create a film-local facts file before claim-bearing scenes. Record text/value, source, date, whose result it is, scope and permission where relevant. Use supplied documentation/screenshots/recordings or connected data, without requiring any particular vendor/database.

```json
{"id":"feature","text":"Export a PDF","source":"Supplied documentation, export section","checkedAt":"YYYY-MM-DD","scope":"Current paid plan"}
```

Quote accurately. Don't turn one customer's result into a promise for everyone. Counters must stop at the true value; `src/lib/format.ts` truncates abbreviated values rather than rounds up. Omit unsupported proof.

Use actual product media. A conceptual mockup may illustrate an idea but must not masquerade as actual output/analytics. Use a supplied accurate logo, otherwise a text wordmark. Preserve product spelling and tone. Place assets in `public/products/<slug>/`; `staticFile()` paths are relative to `public/`. Verify files exist before render. Load custom fonts explicitly and check their licence before reusing archived fonts.

Record sources/licences for third-party photos, music and sound. Use only assets appropriate for the authorized use. Keep private customer data and credentials out of a new marketing film/config by default.

The archived production manifest/cloud bucket is not a generic asset source. `pull-assets:examples` is only for source-brand examples; each new product supplies its own media.
