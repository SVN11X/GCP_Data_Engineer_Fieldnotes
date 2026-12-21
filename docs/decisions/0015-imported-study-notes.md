# 0015. Separate 2026 study notes and per-choice feedback for imported questions

- Status: accepted
- Date: 2026-12-21
- Proposed by: the AI tool, after owner approval to enrich active imported questions
- Accepted by: owner, in chat on 2026-12-21

## Context

The 349 preserved records in `content/imported.json` must remain byte-for-byte unchanged (`content/imported-preservation.json`, decision 0012). Across the 269 active imported questions, 239 retained `status: "unreviewed"`, 22 lacked any `sourceExplanation`, none provided per-choice `why` feedback explaining why each option is right or wrong, and none consistently bridged legacy service names to 2026 Google Cloud terminology.

## Decision

1. **Per-domain overlay files (`content/imported-explain-d1..d5.json` and `content/es/imported-explain-d1..d5.json`):** Store a 2026 study summary and concrete per-choice explanations (`Correct.` / `Incorrect.` in English and hash-stamped `Correcta.` / `Incorrecta.` in Spanish) outside `content/imported.json` for all 269 active imported questions.
2. **Preserve source metadata cleanly (`src/app/store.js` and `src/app/views/PracticeView.jsx`):** `applyImportedReview()` and `esStudyNote()` merge `studySummary` and per-choice `why` on demand in `PracticeView` while rendering the "Study note (2026 review)" box separately above the labeled "Imported source rationale". Neither `sourceAnswer` nor `sourceExplanation` nor `answer` is mutated.
3. **Demand-loaded static payloads (`scripts/build.mjs`):** Validate all 10 files via `scripts/imported-explain.mjs` at build time and emit `dist/data/imported-explain/domain-<N>.json` and `dist/data/es/imported-explain/domain-<N>.json`, leaving startup critical-path bytes untouched.

## Alternatives considered

- Editing `content/imported.json` directly to populate `explanation` and `choices[].why`. Rejected because it violates the SHA-256 preservation non-goal.
- Bundling all 269 explanations into `content/imported-review.json`. Rejected to keep `imported-review.json` small on non-ES or cross-domain metadata fetches and split payloads per domain cleanly.

## Consequences

Easier: learners get per-option feedback and 2026 service bridges on every active imported question in both English and Spanish, including the 22 questions whose archive records omitted explanations. Harder: future edits to English `imported-explain-d<N>.json` require matching SHA-256 hash updates in `content/es/imported-explain-d<N>.json`, enforced by `scripts/build.mjs` and `tests/imported-explain.test.mjs`. To undo, delete `content/imported-explain-d*.json`, `content/es/imported-explain-d*.json`, and `scripts/imported-explain.mjs`, and revert the overlay fetch in `PracticeView.jsx`.
