# 0021. Order the lessons for a newcomer, not by exam domain

- Status: accepted
- Date: 2026-12-24
- Proposed by: the AI tool, after a read of the site as a newcomer
- Accepted by: owner, in chat on 2026-12-24

## Context

The lessons followed the order of the official exam guide. A newcomer started with permissions, met DNS and firewalls in lesson 2, and reached BigQuery tables in lesson 29. In 25 lessons the ideas after the third one were labelled "Optional", although they cover exam topics such as organization policies, CI/CD and Cloud Logging, and practice questions ask about them.

## Decision

1. `content/route.json` lists the 52 lessons in 8 parts: storage, BigQuery, daily pipelines, live data, security, data lakes and migrations, models and AI, operation. The build fails unless each lesson appears exactly once.
2. The build sorts the lessons of `boot-catalog.json` in that order, so the start button, the next lesson and the new words of each lesson follow it. A view about one domain sorts by exam objective.
3. The basics page leads to the SQL introduction, and that page leads to the first lesson.
4. The folded ideas stay folded, to keep the page short, but the label says that the exam can ask about them.

## Alternatives considered

- Reordering `content/lessons.json`. Rejected because its order follows the exam guide and other generated files use it.
- A second route next to the exam order, with a switch. Rejected because a newcomer cannot judge which one to choose. The domain filter already gives the exam order.
- Opening every folded idea by default. Rejected because long pages work against the attention goals in `docs/goals.md`.

## Consequences

Easier: a newcomer meets storage and tables before the pipelines and permissions that use them. Saved progress is not affected, because it stores lesson ids. Harder: a new lesson must also be added to `content/route.json`. Practice questions can use words that the route has not taught yet, so the build writes `dist/data/lesson-later.json` with the questions that use a word of a later lesson, and the lesson shows them in a second group, "For later". Words that no lesson teaches do not count, because waiting would not help. To undo, remove the route file and its use in the build and in the lesson views.
