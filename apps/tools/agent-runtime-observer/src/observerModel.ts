export type Tone = 'good' | 'warn' | 'danger' | 'info' | 'neutral';
export type ModuleRiskFilter = 'all' | 'high' | 'medium' | 'low';
export type ModuleSortKey =
  | 'priority'
  | 'module'
  | 'fanIn'
  | 'fanOut'
  | 'cycles'
  | 'hotspot'
  | 'testRatio'
  | 'migrationDebt';
export type SortDirection = 'asc' | 'desc';

export interface RunTraceEvent {
  id: string;
  runId: string;
  runKind?: 'orchestrator' | 'sub_agent' | string;
  ts: number;
  type: string;
  status?: 'running' | 'success' | 'failed' | string;
  summary: string;
  detail?: unknown;
}

export interface RuntimeManifestSnapshot {
  id: string;
  runId: string;
  providerId?: string;
  model?: string;
  workspacePath?: string;
  toolPolicy?: string;
  skills?: Array<{ name?: string; source?: string; path?: string; description?: string }>;
  loadedContext?: Array<{ kind?: string; label?: string; path?: string; excerpt?: string }>;
  handoff?: Record<string, unknown>;
}

export interface CoordinationRequest {
  id: string;
  kind: string;
  status: string;
  title?: string;
  summary?: string;
  recommendedAction?: string;
  controlSurface?: { id?: string; title?: string; kind?: string; summary?: string };
  responses?: unknown[];
  createdAt?: number;
  updatedAt?: number;
}

export interface ApprovalRequest {
  id: string;
  title?: string;
  summary?: string;
  status?: string;
  requestedAt?: number;
  resolvedAt?: number;
  detail?: unknown;
}

export interface ChatRenderableComponentDescriptor {
  id: string;
  kind: string;
  endpoint: string;
  title: string;
  summary: string;
  revision: string;
  settingsScope?: {
    source?: string;
    scopeId?: string;
    providerId?: string;
    model?: string;
    reasoningEffort?: string;
  };
}

export interface StaticModuleQuality {
  id: string;
  name: string;
  path?: string;
  moduleScore?: number;
  fanIn?: number;
  fanOut?: number;
  instability?: number;
  hasCycle?: boolean;
  hotspot?: number;
  testFileCount?: number;
  testRatio?: number;
  fitnessStatus?: string;
  generatedIgnoredCount?: number;
  compatibilityWrapperCount?: number;
  deprecatedAliasCount?: number;
  domainFileCount?: number;
  applicationFileCount?: number;
  adapterFileCount?: number;
}

export interface ObserverData {
  sourceLabel: string;
  sourceMode: 'empty' | 'live' | 'imported' | 'static-report' | 'context-report' | 'combined';
  sourceReports?: Array<{
    kind: string;
    label: string;
    path?: string;
    generatedAt?: string;
  }>;
  updatedAt?: number;
  traces: RunTraceEvent[];
  manifests: RuntimeManifestSnapshot[];
  coordinations: CoordinationRequest[];
  approvals: ApprovalRequest[];
  renderableComponents: ChatRenderableComponentDescriptor[];
  staticModules: StaticModuleQuality[];
  qualityProfiles: Record<string, unknown>[];
  importErrors: string[];
}

export interface MetricView {
  id: string;
  label: string;
  value: string;
  helper: string;
  tone: Tone;
}

export interface RiskView {
  id: string;
  title: string;
  summary: string;
  action: string;
  tone: Tone;
  target: WorkspaceId;
}

export type WorkspaceId =
  | 'harness'
  | 'context'
  | 'confidence'
  | 'routing'
  | 'workflow'
  | 'refactor'
  | 'trace';

export interface ObserverViewModel {
  status: 'empty' | 'ready' | 'warning' | 'critical';
  sourceLabel: string;
  updatedAtLabel: string;
  commandMetrics: MetricView[];
  risks: RiskView[];
  context: {
    readinessScore: number;
    readinessTone: Tone;
    inspectionStatus: string;
    sufficiencyStatus: string;
    missing: FindingView[];
    risky: FindingView[];
    misplaced: FindingView[];
    budgetRows: Array<{ kind: string; used: number; exceeded: boolean }>;
    recommendations: string[];
  };
  confidence: {
    score: number;
    threshold: number;
    confidenceGap: number;
    decision: string;
    tone: Tone;
    missingContext: string[];
    risks: string[];
    recommendedAgents: string[];
    requiredApprovals: string[];
  };
  routing: {
    routeKind: string;
    topology: string;
    selectedAgentIds: string[];
    confidence: number;
    policyAdjustmentCount: number;
    outcome: string;
    recommendations: AgentRecommendationView[];
    coordinations: CoordinationView[];
  };
  workflow: {
    healthScore: number;
    metrics: MetricView[];
    observations: string[];
    signals: SignalView[];
    proposals: ProposalView[];
  };
  refactor: {
    modules: ModulePriorityView[];
    summary: MetricView[];
  };
  trace: {
    manifestSnapshotCount: number;
    runTraceEventCount: number;
    traceCompleteness: number;
    routeContract: string;
    selectedAgents: string[];
    modelSelection: string;
    toolPolicy: string;
    approvalPolicy: string;
    eventGroups: MetricView[];
    timeline: RunTraceEvent[];
  };
}

export interface FindingView {
  code: string;
  message: string;
  refLabel?: string;
  tone: Tone;
}

export interface CoordinationView {
  id: string;
  kind: string;
  status: string;
  title: string;
  summary: string;
  recommendedAction: string;
  responseCount: number;
  blockerScore: number;
  tone: Tone;
}

export interface AgentRecommendationView {
  id: string;
  target: string;
  proposedChange: string;
  rationale: string;
  evidence: string[];
  confidence: number;
  tone: Tone;
}

export interface SignalView {
  metricId: string;
  status: string;
  currentValue: number;
  threshold: string;
  trend: string;
  tone: Tone;
}

export interface ProposalView {
  id: string;
  title: string;
  rationale: string;
  confidence: number;
  tone: Tone;
}

export interface ModulePriorityView extends StaticModuleQuality {
  priorityScore: number;
  architectureDebtSignal: number;
  recommendedAction: string;
  tone: Tone;
}

const nowLabel = (ts?: number): string => {
  if (!ts) return '아직 수집된 데이터 없음';
  return new Intl.DateTimeFormat('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(ts));
};

export function emptyObserverData(): ObserverData {
  return {
    sourceLabel: 'No report connected',
    sourceMode: 'empty',
    traces: [],
    manifests: [],
    coordinations: [],
    approvals: [],
    renderableComponents: [],
    staticModules: [],
    qualityProfiles: [],
    importErrors: [],
  };
}

export function mergeSocketEvent(data: ObserverData, event: unknown): ObserverData {
  if (!isRecord(event)) return data;
  const kind = stringValue(event.kind);
  const next: ObserverData = {
    ...data,
    sourceMode: 'live',
    sourceLabel: 'Live chat gateway',
    updatedAt: Date.now(),
  };

  if (kind === 'run_trace_event' && isRecord(event.event)) {
    return { ...next, traces: upsertById(data.traces, normalizeTrace(event.event)) };
  }
  if (kind === 'chat_trace_event' && isRecord(event.event)) {
    return { ...next, traces: upsertById(data.traces, normalizeTrace(event.event)) };
  }
  if (
    kind === 'chat_reply_started' ||
    kind === 'chat_reply_delta' ||
    kind === 'chat_reasoning_delta' ||
    kind === 'chat_reply' ||
    kind === 'chat_reply_error'
  ) {
    return { ...next, traces: upsertById(data.traces, normalizeChatTraceEvent(kind, event)) };
  }
  if (
    (kind === 'orchestrator_run_started' || kind === 'orchestrator_run_updated') &&
    isRecord(event.run)
  ) {
    return {
      ...next,
      traces: upsertById(data.traces, normalizeRunTrace(event.run, 'orchestrator', kind)),
    };
  }
  if (
    (kind === 'sub_agent_run_started' || kind === 'sub_agent_run_updated') &&
    isRecord(event.run)
  ) {
    return {
      ...next,
      traces: upsertById(data.traces, normalizeRunTrace(event.run, 'sub_agent', kind)),
    };
  }
  if (kind === 'runtime_manifest_snapshot' && isRecord(event.manifest)) {
    return {
      ...next,
      manifests: upsertById(data.manifests, event.manifest as unknown as RuntimeManifestSnapshot),
    };
  }
  if (kind === 'chat_component_ready' || kind === 'chat_component_updated') {
    return isRecord(event.component)
      ? {
          ...next,
          renderableComponents: upsertById(
            data.renderableComponents,
            event.component as unknown as ChatRenderableComponentDescriptor,
          ),
        }
      : next;
  }
  if (kind === 'chat_component_removed') {
    if (!isRecord(event.component)) return next;
    const componentId = stringValue(event.component.id);
    return {
      ...next,
      renderableComponents: data.renderableComponents.filter(
        component => component.id !== componentId,
      ),
    };
  }
  if (
    kind === 'coordination_requested' ||
    kind === 'coordination_updated' ||
    kind === 'coordination_resolved'
  ) {
    return isRecord(event.coordination)
      ? {
          ...next,
          coordinations: upsertById(
            data.coordinations,
            event.coordination as unknown as CoordinationRequest,
          ),
        }
      : next;
  }
  if (kind === 'approval_requested' || kind === 'approval_updated') {
    return isRecord(event.approval)
      ? {
          ...next,
          approvals: upsertById(data.approvals, event.approval as unknown as ApprovalRequest),
        }
      : next;
  }
  if (kind === 'run_status_snapshot' && isRecord(event.snapshot)) {
    return mergeImportedObject(next, event.snapshot, 'Live run status snapshot');
  }
  return next;
}

export function importObserverJson(raw: string): ObserverData {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return mergeImportedObject(emptyObserverData(), parsed, 'Imported runtime report');
  } catch (error) {
    return {
      ...emptyObserverData(),
      sourceMode: 'imported',
      sourceLabel: 'Import failed',
      updatedAt: Date.now(),
      importErrors: [error instanceof Error ? error.message : 'Invalid JSON'],
    };
  }
}

function mergeImportedObject(
  base: ObserverData,
  value: unknown,
  sourceLabel: string,
): ObserverData {
  const roots = Array.isArray(value) ? value : [value];
  let next: ObserverData = {
    ...base,
    sourceMode: sourceLabel.startsWith('Live') ? 'live' : 'imported',
    sourceLabel,
    updatedAt: Date.now(),
    importErrors: [],
  };

  for (const root of roots) {
    if (!isRecord(root)) continue;
    const maybeEvent = stringValue(root.kind);
    if (maybeEvent) {
      next = mergeSocketEvent(next, root);
    }

    next = {
      ...next,
      traces: [
        ...next.traces,
        ...collectTraces(root).filter(trace => !next.traces.some(item => item.id === trace.id)),
      ],
      manifests: [
        ...next.manifests,
        ...collectManifests(root).filter(
          manifest => !next.manifests.some(item => item.id === manifest.id),
        ),
      ],
      coordinations: [
        ...next.coordinations,
        ...collectCoordinations(root).filter(
          coordination => !next.coordinations.some(item => item.id === coordination.id),
        ),
      ],
      approvals: [
        ...next.approvals,
        ...collectApprovals(root).filter(
          approval => !next.approvals.some(item => item.id === approval.id),
        ),
      ],
      renderableComponents: [
        ...next.renderableComponents,
        ...collectRenderableComponents(root).filter(
          component => !next.renderableComponents.some(item => item.id === component.id),
        ),
      ],
      staticModules: [
        ...next.staticModules,
        ...collectStaticModules(root).filter(
          module => !next.staticModules.some(item => item.id === module.id),
        ),
      ],
      qualityProfiles: [...next.qualityProfiles, ...collectQualityProfiles(root)],
    };
  }

  return next;
}

function collectQualityProfiles(root: Record<string, unknown>): Record<string, unknown>[] {
  const quality = recordValue(root.quality);
  return [
    ...(arrayValue(root.qualityProfiles) ?? []),
    ...(arrayValue(root.workflowQualityProfiles) ?? []),
    ...(arrayValue(quality?.profiles) ?? []),
  ].filter(isRecord);
}

function collectTraces(root: Record<string, unknown>): RunTraceEvent[] {
  const traces: RunTraceEvent[] = [];
  const direct =
    arrayValue(root.traces) ?? arrayValue(root.events) ?? arrayValue(root.runTraceEvents);
  if (direct) traces.push(...direct.filter(isRecord).map(normalizeTrace));
  traces.push(...collectRunStateTraces(root));
  const byRunId = recordValue(root.tracesByRunId) ?? recordValue(root.runTraceEventsByRunId);
  if (byRunId) {
    for (const events of Object.values(byRunId)) {
      if (Array.isArray(events)) traces.push(...events.filter(isRecord).map(normalizeTrace));
    }
  }
  return traces;
}

function collectRunStateTraces(root: Record<string, unknown>): RunTraceEvent[] {
  const orchestrators = [
    ...(arrayValue(root.activeOrchestratorRuns) ?? []),
    ...(arrayValue(root.recentCompletedOrchestratorRuns) ?? []),
  ]
    .filter(isRecord)
    .map(run => normalizeRunTrace(run, 'orchestrator'));
  const subAgents = [
    ...(arrayValue(root.activeSubAgentRuns) ?? []),
    ...(arrayValue(root.recentCompletedSubAgentRuns) ?? []),
  ]
    .filter(isRecord)
    .map(run => normalizeRunTrace(run, 'sub_agent'));
  const failed = (arrayValue(root.recentFailedRuns) ?? []).filter(isRecord).map(run => {
    const runKind =
      stringValue(run.runKind) ??
      (stringValue(run.orchestratorRunId) ? 'sub_agent' : 'orchestrator');
    return normalizeRunTrace(run, runKind);
  });
  return [...orchestrators, ...subAgents, ...failed];
}

function collectManifests(root: Record<string, unknown>): RuntimeManifestSnapshot[] {
  const manifests = [
    ...(arrayValue(root.manifests) ?? []),
    ...(arrayValue(root.runtimeManifests) ?? []),
    ...(arrayValue(root.manifestSnapshots) ?? []),
    ...Object.values(recordValue(root.manifestsById) ?? {}),
  ].filter(isRecord);
  return manifests
    .map(manifest => manifest as unknown as RuntimeManifestSnapshot)
    .filter(manifest => typeof manifest.id === 'string');
}

function collectCoordinations(root: Record<string, unknown>): CoordinationRequest[] {
  const items = [
    ...(arrayValue(root.coordinations) ?? []),
    ...(arrayValue(root.coordinationRequests) ?? []),
    ...(arrayValue(root.activeCoordinations) ?? []),
    ...(arrayValue(root.recentResolvedCoordinations) ?? []),
  ].filter(isRecord);
  return items
    .map(item => item as unknown as CoordinationRequest)
    .filter(item => typeof item.id === 'string');
}

function collectApprovals(root: Record<string, unknown>): ApprovalRequest[] {
  const items = [
    ...(arrayValue(root.approvals) ?? []),
    ...(arrayValue(root.approvalRequests) ?? []),
    ...(arrayValue(root.activeApprovals) ?? []),
  ].filter(isRecord);
  return items
    .map(item => item as unknown as ApprovalRequest)
    .filter(item => typeof item.id === 'string');
}

function collectRenderableComponents(
  root: Record<string, unknown>,
): ChatRenderableComponentDescriptor[] {
  const direct = recordValue(root.component);
  const items = [
    ...(direct ? [direct] : []),
    ...(arrayValue(root.renderableComponents) ?? []),
    ...(arrayValue(root.chatRenderableComponents) ?? []),
  ].filter(isRecord);
  return items
    .map(item => item as unknown as ChatRenderableComponentDescriptor)
    .filter(item => typeof item.id === 'string' && typeof item.endpoint === 'string');
}

function collectStaticModules(root: Record<string, unknown>): StaticModuleQuality[] {
  const items = [
    ...(arrayValue(root.staticModules) ?? []),
    ...(arrayValue(root.modules) ?? []),
    ...(arrayValue(root.moduleQuality) ?? []),
  ].filter(isRecord);
  return items.map((item, index) => {
    const fileCount = numberValue(item.fileCount);
    const testFileCount = numberValue(item.testFileCount);
    const testRatio =
      ratioValue(item.testRatio ?? item.testRatioPercent) ??
      (fileCount && testFileCount !== undefined
        ? clamp(testFileCount / fileCount, 0, 1)
        : undefined);
    const circularDependencyCount = numberValue(item.circularDependencyCount);
    return {
      id:
        stringValue(item.id) ??
        stringValue(item.path) ??
        stringValue(item.root) ??
        stringValue(item.name) ??
        `module-${index}`,
      name:
        stringValue(item.name) ??
        stringValue(item.packageName) ??
        stringValue(item.id) ??
        stringValue(item.path) ??
        stringValue(item.root) ??
        `module-${index + 1}`,
      path: stringValue(item.path) ?? stringValue(item.root),
      moduleScore: numberValue(item.moduleScore ?? item.score),
      fanIn: numberValue(item.fanIn),
      fanOut: numberValue(item.fanOut),
      instability: numberValue(item.instability),
      hasCycle:
        booleanValue(item.hasCycle ?? item.cycle) ??
        Boolean(circularDependencyCount && circularDependencyCount > 0),
      hotspot: numberValue(item.hotspot ?? item.hotspotCount),
      testFileCount,
      testRatio,
      fitnessStatus: stringValue(item.fitnessStatus),
      generatedIgnoredCount: numberValue(
        item.generatedIgnoredCount ?? item.generatedSourceFileCount,
      ),
      compatibilityWrapperCount: numberValue(item.compatibilityWrapperCount),
      deprecatedAliasCount: numberValue(item.deprecatedAliasCount),
      domainFileCount: numberValue(item.domainFileCount),
      applicationFileCount: numberValue(item.applicationFileCount),
      adapterFileCount: numberValue(item.adapterFileCount),
    };
  });
}

function normalizeTrace(event: Record<string, unknown>): RunTraceEvent {
  return {
    id:
      stringValue(event.id) ??
      `trace-${stringValue(event.runId) ?? 'unknown'}-${stringValue(event.type) ?? 'event'}-${String(numberValue(event.ts) ?? Date.now())}`,
    runId: stringValue(event.runId) ?? 'unknown-run',
    runKind: stringValue(event.runKind),
    ts: numberValue(event.ts) ?? Date.now(),
    type: stringValue(event.type) ?? stringValue(event.kind) ?? 'unknown',
    status: stringValue(event.status),
    summary:
      stringValue(event.summary) ??
      stringValue(event.message) ??
      stringValue(event.type) ??
      'Runtime event',
    detail: event.detail,
  };
}

function normalizeRunTrace(
  run: Record<string, unknown>,
  runKind: string,
  eventKind = 'run_status_snapshot',
): RunTraceEvent {
  const id =
    stringValue(run.id) ?? `run-${runKind}-${String(numberValue(run.createdAt) ?? Date.now())}`;
  const status = stringValue(run.status) ?? 'running';
  const ts =
    numberValue(run.completedAt) ??
    numberValue(run.startedAt) ??
    numberValue(run.createdAt) ??
    Date.now();
  const label =
    stringValue(run.label) ?? (runKind === 'orchestrator' ? 'Orchestrator run' : 'Sub-agent run');
  const instruction =
    stringValue(run.userInstruction) ?? stringValue(run.instruction) ?? stringValue(run.purpose);
  const output = recordValue(run.output);
  const outputSummary = stringValue(output?.summary);
  return {
    id: `run-state-${id}`,
    runId: id,
    runKind,
    ts,
    type: eventKind.includes('started')
      ? 'run_started'
      : eventKind.includes('updated')
        ? 'run_updated'
        : 'run_status',
    status: status === 'completed' ? 'success' : status,
    summary: [label, status, outputSummary ?? instruction].filter(Boolean).join(' · '),
    detail: run,
  };
}

function normalizeChatTraceEvent(kind: string, event: Record<string, unknown>): RunTraceEvent {
  const taskRef = recordValue(event.taskRef);
  const requestRef = recordValue(event.requestRef);
  const runId = stringValue(taskRef?.id) ?? stringValue(requestRef?.id) ?? 'chat-prompt-run';
  const ts = numberValue(event.startedAt) ?? numberValue(event.completedAt) ?? Date.now();
  const message = stringValue(event.message);
  const delta = stringValue(event.delta);
  const content = stringValue(event.content);
  const status =
    kind === 'chat_reply' ? 'success' : kind === 'chat_reply_error' ? 'failed' : 'running';
  return {
    id: `${kind}-${runId}-${ts}`,
    runId,
    runKind: 'chat_prompt',
    ts,
    type: kind,
    status,
    summary: message ?? delta ?? content ?? stringValue(requestRef?.label) ?? kind,
    detail: event,
  };
}

export function buildObserverViewModel(data: ObserverData): ObserverViewModel {
  const traces = [...data.traces].sort((a, b) => b.ts - a.ts);
  const latestInspection = latestDetail(traces, 'context_inspection');
  const latestSufficiency = latestDetail(traces, 'context_sufficiency');
  const latestConfidence = latestDetail(traces, 'confidence');
  const routingTrace = traces.find(trace => trace.type === 'routing_decision');
  const confidence = confidenceView(latestConfidence.detail);
  const context = contextView(latestInspection.detail, latestSufficiency.detail);
  const routing = routingView(routingTrace, data.coordinations, traces);
  const workflow = workflowView(data, traces);
  const refactor = refactorView(data.staticModules);
  const trace = traceView(data, traces, routing);
  const evidence = {
    hasContextEvidence: Boolean(latestInspection.trace || latestSufficiency.trace),
    hasConfidenceEvidence: Boolean(latestConfidence.trace),
    hasRoutingEvidence: Boolean(routingTrace || data.coordinations.length > 0),
    hasWorkflowEvidence:
      traces.length > 0 ||
      data.qualityProfiles.length > 0 ||
      data.coordinations.length > 0 ||
      data.approvals.length > 0,
    hasStaticEvidence: data.staticModules.length > 0,
    hasTraceEvidence: traces.length > 0,
  };
  const status = resolveOverallStatus(
    context.readinessTone,
    confidence.tone,
    workflow.healthScore,
    data,
    evidence,
  );
  const risks = buildRisks(evidence, context, confidence, routing, workflow, refactor, trace);

  return {
    status,
    sourceLabel: data.sourceLabel,
    updatedAtLabel: nowLabel(data.updatedAt),
    commandMetrics: [
      metric(
        'context',
        'Context',
        `${Math.round(context.readinessScore)}%`,
        context.inspectionStatus,
        context.readinessTone,
      ),
      metric(
        'confidence',
        'Confidence',
        formatPercent(confidence.score),
        `threshold ${formatPercent(confidence.threshold)}`,
        confidence.tone,
      ),
      metric(
        'coordination',
        'Coordination',
        String(routing.coordinations.filter(item => item.status === 'open').length),
        'open requests',
        routing.coordinations.some(item => item.tone === 'danger') ? 'danger' : 'neutral',
      ),
      metric(
        'trace',
        'Trace',
        String(trace.runTraceEventCount),
        `${trace.manifestSnapshotCount} manifests`,
        trace.traceCompleteness > 70 ? 'good' : trace.traceCompleteness > 35 ? 'warn' : 'danger',
      ),
    ],
    risks,
    context,
    confidence,
    routing,
    workflow,
    refactor,
    trace,
  };
}

function contextView(inspection: unknown, sufficiency: unknown): ObserverViewModel['context'] {
  const inspectionRecord = recordValue(inspection);
  const sufficiencyRecord = recordValue(sufficiency);
  const status = stringValue(inspectionRecord?.status) ?? 'unknown';
  const sufficiencyStatus =
    stringValue(sufficiencyRecord?.status) ??
    (status === 'sufficient' ? 'sufficient' : 'not reviewed');
  const missing = findingList(inspectionRecord?.missingContext, 'danger');
  const risky = findingList(inspectionRecord?.riskyContext, 'warn');
  const misplaced = findingList(inspectionRecord?.misplacedContext, 'info');
  const budget = recordValue(inspectionRecord?.budget);
  const usedByKind = recordValue(budget?.usedByKind) ?? {};
  const exceededKinds = new Set((arrayValue(budget?.exceededKinds) ?? []).map(String));
  const budgetRows = Object.entries(usedByKind).map(([kind, used]) => ({
    kind,
    used: Number(used) || 0,
    exceeded: exceededKinds.has(kind),
  }));
  const reviewedPenalty =
    sufficiencyStatus === 'insufficient' ? 30 : sufficiencyStatus === 'not reviewed' ? 8 : 0;
  const score = clamp(
    100 -
      missing.length * 18 -
      risky.length * 11 -
      misplaced.length * 7 -
      exceededKinds.size * 14 -
      reviewedPenalty,
    0,
    100,
  );
  return {
    readinessScore: score,
    readinessTone: score >= 75 ? 'good' : score >= 45 ? 'warn' : 'danger',
    inspectionStatus: status,
    sufficiencyStatus,
    missing,
    risky,
    misplaced,
    budgetRows,
    recommendations: stringArray(inspectionRecord?.recommendations),
  };
}

function confidenceView(detail: unknown): ObserverViewModel['confidence'] {
  const record = recordValue(detail);
  const score = numberValue(record?.score) ?? 0;
  const threshold = numberValue(record?.threshold) ?? 0.75;
  const gap = score - threshold;
  return {
    score,
    threshold,
    confidenceGap: gap,
    decision: stringValue(record?.decision) ?? 'unknown',
    tone: gap >= 0 ? 'good' : gap > -0.15 ? 'warn' : 'danger',
    missingContext: stringArray(record?.missingContext),
    risks: stringArray(record?.risks),
    recommendedAgents: stringArray(record?.recommendedAgents),
    requiredApprovals: stringArray(record?.requiredApprovals),
  };
}

function routingView(
  routingTrace: RunTraceEvent | undefined,
  coordinations: CoordinationRequest[],
  traces: RunTraceEvent[],
): ObserverViewModel['routing'] {
  const detail = recordValue(routingTrace?.detail);
  const contract = recordValue(detail?.contract) ?? detail;
  const selected =
    arrayValue(contract?.selectedAgents)
      ?.filter(isRecord)
      .map(
        agent =>
          stringValue(agent.agentId) ??
          stringValue(agent.id) ??
          stringValue(agent.label) ??
          'agent',
      ) ?? stringArray(contract?.selectedAgentIds);
  const recommendations = collectAgentRecommendations(detail, traces);
  return {
    routeKind: stringValue(contract?.routeKind) ?? 'unknown',
    topology: stringValue(contract?.topology) ?? 'unknown',
    selectedAgentIds: selected,
    confidence: numberValue(recordValue(contract?.trace)?.confidence ?? detail?.confidence) ?? 0,
    policyAdjustmentCount:
      numberValue(detail?.policyAdjustmentCount) ??
      traces.filter(trace => trace.type.includes('policy')).length,
    outcome:
      stringValue(detail?.outcome) ??
      (traces.some(trace => trace.type === 'context_sufficiency' && trace.status === 'failed')
        ? 'context_requested'
        : 'unknown'),
    recommendations,
    coordinations: coordinations
      .map(coordinationView)
      .sort((a, b) => b.blockerScore - a.blockerScore),
  };
}

function collectAgentRecommendations(
  detail: Record<string, unknown> | undefined,
  traces: RunTraceEvent[],
): AgentRecommendationView[] {
  const direct = [
    ...(arrayValue(detail?.recommendations) ?? []),
    ...traces.flatMap(trace => arrayValue(recordValue(trace.detail)?.routeRecommendations) ?? []),
  ].filter(isRecord);
  return direct.map((item, index) => {
    const confidence = numberValue(item.confidence) ?? 0;
    return {
      id: stringValue(item.id) ?? `recommendation-${index}`,
      target: stringValue(item.target) ?? stringValue(item.targetKind) ?? 'agent configuration',
      proposedChange: stringifyBrief(item.proposedChange ?? item.change ?? item),
      rationale: stringValue(item.rationale) ?? 'No rationale supplied.',
      evidence: stringArray(item.evidence),
      confidence,
      tone: confidence >= 0.75 ? 'good' : confidence >= 0.5 ? 'warn' : 'neutral',
    };
  });
}

function coordinationView(coordination: CoordinationRequest): CoordinationView {
  const responseCount = coordination.responses?.length ?? 0;
  const ageMs = Date.now() - (coordination.updatedAt ?? coordination.createdAt ?? Date.now());
  const isOpen = coordination.status === 'open';
  const blockerScore =
    (isOpen ? 40 : 0) + (responseCount === 0 ? 20 : 0) + Math.min(30, ageMs / 60_000);
  return {
    id: coordination.id,
    kind: coordination.kind,
    status: coordination.status,
    title: coordination.title ?? coordination.kind,
    summary: coordination.summary ?? 'No summary supplied.',
    recommendedAction: coordination.recommendedAction ?? 'review',
    responseCount,
    blockerScore,
    tone: blockerScore >= 70 ? 'danger' : blockerScore >= 40 ? 'warn' : 'neutral',
  };
}

function workflowView(data: ObserverData, traces: RunTraceEvent[]): ObserverViewModel['workflow'] {
  const confidenceTraces = traces
    .filter(trace => trace.type === 'confidence')
    .map(trace => recordValue(trace.detail))
    .filter((detail): detail is Record<string, unknown> => Boolean(detail));
  const lowConfidenceCount = confidenceTraces.filter(
    detail => (numberValue(detail.score) ?? 0) < (numberValue(detail.threshold) ?? 1),
  ).length;
  const lowConfidenceRatio = ratio(lowConfidenceCount, confidenceTraces.length);
  const recoveredLowConfidence = confidenceTraces.filter(detail => {
    const score = numberValue(detail.score) ?? 0;
    const threshold = numberValue(detail.threshold) ?? 1;
    return score < threshold && stringValue(detail.decision) !== 'stop';
  }).length;
  const confidenceRecoveryRate =
    lowConfidenceCount === 0 ? 1 : ratio(recoveredLowConfidence, lowConfidenceCount);
  const contextInspections = traces.filter(trace => trace.type === 'context_inspection');
  const budgetWarnings = contextInspections.filter(
    trace => trace.status === 'running' || trace.status === 'failed',
  ).length;
  const contextBudgetWarningRate = ratio(budgetWarnings, contextInspections.length);
  const unresolvedSkillRefCount = data.manifests
    .flatMap(item => item.skills ?? [])
    .filter(skill => !skill.source && !skill.path).length;
  const evidenceEvents = traces.filter(trace =>
    [
      'tool_call',
      'tool_result',
      'web_fetch',
      'file_edit',
      'verification',
      'context_resolved',
    ].includes(trace.type),
  );
  const runCount = new Set(traces.map(trace => trace.runId)).size;
  const avgEvidencePerStep = runCount === 0 ? 0 : evidenceEvents.length / runCount;
  const evidenceMissingRefsRatio = ratio(
    traces.filter(trace => !hasEvidenceReference(trace)).length,
    traces.length,
  );
  const feedbackResolutionRate = ratio(
    data.coordinations.filter(item => item.status !== 'open').length,
    data.coordinations.length,
  );
  const approvalGateRatio = ratio(
    data.approvals.length + traces.filter(trace => trace.type === 'guardrail').length,
    Math.max(runCount, 1),
  );
  const handoffPackageGapRatio = ratio(
    traces.filter(trace => trace.type.includes('handoff') && !hasEvidenceReference(trace)).length,
    traces.filter(trace => trace.type.includes('handoff')).length,
  );
  const penalties = [
    lowConfidenceRatio,
    1 - confidenceRecoveryRate,
    handoffPackageGapRatio,
    contextBudgetWarningRate,
    Math.min(1, unresolvedSkillRefCount / 5),
    evidenceMissingRefsRatio,
    1 - feedbackResolutionRate,
    Math.min(1, approvalGateRatio),
  ];
  const healthScore = clamp(
    100 - (penalties.reduce((sum, item) => sum + item, 0) / penalties.length) * 100,
    0,
    100,
  );

  return {
    healthScore,
    metrics: [
      metric(
        'low_confidence',
        'Low confidence',
        formatPercent(lowConfidenceRatio),
        'lower is better',
        lowConfidenceRatio > 0.3 ? 'danger' : lowConfidenceRatio > 0.1 ? 'warn' : 'good',
      ),
      metric(
        'recovery',
        'Recovery',
        formatPercent(confidenceRecoveryRate),
        'higher is better',
        confidenceRecoveryRate > 0.7 ? 'good' : confidenceRecoveryRate > 0.4 ? 'warn' : 'danger',
      ),
      metric(
        'handoff_gap',
        'Handoff gap',
        formatPercent(handoffPackageGapRatio),
        'missing handoff evidence',
        handoffPackageGapRatio > 0.3 ? 'danger' : handoffPackageGapRatio > 0 ? 'warn' : 'good',
      ),
      metric(
        'budget_warning',
        'Budget warning',
        formatPercent(contextBudgetWarningRate),
        'context inspection warning rate',
        contextBudgetWarningRate > 0.3 ? 'danger' : contextBudgetWarningRate > 0 ? 'warn' : 'good',
      ),
      metric(
        'skill_refs',
        'Skill refs',
        String(unresolvedSkillRefCount),
        'unresolved references',
        unresolvedSkillRefCount > 2 ? 'danger' : unresolvedSkillRefCount > 0 ? 'warn' : 'good',
      ),
      metric(
        'evidence_step',
        'Evidence / step',
        avgEvidencePerStep.toFixed(1),
        'tool, file, verification events',
        avgEvidencePerStep >= 1 ? 'good' : 'warn',
      ),
      metric(
        'missing_refs',
        'Missing refs',
        formatPercent(evidenceMissingRefsRatio),
        'events without refs',
        evidenceMissingRefsRatio > 0.6
          ? 'danger'
          : evidenceMissingRefsRatio > 0.3
            ? 'warn'
            : 'good',
      ),
      metric(
        'feedback',
        'Feedback resolved',
        formatPercent(feedbackResolutionRate),
        'coordination resolution',
        feedbackResolutionRate > 0.75 ? 'good' : feedbackResolutionRate > 0.4 ? 'warn' : 'danger',
      ),
      metric(
        'approval_gate',
        'Approval gate',
        formatPercent(approvalGateRatio),
        'approval per run',
        approvalGateRatio > 0.4 ? 'warn' : 'good',
      ),
    ],
    observations: observationSummaries(traces),
    signals: collectSignals(data),
    proposals: collectProposals(data),
  };
}

function refactorView(modules: StaticModuleQuality[]): ObserverViewModel['refactor'] {
  const ranked = modules
    .map(module => {
      const cyclePenalty = module.hasCycle ? 24 : 0;
      const hotspotPenalty = Math.min(24, (module.hotspot ?? 0) * 8);
      const testPenalty = Math.max(0, 1 - (module.testRatio ?? 0)) * 16;
      const couplingPenalty = Math.min(
        22,
        (module.fanOut ?? 0) * 2 + (module.instability ?? 0) * 12,
      );
      const debtPenalty = Math.min(
        20,
        (module.compatibilityWrapperCount ?? 0) * 4 + (module.deprecatedAliasCount ?? 0) * 4,
      );
      const priorityScore = clamp(
        cyclePenalty + hotspotPenalty + testPenalty + couplingPenalty + debtPenalty,
        0,
        100,
      );
      const architectureDebtSignal = clamp(
        debtPenalty +
          Math.max(0, (module.adapterFileCount ?? 0) - (module.domainFileCount ?? 0)) * 2,
        0,
        100,
      );
      return {
        ...module,
        priorityScore,
        architectureDebtSignal,
        recommendedAction: module.hasCycle
          ? 'cycle 제거 후 테스트 보강'
          : (module.testRatio ?? 0) < 0.3
            ? 'characterization test 먼저 추가'
            : priorityScore > 60
              ? '리팩토링 후보로 승격'
              : '관찰 유지',
        tone: priorityScore > 70 ? 'danger' : priorityScore > 40 ? 'warn' : 'good',
      } satisfies ModulePriorityView;
    })
    .sort((a, b) => b.priorityScore - a.priorityScore);
  const critical = ranked.filter(module => module.tone === 'danger').length;
  return {
    modules: ranked,
    summary: [
      metric(
        'modules',
        'Modules',
        String(modules.length),
        'imported static quality rows',
        modules.length > 0 ? 'neutral' : 'warn',
      ),
      metric(
        'critical',
        'Critical',
        String(critical),
        'high refactor priority',
        critical > 0 ? 'danger' : 'good',
      ),
      metric(
        'cycle',
        'Cycles',
        String(modules.filter(module => module.hasCycle).length),
        'dependency cycles',
        modules.some(module => module.hasCycle) ? 'danger' : 'good',
      ),
    ],
  };
}

function traceView(
  data: ObserverData,
  traces: RunTraceEvent[],
  routing: ObserverViewModel['routing'],
): ObserverViewModel['trace'] {
  const eventKinds = [
    'context_assembly',
    'context_inspection',
    'context_sufficiency',
    'confidence',
    'guardrail',
    'coordination',
  ];
  const presentKinds = eventKinds.filter(kind =>
    traces.some(trace => trace.type === kind || trace.type.includes(kind)),
  );
  const completeness =
    eventKinds.length === 0 ? 0 : (presentKinds.length / eventKinds.length) * 100;
  const latestManifest = data.manifests[data.manifests.length - 1];
  const eventGroups = eventKinds.map(kind => {
    const count = traces.filter(trace => trace.type === kind || trace.type.includes(kind)).length;
    return metric(
      kind,
      kind,
      String(count),
      count > 0 ? 'captured' : 'missing',
      count > 0 ? 'good' : 'warn',
    );
  });
  return {
    manifestSnapshotCount: data.manifests.length,
    runTraceEventCount: traces.length,
    traceCompleteness: completeness,
    routeContract:
      routing.routeKind === 'unknown'
        ? 'No route contract captured'
        : `${routing.routeKind} / ${routing.topology}`,
    selectedAgents: routing.selectedAgentIds,
    modelSelection:
      [latestManifest?.providerId, latestManifest?.model].filter(Boolean).join(' / ') ||
      'No model captured',
    toolPolicy:
      latestManifest?.toolPolicy ??
      stringifyBrief(recordValue(latestManifest?.handoff)?.policy) ??
      'No tool policy captured',
    approvalPolicy:
      data.approvals.length > 0
        ? `${data.approvals.length} approval requests`
        : 'No approval gate captured',
    eventGroups,
    timeline: traces,
  };
}

function buildRisks(
  evidence: {
    hasContextEvidence: boolean;
    hasConfidenceEvidence: boolean;
    hasRoutingEvidence: boolean;
    hasWorkflowEvidence: boolean;
    hasStaticEvidence: boolean;
    hasTraceEvidence: boolean;
  },
  context: ObserverViewModel['context'],
  confidence: ObserverViewModel['confidence'],
  routing: ObserverViewModel['routing'],
  workflow: ObserverViewModel['workflow'],
  refactor: ObserverViewModel['refactor'],
  trace: ObserverViewModel['trace'],
): RiskView[] {
  const risks: RiskView[] = [];
  if (evidence.hasConfidenceEvidence && confidence.confidenceGap < 0) {
    risks.push({
      id: 'confidence-gap',
      title: 'Confidence below threshold',
      summary: `${formatPercent(confidence.score)} / ${formatPercent(confidence.threshold)} · ${confidence.decision}`,
      action: '원인과 required approval 확인',
      tone: confidence.tone,
      target: 'confidence',
    });
  }
  if (evidence.hasContextEvidence && context.readinessScore < 75) {
    risks.push({
      id: 'context-debt',
      title: 'Context readiness needs review',
      summary: `${context.missing.length} missing · ${context.risky.length} risky · ${context.misplaced.length} misplaced`,
      action: '부족/위험 context 정리',
      tone: context.readinessTone,
      target: 'context',
    });
  }
  const blocker = routing.coordinations[0];
  if (evidence.hasRoutingEvidence && blocker && blocker.blockerScore > 35) {
    risks.push({
      id: 'coordination-blocker',
      title: 'Coordination blocker',
      summary: `${blocker.title} · ${blocker.status}`,
      action: blocker.recommendedAction,
      tone: blocker.tone,
      target: 'routing',
    });
  }
  if (evidence.hasWorkflowEvidence && workflow.healthScore < 70) {
    risks.push({
      id: 'workflow-health',
      title: 'Workflow health degraded',
      summary: `${Math.round(workflow.healthScore)}% health score`,
      action: '품질 signal과 proposal 검토',
      tone: workflow.healthScore < 45 ? 'danger' : 'warn',
      target: 'workflow',
    });
  }
  const refactorRisk = refactor.modules[0];
  if (evidence.hasStaticEvidence && refactorRisk && refactorRisk.priorityScore > 40) {
    risks.push({
      id: 'refactor-priority',
      title: 'Static structure hotspot',
      summary: `${refactorRisk.name} · priority ${Math.round(refactorRisk.priorityScore)}`,
      action: refactorRisk.recommendedAction,
      tone: refactorRisk.tone,
      target: 'refactor',
    });
  }
  if (evidence.hasTraceEvidence && trace.traceCompleteness < 70) {
    risks.push({
      id: 'trace-completeness',
      title: 'Trace evidence incomplete',
      summary: `${Math.round(trace.traceCompleteness)}% required event groups captured`,
      action: 'instrumentation 또는 import 범위 보강',
      tone: trace.traceCompleteness < 35 ? 'danger' : 'warn',
      target: 'trace',
    });
  }
  return risks;
}

function collectSignals(data: ObserverData): SignalView[] {
  const profiles = dataSourceQualityProfiles(data);
  return profiles
    .flatMap(profile => arrayValue(profile.urgentSignals) ?? arrayValue(profile.signals) ?? [])
    .filter(isRecord)
    .map(item => ({
      metricId: stringValue(item.metricId) ?? 'metric',
      status: stringValue(item.status) ?? 'unknown',
      currentValue: numberValue(item.currentValue) ?? 0,
      threshold: stringValue(item.threshold) ?? '-',
      trend: stringValue(item.trend) ?? 'stable',
      tone:
        stringValue(item.status) === 'fail'
          ? 'danger'
          : stringValue(item.status) === 'warn'
            ? 'warn'
            : 'good',
    }));
}

function collectProposals(data: ObserverData): ProposalView[] {
  const profiles = dataSourceQualityProfiles(data);
  return profiles
    .flatMap(profile => arrayValue(profile.pendingProposals) ?? arrayValue(profile.proposals) ?? [])
    .filter(isRecord)
    .map((item, index) => {
      const confidence = numberValue(item.confidence) ?? 0;
      const signalTitle = stringArray(item.signalIds).join(', ');
      return {
        id: stringValue(item.id) ?? `proposal-${index}`,
        title: (stringValue(item.targetKind) ?? signalTitle) || 'Workflow proposal',
        rationale: stringValue(item.rationale) ?? 'No rationale supplied.',
        confidence,
        tone: confidence > 75 ? 'good' : confidence > 50 ? 'warn' : 'neutral',
      };
    });
}

function dataSourceQualityProfiles(data: ObserverData): Record<string, unknown>[] {
  return data.qualityProfiles;
}

function observationSummaries(traces: RunTraceEvent[]): string[] {
  return traces
    .filter(trace =>
      ['context_inspection', 'confidence', 'handoff', 'guardrail', 'coordination', 'error'].some(
        kind => trace.type.includes(kind),
      ),
    )
    .slice(0, 8)
    .map(trace => `${trace.type}: ${trace.summary}`);
}

function latestDetail(
  traces: RunTraceEvent[],
  type: string,
): { trace?: RunTraceEvent; detail?: unknown } {
  const trace = traces.find(item => item.type === type);
  return { trace, detail: trace?.detail };
}

function findingList(value: unknown, tone: Tone): FindingView[] {
  return (arrayValue(value) ?? []).map((item, index) => {
    if (isRecord(item)) {
      return {
        code: stringValue(item.code) ?? `finding-${index + 1}`,
        message: stringValue(item.message) ?? stringifyBrief(item),
        refLabel: stringValue(item.refLabel),
        tone,
      };
    }
    return {
      code: `finding-${index + 1}`,
      message: String(item),
      tone,
    };
  });
}

function hasEvidenceReference(trace: RunTraceEvent): boolean {
  const detail = recordValue(trace.detail);
  if (!detail) return false;
  return Boolean(
    arrayValue(detail.evidenceRefs)?.length ||
    arrayValue(detail.evidenceIds)?.length ||
    arrayValue(detail.traceEventIds)?.length ||
    stringValue(detail.refId) ||
    stringValue(detail.manifestSnapshotId),
  );
}

function resolveOverallStatus(
  readinessTone: Tone,
  confidenceTone: Tone,
  workflowHealthScore: number,
  data: ObserverData,
  evidence: {
    hasContextEvidence: boolean;
    hasConfidenceEvidence: boolean;
    hasWorkflowEvidence: boolean;
  },
): ObserverViewModel['status'] {
  if (data.sourceMode === 'empty') return 'empty';
  if (
    (evidence.hasContextEvidence && readinessTone === 'danger') ||
    (evidence.hasConfidenceEvidence && confidenceTone === 'danger') ||
    (evidence.hasWorkflowEvidence && workflowHealthScore < 45)
  )
    return 'critical';
  if (
    (evidence.hasContextEvidence && readinessTone === 'warn') ||
    (evidence.hasConfidenceEvidence && confidenceTone === 'warn') ||
    (evidence.hasWorkflowEvidence && workflowHealthScore < 75)
  )
    return 'warning';
  return 'ready';
}

function metric(id: string, label: string, value: string, helper: string, tone: Tone): MetricView {
  return { id, label, value, helper, tone };
}

function upsertById<T extends { id: string }>(items: T[], item: T): T[] {
  const index = items.findIndex(existing => existing.id === item.id);
  if (index === -1) return [...items, item];
  const next = [...items];
  next[index] = item;
  return next;
}

function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function ratio(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return numerator / denominator;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function stringArray(value: unknown): string[] {
  return (arrayValue(value) ?? [])
    .map(item => (typeof item === 'string' ? item : stringifyBrief(item)))
    .filter(Boolean);
}

function stringifyBrief(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value).slice(0, 180);
  } catch {
    return String(value);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function recordValue(value: unknown): Record<string, unknown> | undefined {
  return isRecord(value) ? value : undefined;
}

function arrayValue(value: unknown): unknown[] | undefined {
  return Array.isArray(value) ? value : undefined;
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function numberValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function ratioValue(value: unknown): number | undefined {
  const number = numberValue(value);
  if (number === undefined) return undefined;
  return number > 1 ? clamp(number / 100, 0, 1) : clamp(number, 0, 1);
}

function booleanValue(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string')
    return value === 'true' ? true : value === 'false' ? false : undefined;
  return undefined;
}
