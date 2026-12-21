# 0009. GCP semantic palette, role icons and interactive scenes

- Status: accepted
- Date: 2026-11-26
- Proposed by: the AI tool, after visual review of localhost:8000 with the owner
- Accepted by: owner, in chat on 2026-11-26

## Context

The previous field-notebook palette painted nearly all light and dark surfaces in similar blue-navy tones. In dark mode, the exam trap card failed text contrast (1.6:1), inline glossary pills clashed with surrounding cards, lesson diagrams had identical boxes with 24 px gaps, and the beginner primer relied on a 1,335 px block of prose telling readers to "imagine a building" instead of showing one. Readers with attention deficit could not distinguish functional sections at a glance.

## Decision

1. **Official Google Cloud Console surfaces and semantic role palette:** Use Google Cloud Console light surfaces (`#f1f3f4` canvas, `#ffffff` elevated cards and navigation, `#dadce0` borders) and Google Cloud Console dark surfaces (`#202124` Google Gray 900 canvas, `#292a2d` sidebar/topbar, `#303134` Google Gray 800 cards, `#3c4043` borders), removing all legacy dark-navy overrides. Color-code every learning element by cloud role using Google Cloud semantic colors (Blue for storage and ingestion, Green for IAM and security, Amber for BigQuery analytics and recall, Red for traps and denied paths, Purple for Dataflow compute and deep dives). Keep the `fieldnotes` mark and non-affiliation notice visible so independence from Google stays clear.
2. **Official Google Cloud architecture SVG icons:** Supersede decision 0008's three-icon cap for educational diagrams and scenes. Bundle 16 official SVGs from the Google Cloud Icon Library (`cloud.google.com/icons`) in `assets/icons/gcp/`, credited in `src/credits.html` and `docs/credits.md` with Google LLC trademark attribution, rendered inside rounded icon tiles beside visible labels in lesson diagrams, architecture views, quick-challenge scenes and simulators.
3. **Interactive Google Cloud Project blueprint (`visual-stage.js`):** Replace the triangle-roof building graphic with a structured Google Cloud Project header (`google-cloud.svg`) and inner VPC resource boundary (`vpc.svg`) framing Cloud Storage, IAM Gate, Dataflow and BigQuery cards plus clickable Principal and Role badges, running continuously without manual pause buttons (`0001-motion-purposes.md`, Amendment 2).
4. **Live action simulators:** Model lesson scenarios as state machines (`least-privilege` and `pipeline-contract`) with a sliding segmented mode switch and animated consequence graphics using official GCP icons so learners see what changes when permissions or routes break.
5. **Full-width workspace without right sidebar:** Remove `.study-side` and `.study-grid` across lessons, workshops, practice questions and exam views. Integrate official documentation links directly inside lesson sections and place related scenarios, inline vocabulary drawers and exam navigators inline inside the main column.

## Alternatives considered

- Keeping the single-hue paper/navy palette and only tweaking `.trap` contrast. Rejected because learners still experienced monochrome fatigue and could not distinguish storage, identity, compute and warnings visually.
- Adding static raster illustrations. Rejected because interactive vector SVG scenes remain crisp at every zoom, animate data flow cleanly without heavy assets and respond directly to user clicks.

## Consequences

Easier: learners immediately scan page structure by color and icon, see the Google Cloud mental model in action and test real permission/routing failures interactively. Harder: every new CSS role token pair must pass the automated 4.5:1 contrast test in `tests/visual-system.test.mjs`, and new strings in `visual-stage.js` must stay synced in `content/i18n-es.json`. To undo, revert `src/styles/styles.css`, remove `visual-stage` from `src/scripts/loader.js` and restore `renderPrimer` in `src/scripts/study-ui.js`.
