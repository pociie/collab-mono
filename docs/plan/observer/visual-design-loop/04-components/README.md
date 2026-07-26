# Option E Component Workbench

This stage turns the extracted Option E registry into source-backed component HTML files.

The workbench is not a generic component library. It is a focused review surface for the components required to build `../01-style-directions/option-e.png`.

The first pass must preserve the original image. Each component is managed as HTML and displays its source region from `option-e.png` through CSS background positioning. Do not create per-component PNG files by default.

## Source Of Truth

- Target screen: `../01-style-directions/option-e.png`
- Layout skeleton: `../03-layout/option-e-layout-skeleton.html`
- Component registry: `../03-option-e-component-extraction/option-e-component-registry.md`
- Data contract: `../03-option-e-component-extraction/option-e-data-contract.md`
- Token map: `../03-option-e-component-extraction/option-e-design-token-map.md`
- Extraction loop: `../03-option-e-component-extraction/option-e-extraction-loop.md`

## Artifacts

- `option-e-component-workbench.html`
  - source-backed component index.
- `components/{component-id}/{component-id}.html`
  - individual source-backed component HTML view.
- `option-e-component-contracts.md`
  - implementation-facing component contracts.
- `option-e-component-tuning-log.md`
  - component-level vibe-coding adjustment history.
- `option-e-repeated-components.md`
  - Phase 4 repeated component family extraction and variant rules.
- `option-e-repeated-components-workbench.html`
  - HTML-only review surface for repeated component families.
- `option-e-state-interaction-contract.md`
  - Phase 5 state vocabulary, interaction rules, and family state matrix.
- `option-e-state-interaction-workbench.html`
  - HTML-only review surface for state variants and interaction distinctions.
- `scripts/render-option-e-component-workbench.cjs`
  - deterministic generator for root and per-component HTML.

PNG and PDF are not generated inside `components/` by default because this stage manages components as HTML.

## Included Components

The first pass focuses on high-priority components from the registry:

- `RuntimeRiskOverview`
- `RuntimeRiskSummaryCard`
- `ModulePriorityPanel`
- `ModulePriorityTable`
- `ModulePriorityRow`
- `RuntimeStaticCorrelationPanel`
- `ArchitectureSignalsPanel`
- `SelectedModuleDetailPanel`
- `EvidenceTimelinePanel`
- `EvidenceEventRow`
- `RefactorRecommendationsPanel`
- `RecommendationCard`
- `SystemStatusStrip`

## Review Goal

This stage answers:

- Does each component express the selected Option E direction?
- Does each component HTML preserve the same source coordinates and proportions from `option-e.png`?
- Are status, evidence, and actions visible without decorative badges?
- Does the component use the selected design decisions: Technical Inspector, High Clarity, Evidence Expanded, Evidence Inset, Row Treatment?
- Are sample data and state requirements explicit enough for implementation?
- Can vibe-coding adjustments name a component id, token role, and data/state contract?

## Phase 4 Repeated Component Goal

After section-level implementations exist, repeated structures should be explicit before state and responsive work begins.

Use `option-e-repeated-components.md` and `option-e-repeated-components-workbench.html` to review:

- which repeated families should become shared app components;
- which variants each family must support;
- whether severity, selection, and focus are independent;
- whether low-badge policy still holds after extraction;
- whether dense rows/cards preserve the selected Option E direction.

## Phase 5 State And Interaction Goal

After repeated component families are explicit, state variants should be reviewed before responsive layout and app implementation.

Use `option-e-state-interaction-contract.md` and `option-e-state-interaction-workbench.html` to verify:

- focus is separate from severity and selection;
- selected row/detail/point identity can remain linked;
- stale and disconnected are explicit telemetry states;
- loading and empty states do not look the same;
- blocked or approval-required actions have visible next steps;
- status meaning is never color-only.

## Vibe-Coding Rule

Every visual adjustment should be recorded against a component id from the registry.

Use this format:

```text
componentId:
observed issue:
change:
affected tokens:
affected data/state:
resulting artifact:
```
