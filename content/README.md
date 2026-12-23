# content

Editable knowledge source of the study site: lessons, questions, glossary, the Spanish interface dictionary (`i18n-es.json`), services, sources and verification records. `scripts/build.mjs` reads these JSON files and writes the public catalog into `dist/`.

The 349 owner-supplied imported questions live in `imported.json`. Never remove or edit them without a new explicit owner instruction (see `AGENTS.md`). Additional 2026 study summaries and per-choice explanations for active imported questions live separately in `imported-explain-d1.json` through `imported-explain-d5.json` and under `es/`. When official docs contradict an imported key, `imported-review.json` holds the corrected `reviewedAnswer` with its `evidence` links, and the site shows both keys (decision 0017).

- `glossary.json`: every term with its definition in English and Spanish. `match` lists the words that lessons link to that definition.

- `basics.json`: the page a newcomer reads before the first lesson. Its `terms` must exist in the glossary.

- `captions/`: WebVTT captions for the clips in `assets/video/`. The build copies them to `dist/assets/video/`.

- `diagrams/`: Mermaid sources. `npm run diagrams` renders them to `assets/diagrams/`.
