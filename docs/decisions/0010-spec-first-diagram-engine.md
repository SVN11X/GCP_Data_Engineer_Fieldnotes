# 0010. Spec-first reusable diagram engine

- Status: accepted
- Date: 2026-11-26
- Proposed by: the AI tool, under the mandatory diagram engine standard
- Accepted by: owner, in chat on 2026-11-26

## Context

Hand-coded SVG coordinates inside `visual-stage.js`, `lesson-block.js`, `study-ui.js` and `attention.js` caused collisions, cut pipelines with inline security boxes, omitted arrow verbs and mixed layout logic with educational content. At the same time, the initial site payload must remain below 500,000 bytes (decision 0003) without adding a heavy React runtime.

## Decision

1. **Spec-first schema (`content/diagrams.json`) and topological validator (`scripts/diagram-validate.mjs`):** Define diagrams as declarative data (`id`, `archetype`, `direction`, `macro`, `dataPlane`, `transversalPlane`, `edges`, `steps`, `details`) supporting four archetypes (`pipeline`, `layers`, `decision-tree`, `sequence`) and enforce sequential `1..N` numbering, meso node limits (`<= 8`), subtitle/verb length limits, valid official SVG icons and plane separation during `npm run build` and `npm test`.
2. **Zero-dependency responsive engine (`src/scripts/diagram-engine.js` & `src/styles/diagram-engine.css`):** Render semantic CSS Grid / Flexbox layouts inside a dynamic SVG connector layer whose anchors compute from live DOM geometry via `ResizeObserver`, automatically adapting between horizontal desktop pipelines and stacked mobile layouts without manual `x`/`y` coordinates.
3. **Plane separation rule:** Data pipelines flow strictly left-to-right or top-to-bottom. Cross-cutting concerns (IAM, principals, roles, monitoring, control plane, quarantine exceptions) sit in parallel bands connected via dashed directional arrows (`Authorizes`, `Requests`, `Grants`, `Routes errors`), never interrupting the main data pipe.
4. **Functional Focus + Dim and guided steps:** Remove all decorative gauges, bouncing crates and fake chart loops. Clicking any node, 1-to-1 numbered chip or `Previous / Next / Reset` step control focuses related nodes and edges at 100% opacity while dimming unrelated elements to 32% and revealing detailed explanations on demand.
5. **Lazy-loaded adapters:** Load `diagram-engine` on demand via `src/scripts/loader.js` and adapt all 39 lesson blocks, 4 solution architectures, 3 mission scenes and 2 lesson action simulators through the shared engine.

## Consequences

Easier: all existing and future diagrams share deterministic topological checks, dynamic edge routing and Focus + Dim clarity while adding 0 bytes to the initial startup payload. Harder: any new diagram spec must satisfy `scripts/diagram-validate.mjs` rules and supply Spanish translations in `content/i18n-es.json`. To undo, revert the adapter calls in `visual-stage.js`, `lesson-block.js`, `study-ui.js` and `attention.js` and remove `diagram-engine` from `loader.js`.
