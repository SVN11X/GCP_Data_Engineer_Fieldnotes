# Credits

Every outside source the site relies on, with its license or terms. The public page is `credits.html`.

| What | From | License or terms | Where used |
|------|------|------------------|------------|
| Site code | This repository | MIT, see `LICENSE` | Everything under `scripts/`, the client code and the tests |
| Original written content of the site | The owner | CC BY 4.0, see `LICENSES/CC-BY-4.0.txt`. Excludes the rows above and below. | `content/` except the imported questions |
| Plus Jakarta Sans font, subset to Latin + Spanish as WOFF2 | The Plus Jakarta Sans Project Authors | SIL Open Font License 1.1, see `LICENSES/OFL-1.1-Plus-Jakarta-Sans.txt`. Source: github.com/tokotype/PlusJakartaSans (copied via `gcp-pptx-template`). | `assets/fonts/plus-jakarta-sans-*.woff2` |
| Roboto Mono font, subset to Latin + Spanish as WOFF2 | The Roboto Mono Project Authors | SIL Open Font License 1.1, see `LICENSES/OFL-1.1-Roboto-Mono.txt`. Source: github.com/googlefonts/RobotoMono (copied via `gcp-pptx-template`). | `assets/fonts/roboto-mono-*.woff2` |
| Caveat handwritten font, subset to Latin as WOFF2 (retained archive) | The Caveat Project Authors | SIL Open Font License 1.1, see `LICENSES/OFL-1.1-Caveat.txt`. Source: github.com/googlefonts/caveat. | `assets/fonts/caveat-latin.woff2` |
| Inter, glyphs rendered inside the batch versus streaming clip (the font file is not shipped) | The Inter Project Authors | SIL Open Font License 1.1, see `LICENSES/OFL-1.1-Inter.txt`. Source: github.com/rsms/inter. | `assets/video/batch-vs-streaming.webm` |
| Batch versus streaming, partition pruning and Pub/Sub to BigQuery clips | The owner, rendered with Manim Community (MIT) | CC BY 4.0 for the clip. Manim is a render-time tool and is not distributed. | `assets/video/`, `scripts/manim/` |
| Mermaid CLI, used to render the exam map diagram (a dev tool, not shipped) | The Mermaid contributors | MIT. Source: github.com/mermaid-js/mermaid-cli. | `scripts/diagrams.mjs`, `assets/diagrams/` |
| React and React DOM | Meta Platforms, Inc. and affiliates | MIT. Source: github.com/facebook/react. | `src/app/` |
| Vite and `@vitejs/plugin-react` (build tool) | Evan You and Vite contributors | MIT. Source: github.com/vitejs/vite. | `vite.config.mjs`, `package.json` |
| Tailwind CSS v4 and `@tailwindcss/vite` | Tailwind Labs, Inc. | MIT. Source: github.com/tailwindlabs/tailwindcss. | `src/app/index.css` |
| Motion (`motion/react`) | Framer B.V. and Motion contributors | MIT. Source: github.com/motiondivision/motion. | `src/app/` |
| React Flow (`@xyflow/react`) | webkid GmbH and xyflow contributors | MIT. Source: github.com/xyflow/xyflow. | `src/app/components/FlowCanvas.jsx` |
| Lucide icons (`lucide-react` and static SVGs) | Lucide Icons and Contributors | ISC, see `LICENSES/ISC-Lucide.txt`. Source: github.com/lucide-icons/lucide. | `src/app/`, `assets/icons/` |
| Google Cloud Product Icons (2025/2026 Core and Category sets, plus retained service icons) | Google LLC | Official Google Cloud Icon Library (`cloud.google.com/icons`, sourced via `gcp-pptx-template`). Trademarks of Google LLC, used solely to identify services in educational diagrams without implying endorsement. | `assets/icons/gcp/` |
| Noto Emoji drawings (books, carrot, cart, check, drum, key, lock, page, salad, tomato, trumpet, violin), release v2.042, unchanged | Google LLC | Apache License 2.0, see `LICENSES/Apache-2.0-Noto-Emoji.txt`. Source: github.com/googlefonts/noto-emoji/tree/v2.042/svg. | `assets/icons/noto/`, `src/app/components/LessonScenes.jsx` |
| Material Symbols Outlined SVG icons | Google LLC (`google/material-design-icons`) | Apache License 2.0, see `LICENSES/Apache-2.0-Material-Symbols.txt`. Source: github.com/google/material-design-icons (sourced via `gcp-pptx-template`). | `assets/icons/ui/`, `assets/icons/gcp/ms-*.svg` |
| Imported questions and 25 source images | Supplied by the owner | Not relicensed here. Source answer keys are third-party claims, not official Google answers. | `content/imported.json`, `assets/images/` |
| Google Cloud documentation, exam guide and certification page | Google LLC | Each page states its own terms. Check the linked page. | Source links in lessons and `content/sources.json` |
| Google Cloud and product names | Google LLC | Trademarks of Google LLC. This site is independent. | Text throughout |

No third-party decorative illustrations or external scripts are bundled. When an item adds one, it adds its row here and its license text in `LICENSES/`.
