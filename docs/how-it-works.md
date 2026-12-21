# How it works

Data Engineer Fieldnotes is a static bilingual study site built from JSON knowledge files and deployed to GitHub Pages with no backend, no database and no runtime CDN.

## Architecture and data flow

1. **Knowledge source (`content/`):** Lessons live in `content/lessons.json`, authored scenarios in `content/curated.json`, preserved third-party questions in `content/imported.json`, non-destructive 2026 exam relevance overlays in `content/imported-review.json`, vocabulary in `content/glossary.json`, service cards in `content/services.json`, comparisons in `content/comparisons.json`, diagrams in `content/diagrams.json` and official verification records in `content/verification-log.json`. Spanish translations live separately in `content/i18n-es.json` and `content/es/`, stamped with 12-character SHA-256 hashes of the matching English strings.
2. **Two-stage static build (`scripts/build.mjs` + `vite.config.mjs`):** Stage 1 (`node scripts/build.mjs`) validates every knowledge file and Spanish overlay, copies static media and pure JS test modules into `dist/assets/`, emits `dist/credits.html`, and generates demand-loaded JSON files under `dist/data/` including `dist/data/boot-catalog.json`. Stage 2 (`vite build`) compiles `index.html` and the React 19 + Tailwind CSS v4 + Motion + React Flow application under `src/app/` into static hashed bundles in `dist/app/` with relative paths (`base: './'`) for GitHub Pages.
3. **Browser client (`src/app/`):** `index.html` mounts `src/app/main.jsx` wrapped in `<MotionConfig reducedMotion="user">` and `<LazyMotion>`. `src/app/App.jsx` loads `dist/data/boot-catalog.json` on startup, lazy-loads React Flow (`src/app/components/FlowCanvas.jsx`) on demand, and renders interactive pipelines, BigQuery and streaming playgrounds (`src/app/components/Playgrounds.jsx`), four-step lessons (`src/app/views/LessonView.jsx`), the filtered 2026 exam question bank (`src/app/views/PracticeView.jsx`) and timed mock exams (`src/app/views/ExamView.jsx`). Routes use URL hashes so every link works under GitHub Pages subpaths.
4. **Local state:** Learner progress, bookmarks, vocabulary and timed sessions stay in browser `localStorage` under `data-engineer-fieldnotes.v1`, with separate keys for path (`data-engineer-fieldnotes.path.v1`), focus mode and language. Users can export and import progress as JSON.

## Preservation and validation gates

- **Question and image preservation:** `scripts/validate.mjs` checks all 349 records in `content/imported.json` and all 25 image SHA-256 hashes in `assets/images/` against `content/imported-preservation.json`.
- **Payload and link budgets:** `scripts/validate.mjs` enforces the gzipped initial critical-path budget (under 170 KB compressed) and checks that every Spanish overlay hash matches current English text (`scripts/lesson-es.mjs`, `scripts/question-es.mjs`, `scripts/imported-es.mjs`, `scripts/content-es.mjs`).
- **Automated tests (`tests/`):** `npm test` builds `dist/` and runs the Node test suite covering scoring, focus mode, entry paths, verification logs, rewards, lesson blocks and Spanish overlays.
- **Research boundary:** Private Path 16 study material informs original explanations conceptually (see `docs/knowledge-review.md`). Verbatim course text, complete transcripts and provider quizzes are never published.
