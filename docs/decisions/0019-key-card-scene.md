# 0019. Draw the key card building in the IAM lesson

- Status: accepted
- Date: 2026-12-23
- Proposed by: the owner
- Accepted by: owner, in chat on 2026-12-23 ("why was a picture of the building not considered")

## Context

The first idea of the IAM lesson says "think of a building with key cards", but the learner had to imagine it. Decision 0008 keeps decorative illustrations out because they add noise. This picture is not decoration. It carries the three parts of a permission.

The lesson diagrams also had Previous and Next buttons. In 39 lessons they repeated the text of the box. In the other 13 they hid useful notes.

## Decision

1. Draw the building as an SVG in `src/app/components/BuildingScene.jsx`. A person (principal) shows a card (role) that opens one door (resource) while two stay locked. The numbers in the drawing match a text list next to it.
2. Keep it static, with the colors of both themes and a text alternative.
3. Remove the Previous and Next buttons from the lesson diagrams and show their notes under the diagram.

## Alternatives considered

- A stock photo of a building. Rejected because it cannot show which door opens, does not follow the theme and needs a license.
- A picture for every comparison. Left for the owner to decide after seeing this one.

## Consequences

A new scene needs the same test: it must show a relation that the text explains. To undo, remove the component and its use in `MentalModelStudio.jsx`.
