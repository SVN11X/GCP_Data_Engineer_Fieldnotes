# 0025. Keep the imported questions published

- Status: accepted
- Date: 2026-12-24
- Proposed by: the AI tool, which listed three options
- Accepted by: owner, in chat on 2026-12-24 (chose to leave them as they are)

## Context

Reviews kept asking whether the 349 imported questions should stay on the public site, because their origin is not confirmed. The owner states that they collected them from forums. The records in `content/imported.json` link to ExamBase.

## Decision

The 349 questions stay published and their records do not change. The owner takes responsibility for this choice. Audits and reviews do not raise it again unless the owner asks or a new fact appears, such as a removal request.

## Alternatives considered

- Adding the forum links in a separate file. Not chosen by the owner.
- Removing the questions from the public site. Not chosen by the owner.

## Consequences

Easier: the question is closed. Harder: the origin stays unconfirmed, so the site does not claim that these questions are original or free of real exam content.
