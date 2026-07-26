# Screen To Component Map

This map connects the selected target screens to required components.

## Target Screens

### Main Overview

Reference: Synth E1, `Runtime-Led Refactor Intelligence`

Primary user questions:

1. Can the current or recent AI execution be trusted enough to continue?
2. Which module, workflow, or agent configuration should be improved first?

Required regions:

- global shell
- runtime decision strip
- module priority table
- runtime/static correlation panel
- architecture signal summary
- recommendation queue

### Investigation Workspace

Reference: Synth E2, `Evidence-First Refactor Workbench`

Primary user questions:

1. Why is this module, workflow, or agent configuration risky?
2. What evidence supports the recommendation?
3. What action or approval is required before continuing?

Required regions:

- selected module detail
- context inspection and sufficiency panels
- execution confidence panel
- evidence timeline
- recommendation detail
- source references
- raw trace drawer

## Main Overview Mapping

| Region | Components | Purpose |
|---|---|---|
| App shell | `AppFrame`, `WorkspaceSidebar`, `GlobalCommandBar` | Keep product identity and navigation stable. |
| Runtime decision strip | `RuntimeDecisionStrip`, `ContextHealthSummary`, `ConfidenceDecisionPanel`, `CoordinationBlockerSummary`, `TraceFreshnessIndicator` | Answer whether execution can continue. |
| Module priority area | `ModulePriorityTable`, `ModulePriorityRow`, `ModuleQualityScoreCell`, `DependencySignalCell`, `TestingSignalCell`, `CompatibilitySignalCell`, `LayerDistributionCell` | Show refactor priority from runtime and static evidence. |
| Correlation area | `RuntimeStaticCorrelationPanel`, `ArchitectureSignalSummary` | Explain relationship between runtime failures and static structure. |
| Recommendation area | `RecommendationQueue`, `RecommendationCard`, `ImpactEffortScale`, `ApprovalGateAction` | Turn diagnosis into action. |
| Feedback layer | `LoadingState`, `EmptyState`, `StaleDataNotice`, `DisconnectedState`, `ErrorRecoveryPanel` | Preserve operational clarity across failures. |

## Investigation Workspace Mapping

| Region | Components | Purpose |
|---|---|---|
| Selected entity header | `SelectedModuleDetail`, `StateIndicator`, `InlineStatusText`, `StatusRowTreatment` | Keep selected table row and detail pane connected. |
| Runtime evidence | `ContextInspectionPanel`, `ContextSufficiencyPanel`, `ExecutionConfidencePanel`, `WorkflowQualityPanel` | Explain runtime judgment. |
| Conversation evidence | `RoutingObservationPanel`, `AgentRecommendationPanel`, `CoordinationRequestPanel` | Explain routing and coordination decisions. |
| Evidence stream | `EvidenceTimeline`, `SourceReferenceList`, `RawTraceDrawer` | Make evidence auditable without crowding the main canvas. |
| Recommendation detail | `RecommendationCard`, `EvidenceLinkList`, `ApprovalGateAction` | Show rationale, evidence, and next action. |

## Mobile Ordering

Mobile should stack in this order:

1. live/stale/disconnected state
2. runtime decision strip
3. filters and search
4. priority rows
5. selected detail
6. recommendation queue
7. evidence timeline
8. raw trace drawer trigger

## Coverage Checklist

- Runtime trust is visible before static module quality.
- Module table remains the primary work surface.
- Static architecture signals support prioritization.
- Recommendation queue remains action-oriented.
- Raw trace is accessible but not the main canvas.
- Status never depends on decorative badges or color alone.
