# Design System Image Prompts

Use these prompts only for focused design-system boards. Do not use this stage to generate additional full application screen concepts.

## Typography Board

```text
Use case: ui-mockup
Asset type: typography design board PNG for a frontend app design system
Primary request: Create a typography board for "Agent Runtime Observer", an operational observability dashboard with a report-like quality review tone.
Subject: Typography system exploration for an AI runtime observer and refactor intelligence dashboard.
Composition: A polished design-system board, not a full app screen. Show four typography directions side by side: Report Professional, Operational Sans, Technical Inspector, Executive Review. Each direction should include realistic UI text samples and hierarchy samples.
Required samples for each direction:
- app title: "AGENT RUNTIME OBSERVER"
- workspace title: "Runtime-Led Refactor Intelligence"
- section title: "Module Priority"
- metric value sample: "92% Context Ready" and "68% Degraded"
- table header and compact row sample with module path "vite:proxy /socket"
- status label samples: "Critical", "Pending", "Sufficient", "Blocked"
- recommendation rationale paragraph: "High coordination impact and low confidence indicate refactor priority."
- code/path sample: "packages/vite/src/node/server/proxy/socket.ts"
- raw trace snippet sample in monospace style
- Korean/English mixed labels, for example "실행 신뢰도", "권장 조치", "근거 요약"
Visual style: calm light operational design board, report-like typography, dense but readable, neutral surfaces, restrained teal accent, semantic red/orange/green/blue status samples.
Constraints: Do not create a full dashboard screen. No marketing hero. No decorative gradients. No abstract AI art. Keep text samples legible and arranged as a design handoff board.
```

## Color Theme Board

```text
Use case: ui-mockup
Asset type: color theme design board PNG for a frontend app design system
Primary request: Create a color theme comparison board for "Agent Runtime Observer", a runtime observability and refactor intelligence dashboard.
Subject: Harmonized color themes for a calm operational dashboard with report-like quality review tone.
Composition: A polished design-system board, not a full app screen. Show five theme candidates in columns: Clinical Light, Teal Operations, Slate Report, Warm Review, High Clarity. Each column should show swatches and mini UI samples.
Required swatches for each theme:
- background
- surface
- surface-muted
- surface-raised
- surface-inset
- text
- muted
- border
- accent
- success
- warning
- danger
- info
- focus ring
Required mini UI samples for each theme:
- inline status text: Live, Degraded, Critical, Pending
- metric card sample: "Context Ready 92%"
- selected table row sample with module "vite:proxy /socket"
- recommendation card sample with impact and evidence count
- focus outline sample on a filter button
Design constraints:
- calm dense operational design board
- report-like neutral tone
- danger/warning states clear but not visually overwhelming
- avoid one-note palettes, avoid dominant purple gradients, avoid beige-heavy theme, avoid decorative hero visuals
- text-labeled status, not color-only
- readable English labels with some Korean helper labels allowed
- no full application screen, no marketing layout, no abstract AI art
```

## Density And Spacing Options Board

```text
Use case: ui-mockup
Asset type: density and spacing design board PNG for a frontend app design system
Primary request: Create a density and spacing options board for "Agent Runtime Observer".
Subject: Adjustable density and spacing system for a low-badge, table-first operational observability dashboard using Technical Inspector typography and High Clarity color direction.
Composition: A polished design-system board, not a full app screen. Show four selectable options in columns: Compact Scan, Balanced Operations, Evidence Expanded, Split Density. Each option should show table row rhythm, toolbar spacing, metric card spacing, detail pane spacing, evidence text spacing, and mobile stacking notes.
Required samples:
- module priority table row without badges or pills
- inline status text column such as "Critical", "Degraded", "Sufficient"
- small state icon or marker, not a badge
- toolbar with functional controls only
- selected row to detail spacing
- raw trace preview spacing
- spacing scale examples: 4, 8, 12, 16, 24, 32
- desktop/tablet/mobile density behavior notes
Design constraints:
- no decorative badges, no status pills, no chip-like labels except functional controls
- use table columns, inline text, row treatment, icons, and panel hierarchy for state
- calm dense operational board
- no full dashboard screen, no marketing layout, no abstract AI art
```

Decision artifact note:

- Generated mood boards can hide the actual difference between spacing options.
- Prefer deterministic measurement artifacts such as `density-spacing-decision-matrix.png` for final selection.
- Show row height, padding, gap, line-height, and responsive behavior as explicit numbers.

## Style Effects Options Board

```text
Use case: ui-mockup
Asset type: style effects design board PNG for a frontend app design system
Primary request: Create a style effects options board for "Agent Runtime Observer".
Subject: Adjustable non-color style effects for a low-badge, table-first operational dashboard using Technical Inspector typography and High Clarity color direction.
Composition: A polished design-system board, not a full app screen. Show four selectable options in columns: Linework Minimal, Layered Surfaces, Focused Selection, Evidence Inset. Each option should show border strength, surface layering, elevation, selected row treatment, focus ring, hover state, active state, raw trace inset surface, skeleton loading surface, chart line style, and divider rhythm.
Required samples:
- selected table row without badges or pills
- inline severity emphasis without badge containers
- focus ring sample on a functional button
- raw trace/code inset surface
- evidence panel surface
- chart sparkline line and point style
- loading skeleton surface
- hover and active row treatment
Design constraints:
- no decorative badges, no status pills, no chip-like labels except functional controls
- avoid decorative gradients, glow, bokeh, or marketing visuals
- prefer border and surface contrast over heavy shadows
- ensure selected, hover, focus, and severity states are visually distinct
- no full dashboard screen, no abstract AI art
```

Decision artifact note:

- Generated mood boards can hide subtle state differences.
- Prefer deterministic difference artifacts such as `style-effects-difference-matrix.png` for final selection.
- Use `style-effects-state-sequence.png` when hover/focus/selected/active states need frame-by-frame comparison.
