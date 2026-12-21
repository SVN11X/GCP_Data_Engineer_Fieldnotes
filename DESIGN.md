# Design direction

<!-- Written by the owner. AI tools may ask questions and format the answers, never invent them. Replace every TODO(owner) line. -->

## Identity

Fieldnotes: an independent warm technical editorial studio for Google Cloud data engineering. It must never look like an official Google product or a generic AI-generated SaaS dashboard. The impression to leave: "This was crafted by a senior engineer to help me truly understand."

## Audience

Newcomers and experienced candidates preparing for the Professional Data Engineer exam, plus recruiters reading it as a portfolio. Phones and laptops. Many readers have an A2 level of English and some have attention deficit, so each screen carries one clear decision and one idea at a time.

## Expression

Editorial and interactive studio (Anthropic / Stripe Docs / Brilliant / System Design Explainer). The motion option in `.standard.yml` is `rich`.

## Personality

- It should feel: editorial, architectural, calm, crafted, focused.
- It must not feel: generic AI SaaS template, official Google Console clone, boxed cards inside gray backgrounds, or crowded.

## Palette

Confirmed by the owner on 2026-12-21 (Warm Technical Editorial Studio, decision 0013):

- Borderless gallery surfaces with hairline 1 px architectural dividers and `oklch()` / `color-mix()` perceptual ramps:
  - Light mode: `#faf9f5` warm alabaster canvas, `#f3f1ea` soft parchment surface, `#ffffff` crisp interactive tiles/dialogs, `#e5e2d9` hairline dividers, `#141413` carbon ink, `#57554e` warm graphite secondary text.
  - Dark mode: `#111214` deep studio graphite canvas, `#151619` navigation rail, `#191b1f` elevated surfaces, `#1f2228` interactive recessed panels, `#292d35` hairline dividers, `#f2f1ec` warm bone ink, `#a4a8b0` muted ink.
- Primary actions use high-contrast editorial ink (`#141413` on light, `#f2f1ec` on dark) instead of generic SaaS blue buttons. Terracotta (`#b84a27` light / `#f08c68` dark) marks active editorial focus and progress.
- Restrained semantic role colors (used strictly on diagram data/control cues, exam traps and verification badges, all verified >= 4.5:1 WCAG AA):
  - Blue (`#1d4ed8` light / `#7aa7ff` dark): storage, ingestion and technical documentation links.
  - Green (`#15663e` light / `#7cd4a4` dark): identity, IAM gates, passed checks and active safeguards.
  - Amber (`#8a4f08` light / `#f3c46b` dark): BigQuery analytics, key facts and recall cues.
  - Red (`#a82424` light / `#f38b82` dark): exam traps, errors and exposed states.
  - Purple (`#5e2ca5` light / `#c49bff` dark): compute pipelines, Dataflow and deep dives.
- Domain indices keep their five distinct colors from `content/domains.json`: `#4263eb`, `#c47b14`, `#1b8778`, `#8c55b0`, `#bb5b52`.

## Typography

Two self-hosted open-license families (OFL 1.1, subset from `gcp-pptx-template`):

- **Plus Jakarta Sans** (`400`, `500`, `600`, `700`) with tight-tracked `clamp()` fluid display headlines (`-0.03em`) and crisp `62–68ch` reading measure.
- **Roboto Mono** (`400`, `500`) with `tabular-nums` for SQL, code, exam weights, timers, step counters and question IDs.

## Modern Web Platform Foundations

- Native CSS `@layer`, `oklch()`, `color-mix()`, `clamp()`, `:has()`, `@container`, and `tabular-nums`.
- Native **View Transitions API** (`document.startViewTransition`) for fluid step and route transitions (bypassed under `prefers-reduced-motion: reduce`).
- Native **Popover API** for the compact Display preferences menu and native **`<dialog>` Command Palette (`Ctrl+K` / `/`)** for instant study navigation.
- True **2-pane Split Studio** inside desktop lessons (step narrative left, sticky interactive architectural canvas right).

## Icons and visuals

- Official 2026 Google Cloud Core (4-color) and Category (2-color) product SVGs from `cloud.google.com/icons` (sourced via `gcp-pptx-template`), accompanied by the service name.
- Material Symbols Outlined SVGs (Apache 2.0) for distinct sidebar navigation links and non-product diagram concepts (`ms-person`, `ms-vpn-key`, `ms-shield-lock`, `ms-sensors`, `ms-warning`).
- Subtle dot-grid architectural canvas inside interactive diagram stages.

## References

Confirmed by the owner on 2026-12-21:

- **Anthropic / Stripe Docs:** warm alabaster paper & deep graphite surfaces, hairline dividers, ink primary CTAs, sticky 2-pane interactive reading studio.
- **Linear / Vercel:** slim 56 px header, `Ctrl+K` Command Palette, zero decorative clutter.
- **Brilliant (`brilliant.org`) & System Design Explainer (`system-design-explainer.vercel.app`):** step-by-step micro-lessons and clean interactive flow diagrams.

## Dials

- ENERGY: calm, architectural, high craft.
- RHYTHM: generous breathing room, dramatic typographic hierarchy, one clear decision per screen.
- MOTION: native View Transitions and functional cause-and-effect motion only, off under `prefers-reduced-motion`.

## Examples

- **Mental Model Studio (`src/app/components/MentalModelStudio.jsx`, chosen by owner on 2026-12-21):** Replaces the uniform 2-column wall-of-text grid in Step 2 across all 52 lessons with three domain-matched layouts (`guided-stepper` for Domains 1 and 2, `studio-tabs` for Domains 3 and 4, and `ops-checklist` for Domain 5). Removes duplicate leading numbers, separates each block into a lead thesis plus scannable bullets with official GCP service chips, highlights technical tokens, and collapses `expansion: true` sections into an optional deep-dive accordion without altering hash-locked `content/lessons.json` or Spanish overlays.
