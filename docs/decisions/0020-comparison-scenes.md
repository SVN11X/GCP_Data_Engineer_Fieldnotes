# 0020. Draw the other five comparisons, with Noto Emoji objects

- Status: accepted
- Date: 2026-12-23
- Proposed by: the AI tool
- Accepted by: owner, in chat on 2026-12-23 ("yes, generate them", with permission to use images from the internet)

## Context

Decision 0019 drew the key card building. Five more lessons explain an idea with a comparison: a road and a key, a kitchen, a library, an orchestra and a supermarket.

## Decision

1. Draw them in `src/app/components/LessonScenes.jsx` with the same frame, numbers and text list as the building. Each number matches one part of the real system.
2. Use 12 objects of Noto Emoji release v2.042, copied unchanged into `assets/icons/noto/`. In that release the readme and the license file both say Apache 2.0. In later releases they disagree.
3. The scenes load only when a lesson shows them.

## Alternatives considered

- Photos from the internet. Rejected because they cannot number the parts, do not follow the theme and each needs its own license.
- Images made by a generative model. Rejected because they often draw wrong details, and no such tool is in the standards radar.

## Consequences

A comparison added to a lesson later has no picture until someone draws it. The star schema of `warehouse-model` was drawn on 2026-12-24 with the same frame, because its name describes a shape. To undo, remove the entry of the scene in `LessonScenes.jsx`.
