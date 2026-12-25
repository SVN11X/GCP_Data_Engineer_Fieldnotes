# 0027. Keep the startup catalog under its limit by writing shared values once

- Status: accepted
- Date: 2026-12-24
- Proposed by: the AI tool, while it added lessons and practice questions
- Accepted by: owner, in chat on 2026-12-25

## Context

Decision 0003 limits the startup catalog, `assets/data.js`, to 240,000 bytes. Eight lessons with new sections and 28 practice questions took it over that limit twice.

## Decision

1. The limit does not change.
2. The catalog keeps only the status and the date of each lesson review. The scope arrives with the full lesson.
3. Seven values that almost every authored question shares, such as its origin and its review status, are written once. The file fills them in again when it loads, so the code that reads the catalog sees the same data.

## Alternatives considered

- Raising the limit. Rejected because it is the owner's rule and there was data to save.
- Removing the text of the questions from the catalog. Rejected because the question list shows it at once.

## Consequences

Easier: the file goes from more than 240,000 bytes to about 216,000 with 28 more questions. Harder: a new value shared by all questions must be added to `authoredDefaults` in `scripts/build.mjs` to save its space.
