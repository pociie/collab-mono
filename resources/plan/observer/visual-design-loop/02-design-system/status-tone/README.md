# Status Tone Artifacts

This folder contains decision-oriented artifacts for the `Status Tone` design-system category.

The goal is to choose how `Agent Runtime Observer` communicates runtime, context, coordination, workflow, and static-quality states without decorative badges or status pills.

## Decision Question

Which low-badge status treatment makes operational states clear across tables, timelines, metric summaries, detail panes, and recommendations while preserving the selected `High Clarity`, `Evidence Expanded`, and `Evidence Inset` direction?

## Minimum Format Set

Based on `../artifact-format-guide.md`, this category needs:

- `status-tone-options.html`: source artifact for comparing status treatment strategies.
- `status-tone-options.png`: static review snapshot for quick visual comparison.
- `status-tone-matrix.html`: source artifact for semantic status mapping.
- `status-tone-matrix.png`: static review snapshot for status vocabulary.
- `status-tone-criteria.md`: criteria and review questions.
- `status-tone-contract.md`: implementation-oriented status vocabulary draft.

PDF is not part of the default minimum set because the decision does not depend on fixed-page composition, annotation workflow, or page-break behavior.

GIF or video is not required because this decision is about semantic distinction and state presentation, not motion timing.

## Candidate Strategies

1. `Text-First Severity`
   - Primary signal is precise inline wording.
   - Best for metric summaries and dense reports.

2. `Marker + Text`
   - Small marker plus explicit text.
   - Best for tables and timelines.

3. `Row Treatment`
   - Row background, left rail, and selected-state treatment show severity.
   - Best for prioritization and focus recovery.

4. `Contextual Copy`
   - Detail panels explain what the state means and what action is expected.
   - Best for investigation and recommendations.

## Selected Strategy

Decision: `Row Treatment`

Selected from `status-tone-options.png` option 3.

Reasons:

- It makes priority and selected-row recovery visible without decorative badges or status pills.
- It fits the `Evidence Inset` direction by using row surface, left rail, and calm severity emphasis.
- It supports table-first triage, which is central to runtime and static-quality review.
- It still allows text and marker semantics to remain available in status cells and timelines.

## Review Guidance

Use `Row Treatment` as the primary table and selected-row strategy. Keep supporting primitives from the other options where they clarify the UI without changing the selected direction.

Recommended composition:

- Table cells: `Marker + Text`
- Timeline items: `Marker + Text`
- Metric summaries: `Text-First Severity`
- Critical and selected rows: `Row Treatment`
- Detail panes and recommendations: `Contextual Copy`

Avoid badge, chip, and pill shapes unless the element is a functional control such as a filter, segmented control, toggle, or explicit action.
