# Design System Decisions

Use this file to record selected design-system choices.

## Baseline

- Product direction: Option E, runtime-led refactor intelligence.
- Main overview reference: Synth E1.
- Investigation workspace reference: Synth E2.
- Current baseline visual board: `token-board.png`.

## Typography

Decision: Technical Inspector

Notes:

- `typography-board.png` generated for comparison.
- Candidate directions: Report Professional, Operational Sans, Technical Inspector, Executive Review.
- Selected `Technical Inspector` because code/path readability, raw trace review, module investigation, and evidence-first inspection are central to the product.
- Preserve a report-like tone by using clear section hierarchy and rationale text styles, not by making every surface formal or heavy.
- Implementation should separate `body`, `label`, `metric-value`, `code-path`, and `raw-trace` roles.

## Color Theme

Decision: High Clarity

Notes:

- `color-theme-board.png` generated for comparison.
- Candidate themes: Clinical Light, Teal Operations, Slate Report, Warm Review, High Clarity.
- Selected `High Clarity` because runtime risk, confidence threshold, coordination blockers, and refactor priority need fast triage.
- Keep the palette calm by using high-clarity status tones only for semantic state, selected rows, focus, and action priority.
- Avoid turning the app into an alert wall; neutral report surfaces remain the base layer.

## Badge And Pill Usage

Decision: avoid decorative badges and status pills by default

Notes:

- Do not use badge/chip/pill elements as the primary way to communicate status.
- Functional controls are allowed: buttons, filter chips, segmented controls, toggles, and explicit actions.
- Status should be expressed through table columns, inline status text, small icons, row treatment, panel hierarchy, timeline markers, and detail copy.
- This decision affects status vocabulary, density/spacing, component foundations, and style effects.

## Status Tone

Decision: Row Treatment

Notes:

- Selected option 3, `Row Treatment`, from `status-tone/status-tone-options.png`.
- Must preserve `High Clarity`, `Evidence Expanded`, `Evidence Inset`, and low-badge constraints.
- Should define how status is communicated through inline status text, markers, table columns, row treatment, metric text, timeline markers, and detail copy.
- Should distinguish `critical`, `blocked`, `stale`, `disconnected`, `degraded`, `pending`, and `required` without badge/pill containers.
- Use `status-tone/status-tone-options.html` as the source artifact and `status-tone/status-tone-options.png` as the static review snapshot for low-badge presentation strategies.
- Use `status-tone/status-tone-matrix.html` as the source artifact and `status-tone/status-tone-matrix.png` as the static review snapshot for semantic status vocabulary and non-meaning boundaries.
- Do not generate PDF by default for this category. PDF is only useful if fixed-page distribution, annotation workflow, or page-break behavior becomes part of the decision.
- Candidate strategies: `Text-First Severity`, `Marker + Text`, `Row Treatment`, `Contextual Copy`.
- Selected composition:
  - table cells: `Marker + Text`
  - timeline events: `Marker + Text`
  - metric summaries: `Text-First Severity`
  - critical and selected rows: `Row Treatment`
  - detail panes and recommendations: `Contextual Copy`
- Implementation baseline:
  - use row surface and left rail for high-priority or selected rows
  - preserve explicit status text in every status cell
  - keep focus state visually separate from severity
  - avoid decorative badge, chip, and pill containers for status

## Density And Spacing

Decision: Evidence Expanded

Notes:

- Adjustable category.
- Must be reviewed with a low-badge/no decorative pill assumption.
- Explore compact, balanced, and evidence-expanded density options.
- `density-spacing-board.png` generated for comparison.
- Candidate options: Compact Scan, Balanced Operations, Evidence Expanded, Split Density.
- Use `density-spacing-decision-matrix.png` as the primary decision artifact because this category needs exact measured differences.
- Preferred final review artifacts are in `density-spacing/`: HTML source, static PNG snapshot, and criteria markdown.
- Selected option 3, `Evidence Expanded`, from the `density-spacing/density-spacing-options` artifacts.
- Use larger row/detail rhythm to support investigation, rationale reading, raw trace review, and report-like quality review.
- Treat module scanning density as secondary to evidence readability in this app direction.
- Implementation baseline:
  - table row height: `44px`
  - table cell horizontal padding: `16px`
  - panel padding: `20px`
  - section gap: `16px`
  - detail line-height: `20px`
  - raw trace padding: `16px`

## Component Foundations

Decision: foundation contract drafted; implementation component extraction moved to Option E registry

Notes:

- Replace `StatusPill`/decorative `Badge` assumptions with `StateIndicator`, `InlineStatusText`, and table/detail state treatments.
- Incorporates selected `Row Treatment`, `Evidence Expanded` density, and `Evidence Inset` surface treatment.
- Use `component-foundation/component-foundation-overview.html` as the source artifact and `component-foundation/component-foundation-overview.png` as the static review snapshot for primitive anatomy.
- Use `component-foundation/component-state-matrix.html` as the source artifact and `component-foundation/component-state-matrix.png` as the static review snapshot for state distinction.
- Use `component-foundation/component-workbench.html` as the living component workbench for collecting, adjusting, and reviewing all components required by Option E / Synth E1 / Synth E2.
- Use `component-foundation/component-workbench.png` as the static review snapshot after vibe-coding adjustments.
- Use `component-foundation/component-inventory.md`, `component-foundation/component-samples.md`, `component-foundation/screen-to-component-map.md`, and `component-foundation/component-tuning-log.md` to keep visual tuning connected to product layout purpose.
- Use `component-foundation/option-e-component-information-audit.md` before parity implementation when the current screen differs from `option-e.png` in displayed metrics, table counts, status strip semantics, chart meaning, component anatomy, or capture state.
- Level 1 components must be rendered with realistic sample data in the workbench, not only listed as required slots.
- The existing `component-foundation` workbench is a foundation reference, not the implementation source of truth.
- Implementation-facing component work should now start from `../03-option-e-component-extraction/option-e-component-registry.md`.
- App-specific components must be traceable to `option-e.png` screen regions before they are added to a workbench.
- Do not generate PDF by default for this category. PDF is only useful if fixed-page distribution, annotation workflow, or page-break behavior becomes part of the decision.
- Primitive families:
  - status and state: `StateIndicator`, `InlineStatusText`, `StatusRowTreatment`, `StatusDetailCopy`
  - data and metrics: `MetricCard`, `MetricDelta`, `DataTable`, `TableRow`, `ColumnHeader`
  - controls: `Button`, `IconButton`, `Toolbar`, `FilterControl`, `SegmentedControl`, `Toggle`
  - investigation workspace: `DetailPane`, `EvidenceTimeline`, `RecommendationCard`, `RawTraceDrawer`, `SourceReference`
  - feedback states: `EmptyState`, `LoadingState`, `ErrorState`, `DisconnectedState`, `StaleDataNotice`
- Implementation baseline:
  - avoid a default `StatusPill` primitive
  - keep focus visually separate from severity and selected states
  - preserve explicit status text in every status-bearing component
  - make loading and empty states preserve layout rhythm

## Style Effects

Decision: Evidence Inset

Notes:

- Adjustable category.
- Must define selected row, focus, surface layering, severity emphasis, and raw trace styling without relying on badges.
- `style-effects-board.png` generated for comparison.
- Candidate options: Linework Minimal, Layered Surfaces, Focused Selection, Evidence Inset.
- Use `style-effects-difference-matrix.png` as the primary decision artifact.
- Use `style-effects-state-sequence.png` to compare default, hover, selected, focus, active, and loading states.
- Preferred final review artifacts are in `style-effects/`: HTML source, static PNG snapshot, state sequence, and criteria markdown.
- Selected option 4, `Evidence Inset`, from the `style-effects/style-effects-options` artifacts.
- Use inset-first surfaces for raw trace, evidence, source references, and selected detail.
- Keep hover/selection less dramatic than evidence hierarchy, while preserving accessible focus.
- Implementation baseline:
  - border: `#d6dde8`
  - selected fill: `#f4f8ff`
  - selected line: `#93c5fd`
  - focus: `#2563eb`
  - inset surface: `#eef2f7`
  - shadow: restrained inset treatment, avoid heavy elevation

## Implementation Notes

- Images are visual references.
- Markdown files are the source of truth for names and rules.
- Final decisions should become CSS tokens, primitive component variants, and state vocabulary.
- Style effects and motion must become explicit tokens/rules before implementation, not ad hoc component CSS.
