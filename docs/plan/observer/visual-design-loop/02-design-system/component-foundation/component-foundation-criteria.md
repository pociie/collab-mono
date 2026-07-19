# Component Foundation Criteria

## Purpose

Define reusable UI primitives for `Agent Runtime Observer` before screen-level implementation begins.

## Decision Types

- Contract decision: verify that each primitive can become reusable code.
- State decision: verify that component states are distinguishable.
- Evidence decision: verify that primitives support context, runtime, coordination, and static-quality review.

## Information Types

- Component anatomy
- State vocabulary
- Token contract
- Low-badge status expression
- Accessibility and focus behavior
- Information-model parity
- Capture-state equivalence

## Required Primitive Families

### Status And State

- `StateIndicator`
- `InlineStatusText`
- `StatusRowTreatment`
- `StatusDetailCopy`

### Data And Metrics

- `MetricCard`
- `MetricDelta`
- `DataTable`
- `TableRow`
- `ColumnHeader`

### Controls

- `Button`
- `IconButton`
- `Toolbar`
- `FilterControl`
- `SegmentedControl`
- `Toggle`

### Investigation Workspace

- `DetailPane`
- `EvidenceTimeline`
- `RecommendationCard`
- `RawTraceDrawer`
- `SourceReference`

### Feedback States

- `EmptyState`
- `LoadingState`
- `ErrorState`
- `DisconnectedState`
- `StaleDataNotice`

## Required States

- `default`
- `hover`
- `focus`
- `selected`
- `disabled`
- `loading`
- `empty`
- `error`
- `stale`
- `disconnected`
- `critical`
- `blocked`

## Evaluation Criteria

### Sample Fidelity

- Level 1 components are rendered with realistic data, state, evidence, and action areas.
- Components such as `EvidenceTimeline` are not represented only by slot names.
- Sample data comes from runtime, context, static module, coordination, recommendation, and trace concepts used by the target application.
- Each major component exposes visible tuning handles for vibe-coding adjustments.

### Reuse

- Overview and investigation workspace can use the same primitives.
- Status and row treatment are not duplicated as one-off CSS.
- Component names map cleanly to implementation files.

### Low-Badge Fit

- Decorative status badges and pills are not used as default status UI.
- Functional controls may still use button, segmented-control, toggle, or filter shapes.
- Status remains explicit through text, marker, row treatment, timeline marker, and detail copy.

### State Clarity

- Focus remains distinct from selected and severity.
- Critical remains distinct from blocked.
- Stale and disconnected remain distinct from runtime failure.
- Loading preserves layout rhythm.

### Operational Usefulness

- Metrics explain what changed.
- Tables support fast triage.
- Detail panes support evidence reading.
- Recommendations expose next action and approval needs.
- Raw trace remains inspectable but visually calmer than decision states.

### Option E Audit Fit

- Component changes are traced to `option-e-component-information-audit.md` when they are made for visual parity.
- Design-token drift, component-contract drift, information-model drift, and capture-state drift are not merged into one undifferentiated polish task.
- Live production, local workspace analysis, imported report, stale snapshot, and disconnected states are compared only after their equivalence or accepted difference is recorded.
- Repeated metric values, table counts, architecture signals, evidence event kinds, and status strip labels are treated as product information, not filler text.
- A component may be visually tuned only after required data differences are either matched, equivalent, accepted, data-blocked, deferred, or routed.

### Accessibility

- Status is never color-only.
- Focus is visible on all interactive primitives.
- Disabled controls remain legible.
- Row treatment does not hide text contrast.

## Review Questions

- Can a single `TableRow` primitive support default, selected, critical, stale, and blocked cases?
- Does `StateIndicator` work in tables, timelines, metrics, and detail panes?
- Is `StatusRowTreatment` clear without becoming an alert wall?
- Are action controls visually distinct from passive status text?
- Does the component contract give enough detail for implementation?
- Are visible values and labels driven by the same information model as the target, or has the difference been classified?
- Is the captured state equivalent to the target state before visual deltas are judged?
