# 0018. Archive imported questions that do not fit the current exam

- Status: accepted
- Date: 2026-12-22
- Proposed by: the AI tool, after comparing the 269 active imported questions with the official exam guide
- Accepted by: owner, in chat on 2026-12-22 ("check whether the questions would be in a real exam, because otherwise they must be taken out")

## Context

Google does not publish the real exam questions, so nobody can confirm that a question appears in the exam. The [official exam guide](https://services.google.com/fh/files/misc/professional_data_engineer_exam_guide_english.pdf) is the only public yardstick. Decision 0012 already archives questions in `content/imported-review.json` without touching `content/imported.json`.

## Decision

Archive 13 more questions. The bank now has 256 active and 93 archived imported questions.

| Reason | Questions |
|---|---|
| Topic outside the guide (machine learning theory) | `imp-14`, `imp-18`, `imp-91` |
| Outdated product behavior | `imp-15`, `imp-154`, `imp-272` |
| No defensible marked answer | `imp-69`, `imp-103`, `imp-256` |
| Repeats an active question | `imp-209`, `imp-211`, `imp-258`, `imp-306` |

A question stays when the guide covers its topic and the answer is defensible today. A renamed product is not a reason to archive.

These stay with some doubt: `imp-31` (same decision as `imp-143`, different text), `imp-70`, `imp-90`, `imp-130`, `imp-215` and `imp-322`.

## Alternatives considered

- Deleting the records. Rejected because the original bank must stay byte for byte, and archiving is reversible.
- Archiving every doubtful question. Rejected because it removes useful practice on topics that the guide names.

## Consequences

Easier: practice time goes to topics in the guide. Harder: the archive needs a new look when Google changes the guide. To undo one, restore its `examRelevance` and remove its reason. Saved answers and bookmarks do not change.
