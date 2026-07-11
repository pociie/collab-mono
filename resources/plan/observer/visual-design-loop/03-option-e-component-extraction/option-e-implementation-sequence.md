# Option E Implementation Sequence

## Purpose

Define the order for turning `option-e.png` into an application.

## Sequence

### 1. Screen Skeleton

Build the layout shell without detailed internals.

Includes:

- `AppShell`
- `WorkspaceSidebar`
- `TopControlBar`
- `MainCanvas`
- grid regions for overview, intelligence, investigation, and system status

Validation:

- overall proportions match Option E;
- no horizontal overflow;
- desktop first layout is stable.

Current artifacts:

- `../03-layout/option-e-layout-skeleton.html`
- `../03-layout/option-e-layout-skeleton.png`
- `../03-layout/option-e-layout-skeleton-notes.md`
- `../03-layout/scripts/render-option-e-layout-skeleton.cjs`

Format rule:

- Use HTML for browser layout behavior.
- Use PNG for quick visual review.
- Do not generate PDF unless the decision requires fixed-page distribution or print-like review.

### 2. Static Data Model

Create UI-facing sample data from `option-e-data-contract.md`.

Includes:

- runtime risk overview model
- module priority rows
- correlation points
- architecture signals
- selected module detail
- evidence timeline events
- recommendations
- system status

Validation:

- every visible region can render from data;
- no component relies on hardcoded text only.

### 3. Section Components

Implement section-level components.

Order:

1. `RuntimeRiskOverview`
2. `ModulePriorityPanel`
3. `RuntimeStaticCorrelationPanel`
4. `ArchitectureSignalsPanel`
5. `SelectedModuleDetailPanel`
6. `EvidenceTimelinePanel`
7. `RefactorRecommendationsPanel`
8. `SystemStatusStrip`

Source:

- Use `option-e-component-registry.md` for component ids and parent/child structure.
- Use `option-e-data-contract.md` for UI-facing sample data and model shape.
- Use `option-e-design-token-map.md` for token roles.

Validation:

- each section can render independently;
- selected module relationship is visible.

Current artifacts:

- `../04-components/option-e-component-workbench.html`
- `../04-components/components/{component-id}/{component-id}.html`
- `../04-components/components/module-priority-panel/module-priority-panel-implementation.html`
- `../04-components/components/module-priority-panel/module-priority-panel-comparison.html`
- `../04-components/option-e-component-contracts.md`
- `../04-components/option-e-component-reference-method.md`
- `../04-components/option-e-component-tuning-log.md`
- `../04-components/scripts/render-option-e-component-workbench.cjs`

Format rule:

- Use HTML for component structure, state, and density review.
- Manage individual components as HTML files.
- Do not generate per-component PNG files by default.
- Use `option-e.png` through CSS background positioning when the component must preserve source-image appearance.
- Keep reference, implementation, and comparison files separate.
- Do not generate PDF unless the component decision requires fixed-page annotation.

### 4. Repeated Components

Extract repeated components.

Examples:

- metric cards
- table rows/cells
- architecture signal cards
- evidence event rows
- recommendation cards
- status strip items

Validation:

- repeated structures share components;
- variants are explicit.

Current artifacts:

- `../04-components/option-e-repeated-components.md`
- `../04-components/option-e-repeated-components-workbench.html`

Format rule:

- Use HTML for repeated component family review.
- Do not generate PNG/PDF for repeated component variants by default.
- Treat this phase as a contract before state variants and responsive behavior are added.

### 5. State And Interaction

Add states:

- default
- hover
- focus
- selected
- loading
- empty
- stale
- disconnected
- critical
- blocked

Validation:

- focus is separate from severity;
- selected row and detail relationship is clear;
- stale/disconnected are not confused with runtime failure.

Current artifacts:

- `../04-components/option-e-state-interaction-contract.md`
- `../04-components/option-e-state-interaction-workbench.html`

Format rule:

- Use HTML for state variant review.
- Do not generate PNG/PDF for state variants by default.
- Keep interaction state contracts separate from motion timing; motion belongs to the later motion phase.

### 6. Responsive Layout

Add tablet/mobile behavior.

Mobile order:

1. live/stale/disconnected state
2. runtime risk overview
3. filters
4. priority rows
5. selected module detail
6. recommendations
7. evidence timeline
8. system status

Validation:

- long module paths do not break layout;
- table converts safely or scrolls intentionally.

Current artifacts:

- `../03-layout/option-e-responsive-layout-contract.md`
- `../03-layout/option-e-responsive-layout-workbench.html`

Format rule:

- Use HTML for responsive recomposition review.
- Do not generate PNG/PDF for responsive variants by default.
- Use browser viewport checks for `390px`, `820px`, and desktop widths.

### 7. Browser Validation

Run visual validation against desktop and mobile screenshots.

Check:

- text overlap;
- row density;
- focus visibility;
- status clarity;
- chart usefulness;
- low-badge policy;
- no decorative noise.

Current artifacts:

- `../07-browser-review/browser-validation-scope.md`
- `../07-browser-review/browser-validation-report.md`
- `../07-browser-review/scripts/validate-option-e-browser.cjs`

Validation command:

```bash
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-option-e-browser.cjs
```

Current result:

- `pass` as of `2026-07-01`

### 8. Implementation Handoff

Consolidate the design loop into an implementation-ready contract.

Includes:

- selected visual direction and design decisions;
- source-of-truth artifact order;
- target app recommendation;
- implementation sequence;
- tokens and component families;
- state and responsive requirements;
- app validation checklist.

Validation:

- implementation contract names the required source artifacts;
- checklist includes design-loop regression, app build gates, viewport checks, state checks, accessibility checks, and data relationship checks;
- handoff does not require copying raster assets into production code.

Current artifacts:

- `../06-implementation-handoff/implementation-contract.md`
- `../06-implementation-handoff/validation-checklist.md`

## Workbench Role

The component workbench should be updated only after extraction and registry review.

Workbench components must map back to `option-e-component-registry.md`.
