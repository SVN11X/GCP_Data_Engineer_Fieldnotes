# 0018. Archive questions that do not fit the current exam

- Status: accepted
- Date: 2026-12-22
- Proposed by: the AI tool, after comparing the 269 active imported questions and the 160 original questions with the official exam guide
- Accepted by: owner, in chat on 2026-12-22 ("check whether the questions would be in a real exam, because otherwise they must be taken out", then "take out the ones that would not be in the real exam")

## Context

Google does not publish the real exam questions, so nobody can confirm that a question appears in the exam. The [official exam guide](https://services.google.com/fh/files/misc/professional_data_engineer_exam_guide_english.pdf) is the only public yardstick. Decision 0012 already archives questions in `content/imported-review.json` without touching `content/imported.json`.

## Decision

Archive 17 more imported questions and 12 original ones. The bank now has 252 active and 97 archived imported questions, and 148 active and 12 archived original questions.

| Reason | Questions |
|---|---|
| Topic outside the guide (machine learning theory) | `imp-14`, `imp-18`, `imp-91`, `lab-154` |
| Outdated product behavior or names | `imp-15`, `imp-70`, `imp-90`, `imp-130`, `imp-154`, `imp-272` |
| No defensible marked answer | `imp-69`, `imp-103`, `imp-256` |
| Repeats an active question | `imp-31`, `imp-209`, `imp-211`, `imp-258`, `imp-306` |
| Asks only for a definition | `lab-12`, `lab-48` |
| Only arithmetic, no Google Cloud decision | `lab-80`, `lab-87`, `lab-99` |
| General judgment, no Google Cloud decision | `lab-104`, `lab-111`, `lab-115`, `lab-118`, `lab-124` |
| Evaluates model answers, which the guide does not name | `lab-90` |

A question stays when the guide covers its topic and the answer is defensible today. A renamed product is not a reason to archive.

Original questions carry the mark in `content/curated.json`: `examRelevance`, a reason in English and Spanish, and `timed: false`. The timed pool goes from 124 to 113 questions, which replaces point 4 of decision 0012. A saved session that holds an archived question still opens complete.

`imp-215` and `imp-322` stay because the guide names data sharing and warehouse migration. Original questions that practice the same decision with another scenario also stay. Two scenarios on one topic are practice, not a copy. `lab-60` stays because a transfer time decides how to migrate. `lab-37` and `lab-38` stay because the guide names preparing data for feature engineering, training and serving.

The lesson `ml-evaluation` stays as background reading but has no active question, because the guide does not name model metrics. The page says so and links to practice. A 50-question session of a single level no longer fits the pool. The current app does not offer it, only the old scripts under `src/scripts/` do.

## Alternatives considered

- Deleting the records. Rejected because the original bank must stay byte for byte, and archiving is reversible.
- Archiving every question that repeats a topic. Rejected because it removes useful practice on topics that the guide names.

## Consequences

Easier: practice time goes to topics in the guide. Harder: the archive needs a new look when Google changes the guide. To undo one, restore its `examRelevance` and remove its reason. Saved answers and bookmarks do not change.
