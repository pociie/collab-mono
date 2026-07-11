# Component Foundation Artifacts

This folder contains decision-oriented artifacts for the `Component Foundation` stage.

The goal is to convert selected design-system decisions into reusable UI primitives before feature-specific screens are implemented.

This folder also acts as a living component workbench. Use it to collect every component required by the selected Option E / Synth E1 / Synth E2 direction, adjust component design through vibe-coding, and keep the implementation contract synchronized with the visual examples.

## Decision Question

Can the selected design-system decisions become reusable primitives that support overview, investigation, evidence review, coordination, and raw trace inspection without badge-heavy status UI?

## Baseline Decisions

- Typography: `Technical Inspector`
- Color theme: `High Clarity`
- Badge policy: decorative badges and status pills are avoided by default
- Density and spacing: `Evidence Expanded`
- Style effects: `Evidence Inset`
- Status tone: `Row Treatment`

## Minimum Format Set

Based on `../artifact-format-guide.md`, this category needs:

- `component-foundation-overview.html`: source artifact for component anatomy and grouping.
- `component-foundation-overview.png`: static review snapshot.
- `component-state-matrix.html`: source artifact for state comparison.
- `component-state-matrix.png`: static review snapshot.
- `component-workbench.html`: source artifact for component inventory, layout-purpose components, state examples, and tuning surface.
- `component-workbench.png`: static review snapshot of the workbench.
- `component-foundation-criteria.md`: review criteria.
- `component-foundation-contract.md`: implementation-oriented component contract.
- `component-inventory.md`: full component inventory derived from Option E and Synth E1/E2.
- `component-samples.md`: sample data used by rendered component examples.
- `screen-to-component-map.md`: mapping from target screens to required components.
- `option-e-component-information-audit.md`: target/current audit for component contracts, design tokens, information model, and capture-state drift.
- `component-tuning-log.md`: running log of vibe-coding adjustments.

PDF is not required by default because the decision does not depend on fixed-page composition, page breaks, or annotation workflow.

## Review Guidance

Review the artifacts in this order:

1. `component-foundation-contract.md`
2. `component-inventory.md`
3. `component-samples.md`
4. `screen-to-component-map.md`
5. `option-e-component-information-audit.md`
6. `component-workbench.html`
7. `component-workbench.png`
8. `component-state-matrix.png`
9. `component-foundation-criteria.md`

The static PNGs are review snapshots. The markdown files are the source of truth for names, rules, and implementation constraints.

## Vibe-Coding Workflow

Use `component-workbench.html` as the editing surface.

When a component needs visual adjustment:

1. Identify the component family and screen role in `component-inventory.md`.
2. Update the relevant HTML/CSS section in the workbench source.
3. Record the adjustment in `component-tuning-log.md`.
4. Re-render `component-workbench.png`.
5. If the change affects implementation rules, update `component-foundation-contract.md`.

Do not tune components only in isolated screenshots. Every adjustment should remain connected to the target layout role: overview, runtime trust, refactor intelligence, investigation workspace, recommendation queue, or recovery state.

Before tuning a component to match `option-e.png`, classify the mismatch in `option-e-component-information-audit.md`. This prevents token changes from masking information-model or capture-state drift.

## Component Sample Requirement

Important components must be rendered with realistic sample data.

Do not represent Level 1 components only as slot lists. Components such as `EvidenceTimeline`, `ModulePriorityTable`, `RuntimeDecisionStrip`, `SelectedModuleDetail`, `RecommendationQueue`, `RawTraceDrawer`, `CoordinationRequestPanel`, and `ConfidenceDecisionPanel` must show their actual content, state, evidence, and action areas in the workbench.
