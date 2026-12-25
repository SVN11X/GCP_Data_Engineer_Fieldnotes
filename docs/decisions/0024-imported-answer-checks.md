# 0024. Score the imported answers that the official documentation supports

- Status: accepted
- Date: 2026-12-24
- Proposed by: the AI tool, after finding that 228 of the 252 active imported questions had an unreviewed answer
- Accepted by: owner, in chat on 2026-12-24 (approved checking the 228 answers against the official documentation). Counting the confirmed ones in the score is part of the proposal and is open for review in the pull request.

## Context

Only 185 of the 422 practice questions had a score. The rest showed one option as correct while nobody had checked it.

## Decision

1. Each checked question has a `keyCheck` in `content/imported-review.json`: a verdict, a date and, when confirmed, the official pages. `content/imported.json`, its source keys and its review labels do not change.
2. AI reviewers chose an answer from the documentation first and only then compared it with the key. The verdict is `confirmed` when both agree and the pages support it. Everything else is `doubtful`.
3. Confirmed questions count in the score and link to their pages. This replaces the last sentence on scoring in decision 0017 for these questions. Doubtful ones stay unscored and say that the answer is not confirmed.

The result is 147 confirmed and 81 doubtful. A second reading by the main AI session compared every confirmed answer with the reviewer's reason and the page it links to. It moved three to doubtful and corrected two sets of links. A script opened every link, and one page that no longer exists was removed. No key was changed: `imp-268` looked wrong to the first reviewer, but more than one option can be defended, so it is doubtful.

## Alternatives considered

- Marking the questions as reviewed in `content/imported.json`. Rejected because that file stays byte for byte.
- Changing the keys of questions where the reviewer preferred another option. Rejected because the documentation did not settle them.

## Consequences

Easier: 332 of 422 practice questions have a score. Harder: the check was done by AI, so a mistake is possible, and the products change with time. To undo one, remove its `keyCheck`.
