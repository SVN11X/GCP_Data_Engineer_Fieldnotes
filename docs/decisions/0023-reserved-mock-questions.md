# 0023. Reserve long cases for the full mock exam

- Status: accepted
- Date: 2026-12-24
- Proposed by: the AI tool, after comparing the mock exam with the official guide
- Accepted by: owner, in chat on 2026-12-24 (approved the four items, including the change in the mock exam questions)

## Context

The mock exam drew 50 questions from 113 that the learner also met in practice, so a score could rise from memory. Their median length was 131 characters and none was longer than 300, against a median of 370 in the active imported questions. Several topics of the guide had no question in the pool, such as ACID, normalization, CI/CD, Firestore, Memorystore and Cloud Logging.

## Decision

1. Add 61 original cases, `lab-183` to `lab-243`, in English and Spanish, about 280 to 450 characters long, each with one reason per option. They follow the weights of the guide. The timed pool goes from 113 to 174 questions, which replaces the pool size in decision 0018.
2. Mark them `mockOnly`. Practice, lessons, search and counts leave them out until a finished mock exam has shown them, answered or blank. After that they behave like any other question.
3. A full exam takes new reserved cases first, then other new questions, then seen ones. A short exam does not use reserved cases that are still new.

## Alternatives considered

- Using the imported questions in the mock exam. Rejected because most have no score and the timed pool is authored by rule.
- Hiding the cases forever outside the mock exam. Rejected because a learner needs to review what they missed.

## Consequences

Easier: the first full mock exam is new for everybody. Harder: the second one has only 11 reserved cases left and fills up with other questions, so more cases are needed for a second fully new exam. To undo it, remove `mockOnly` from the records.
