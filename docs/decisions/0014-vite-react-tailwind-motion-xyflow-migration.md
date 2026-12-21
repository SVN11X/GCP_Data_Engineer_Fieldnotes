# 0014. Migrate interactive frontend to Vite, React, Tailwind CSS v4, Motion and React Flow

- Status: accepted
- Date: 2026-12-21
- Proposed by: the AI tool, after owner requested a genuinely modern interactive learning app with real node-flow diagrams and motion choreography
- Accepted by: owner, in chat on 2026-12-21

## Context

Even after two CSS redesigns, the legacy vanilla JavaScript string-template architecture (`innerHTML` re-rendering static HTML boxes) felt like a static documentation site rather than a living, modern learning application. Learners need interactive node-flow diagrams, live animated data-packet simulations, fluid spring micro-interactions and an app-first navigation shell without leaving the static GitHub Pages architecture.

## Decision

1. **Modern static frontend stack (`Vite` + `React` + `Tailwind CSS v4` + `Motion` + `@xyflow/react` + `lucide-react`):**
   - `Tailwind CSS`, `Motion` and `Lucide` are already `adopt` in `SVN11X/standards` `radar/radar.yml`.
   - `@xyflow/react` (React Flow, MIT license, free, browser-only, `github.com/xyflow/xyflow`) powers interactive, zoomable, animated architecture diagrams and simulators, lazy-loaded via `React.lazy()` so it adds zero bytes to the initial startup chunk.
   - `Motion` wraps the app in `<MotionConfig reducedMotion="user">` so every spring transition and animated data-packet cue stops cleanly under `prefers-reduced-motion: reduce`.
2. **Two-stage static GitHub Pages build (`npm run build`):**
   - Stage 1 (`node scripts/build.mjs`) builds and validates all study content (`dist/data/*.json`, Spanish overlays, search index, `imported-review.json`, preserved 25 source images, 2026 GCP icons, fonts and pure core test modules).
   - Stage 2 (`vite build --emptyOutDir=false`) compiles the React + Tailwind v4 app into `dist/index.html` and code-split `dist/app/*` assets using relative base `./` for GitHub Pages.
3. **App-first visual architecture:** Replace the permanent documentation sidebar with a slim top floating app bar (segmented Motion `layoutId` nav, `Ctrl+K` Command Palette, `ES/EN`, `Focus`, `Theme`), a live interactive React Flow pipeline right on `#home` alongside the 5-domain exam constellation, Brilliant-style interactive step lessons, interactive BigQuery storage-block and streaming-watermark playgrounds, and a tactile Practice & Exam studio.
4. **Data, progress and test preservation:** Keep `content/imported.json` (349 records) and all 25 images untouched byte-for-byte, keep the `data-engineer-fieldnotes.v1` and `data-engineer-fieldnotes.path.v1` `localStorage` keys identical, keep the 124-question timed pool intact, and keep all 214 content/scoring/preservation/i18n tests passing.
5. **Performance budget update (supersedes 0003 for Vite code-split entry):** Keep the critical initial JS + CSS entry well under 170 KB gzipped (per `AGENTS.md` / web.dev performance budget), with React Flow, lessons, question banks and Spanish overlays loaded strictly on demand.

## Alternatives considered

- Staying with vanilla JS `innerHTML` templates. Rejected by the owner because interactive flows, spring choreography and app responsiveness felt static and dated.
- Adding a backend framework (Next.js SSR). Rejected to keep pure static GitHub Pages hosting with zero backend.

## Consequences

Easier: learners interact with real node-based GCP architecture flows, animated data-packet simulations and tactile spring-animated study cards while keeping instant static GitHub Pages hosting. Harder: `package.json` adds standard MIT/ISC frontend dependencies and `package-lock.json` grows accordingly. To undo, restore `src/index.html` build copy in `scripts/build.mjs` and remove the Vite build step.
