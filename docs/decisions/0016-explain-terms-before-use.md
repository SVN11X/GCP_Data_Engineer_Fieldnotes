# 0016. Explain every term before a lesson relies on it

- Status: accepted
- Date: 2026-12-22
- Proposed by: the AI tool, after a read of all 52 lessons as a newcomer
- Accepted by: owner, in chat on 2026-12-22

## Context

Lessons used words such as BigQuery, slot, shuffle and Spark before explaining them, or never explained them. The glossary had 173 terms, its definitions existed only in English, and no lesson linked to it. The whole glossary also travelled in the startup catalog, although only one page used it.

## Decision

1. **One glossary.** `content/glossary.json` holds the definition of every term in English (`meaning`) and Spanish (`meaningEs`). An entry with a `match` list is linked from lesson text. There is no second list of definitions.
2. **A basics page (`#basics`).** `content/basics.json` explains 12 building blocks and one end to end example. It is not a lesson, so the 52 lessons and their objectives stay as they are.
3. **New words per lesson.** The build writes `dist/data/lesson-terms.json`, which lists for each lesson the terms that appear there for the first time in reading order. The lesson shows them before its content.
4. **Tappable terms.** The first mention of a term in each text opens one shared definition card. It uses the native `popover` attribute, so Escape, outside click and focus return need no library.
5. **A guard.** `tests/terms.test.mjs` fails when a lesson or an original question uses an acronym, a mixed case name or an identifier that the glossary does not explain.
6. **Terms outside lessons.** Practice questions, exam results, the case lab and the service comparison link terms the same way. A running exam does not, because a definition could give the answer away.

## Alternatives considered

- Explaining each term inline in every lesson. Rejected because it makes review slower for people who already know the terms, and the same definition would be copied many times.
- Adding a lesson 53 for the basics. Rejected because lessons map to official exam objectives and the basics do not.
- A tooltip on hover. Rejected because it does not work on touch screens.

## Consequences

Easier: a newcomer can read any lesson without leaving it, and the startup catalog is about 35 KB smaller because the glossary loads on demand. Harder: a new technical word in a lesson needs a glossary entry in both languages. The guard cannot detect ordinary words with a technical meaning, such as "window", so those still need a reader. To undo, remove the basics route, `src/app/components/Terms.jsx`, `src/app/terms.js` and the three files the build writes for them.
