# Component Inventory

This inventory collects the components required to implement the selected Option E / Synth E1 / Synth E2 direction.

The inventory is grouped by layout purpose, not by implementation folder. Component ownership can be refined later during application implementation.

## Source Direction

- Primary style direction: Option E, `Refactor Intelligence Board`
- Main overview reference: Synth E1, `Runtime-Led Refactor Intelligence`
- Detail/workbench reference: Synth E2, `Evidence-First Refactor Workbench`

## Component Coverage Goals

- The first screen must answer whether the current AI execution can continue.
- Runtime trust signals must lead into module refactor priority.
- Static structure quality must support prioritization, not replace runtime diagnosis.
- Recommendations must connect evidence, impact, effort, and next action.
- Raw trace and source references must be progressively disclosed.

## Rendering Levels

### Level 1. Full UI Sample Required

These components define the product experience and must be rendered as actual UI samples in `component-workbench.html`.

| Component | Used In | Sample State | Tuning Handles |
|---|---|---|---|
| `RuntimeDecisionStrip` | Synth E1 overview | blocked confidence, partial context, approval required, live trace | strip density, severity balance, metric wording |
| `ModulePriorityTable` | Synth E1 overview | critical row, stale row, selected row | row hierarchy, column density, rail strength |
| `RuntimeStaticCorrelationPanel` | Synth E1 overview | runtime risk correlated with static module risk | chart restraint, label clarity, evidence link visibility |
| `SelectedModuleDetail` | Synth E2 workbench | selected critical module with evidence and action | detail density, evidence readability, action prominence |
| `EvidenceTimeline` | Synth E2 workbench | critical, partial, required, blocked, at-risk events | marker prominence, time column, evidence note length |
| `RecommendationQueue` | Synth E1/E2 | high impact recommendation with approval need | queue density, action visibility, impact/effort display |
| `RecommendationCard` | Synth E1/E2 | target, proposed change, rationale, evidence, approval | copy hierarchy, evidence links, button prominence |
| `RawTraceDrawer` | Synth E2 workbench | JSON/log trace with source refs | monospace density, inset depth, copy action |
| `CoordinationRequestPanel` | Synth E1/E2 | approval gate required | required-action emphasis, control surface clarity |
| `ConfidenceDecisionPanel` | Synth E1/E2 | score below threshold and blocked decision | threshold display, risk list, approval clarity |

### Level 2. Compact UI Sample

These components should be shown as compact panels.

| Component | Used In | Sample State | Tuning Handles |
|---|---|---|---|
| `ArchitectureSignalSummary` | Synth E1 overview | cycle, hotspot, instability, low test ratio | metric density, severity restraint |
| `ContextHealthSummary` | Synth E1/E2 | partial context and budget warning | missing/risky grouping, budget display |
| `ContextInspectionPanel` | Synth E2 | missing/risky/misplaced context | grouping, recommendation copy |
| `ContextSufficiencyPanel` | Synth E2 | insufficient verdict | rationale length, reviewed list |
| `WorkflowQualityPanel` | Synth E2 | observations, signals, proposals | signal grouping, proposal priority |
| `RoutingObservationPanel` | Synth E2 | context requested outcome | route clarity, selected agent display |
| `AgentRecommendationPanel` | Synth E2 | proposed agent configuration change | confidence display, evidence emphasis |
| `SourceReferenceList` | Synth E2 | source refs and trace refs | link density, source grouping |

### Level 3. Primitive Reference

These can be shown as state or primitive reference examples.

| Component | Purpose |
|---|---|
| `StateIndicator` | marker plus explicit status text |
| `InlineStatusText` | status wording without pill container |
| `StatusRowTreatment` | row rail and surface treatment |
| `Button` | explicit command |
| `Toolbar` | controls close to data |
| `FilterControl` | functional filtering |
| `MetricCard` | numeric status summary |
| `TableRow` | repeated data row |
| `LoadingState` | preserve layout rhythm |
| `EmptyState` | recovery copy |

## Global Shell

| Component | Purpose | Screen Role | Priority | Notes |
|---|---|---|---|---|
| `AppFrame` | Overall app shell with sidebar, command bar, and content canvas. | overview, workbench | high | Defines density and page rhythm. |
| `WorkspaceSidebar` | Domain navigation for runtime quality, architecture health, AI inspection. | overview, workbench | high | Keep dense and operational. |
| `GlobalCommandBar` | Project/environment/search/refresh/live state controls. | overview | high | First visible operational control surface. |
| `EnvironmentSelector` | Switch project, environment, or run target. | overview | medium | Functional control, not decorative chip. |
| `LiveStateControl` | Show live, stale, or disconnected source state. | overview | high | Must distinguish stale from disconnected. |

## Runtime Trust Layer

| Component | Purpose | Screen Role | Priority | Notes |
|---|---|---|---|---|
| `RuntimeDecisionStrip` | Compress context, confidence, coordination, workflow, and trace freshness. | overview | high | First five-second trust answer. |
| `ContextHealthSummary` | Show context inspection status and missing/risky/misplaced context. | overview, workbench | high | Uses `ContextInspectionReport`. |
| `ConfidenceDecisionPanel` | Show score, threshold, decision, missing context, risks, approvals. | overview, workbench | high | Uses `ExecutionConfidenceReport`. |
| `CoordinationBlockerSummary` | Surface requests, approvals, and blocked handoffs. | overview | high | Uses `CoordinationRequest`. |
| `TraceFreshnessIndicator` | Show live/stale/disconnected run trace state. | overview | medium | Avoid looking like module failure. |
| `RuntimeEventCounter` | Show manifest/run/context/confidence/guardrail/coordination event counts. | overview | medium | Should support triage, not decorative metrics. |

## Refactor Intelligence Layer

| Component | Purpose | Screen Role | Priority | Notes |
|---|---|---|---|---|
| `ModulePriorityTable` | Primary work surface for module risk and refactor priority. | overview | high | Sort, filter, selected row, row treatment. |
| `ModulePriorityRow` | Module score, fan-in/out, instability, cycles, hotspots, tests, status. | overview | high | Must support row treatment. |
| `ModuleQualityScoreCell` | Compact score and fitness status. | overview | high | Text and number, not color only. |
| `DependencySignalCell` | Fan-in/out, instability, cycle status. | overview | medium | Can use compact micro bars. |
| `TestingSignalCell` | Test file count and test ratio. | overview | medium | Needs threshold language. |
| `CompatibilitySignalCell` | Generated ignored, wrapper, deprecated alias counts. | overview | medium | Keep muted unless actionable. |
| `LayerDistributionCell` | Domain/application/adapter file counts. | overview | medium | Useful for architecture smell review. |
| `RuntimeStaticCorrelationPanel` | Show how runtime risk and static risk correlate. | overview | high | Chart must support triage. |
| `ArchitectureSignalSummary` | Summarize cycles, hotspots, fitness, instability. | overview | medium | Avoid architecture-only framing. |

## Investigation Workspace

| Component | Purpose | Screen Role | Priority | Notes |
|---|---|---|---|---|
| `SelectedModuleDetail` | Explain selected module risk, evidence, and action context. | workbench | high | Detail should follow selected table row. |
| `ContextInspectionPanel` | Show missing/risky/misplaced context and budget. | workbench | high | Uses `ContextInspectionReport`. |
| `ContextSufficiencyPanel` | Show verdict, missing candidates, rationale, reviewed items. | workbench | high | Uses `ContextSufficiencyVerdict`. |
| `ExecutionConfidencePanel` | Explain confidence decision and required approvals. | workbench | high | Must distinguish degraded vs blocked. |
| `WorkflowQualityPanel` | Show observations, signals, proposals. | workbench | medium | Uses `WorkflowQualityProfile`. |
| `EvidenceTimeline` | Combine runtime events and static analysis signals. | workbench | high | Marker plus text. |
| `SourceReferenceList` | Link evidence to files, trace events, or reports. | workbench | medium | Progressive disclosure. |
| `RawTraceDrawer` | Inspect JSON/log details. | workbench | high | Drawer or detail panel, not main canvas. |

## Conversation And Coordination Layer

| Component | Purpose | Screen Role | Priority | Notes |
|---|---|---|---|---|
| `RoutingObservationPanel` | Show route kind, topology, selected agents, confidence, outcome. | workbench | medium | Uses `RoutingObservation`. |
| `AgentRecommendationPanel` | Show target, proposed change, rationale, evidence, confidence. | workbench | high | Uses `AgentConfigurationRecommendation`. |
| `CoordinationRequestPanel` | Show request kind, status, recommended action, control surface, responses. | overview, workbench | high | Approval action must be clear. |
| `ApprovalGateAction` | Explicit action for approvals or required control surfaces. | overview, workbench | high | Functional button, not badge. |

## Recommendation Layer

| Component | Purpose | Screen Role | Priority | Notes |
|---|---|---|---|---|
| `RecommendationQueue` | Queue proposals by impact, risk, effort, and evidence. | overview, workbench | high | Action layer after diagnosis. |
| `RecommendationCard` | One recommendation with rationale, evidence, and action. | overview, workbench | high | Avoid nested cards. |
| `ImpactEffortScale` | Show expected impact and implementation effort. | overview, workbench | medium | Compact, scan-friendly. |
| `EvidenceLinkList` | Show supporting references. | workbench | medium | Keep text-first. |

## Feedback And Recovery

| Component | Purpose | Screen Role | Priority | Notes |
|---|---|---|---|---|
| `LoadingState` | Preserve layout rhythm during data load. | all | high | Skeleton dimensions match final layout. |
| `EmptyState` | Explain missing filtered results or absent traces. | all | medium | No decorative illustration required. |
| `ErrorRecoveryPanel` | Explain failure and recovery action. | all | high | Different from critical runtime risk. |
| `StaleDataNotice` | Explain stale source data. | overview, workbench | high | Not a runtime failure. |
| `DisconnectedState` | Explain unavailable source and reconnect action. | overview, workbench | high | Not module quality failure. |

## Primitive Dependencies

- `StateIndicator`
- `InlineStatusText`
- `StatusRowTreatment`
- `StatusDetailCopy`
- `MetricCard`
- `MetricDelta`
- `DataTable`
- `TableRow`
- `Toolbar`
- `FilterControl`
- `DetailPane`
- `EvidenceTimeline`
- `RecommendationCard`
- `RawTraceDrawer`

## Vibe-Coding Adjustment Categories

- density and row rhythm
- status row treatment strength
- table hierarchy and scan speed
- detail pane evidence readability
- recommendation action prominence
- trace drawer technical tone
- chart usefulness and restraint
- empty/loading/error recovery clarity
