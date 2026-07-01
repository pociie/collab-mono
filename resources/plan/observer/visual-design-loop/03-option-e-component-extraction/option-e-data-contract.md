# Option E Data Contract

## Purpose

Define the data required to implement the components extracted from `option-e.png`.

This is a UI-facing contract. It does not require the final backend schema yet.

## App Shell And Top Control Data

```ts
type AppShellModel = {
  navigation: Array<{
    section: "overview" | "runtime-quality" | "architecture-health" | "ai-inspection" | "data-integration" | "settings";
    label: string;
    items: Array<{
      id: string;
      label: string;
      active?: boolean;
      expanded?: boolean;
      children?: Array<{ id: string; label: string; active?: boolean }>;
    }>;
  }>;
  controls: {
    project: { id: string; label: string };
    environment: { id: string; label: string };
    liveState: "live" | "stale" | "disconnected";
    currentTime: string;
    autoRefreshEnabled: boolean;
    searchPlaceholder: string;
    notificationCount: number;
    userInitials: string;
  };
};
```

## Page Header Data

```ts
type PageHeaderModel = {
  title: string;
  subtitle: string;
  lastUpdatedAt: string;
  primaryAction: {
    label: string;
    kind: "refresh" | "generate" | "open";
  };
};
```

## Shared Panel Data

```ts
type PanelHeaderModel = {
  title: string;
  subtitle?: string;
  status?: {
    label: string;
    tone: "neutral" | "success" | "warning" | "danger" | "info";
  };
  actions?: Array<{
    label: string;
    kind: "primary" | "secondary" | "icon" | "menu";
  }>;
};
```

## Runtime Risk Overview Data

```ts
type RuntimeRiskOverviewModel = {
  overallRisk: {
    level: "low" | "medium" | "high" | "critical";
    affectedModuleCount: number;
    totalModuleCount: number;
    summary: string;
  };
  contextReadiness: {
    percent: number;
    status: "sufficient" | "partial" | "insufficient";
    trend: number[];
  };
  executionConfidence: {
    percent: number;
    threshold: number;
    status: "continue" | "degraded" | "blocked";
    trend: number[];
  };
  coordinationBlockers: {
    count: number;
    openRequestCount: number;
    status: "open" | "required" | "blocked";
  };
  workflowHealth: {
    percent: number;
    status: "healthy" | "degraded" | "critical";
    trend: number[];
  };
  runtimeErrorRate: {
    percent: number;
    baseline: string;
    trend: number[];
  };
  recentImpact: {
    level: "low" | "medium" | "high";
    affectedModuleCount: number;
    summary: string;
  };
};
```

## Module Priority Data

```ts
type ModulePriorityRowModel = {
  rank: number;
  moduleId: string;
  moduleName: string;
  modulePath: string;
  runtimeRisk: "low" | "medium" | "high" | "critical";
  contextReadinessPercent: number;
  confidencePercent: number;
  coordinationBlockerCount: number;
  fanIn: number;
  fanOut: number;
  cycleCount: number;
  hotspotScore: number;
  testRatioPercent: number;
  migrationDebt: "low" | "medium" | "high";
  recommendedAction: string;
  selected?: boolean;
  rowState?: "default" | "critical" | "selected" | "stale";
};
```

```ts
type ModulePriorityTableModel = {
  filters: Array<{
    id: string;
    label: string;
    count?: number;
    active?: boolean;
  }>;
  rows: ModulePriorityRowModel[];
  sort: {
    column: keyof ModulePriorityRowModel;
    direction: "asc" | "desc";
  };
  resultCount: number;
};
```

## Runtime Static Correlation Data

```ts
type RuntimeStaticCorrelationModel = {
  points: Array<{
    moduleId: string;
    moduleName: string;
    runtimeRiskScore: number;
    staticRiskScore: number;
    contextReadinessPercent: number;
    confidencePercent: number;
    selected?: boolean;
  }>;
  correlation: number;
  insights: Array<{
    title: string;
    summary: string;
  }>;
};
```

## Architecture Signals Data

```ts
type ArchitectureSignalsModel = {
  cycles: { count: number; severeCount: number };
  highFanIn: { moduleCount: number; threshold: number };
  duplicateHotspots: { count: number; threshold: number };
  lowTestRatio: { moduleCount: number; thresholdPercent: number };
  migrationDebt: { level: "low" | "medium" | "high"; summary: string };
};
```

## Selected Module Detail Data

```ts
type SelectedModuleDetailModel = {
  moduleId: string;
  moduleName: string;
  status: "low" | "medium" | "high" | "critical";
  facts: Array<{ label: string; value: string; tone?: "neutral" | "warning" | "danger" }>;
  issues: Array<{
    severity: "info" | "warning" | "danger";
    title: string;
    evidence: string;
  }>;
  tabs: Array<"overview" | "dependencies" | "code" | "change-history" | "related-issues">;
};
```

## Evidence Timeline Data

```ts
type EvidenceTimelineEventModel = {
  eventId: string;
  kind: "runtime" | "coordination" | "static" | "test" | "code";
  severity: "info" | "warning" | "danger";
  time: string;
  title: string;
  summary: string;
  sourceRef?: string;
  relatedModuleId?: string;
  action?: {
    label: string;
    kind: "open-source" | "open-trace" | "open-module" | "filter";
  };
};
```

```ts
type EvidenceTimelineModel = {
  filters: Array<{
    id: "all" | "runtime" | "coordination" | "static" | "test" | "code";
    label: string;
    active: boolean;
  }>;
  events: EvidenceTimelineEventModel[];
  footerAction?: { label: string; kind: "open-all" | "load-more" };
};
```

## Refactor Recommendation Data

```ts
type RefactorRecommendationModel = {
  recommendationId: string;
  targetModuleId: string;
  title: string;
  impact: "low" | "medium" | "high";
  effort: "small" | "medium" | "large";
  rationale: string;
  evidenceRefs: string[];
  actionLabel: string;
  status?: "draft" | "ready" | "requires-approval" | "generated";
};
```

```ts
type RefactorRecommendationsPanelModel = {
  recommendations: RefactorRecommendationModel[];
  generatedByAi: boolean;
  footerAction?: { label: string; kind: "view-all" | "generate-more" };
};
```

## System Status Data

```ts
type SystemStatusStripModel = {
  dataSource: { name: string; status: "connected" | "stale" | "disconnected"; lastSeen: string };
  ingestionRate: { eventsPerSecond: number; status: "healthy" | "degraded" };
  traceStorage: { usedGb: number; totalGb: number; percent: number };
  inspectionStatus: { status: "running" | "complete" | "failed"; updatedAt: string };
  activeAlerts: { danger: number; warning: number; info: number };
};
```
