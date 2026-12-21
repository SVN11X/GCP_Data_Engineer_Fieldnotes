# Improvement plan

Approved by the owner on 2026-11-08 after a deep-reviewer pass. One pull request per item. Never merge, deploy or handle secrets without the owner. Update CHANGELOG.md when users see the change.

Format: `- [ ]` pending, `- [x]` done, `- [x] SKIPPED: reason`, `- [ ] BLOCKED: question`. Traffic light: G green, Y yellow (moves or URLs, show the plan first).

## Structure and standard

- [x] 1. G Browser baseline with Claude in Chrome at 360, 768, 1280 and 1920 px, plus imported IDs and image hashes from npm run validate, saved in docs/audit/baseline.md.
- [x] 2. Y Adopt the standard: .standard.yml (web, github-pages, npm build, rich motion, multi-step, both themes), AGENTS.md keeping preservation rules, docs/goals.md, DESIGN.md. Merge pages.yml, do not overwrite it.
- [x] 3. Y Moved the client to src/ and the images to assets/. build.mjs copies them into dist/, which is untracked. A clean rebuild is byte-identical for 64 files and the 25 image hashes are unchanged.
- [x] 4. Y Moved INSTALLATION, KNOWLEDGE_REVIEW and VALIDATION to docs/ in lowercase and reports/ to docs/reports/. Fixed README links and build.mjs. The standard check now passes with 0 errors.
- [x] 5. G Add docs/glossary.md and docs/assumptions.md. Each later decision record is written in the pull request that needs it.
- [x] 6. G Add an MIT LICENSE for code, excluding content/imported.json and the 25 source images (done).
- [x] 6b. G CC BY 4.0 for the original written content, approved by the owner. Text in LICENSES/CC-BY-4.0.txt, README and credits updated, decision 0005.
- [x] 7. G Footer and About notice: not affiliated with or endorsed by Google, trademarks of Google LLC. Credit line on every lesson. The CC BY 4.0 claim is not stated, because the license of cloud.google.com pages could not be verified.
- [x] 8. G LICENSES/ folder, docs/credits.md and a public credits.html page listing every outside source with its license. CSP default-src stays self. Later asset items add their own rows.
- [x] 9. G Commit package-lock.json and install with npm ci in the Pages workflow. The standard workflow from item 2 already runs the pinned check and gitleaks. Workflow permissions stay minimal.

## Domains, type and visual system

- [x] 10. G Official domain and objective titles from guide v4.2, IDs kept. Weights 22/25/20/15/18 rechecked against the guide on 2026-11-08 and recorded in content/verification.json.
- [x] 11. G Type and spacing scale: body 16 px or more, labels 14 px or more, prose max 70ch, 4 and 8 px spacing. Replace every 8 to 12 px font rule in styles.css.
- [x] 12. G Field-notebook visual system from DESIGN.md: paper and ink tokens, key-fact style, domain text colors, both themes at 4.5:1 contrast or more. No new font yet (see 12b).
- [x] 12b. Caveat self-hosted as a 73 KB Latin WOFF2 in assets/fonts/ with its OFL text in LICENSES/, used for the lesson key fact. Decision 0005.
- [x] 13. G Mermaid CLI added as a dev dependency. npm run diagrams renders content/diagrams to committed SVG, first the exam map on the review page. Decision 0007. Radar note stays with the owner.

## Focus, lessons and motion

- [x] 14. G Focus mode: topbar button, f key, Escape, remembered in its own storage key, progress bar. Tests cover toggle, bad values, clamping and old saved progress. Bar shows session step or completed lessons.
- [x] 15. G Lesson block pilot: 4 of 9 domain 1 lessons start with a diagram, a key fact and a quick check. Text is derived from the lessons and needs owner review.
- [x] 16. G Motion set: dots moving along lesson diagrams (3 short passes, pause button), button feedback, key-fact sweep, reduced-motion fallback, decision 0001.
- [x] 17. G Gentle rewards: optional streak field under data-engineer-fieldnotes.v1, domain marks derived from completed lessons, calm chip and badges. Tests cover old state, export and restore.
- [x] 18. G Linked the AwesomeLogos google-cloud-icons collection from the credits page and docs/credits.md. Nothing downloaded or used. Official icons stay out until their terms are confirmed.
- [x] 19. G Three Lucide icons (ISC) beside the text of the theme, focus and language buttons. No decorative illustrations, by decision 0008. The owner can reverse it.
- [x] 20. G Manim pilot: one 30 s WebM clip (batch vs streaming), 576 KB, WebP poster, EN and ES captions, native pause control. Decision 0006. The radar note for SVN11X/standards is not part of this repository and stays with the owner.
- [x] 21. G Convert domain 2 to the lesson block format with diagrams. Done for the 8 most central of 16 lessons, text derived from the lessons, owner review pending.
- [x] 22. G Convert domain 3 to the lesson block format with diagrams. All 10 lessons have blocks, text derived from the lessons, owner review pending.
- [x] 23. G Convert domain 4 to the lesson block format with diagrams. All 7 lessons have blocks, text derived from the lessons, owner review pending.
- [x] 24. G Convert domain 5 to the lesson block format with diagrams. All 10 lessons have blocks, text derived from the lessons, owner review pending.
- [x] 25. G Two more clips: partition pruning (domain 3) and Pub/Sub to Dataflow to BigQuery (domain 2). All three clips and posters total 1.4 MB of the 10 MB media budget.

## Entry paths, comparisons and questions

- [x] 26. G First-visit question "Do you know the exam?": orientation or a 10-question diagnostic, switchable, as a state machine. Orientation text awaits owner review.
- [x] 26b. Initial payload limit raised from 450,000 to 500,000 bytes, approved by the owner. Long content still loads on demand. See docs/decisions/0003-initial-payload-budget.md.
- [x] 27. G Fast review path: a 1 to 2 hour plan across the five domains weighted by the guide, with a one-page summary per domain.
- [x] 28. G Added 4 verified comparisons (storage, processing, messaging, orchestration) at #review/compare, loaded on demand. #compare already serves service cards.
- [x] 29. G 13 original scenarios (lab-125 to lab-137), five per objective, with Spanish. timed:false keeps timed sessions at 124 questions. Catalog limit now 240,000 bytes, owner to confirm (decision 0003).

## Verification with the Google MCP

- [x] 30. G Added content/verification-log.json (query, source, date per topic), a lazy lesson-page line and build warnings for gaps and entries over 90 days.
- [x] 31. G Verified the 9 domain 1 lessons with the MCP: 9 confirmed, 0 updated, 0 unverifiable. No stale claims found, so lesson text is unchanged.
- [x] 32. G Verified the 16 domain 2 lessons with the MCP: 16 confirmed, 0 updated, 0 unverifiable. No stale claims found, so lesson text is unchanged.
- [x] 33. G Verified the 10 domain 3 lessons with the MCP: 9 confirmed, 1 updated, 0 unverifiable. Fixed the LIMIT cost note to say non-clustered tables.
- [x] 34. G Verified the 7 domain 4 lessons with the MCP: 7 confirmed, 0 updated, 0 unverifiable. No lesson text needed changes, unchecked claims are listed in each log note.
- [x] 35. G Verified the 9 domain 5 lessons with the MCP: 7 confirmed, 2 updated, 0 unverifiable. Capacity keeps its earlier entry. Renamed Composer in repeatability and qualified replication in recovery.
- [x] 36. G Verified the 28 service cards with the MCP: 25 confirmed, 3 updated, 0 unverifiable (Dataproc, Composer, serverless Spark renamed). Missing lesson or service records now fail the build.

## Bilingual

- [x] 37. G Spanish interface: ES / EN switch, lazy translator and dictionary for the shell, English help untouched, product names kept. Spanish text needs owner review. Decision 0004.
- [x] 37b. G Translate the remaining interface chrome to Spanish: Learning path list, lesson page, practice, sources, workshops, English studio, service cards. Page title translated. Body text stays English.
- [x] 38. G Domain 1 lessons are in Spanish through an overlay (content/es, hash-checked, loaded on demand). 254 strings, owner review pending.
- [x] 39. G Domain 2 lessons are in Spanish (475 strings, owner review pending). List titles and the verification note now show Spanish too, from a small titles index.
- [x] 40. G Domain 3 lessons are in Spanish (388 strings, notes included, owner review pending). The titles index now covers domains 1 to 3.
- [x] 41. G Domain 4 lessons are in Spanish (267 strings, notes included, owner review pending). The titles index now covers domains 1 to 4.
- [x] 42. G Domain 5 lessons are in Spanish (389 strings, notes included, owner review pending). The titles index now covers all 52 lessons.
- [x] 43. G Services, comparisons, workshops and architecture patterns are in Spanish (28 cards, 4 comparisons with notes, 12 workshops, 4 patterns, owner review pending).
- [x] 43b. G Remaining routes are in Spanish: quick challenges, labs, resources, exam chrome and the sources notes. A raw noscript text bug on #architectures is fixed.
- [x] 43c. G Fix the remaining Spanish gaps on #resources and make FieldI18n.report() accurate on overlay-translated pages.
- [x] 43d. G Apply the Spanish services overlay on #resources and make report() list overlay gaps honestly.
- [x] 44a. G Translate the 124 original (authored) questions to Spanish in per-domain overlays with source hashes. Answers, choice ids, keys and scoring are unchanged. Owner review pending.
- [x] 44b. G Spanish overlay for the 57 imported questions of domain 1 plus the shared mechanism and a swap to the English original. Source keys, review labels and images untouched. Owner review pending.
- [x] 44c. G Spanish overlay for the 53 imported questions of domain 2, same rules as 44b.
- [x] 44d. G Spanish overlay for the 61 imported questions of domain 3, same rules as 44b. Source keys, review labels and images untouched. Owner review pending.
- [x] 44e. G Spanish overlay for the 90 imported questions of domain 4, same rules as 44b.
- [x] 44f. G Spanish overlay for the 88 imported questions of domain 5, same rules as 44b.
- [x] 44. G Spanish layer for the 349 imported questions in content/imported-es.json. imported.json stays untouched, unreadable image text is not translated, one batch per domain.

## Presentation

- [x] 45. G README rewritten with a status line, the live link and a Standard section. The About panel and topics are left for the owner to apply (command in the pull request).
- [x] 46. G Final browser check saved in docs/audit/final.md. Fixed a 6 px overflow at 1280 px and eight small click targets. Real touch and Web Vitals not measured.

## Dropped

Iconify and Wikimedia MCP, Wikimedia photos, "see official photo" links, and MCP Toolbox with BigQuery. The owner can bring any of them back.

## Clarity and zero-to-exam rewrite

- [x] 47. G Add 8-card Google Cloud primer, reorder lessons (situation, diagram, core prose, quick check, collapsed deep dive, audit at bottom), fix 137-scenario counts, credits theme/ES sync and 5 short explanations.
- [x] 48. G Rewrite Chapter 1 (least-privilege) and zero-start lesson (pipeline-contract) in EN and ES for zero prior knowledge, fix diagram flow, add 12 core terms to glossary and support Spanish/plural highlighting.
- [x] 48b. Y Overhaul visual system with Google Cloud semantic palette (Light/Dark), role-coded animated diagrams, interactive Cloud Building cutaway, action simulators, sidebar cleanup and localized workshop links.
- [x] 48c. R Apply GCP Console surfaces, bundle 16 official GCP SVGs, remove `.study-side`, make diagram flow continuous without pause buttons, and replace `~` with integers.
- [x] 48d. Y Introduce spec-first `diagram-engine`, topological validator, plane separation, Focus + Dim and guided controls across lessons, architectures, missions and simulators.
- [x] 48e. Y Audited 349 imported questions via content/imported-review.json (78 retired archived, 57 renamed bridged, 252 mappings fixed) and added 23 scenarios (lab-138 to lab-160) with Spanish overlays (decision 0012).
- [x] 48f. Y Migrated UI to static Vite + React + Tailwind v4 + Motion + React Flow (src/app/), added 2026 GCP icons, self-hosted fonts, 13 missing diagrams, ES overlays, Manim clips and exam resume (decision 0014).
- [x] 48g. G Added 2026 study notes and per-choice explanations in EN and ES for all 269 active imported questions via demand-loaded per-domain overlays without modifying content/imported.json (decision 0015).
- [x] 49. G Rewrote the remaining 8 Domain 1 lessons for zero prior knowledge in EN and ES with numbered sections, explained terms and current 2026 naming.
- [x] 50. G Rewrote the remaining 15 Domain 2 lessons for zero prior knowledge in EN and ES with numbered sections, explained streaming/pipeline terms and current 2026 naming.
- [x] 51. G Rewrote the 27 remaining lessons across Domains 3, 4 and 5 (`content/lessons.json` and `content/es/lessons-d3..d5.json`) for zero prior knowledge in EN and ES, completing the full 52-lesson rewrite.
