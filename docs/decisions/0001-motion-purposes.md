# 0001. Motion purposes

- Status: accepted
- Date: 2026-11-08
- Proposed by: Claude Code (improvement plan item 16)
- Accepted by: owner (provisional on 2026-11-26, pending pilot review)

## Context

The standard's web profile uses the "rich" motion option. Every animation needs a written purpose, may animate only transform and opacity (plus paint-only background effects), must have a pause control if it moves for more than 5 seconds, and must respect `prefers-reduced-motion`. DESIGN.md says motion only teaches or gives feedback, stays calm and has no sound. Nothing here has been checked in a browser yet.

## Decision

Add four small animations in `dist/assets/styles.css` and `dist/assets/lesson-block.js`. Everything else stays still.

| Animation | Purpose | Duration | Animates | Stop or pause rule | Reduced motion |
| --- | --- | --- | --- | --- | --- |
| Data flow dots on the lesson diagram | Show the direction data takes from each source node to its target | 1.6 s per pass, 3 passes, 4.8 s in total | `transform` of one SVG circle per edge | Stops by itself after 3 passes, under 5 s. A "Pause data flow" button (aria-pressed, 44 px target) pauses and resumes, and "Play data flow" restarts it | No movement. Dots rest at the target and the button is hidden, because there is nothing to step |
| Button press and hover | Confirm that a press registered | 100 to 150 ms | `transform: scale(.98)` on press, background and border color on hover, on `.button` and `.lb-choice` | Finishes in 150 ms | Transitions and scale removed |
| Quick check answer | Make a correct answer feel calm and clear | 150 ms | Background and border color, feedback text `opacity` | Finishes in 150 ms. A wrong answer gets no extra animation, only the existing dashed border and text | Transitions and fade removed |
| Key fact marker sweep | Draw the eye to the one fact to remember when a block opens | 600 ms, once | `background-size` of the highlighter gradient (paint only, no layout) | Plays once per render | Highlighter is fully drawn from the start |

Pass count, stop and reduced-motion behavior live in the pure functions `flowPlan`, `flowNext` and `flowLabel`, covered by `tests/lesson-block.test.mjs`. The existing global reduced-motion rule in `styles.css` also cancels animations and transitions.

Deliberately not animated: page and route transitions, scrolling effects, parallax, looping or idle motion, shaking or red flashes on a wrong answer, celebration effects for a correct answer, progress and score counters, hero and background decoration, and any sound.

## Alternatives considered

- No motion at all. Simplest, but data direction is a core idea in pipeline diagrams and a short pass teaches it better than arrows alone.
- A continuous looping flow with a pause button. Rejected because it competes for attention, which is a stated priority to avoid.
- SVG `animateMotion`. Rejected because pausing it needs extra scripting, while CSS `animation-play-state` is simple.

## Consequences

Easier: diagrams explain direction without extra text, and each animation has a stated purpose to review. Harder: the lesson block has a small amount of state (`data-flow`). To undo, delete the "Motion set" block at the end of `styles.css` and the flow code in `lesson-block.js`. Pending: a manual check in a real browser, including reduced motion.

## Amendment, 2026-11-26

Approved by the owner in chat on 2026-11-26 for dynamic visual learning (decision 0009). All additions animate only `transform` and `opacity`, pause cleanly and stop under `prefers-reduced-motion`:

| Animation | Purpose | Duration | Animates | Stop or pause rule | Reduced motion |
| --- | --- | --- | --- | --- | --- |
| Cloud Building conveyor, file crates, worker gears and IAM pulses | Show how raw files enter Cloud Storage, pass IAM gates, run through Dataflow workers and land in BigQuery | Continuous loop (2.4 to 4 s cycles) | `transform` and `opacity` | Dedicated "Pause animation" / "Resume animation" toggle button (`aria-pressed`) | All building animations stop in a clear static resting state and the pause button hides |
| Redesigned lesson diagram packets | Show data traveling across spacious 56+ px paths without overlapping arrowheads | 1.8 s per pass, 3 passes | `transform` and `opacity` | Stops after 3 passes, with Play/Pause button | Dots rest quietly at target gate before arrowhead |
| Action simulator packets, rogue bolts and IAM shields | Show cause and effect when testing broad Project Owner vs least-privilege or broken routes | 0.9 to 1.4 s per action | `transform` and `opacity` | Triggered only by user action, plus Reset button | Outcome shields and resource states appear immediately without travel |

## Amendment 2, 2026-11-26

Owner instruction after live visual review: remove all manual Play/Pause animation buttons from lesson diagrams, architecture diagrams, missions and the interactive Google Cloud Project blueprint so learners see data flow immediately and continuously without extra controls competing for attention. Exception from the `AGENTS.md` 5-second pause-control rule recorded here: continuous (`infinite`) transform/opacity packet loops run automatically across all visual diagrams with no on-screen pause button, while `@media (prefers-reduced-motion: reduce)` immediately halts every continuous animation. To restore per-diagram pause buttons, revert this amendment and re-enable the toggle button controls in `lesson-block.js` and `visual-stage.js`.

## Amendment 3, 2026-11-26

Owner instruction updating diagram animation rules: remove decorative loops (fake bars, bouncing crates, spinning gears) across all diagrams. Retain only subtle directional `stroke-dashoffset` dashes on data-plane edges (respecting `prefers-reduced-motion: reduce`), `opacity` / border Focus + Dim transitions (`100%` active vs `32%` dimmed) and `Previous / Next / Reset` step-by-step guided controls in `diagram-engine.js`.

## Amendment 4, 2026-12-21

Mental Model Studio step transition in `src/app/components/MentalModelStudio.jsx`:

| Animation | Purpose | Duration | Animates | Stop or pause rule | Reduced motion |
| --- | --- | --- | --- | --- | --- |
| Guided stepper tab panel transition | Signal step change when switching between the three core pillars | 160 ms | `opacity` and `transform` (`translateY`) | User-triggered only on tab click or keyboard arrow selection | Instant switch via `<MotionConfig reducedMotion="user">` and CSS media rule |
