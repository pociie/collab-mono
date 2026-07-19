# Option E Screen Decomposition

## Purpose

Decompose `option-e.png` into implementation-ready screen regions before extracting components.

## Primary Information Flow

The screen should guide the operator through this sequence:

1. Is the current runtime state live and trustworthy?
2. Which runtime risks are currently most important?
3. Which module should be improved first?
4. How do runtime risk and static module risk correlate?
5. What evidence explains the selected module risk?
6. What refactor recommendation should be acted on?
7. Are data source, ingestion, trace storage, inspection, and alerts healthy?

## Screen Regions

### R0. App Shell

Visible structure:

- dark left navigation
- top control bar
- main canvas

User decision:

- Which workspace/domain am I reviewing?
- Which project/environment/run state is active?

Extracted section components:

- `AppShell`
- `WorkspaceSidebar`
- `TopControlBar`
- `MainCanvas`

### R1. Top Control Bar

Visible structure:

- project selector
- environment selector
- live state
- time/auto-refresh
- search
- help/notification/user controls

User decision:

- Am I looking at the right project, environment, and current data?

Extracted section components:

- `ProjectSelector`
- `EnvironmentSelector`
- `LiveStateIndicator`
- `AutoRefreshToggle`
- `GlobalSearchInput`
- `NotificationButton`
- `UserAvatar`

### R2. Page Header

Visible structure:

- page title
- short subtitle
- last updated time
- refresh action

User decision:

- What board am I on, and when was it last updated?

Extracted section components:

- `PageHeader`
- `LastUpdatedControl`

### R3. Runtime Risk Overview

Visible structure:

- horizontal set of compact metric/risk cards
- risk summary, context readiness, execution confidence, blockers, workflow health, error rate, recent impact

User decision:

- Can the current runtime execution continue?
- Which runtime signal should receive attention first?

Extracted section components:

- `RuntimeRiskOverview`
- `RuntimeRiskSummaryCard`
- `SparklineMetricCard`
- `CoordinationBlockerCard`
- `RecentImpactCard`

### R4. Module Priority

Visible structure:

- panel header
- filter controls
- dense module table
- selected/critical rows
- action column

User decision:

- Which module should be fixed first?
- Why is the module ranked highly?

Extracted section components:

- `ModulePriorityPanel`
- `ModulePriorityFilters`
- `ModulePriorityTable`
- `ModulePriorityRow`
- `ModuleMetricCell`
- `ModuleActionCell`

### R5. Runtime + Static Correlation

Visible structure:

- scatter chart
- highlighted point tooltip
- explanatory notes

User decision:

- Does runtime risk correlate with static module risk?
- Is the selected module in the high-risk area?

Extracted section components:

- `RuntimeStaticCorrelationPanel`
- `CorrelationScatterPlot`
- `CorrelationPoint`
- `CorrelationTooltip`
- `CorrelationInsightCard`

### R6. Architecture Signals

Visible structure:

- vertical signal list/cards
- cycle count, high fan-in, duplicate hotspots, low test ratio, migration debt
- action to open architecture dashboard

User decision:

- Which static architecture signal explains the priority?

Extracted section components:

- `ArchitectureSignalsPanel`
- `ArchitectureSignalCard`
- `ArchitectureDashboardAction`

### R7. Selected Module Detail

Visible structure:

- selected module title and status
- tabs
- facts table
- risk issue list

User decision:

- What exactly is wrong with this selected module?
- Which evidence supports the risk?

Extracted section components:

- `SelectedModuleDetailPanel`
- `SelectedModuleHeader`
- `ModuleDetailTabs`
- `ModuleFactList`
- `ModuleRiskIssueList`

### R8. Evidence Timeline

Visible structure:

- panel header
- signal filters
- event rows with kind, time, severity, evidence text, and source/module reference
- footer action

User decision:

- What sequence of runtime/static evidence led to the current recommendation?

Extracted section components:

- `EvidenceTimelinePanel`
- `TimelineFilterControls`
- `EvidenceEventList`
- `EvidenceEventRow`
- `TimelineFooterAction`

### R9. Refactor Recommendations

Visible structure:

- recommendation list
- recommendation cards
- impact/effort labels
- generation action
- footer action

User decision:

- Which recommendation should be acted on?
- What is the impact, effort, and rationale?

Extracted section components:

- `RefactorRecommendationsPanel`
- `RecommendationCard`
- `RecommendationImpactEffort`
- `RecommendationActionButton`

### R10. System Status Strip

Visible structure:

- data source status
- ingestion rate
- trace storage
- inspection status
- active alert counts

User decision:

- Is the telemetry pipeline itself healthy?

Extracted section components:

- `SystemStatusStrip`
- `DataSourceStatus`
- `IngestionRateStatus`
- `TraceStorageStatus`
- `InspectionStatus`
- `ActiveAlertsSummary`

## Synthesis Inputs

Use Synth E1 to strengthen:

- runtime trust hierarchy;
- confidence/context/coordination visibility;
- first five-second state judgment.

Use Synth E2 to strengthen:

- selected module evidence;
- timeline clarity;
- raw trace/source reference progressive disclosure;
- approval and recommendation action clarity.

The base layout remains Option E.
