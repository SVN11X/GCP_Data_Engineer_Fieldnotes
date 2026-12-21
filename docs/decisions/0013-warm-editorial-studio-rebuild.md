# 0013. Warm Technical Editorial Studio rebuild (native CSS @layer, oklch, View Transitions, Popover API, 2-pane studio)

- Status: accepted
- Date: 2026-12-21
- Proposed by: the AI tool, after owner review noted the patched console palette still looked like a generic AI SaaS template
- Accepted by: owner, in chat on 2026-12-21

## Context

Patching typography and borders on top of the legacy 87 KB Google Cloud Console stylesheet left the site feeling like a generic AI dashboard: gray `#f1f3f4` canvas filled with rounded white cards, electric blue `#1967d2` buttons everywhere, a crowded 5-button topbar, a cliché two-line black/blue hero with a tilted preview card, and single-column boxed lessons.

## Decision

1. **Rebuild `src/styles/styles.css` from scratch using modern native CSS:** Organize styles with `@layer reset, tokens, base, layout, components, utilities`, perceptual `oklch()` / `color-mix()` color tokens alongside verified WCAG AA hex bases, `clamp()` fluid display typography, `:has()` stateful interactions, `@container` responsive diagrams, and `tabular-nums` for metrics and weights.
2. **Warm Technical Editorial Studio palette (Anthropic / Stripe / Linear craft):**
   - Light mode: warm alabaster canvas (`#faf9f5`), pure interactive surfaces (`#ffffff`), parchment secondary tint (`#f3f1ea`), hairline dividers (`#e5e2d9`), carbon ink (`#141413`), warm graphite muted text (`#57554e`), high-contrast ink primary buttons (`#141413`), and restrained terracotta (`#b84a27`) + cobalt (`#1d4ed8`) accents.
   - Dark mode: deep studio graphite (`#111214`), rail (`#151619`), elevated cards (`#191b1f`), soft surface (`#1f2228`), hairline dividers (`#292d35`), warm bone ink (`#f2f1ec`), and muted slate (`#a4a8b0`).
   - All text/surface pairs verified at >= 4.5:1 contrast in `tests/visual-system.test.mjs`.
3. **Minimal 56 px topbar with native Popover API and `<dialog>` Command Palette (`Ctrl+K` / `/`):** Replace the 5 bordered topbar controls with a fast Command Palette button, a clean `ES / EN` switch, and a native `popover` Display menu housing Theme, Focus mode and English vocabulary help.
4. **Borderless editorial `#home` with live 5-domain visual map:** Remove the cliché tilted card hero and stacked banners. Present one clear entry choice and an interactive 5-domain exam blueprint map displaying official weights (`22%`, `25%`, `20%`, `15%`, `18%`), 2026 GCP icons and real completion progress.
5. **Two-pane Split Studio inside lessons + View Transitions API:** On desktop (`>= 1080 px`), display step narrative on the left and a sticky dot-grid visual/diagram/simulator canvas on the right. Use `document.startViewTransition` (guarded by `prefers-reduced-motion: reduce`) for smooth step and route transitions.

## Alternatives considered

- Keeping the `#f1f3f4` Google Cloud Console palette and tweaking spacing. Rejected because it still read as a generic AI SaaS dashboard.
- Adopting a JS UI framework (React/Next.js/Tailwind runtime). Rejected to preserve the static zero-dependency GitHub Pages architecture and < 500 KB budget.

## Consequences

Easier: the stylesheet shrinks dramatically (~87 KB -> ~28 KB), the page reads like a crafted technical publication and interactive studio rather than an AI template, and modern browser features work natively with graceful degradation. Harder: `tests/visual-system.test.mjs` must validate the new warm editorial token contract instead of the superseded `#f1f3f4` console tokens. To undo, revert `src/styles/`, `src/index.html`, `src/scripts/app.js` and `src/scripts/attention.js` to the prior commit.
