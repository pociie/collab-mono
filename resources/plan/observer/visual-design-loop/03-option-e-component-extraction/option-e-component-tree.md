# Option E Component Tree

## Purpose

Define the implementation hierarchy extracted from `option-e.png`.

This tree is the bridge between visual decomposition and component implementation.

## Page Tree

```text
AgentRuntimeObserverPage
  AppShell
    WorkspaceSidebar
      SidebarHeader
      SidebarSection
      SidebarItem
      SidebarFooterAction
    TopControlBar
      ProjectSelector
      EnvironmentSelector
      LiveStateIndicator
      AutoRefreshToggle
      GlobalSearchInput
      HelpButton
      NotificationButton
      UserAvatar
    MainCanvas
      PageHeader
        PageTitle
        PageSubtitle
        LastUpdatedControl
        RefreshButton
      RuntimeRiskOverview
        RuntimeRiskSummaryCard
        ContextReadinessCard
        ExecutionConfidenceCard
        CoordinationBlockerCard
        WorkflowHealthCard
        RuntimeErrorRateCard
        RecentImpactCard
      IntelligenceGrid
        ModulePriorityPanel
          PanelHeader
          ModulePriorityFilters
          ModulePriorityTable
            ModulePriorityHeaderRow
            ModulePriorityRow
              RankCell
              ModuleIdentityCell
              RuntimeRiskCell
              ContextReadinessCell
              ConfidenceCell
              CoordinationBlockerCell
              FanInCell
              FanOutCell
              CyclesCell
              HotspotCell
              TestRatioCell
              MigrationDebtCell
              ModuleActionCell
          ModulePriorityFooterAction
        RuntimeStaticCorrelationPanel
          CorrelationScatterPlot
          CorrelationAxisLabel
          CorrelationPoint
          CorrelationTooltip
          CorrelationInsightCard
        ArchitectureSignalsPanel
          ArchitectureSignalCard
          ArchitectureDashboardAction
      InvestigationGrid
        SelectedModuleDetailPanel
          SelectedModuleHeader
          ModuleStatusLabel
          ModuleDetailTabs
          ModuleFactList
          ModuleRiskIssueList
        EvidenceTimelinePanel
          TimelineFilterControls
          EvidenceEventList
            EvidenceEventRow
              EventSeverityMarker
              EventKindLabel
              EventTime
              EventTitle
              EventEvidenceSummary
              EventSourceReference
          TimelineFooterAction
        RefactorRecommendationsPanel
          RecommendationCard
            RecommendationTitle
            RecommendationImpactEffort
            RecommendationRationale
            RecommendationActionButton
          RecommendationFooterAction
      SystemStatusStrip
        DataSourceStatus
        IngestionRateStatus
        TraceStorageStatus
        InspectionStatus
        ActiveAlertsSummary
```

## Component Levels

### Page

- `AgentRuntimeObserverPage`

### Layout

- `AppShell`
- `MainCanvas`
- `IntelligenceGrid`
- `InvestigationGrid`

### Section

- `WorkspaceSidebar`
- `TopControlBar`
- `PageHeader`
- `RuntimeRiskOverview`
- `ModulePriorityPanel`
- `RuntimeStaticCorrelationPanel`
- `ArchitectureSignalsPanel`
- `SelectedModuleDetailPanel`
- `EvidenceTimelinePanel`
- `RefactorRecommendationsPanel`
- `SystemStatusStrip`

### Component

- metric cards
- module table
- table rows/cells
- correlation chart pieces
- signal cards
- detail facts and issue list
- timeline filters and event rows
- recommendation cards
- status strip items

### Primitive

- `Button`
- `IconButton`
- `Select`
- `SearchInput`
- `Toggle`
- `StateIndicator`
- `InlineStatusText`
- `StatusRowTreatment`
- `MetricValue`
- `Sparkline`
- `Panel`
- `Table`
- `Tab`
- `ProgressBar`

## Extraction Rule

Only create a component when one of these is true:

- It appears as a visually repeated element in `option-e.png`.
- It owns a meaningful data contract.
- It owns a meaningful state contract.
- It is reused across two or more sections.
- It needs independent vibe-coding adjustment.

Avoid splitting purely decorative fragments into separate components.
