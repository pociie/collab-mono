# Component Foundation Board

Primary artifacts:

- `component-foundation/component-foundation-overview.html`
- `component-foundation/component-foundation-overview.png`
- `component-foundation/component-state-matrix.html`
- `component-foundation/component-state-matrix.png`
- `component-foundation/component-workbench.html`
- `component-foundation/component-workbench.png`
- `component-foundation/component-foundation-criteria.md`
- `component-foundation/component-foundation-contract.md`
- `component-foundation/component-inventory.md`
- `component-foundation/component-samples.md`
- `component-foundation/screen-to-component-map.md`
- `component-foundation/component-tuning-log.md`

## Intent

Define reusable component foundations before feature-specific UI implementation.

This stage should collect every component required by the selected Option E / Synth E1 / Synth E2 direction and keep them adjustable through an HTML component workbench.

## Foundations

- button
- icon button
- state indicator
- inline status text
- metric card
- risk card
- table row
- toolbar
- filter control
- detail pane
- timeline item
- recommendation card
- raw trace drawer

## Required States

- default
- hover
- focus
- selected
- disabled
- loading
- empty
- error
- stale
- disconnected

## Review Questions

- Can overview and investigation workspace use the same primitives?
- Are focus states visible?
- Are empty/loading/error states helpful?
- Are table and detail states clearly linked?
- Are destructive and approval actions visually distinct?
- Are badge/chip/pill elements avoided unless they are functional controls?
- Does the component inventory cover runtime trust, refactor intelligence, investigation workspace, recommendation queue, and recovery states?
- Can a vibe-coding adjustment be made in the workbench without losing the implementation contract?

## Format Decision

Use HTML source and static PNG snapshots for this stage.

Do not generate PDF by default. The decision is component anatomy and state distinction, not fixed-page layout, annotation workflow, or page-break behavior.

Use GIF/WebM only in the later motion stage if transition timing becomes part of the decision.

## Workbench Requirement

`component-workbench.html` should provide:

- component inventory grouped by layout purpose
- component anatomy examples
- state examples
- target layout usage for overview and workbench screens
- tuning controls or documented tuning dimensions
- low-badge validation notes

The workbench is the primary surface for component-level vibe-coding before application implementation.

Important update:

- The current `component-foundation` workbench is now treated as a foundation reference.
- Implementation-facing component work must start from `../03-option-e-component-extraction/`.
- New app-specific components should be added only after they are extracted from `option-e.png` and registered in `option-e-component-registry.md`.

## Component Sample Requirement

The workbench must not stop at slot labels.

Level 1 components should be rendered as actual UI samples with realistic data, status, evidence, actions, and tuning handles. This includes:

- `RuntimeDecisionStrip`
- `ModulePriorityTable`
- `RuntimeStaticCorrelationPanel`
- `SelectedModuleDetail`
- `EvidenceTimeline`
- `RecommendationQueue`
- `RecommendationCard`
- `RawTraceDrawer`
- `CoordinationRequestPanel`
- `ConfidenceDecisionPanel`

Slot-only examples may remain only for primitive or low-priority reference components.
