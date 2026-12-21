# 0011. Combined Fumadocs/Linear, Brilliant and System Design Explainer redesign

- Status: accepted
- Date: 2026-12-21
- Proposed by: the AI tool, after browser UX audit and real-world reference comparison
- Accepted by: owner, in chat on 2026-12-21

## Context

Real browser testing at 360 px and 1280 px (light and dark modes) exposed severe learning and usability defects:
- Six competing primary calls to action on `#home`, plus a 3-row mobile topbar (157 px) and a mobile navigation drawer buried beneath `.topbar` (`z-index: 20 < 21`).
- Individual lessons stretched to 5,759 px on desktop and 9,611 px on mobile with six nested borders before the first paragraph and three diagrams stacked before the core explanation.
- Diagram step explanations rendered 850 px below the `Next ->` button, arrows overlapped card borders on mobile, seven of thirteen sidebar links repeated the same open-book icon, and three IAM diagram nodes repeated the same shield icon.
- The `least-privilege` simulator displayed contradictory `Blocked` and `Allows` labels in its initial `Project Owner` state.
- A four-color Google stripe in `.topbar::before` violated the non-affiliation rule in `DESIGN.md`.

## Decision

1. **Calm editorial shell (Fumadocs / Linear):** Remove the four-color Google stripe, raise the mobile drawer above `.topbar` with a clean backdrop and close button, collapse secondary controls into a single tidy bar on desktop and compact bar on mobile, and replace repeated sidebar icons with distinct Material Symbols SVGs (Apache 2.0) imported from `gcp-pptx-template`.
2. **Typography upgrade (2 families):** Self-host Latin + Spanish WOFF2 subsets of `Plus Jakarta Sans` (UI and prose) and `Roboto Mono` (code and timers) under SIL OFL 1.1 from `gcp-pptx-template`, replacing system-sans and `Caveat` callout styling for sharp legibility.
3. **Brilliant-style step-by-step lesson flow:** Present every lesson in 4 focused steps (`1. Context & visual`, `2. Core decision`, `3. Try it & trap`, `4. Exam practice`) with a single `Full page` view toggle so learners see one idea per screen instead of a 9,600 px wall of text while keeping every section accessible.
4. **System Design Explainer diagram polish and 2026 GCP icons:** Upgrade `assets/icons/gcp/` with the official 2026 Core (4-color) and Category (2-color) Google Cloud SVGs plus distinct Material Symbols concept icons (`ms-person`, `ms-vpn_key`, `ms-shield_lock`, `ms-sensors`, `ms-warning`). Move the diagram step explanation directly under the `Previous / Next / Reset` bar, flatten mobile wrapper padding, add a side gutter for vertical routing, soften dark-mode icon tiles, and fix the contradictory `least-privilege` simulator state.
5. **Accessibility and contrast fixes:** Fix every axe-core `serious` violation (`label-content-name-mismatch`, `.mission-number`, `.choice-letter`, inline `.verify-line` links, disabled checked radio indicator, heading order `h1 -> h2`, and orphaned punctuation after inline vocabulary buttons).

## Alternatives considered

- Pure Brilliant single-card wizard without full-page reading view. Rejected because experienced candidates reviewing in 1 to 2 hours also need fast scanning.
- Pure documentation layout (Fumadocs/Stripe only). Rejected because long walls of prose hurt focus for learners with attention deficit.

## Consequences

Easier: learners know what to click first, read one focused step at a time, see diagram explanations right next to step buttons, and recognize current 2026 GCP service icons. Harder: new WOFF2 fonts and SVG icons must stay credited in `docs/credits.md` and `src/credits.html`, and initial payload must stay below 500,000 bytes. To undo, revert `src/styles/`, `src/scripts/` and `DESIGN.md` to the prior commit.
