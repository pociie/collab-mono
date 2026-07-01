export type RuntimeInspection = {
  inspectedAt?: string;
  status?: {
    counts?: {
      activeOrchestratorRuns?: number;
      activeSubAgentRuns?: number;
      pendingApprovals?: number;
      activeNegotiations?: number;
      recentCompleted?: number;
      recentFailed?: number;
    };
    quality?: {
      profileCount?: number;
      pendingProposalCount?: number;
      profiles?: unknown[];
    };
    activeTasks?: unknown[];
    pendingApprovals?: unknown[];
    activeNegotiations?: Array<{
      title?: string;
      summary?: string;
      kind?: string;
      recommendedAction?: string;
      proposalCount?: number;
    }>;
    recentCompleted?: unknown[];
    recentFailed?: unknown[];
    contextEvidence?: ContextEvidenceReport;
  };
};

export type RefactorMetricStatus = 'pass' | 'warn' | 'fail' | 'not_configured';
export type RefactorBoundarySource = 'module-boundary-map' | 'workspace-discovered' | string;
export type FitnessFilter = 'all' | 'configured' | 'missing' | RefactorMetricStatus;

export type RefactorModuleMetric = {
  id: string;
  layer: string;
  root: string;
  packageName?: string;
  workspaceName?: string;
  boundarySource: RefactorBoundarySource;
  hasPackageJson: boolean;
  hasFitness: boolean;
  packageScripts: string[];
  fileCount: number;
  generatedSourceFileCount?: number;
  sourceLineCount: number;
  testFileCount?: number;
  domainFileCount?: number;
  applicationFileCount?: number;
  adapterFileCount?: number;
  fanIn: number;
  fanOut: number;
  instability: number;
  abstractness: number;
  distanceFromMainSequence: number;
  circularDependencyCount: number;
  forbiddenDependencyCount: number;
  encapsulationViolationCount: number;
  deprecatedAliasCount: number;
  compatibilityWrapperCount: number;
  hotspotCount: number;
  fitnessStatus: RefactorMetricStatus;
  score: number;
};

export type RefactorHotspot = {
  file: string;
  moduleId: string;
  reason: string;
  severity: 'info' | 'warning' | 'blocking';
  value: number;
  threshold: number;
  suggestion: string;
};

export type RefactorFitnessResult = {
  id: string;
  moduleId: string;
  status: RefactorMetricStatus;
  command: string;
  summary: string;
  durationMs: number;
};

export type RefactorMetricsReport = {
  generatedAt: string;
  summary: {
    moduleCount: number;
    officialBoundaryCount?: number;
    discoveredWorkspaceCount?: number;
    modulesWithFitnessCount?: number;
    modulesMissingFitnessCount?: number;
    generatedSourceFileCount?: number;
    averageScore: number;
    failCount: number;
    warnCount: number;
    cycleCount: number;
    forbiddenDependencyCount: number;
    encapsulationViolationCount: number;
    hotspotCount: number;
    blockingHotspotCount: number;
    fitnessFailureCount?: number;
    fitnessWarningCount?: number;
    baselineRegressionCount?: number;
  };
  modules: RefactorModuleMetric[];
  hotspots: RefactorHotspot[];
  cycles: Array<{ kind?: string; modules: string[]; files: string[]; severity: string }>;
  fitness: RefactorFitnessResult[];
};

export type RefactorGuidance = {
  id: string;
  priority: 'now' | 'next' | 'watch';
  source?: string;
  title: string;
  detail: string;
  action: string;
};

type ContextEvidenceStatus = 'satisfied' | 'missing' | 'partial' | 'blocked';
export type ContextEvidencePriority = 'now' | 'next' | 'watch';

type ContextRequirement = {
  id: string;
  kind: string;
  source: string;
  requiredBy: string;
  reason: string;
  status: ContextEvidenceStatus;
};

type EvidenceCandidate = {
  id: string;
  requirementId: string;
  kind: string;
  label: string;
  path?: string;
  sourceRef?: string;
  confidence: number;
  policyStatus: string;
  budgetStatus: string;
  materializationStatus: string;
  reason: string;
};

type EvidenceResolution = {
  requirementId: string;
  selectedCandidateIds: string[];
  loadedContextIds: string[];
  unresolvedReason?: string;
  nextAction: string;
};

type CoordinationContinuation = {
  id: string;
  kind?: string;
  status?: string;
  recommendedAction?: string;
  proposalCount: number;
  responseCount: number;
  lastResponseSummary?: string;
  continuationStatus: 'not_started' | 'queued' | 'continued' | 'completed' | 'failed' | string;
  unresolvedReason?: string;
};

type ContextEvidenceAction = {
  id: string;
  priority: ContextEvidencePriority;
  source: string;
  title: string;
  detail: string;
  action: string;
};

export type ContextEvidenceReport = {
  schemaVersion?: number;
  generatedAt: string;
  source?: string;
  sourceFixtures?: Record<string, string>;
  summary: {
    requirementCount: number;
    missingRequirementCount: number;
    partialRequirementCount: number;
    satisfiedRequirementCount: number;
    candidateCount: number;
    loadedCandidateCount: number;
    activeContextRequestCount: number;
    staleNegotiationCount: number;
    manifestSnapshotCount: number;
    runTraceEventCount: number;
    contextRequestedCount: number;
  };
  routeContract?: {
    id?: string;
    routeKind?: string;
    topology?: string;
    selectedAgents?: Array<{ agentId?: string; role?: string; reason?: string }>;
    modelSelection?: { providerId?: string; modelId?: string; tier?: string };
    toolPolicy?: Record<string, unknown>;
    approvalPolicy?: Record<string, unknown>;
    contextPlan?: {
      requiredKinds?: string[];
      missingKinds?: string[];
      optionalKinds?: string[];
    };
    trace?: {
      confidence?: number;
      classifier?: string;
      reasoning?: string;
      evidenceIds?: string[];
    };
  };
  routingContextSummary?: Record<string, unknown>;
  requirements: ContextRequirement[];
  candidates: EvidenceCandidate[];
  resolutions: EvidenceResolution[];
  coordinations: CoordinationContinuation[];
  activeNegotiations: unknown[];
  runtimeQuality?: unknown;
  eventSummary: Record<string, number>;
  validation?: Array<{ id: string; label: string; command: string; status: string }>;
  actions: ContextEvidenceAction[];
};

export type PromptRunResult = {
  ok?: boolean;
  status?: string;
  requestRef?: {
    id?: string;
    label?: string;
    excerpt?: string;
  };
  finalContent?: string;
  approvals?: unknown[];
  coordinations?: unknown[];
  negotiations?: unknown[];
  events?: Array<{ kind?: string; payload?: unknown }>;
  eventSummary?: Record<string, number>;
  error?: string;
};

export type PromptEvent = NonNullable<PromptRunResult['events']>[number];

export function scoreTone(score: number): 'good' | 'warn' | 'neutral' {
  if (score >= 85) return 'good';
  if (score < 70) return 'warn';
  return 'neutral';
}

export function moduleFitnessStatus(module: RefactorModuleMetric): RefactorMetricStatus {
  return module.hasFitness ? module.fitnessStatus : 'not_configured';
}

export function matchesFitnessFilter(module: RefactorModuleMetric, filter: FitnessFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'configured') return module.hasFitness;
  if (filter === 'missing') return !module.hasFitness;
  return moduleFitnessStatus(module) === filter;
}

export function getLayerOptions(report: RefactorMetricsReport | null): string[] {
  return [...new Set((report?.modules ?? []).map(module => module.layer))]
    .filter(Boolean)
    .sort();
}

export function getSortedModules(
  report: RefactorMetricsReport | null,
  filters: {
    layerFilter: string;
    fitnessFilter: FitnessFilter;
  },
): RefactorModuleMetric[] {
  return [...(report?.modules ?? [])]
    .filter(module => filters.layerFilter === 'all' || module.layer === filters.layerFilter)
    .filter(module => matchesFitnessFilter(module, filters.fitnessFilter))
    .sort((left, right) => left.score - right.score || left.id.localeCompare(right.id));
}

export function getVisibleHotspots(report: RefactorMetricsReport | null): RefactorHotspot[] {
  const blockingHotspots = (report?.hotspots ?? [])
    .filter(hotspot => hotspot.severity === 'blocking');
  return (blockingHotspots.length ? blockingHotspots : report?.hotspots ?? []).slice(0, 8);
}

export function getVisibleFitness(report: RefactorMetricsReport | null): RefactorFitnessResult[] {
  return [...(report?.fitness ?? [])]
    .sort((left, right) => (
      Number(left.status === 'not_configured') - Number(right.status === 'not_configured') ||
      left.moduleId.localeCompare(right.moduleId)
    ))
    .slice(0, 8);
}

export function getFitnessCoverage(report: RefactorMetricsReport | null): string {
  const summary = report?.summary;
  if (!summary?.moduleCount) return '0%';
  return `${Math.round(((summary.modulesWithFitnessCount ?? 0) / summary.moduleCount) * 100)}%`;
}

export function actionTone(priority: ContextEvidencePriority | RefactorGuidance['priority']): 'good' | 'warn' | 'neutral' {
  if (priority === 'now') return 'warn';
  if (priority === 'next') return 'neutral';
  return 'good';
}

export function buildRefactorGuidance(report: RefactorMetricsReport | null): RefactorGuidance[] {
  if (!report) return [];
  const items: RefactorGuidance[] = [];
  const modulesById = new Map(report.modules.map(module => [module.id, module]));
  const weakestModules = [...report.modules].sort((left, right) => left.score - right.score);
  const largeUntested = [...report.modules]
    .filter(module => module.sourceLineCount > 1000 && (module.testFileCount ?? 0) === 0)
    .sort((left, right) => right.sourceLineCount - left.sourceLineCount);
  const migrationDebt = [...report.modules]
    .filter(module => module.compatibilityWrapperCount > 80 || module.deprecatedAliasCount > 0)
    .sort((left, right) => (
      right.compatibilityWrapperCount + right.deprecatedAliasCount * 10 -
      (left.compatibilityWrapperCount + left.deprecatedAliasCount * 10)
    ));
  const missingFitness = [...report.modules]
    .filter(module => !module.hasFitness)
    .sort((left, right) => right.sourceLineCount - left.sourceLineCount);

  for (const cycle of report.cycles.slice(0, 2)) {
    const module = cycle.modules.map(id => modulesById.get(id)?.id ?? id).join(', ');
    items.push({
      id: `cycle-${cycle.files.join('-') || module}`,
      source: 'Refactor',
      priority: cycle.severity === 'blocking' ? 'now' : 'next',
      title: `Cycle: ${module || 'unknown module'}`,
      detail: cycle.files.slice(0, 2).join(' ↔ ') || cycle.modules.join(' ↔ '),
      action: '공유 타입/slot 계약을 별도 파일로 이동하거나 방향성 있는 entrypoint로 분리합니다.',
    });
  }

  if (weakestModules[0]) {
    items.push({
      id: `weakest-${weakestModules[0].id}`,
      source: 'Refactor',
      priority: weakestModules[0].score < 85 ? 'now' : 'next',
      title: `Lowest score: ${weakestModules[0].id}`,
      detail: `score ${weakestModules[0].score}, fan-out ${weakestModules[0].fanOut}, hotspots ${weakestModules[0].hotspotCount}`,
      action: '점수 하락 요인인 cycle, fan-out, large file 순서로 작은 PR을 만듭니다.',
    });
  }

  if (largeUntested[0]) {
    items.push({
      id: `untested-${largeUntested[0].id}`,
      source: 'Validation',
      priority: 'next',
      title: `Large module without tests: ${largeUntested[0].id}`,
      detail: `${largeUntested[0].sourceLineCount.toLocaleString('ko-KR')} LOC, ${largeUntested[0].fileCount} files`,
      action: '리팩토링 전 smoke/type/fitness 중 최소 하나를 모듈 package script로 연결합니다.',
    });
  }

  if (migrationDebt[0]) {
    items.push({
      id: `migration-${migrationDebt[0].id}`,
      source: 'Refactor',
      priority: migrationDebt[0].compatibilityWrapperCount > 120 ? 'next' : 'watch',
      title: `Migration debt: ${migrationDebt[0].id}`,
      detail: `${migrationDebt[0].compatibilityWrapperCount} wrappers, ${migrationDebt[0].deprecatedAliasCount} deprecated aliases`,
      action: '새 객체 API 사용 지점을 늘리고 legacy wrapper는 module boundary별로 제거합니다.',
    });
  }

  if (missingFitness[0]) {
    items.push({
      id: `fitness-${missingFitness[0].id}`,
      source: 'Validation',
      priority: 'next',
      title: `Fitness gap: ${missingFitness[0].id}`,
      detail: `${missingFitness.length} modules still have no configured fitness command.`,
      action: '큰 모듈부터 npm fitness script를 report merger에 연결합니다.',
    });
  }

  if ((report.summary.generatedSourceFileCount ?? 0) > 0) {
    items.push({
      id: 'generated-source',
      source: 'Refactor',
      priority: 'watch',
      title: 'Generated source excluded',
      detail: `${report.summary.generatedSourceFileCount} generated bundle files are ignored.`,
      action: '측정 노이즈를 줄이기 위한 제외 규칙입니다. 실제 소스 hotspot만 리팩토링 대상으로 봅니다.',
    });
  }

  return items.slice(0, 6);
}

export function buildGlobalActions(input: {
  contextReport: ContextEvidenceReport | null;
  refactorGuidance: RefactorGuidance[];
  counts?: NonNullable<RuntimeInspection['status']>['counts'];
}): RefactorGuidance[] {
  const contextActions = (input.contextReport?.actions ?? []).map(action => ({
    id: action.id,
    priority: action.priority,
    source: action.source,
    title: action.title,
    detail: action.detail,
    action: action.action,
  }));
  const runtimeActions: RefactorGuidance[] = [];
  if ((input.counts?.pendingApprovals ?? 0) > 0) {
    runtimeActions.push({
      id: 'pending-approvals',
      priority: 'now',
      source: 'Coordination',
      title: 'Pending approvals',
      detail: `${input.counts?.pendingApprovals ?? 0} approvals are waiting.`,
      action: 'Resolve approval queue before continuing execution.',
    });
  }
  if ((input.counts?.activeNegotiations ?? 0) > 0) {
    runtimeActions.push({
      id: 'active-negotiations',
      priority: 'now',
      source: 'Coordination',
      title: 'Active negotiations',
      detail: `${input.counts?.activeNegotiations ?? 0} negotiation sessions are active.`,
      action: 'Review coordination status and continuation state.',
    });
  }
  return [
    ...runtimeActions,
    ...contextActions,
    ...input.refactorGuidance,
  ].slice(0, 8);
}

export function actionAnchorFor(source?: string): string {
  if (source === 'Context') return '#context-evidence';
  if (source === 'Coordination') return '#coordination-approval';
  if (source === 'Trace') return '#runtime-trace';
  if (source === 'Validation') return '#validation';
  if (source === 'Refactor') return '#refactor-quality';
  return '#global-status';
}

export function hasContextReportSignal(report: ContextEvidenceReport | null | undefined): boolean {
  if (!report) return false;
  return (
    report.summary.requirementCount > 0 ||
    report.summary.candidateCount > 0 ||
    report.summary.loadedCandidateCount > 0 ||
    report.summary.activeContextRequestCount > 0 ||
    report.summary.manifestSnapshotCount > 0 ||
    report.summary.runTraceEventCount > 0 ||
    report.coordinations.length > 0 ||
    report.activeNegotiations.length > 0
  );
}

export function selectLiveContextReport(
  runtimeReport: ContextEvidenceReport | null | undefined,
): ContextEvidenceReport | null {
  return hasContextReportSignal(runtimeReport) ? runtimeReport ?? null : null;
}

export function traceEventFrom(payload: unknown): Record<string, unknown> | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const maybe = payload as { event?: unknown };
  return maybe.event && typeof maybe.event === 'object' ? maybe.event as Record<string, unknown> : undefined;
}

export function coordinationFrom(payload: unknown): Record<string, unknown> | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const maybe = payload as { coordination?: unknown; session?: unknown };
  const value = maybe.coordination ?? maybe.session;
  return value && typeof value === 'object' ? value as Record<string, unknown> : undefined;
}

export function shouldRefreshInspectionForEvent(kind: string, payload: unknown): boolean {
  if (kind === 'runtime_manifest_snapshot' || kind === 'coordination_requested' || kind === 'negotiation_session_started') return true;
  if (kind !== 'run_trace_event') return false;
  const type = traceEventFrom(payload)?.type;
  return type === 'context_assembly' || type === 'routing_decision' || type === 'context_inspection';
}

export function liveCoordinations(events: readonly PromptEvent[] | undefined): Array<Record<string, unknown>> {
  return (events ?? [])
    .filter(event => event.kind === 'coordination_requested' || event.kind === 'negotiation_session_started')
    .map(event => coordinationFrom(event.payload))
    .filter((item): item is Record<string, unknown> => Boolean(item));
}

export function coordinationIdOf(value: Record<string, unknown>): string | undefined {
  return typeof value.id === 'string' ? value.id : undefined;
}
