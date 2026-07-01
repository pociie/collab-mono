# Component Foundation Contract

This contract translates selected design-system decisions into reusable UI primitives.

## Selected Design Inputs

- Typography: `Technical Inspector`
- Color theme: `High Clarity`
- Density and spacing: `Evidence Expanded`
- Style effects: `Evidence Inset`
- Status tone: `Row Treatment`
- Badge policy: decorative status badges and pills are avoided by default

## Primitive Component Contract

| Primitive | Purpose | Required States | Token Dependencies | Avoid |
|---|---|---|---|---|
| `StateIndicator` | Small marker plus accessible status label. | default, critical, blocked, stale, disconnected | status color, marker size, text color | color-only dots without text |
| `InlineStatusText` | Explicit status wording inside tables, metrics, and timelines. | default, warning, critical, blocked, muted | status text colors, typography label | pill or chip containers |
| `StatusRowTreatment` | Row surface and left rail for selected or high-priority rows. | selected, critical, blocked, stale | selected fill, selected line, severity rail | replacing focus state |
| `StatusDetailCopy` | Short meaning and next-action copy in detail panes. | default, critical, blocked, required | body text, severity emphasis | long explanatory blocks |
| `MetricCard` | Numeric value with status summary and trend context. | default, critical, degraded, loading | surface, border, metric type | decorative card nesting |
| `DataTable` | Dense module and workflow comparison surface. | default, loading, empty, stale | row height, cell padding, dividers | card-per-row layout on desktop |
| `TableRow` | Repeatable row with status, score, and next action. | default, hover, focus, selected, critical, blocked | row height, row rail, focus ring | status-only color fills |
| `Toolbar` | Controls close to the data they affect. | default, sticky, disabled | control gap, border, background | detached marketing-style header |
| `FilterControl` | Functional filtering control. | default, active, focus, disabled | control shape, focus ring | decorative chips used as status |
| `DetailPane` | Evidence and rationale reading space. | default, selected, loading, error | panel padding, inset surface | nested cards inside cards |
| `EvidenceTimeline` | Ordered runtime, context, and coordination events. | default, critical, required, stale | marker, divider, time label | color-only event state |
| `RecommendationCard` | Actionable proposal with rationale and evidence. | default, required, approved, blocked | surface, action button, status text | hidden approval requirements |
| `RawTraceDrawer` | Inspectable JSON/log trace surface. | default, loading, error | monospace, inset surface, raw padding | heavy shadow or alert styling |

## Layout-Purpose Component Contract

These components are required by the selected Option E / Synth E1 / Synth E2 direction. They compose the primitives above into product regions.

| Component | Purpose | Built From | Primary Screen |
|---|---|---|---|
| `AppFrame` | Overall shell with sidebar and command canvas. | `WorkspaceSidebar`, `GlobalCommandBar` | overview, workbench |
| `RuntimeDecisionStrip` | First five-second execution trust answer. | `MetricCard`, `StateIndicator`, `InlineStatusText` | overview |
| `ContextHealthSummary` | Summarize missing, risky, misplaced context and budget. | `MetricCard`, `StatusDetailCopy` | overview, workbench |
| `ConfidenceDecisionPanel` | Explain score, threshold, decision, risks, approvals. | `MetricCard`, `RecommendationCard`, `ApprovalGateAction` | overview, workbench |
| `CoordinationBlockerSummary` | Surface blocked coordination and approval needs. | `StateIndicator`, `InlineStatusText`, `ApprovalGateAction` | overview |
| `ModulePriorityTable` | Primary refactor intelligence work surface. | `DataTable`, `TableRow`, `StatusRowTreatment` | overview |
| `RuntimeStaticCorrelationPanel` | Explain runtime/static risk relationship. | chart primitive, `InlineStatusText` | overview |
| `ArchitectureSignalSummary` | Summarize cycles, hotspots, tests, instability. | `MetricCard`, `DataTable` | overview |
| `SelectedModuleDetail` | Explain selected module evidence and action. | `DetailPane`, `StatusDetailCopy`, `SourceReference` | workbench |
| `EvidenceTimeline` | Combine runtime and static evidence events. | `StateIndicator`, timeline item | workbench |
| `RecommendationQueue` | Queue proposals by impact, effort, evidence, action. | `RecommendationCard`, `ApprovalGateAction` | overview, workbench |
| `AgentRecommendationPanel` | Show target, proposed change, rationale, evidence, confidence. | `RecommendationCard`, `EvidenceLinkList` | workbench |
| `CoordinationRequestPanel` | Show request kind, status, action, responses. | `DetailPane`, `ApprovalGateAction` | workbench |
| `RawTraceDrawer` | Progressive disclosure for JSON/log details. | `DetailPane`, code surface | workbench |

## Status Rules

- Use `StateIndicator` plus `InlineStatusText` for repeated status cells.
- Use `StatusRowTreatment` for selected, critical, blocked, or high-priority table rows.
- Use `StatusDetailCopy` when the user needs to understand why a status matters.
- Do not create a default `StatusPill` primitive.

## Interaction Rules

- Focus is always represented by the focus token, not severity color.
- Selected row uses surface and rail; keyboard focus may appear on top.
- Hover is quieter than selected.
- Loading preserves component dimensions.
- Disabled controls remain readable but clearly unavailable.

## Layout Rules

- Table row height: `44px`
- Table cell horizontal padding: `16px`
- Panel padding: `20px`
- Section gap: `16px`
- Detail line-height: `20px`
- Raw trace padding: `16px`

## Implementation Notes

- Keep primitives small and composable.
- Prefer one primitive with variants over multiple one-off components.
- Component names should map directly to implementation files.
- CSS tokens should be shared across overview and investigation workspace.
