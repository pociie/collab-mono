import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { io, type Socket } from 'socket.io-client';
import './styles.css';

type RuntimeInspection = {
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

type RefactorMetricStatus = 'pass' | 'warn' | 'fail' | 'not_configured';
type RefactorBoundarySource = 'module-boundary-map' | 'workspace-discovered' | string;
type FitnessFilter = 'all' | 'configured' | 'missing' | RefactorMetricStatus;

type RefactorModuleMetric = {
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

type RefactorHotspot = {
  file: string;
  moduleId: string;
  reason: string;
  severity: 'info' | 'warning' | 'blocking';
  value: number;
  threshold: number;
  suggestion: string;
};

type RefactorFitnessResult = {
  id: string;
  moduleId: string;
  status: RefactorMetricStatus;
  command: string;
  summary: string;
  durationMs: number;
};

type RefactorMetricsReport = {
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

type RefactorGuidance = {
  id: string;
  priority: 'now' | 'next' | 'watch';
  source?: string;
  title: string;
  detail: string;
  action: string;
};

type ContextEvidenceStatus = 'satisfied' | 'missing' | 'partial' | 'blocked';
type ContextEvidencePriority = 'now' | 'next' | 'watch';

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

type ContextEvidenceReport = {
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

type PromptRunResult = {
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

type PromptEvent = NonNullable<PromptRunResult['events']>[number];

type ManualContextRef =
  | {
      kind: 'workspace_file';
      path: string;
      name: string;
    }
  | {
      kind: 'workspace_directory';
      path: string;
      name: string;
      role: 'context';
    };

type EvidenceDraft = {
  sourceKind: ManualContextRef['kind'];
  path: string;
};

type ConnectionStatus = 'connecting' | 'connected' | 'error' | 'closed';

type SourcePreviewEntry = {
  name: string;
  path: string;
  type: 'file' | 'directory';
};

type SourcePreview = {
  path: string;
  status: 'idle' | 'loading' | 'loaded' | 'error';
  kind?: 'file' | 'directory';
  size?: number;
  truncated?: boolean;
  content?: string;
  entries?: SourcePreviewEntry[];
  error?: string;
};

const defaultPrompt = [
  '현재 harness와 observer metric을 보여주는 운영용 React 화면을 만들어줘.',
  '기존 workspace/dashboard 패턴을 따르고 chat runtime의 public inspection projection을 사용해줘.',
].join(' ');

function metric(value: unknown): string {
  if (typeof value === 'number') return value.toLocaleString('ko-KR');
  if (typeof value === 'string') return value;
  return '0';
}

function JsonBlock({ value }: { value: unknown }) {
  return <pre className="jsonBlock">{JSON.stringify(value ?? {}, null, 2)}</pre>;
}

function StatCard({ label, value, tone = 'neutral' }: { label: string; value: unknown; tone?: 'neutral' | 'good' | 'warn' }) {
  return (
    <section className={`statCard ${tone}`}>
      <span>{label}</span>
      <strong>{metric(value)}</strong>
    </section>
  );
}

function SourceButton({
  path,
  onOpen,
  children,
  className = '',
}: {
  path?: string;
  onOpen: (path: string) => void;
  children?: React.ReactNode;
  className?: string;
}) {
  if (!path) return null;
  return (
    <button type="button" className={`sourceLink ${className}`} onClick={() => onOpen(path)}>
      {children ?? path}
    </button>
  );
}

function SourcePreviewPanel({
  preview,
  onClose,
  onOpen,
}: {
  preview: SourcePreview;
  onClose: () => void;
  onOpen: (path: string) => void;
}) {
  return (
    <aside className={`sourcePanel ${preview.status === 'idle' ? 'empty' : 'active'}`} aria-live="polite">
      <div className="sourcePanelHeader">
        <div>
          <p className="eyebrow">Source Preview</p>
          <h2>{preview.path || 'Select a file'}</h2>
        </div>
        <button type="button" className="ghostButton" onClick={onClose}>Close</button>
      </div>
      {preview.status === 'idle' ? (
        <p className="sourceEmpty">파일 경로나 문서명을 선택하면 workspace source를 여기에서 확인할 수 있습니다.</p>
      ) : null}
      {preview.status === 'loading' ? <p className="sourceEmpty">Loading source...</p> : null}
      {preview.status === 'error' ? <p className="errorBanner">{preview.error ?? 'Source preview failed.'}</p> : null}
      {preview.status === 'loaded' && preview.kind === 'directory' ? (
        <ul className="sourceEntryList">
          {(preview.entries ?? []).map(entry => (
            <li key={entry.path}>
              <SourceButton path={entry.path} onOpen={onOpen}>
                <span>{entry.type}</span>
                <strong>{entry.name}</strong>
              </SourceButton>
            </li>
          ))}
          {(preview.entries?.length ?? 0) === 0 ? <li>표시할 directory entry가 없습니다.</li> : null}
        </ul>
      ) : null}
      {preview.status === 'loaded' && preview.kind === 'file' ? (
        <>
          <div className="sourceMeta">
            <span>{preview.size?.toLocaleString('ko-KR') ?? 0} bytes</span>
            {preview.truncated ? <span>truncated preview</span> : null}
          </div>
          <pre className="sourceCode">{preview.content}</pre>
        </>
      ) : null}
    </aside>
  );
}

function scoreTone(score: number): 'good' | 'warn' | 'neutral' {
  if (score >= 85) return 'good';
  if (score < 70) return 'warn';
  return 'neutral';
}

function statusTone(status: RefactorMetricStatus | undefined): 'good' | 'warn' | 'neutral' {
  if (status === 'pass') return 'good';
  if (status === 'fail' || status === 'warn') return 'warn';
  return 'neutral';
}

function evidenceStatusTone(status: string | undefined): 'good' | 'warn' | 'neutral' {
  if (status === 'satisfied' || status === 'loaded' || status === 'completed' || status === 'pass') return 'good';
  if (status === 'missing' || status === 'blocked' || status === 'failed' || status === 'open') return 'warn';
  return 'neutral';
}

function percent(value: number | undefined): string {
  if (typeof value !== 'number') return '0%';
  return `${Math.round(value * 100)}%`;
}

function ratio(numerator: number | undefined, denominator: number | undefined): string {
  if (!numerator || !denominator) return '0%';
  return `${Math.round((numerator / denominator) * 100)}%`;
}

function statusLabel(status: RefactorMetricStatus | undefined): string {
  if (status === 'not_configured') return 'not configured';
  return status ?? '-';
}

function sourceLabel(source: RefactorBoundarySource | undefined): string {
  if (source === 'module-boundary-map') return 'boundary map';
  if (source === 'workspace-discovered') return 'workspace';
  return source ?? '-';
}

function moduleFitnessStatus(module: RefactorModuleMetric): RefactorMetricStatus {
  return module.hasFitness ? module.fitnessStatus : 'not_configured';
}

function matchesFitnessFilter(module: RefactorModuleMetric, filter: FitnessFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'configured') return module.hasFitness;
  if (filter === 'missing') return !module.hasFitness;
  return moduleFitnessStatus(module) === filter;
}

function guidanceTone(priority: RefactorGuidance['priority']): 'good' | 'warn' | 'neutral' {
  if (priority === 'now') return 'warn';
  if (priority === 'next') return 'neutral';
  return 'good';
}

function actionTone(priority: ContextEvidencePriority | RefactorGuidance['priority']): 'good' | 'warn' | 'neutral' {
  if (priority === 'now') return 'warn';
  if (priority === 'next') return 'neutral';
  return 'good';
}

function buildRefactorGuidance(report: RefactorMetricsReport | null): RefactorGuidance[] {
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

function buildGlobalActions(input: {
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

function actionAnchorFor(source?: string): string {
  if (source === 'Context') return '#context-evidence';
  if (source === 'Coordination') return '#coordination-approval';
  if (source === 'Trace') return '#runtime-trace';
  if (source === 'Validation') return '#validation';
  if (source === 'Refactor') return '#refactor-quality';
  return '#global-status';
}

function hasContextReportSignal(report: ContextEvidenceReport | null | undefined): boolean {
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

function selectLiveContextReport(
  runtimeReport: ContextEvidenceReport | null | undefined,
): ContextEvidenceReport | null {
  return hasContextReportSignal(runtimeReport) ? runtimeReport ?? null : null;
}

function traceEventFrom(payload: unknown): Record<string, unknown> | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const maybe = payload as { event?: unknown };
  return maybe.event && typeof maybe.event === 'object' ? maybe.event as Record<string, unknown> : undefined;
}

function coordinationFrom(payload: unknown): Record<string, unknown> | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const maybe = payload as { coordination?: unknown; session?: unknown };
  const value = maybe.coordination ?? maybe.session;
  return value && typeof value === 'object' ? value as Record<string, unknown> : undefined;
}

function timelineLabel(event: PromptEvent): string {
  const trace = traceEventFrom(event.payload);
  if (trace) return `${String(trace.type ?? event.kind)} · ${String(trace.summary ?? trace.status ?? 'running')}`;
  const coordination = coordinationFrom(event.payload);
  if (coordination) return `${event.kind} · ${String(coordination.title ?? coordination.kind ?? coordination.id ?? 'coordination')}`;
  if (event.kind === 'chat_reply_started') return 'chat_reply_started · request accepted';
  if (event.kind === 'chat_trace_event') {
    const payload = event.payload as { event?: { label?: unknown; type?: unknown; content?: unknown } } | undefined;
    return `${String(payload?.event?.type ?? 'chat_trace_event')} · ${String(payload?.event?.content ?? 'trace')}`;
  }
  return event.kind ?? 'runtime event';
}

function eventAnchor(event: PromptEvent): string {
  if (event.kind === 'coordination_requested' || event.kind === 'negotiation_session_started') return '#coordination-approval';
  if (event.kind === 'runtime_manifest_snapshot' || event.kind === 'run_trace_event' || event.kind === 'chat_trace_event') return '#runtime-trace';
  return '#runtime-trace';
}

function shouldRefreshInspectionForEvent(kind: string, payload: unknown): boolean {
  if (kind === 'runtime_manifest_snapshot' || kind === 'coordination_requested' || kind === 'negotiation_session_started') return true;
  if (kind !== 'run_trace_event') return false;
  const type = traceEventFrom(payload)?.type;
  return type === 'context_assembly' || type === 'routing_decision' || type === 'context_inspection';
}

function liveCoordinations(events: readonly PromptEvent[] | undefined): Array<Record<string, unknown>> {
  return (events ?? [])
    .filter(event => event.kind === 'coordination_requested' || event.kind === 'negotiation_session_started')
    .map(event => coordinationFrom(event.payload))
    .filter((item): item is Record<string, unknown> => Boolean(item));
}

function textValue(value: unknown, fallback = '-'): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return fallback;
}

function manualContextRefFromDraft(draft: EvidenceDraft): ManualContextRef | undefined {
  const path = draft.path.trim();
  if (!path) return undefined;
  if (draft.sourceKind === 'workspace_file') {
    return {
      kind: 'workspace_file',
      path,
      name: path,
    };
  }
  return {
    kind: 'workspace_directory',
    path,
    name: path,
    role: 'context',
  };
}

function manualContextLabel(ref: ManualContextRef): string {
  return `${ref.kind === 'workspace_file' ? 'File' : 'Directory'} · ${ref.path}`;
}

function coordinationIdOf(value: Record<string, unknown>): string | undefined {
  return typeof value.id === 'string' ? value.id : undefined;
}

function candidatesFor(report: ContextEvidenceReport | null, requirementId: string): EvidenceCandidate[] {
  return (report?.candidates ?? []).filter(candidate => candidate.requirementId === requirementId);
}

function resolutionFor(report: ContextEvidenceReport | null, requirementId: string): EvidenceResolution | undefined {
  return report?.resolutions.find(resolution => resolution.requirementId === requirementId);
}

function useChatRuntimeSocket() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const nextSocket = io('/chat', {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
    });

    setSocket(nextSocket);

    nextSocket.on('connect', () => {
      setStatus('connected');
      setError('');
      nextSocket.emit('open_session', {
        id: 'metrix-observer',
        mode: 'sequential',
        participantIds: ['metrix.observer'],
        workflowRef: 'metrix-observer',
      });
    });
    nextSocket.on('connect_error', err => {
      setStatus('error');
      setError(err.message);
    });
    nextSocket.on('disconnect', () => setStatus('closed'));

    return () => {
      nextSocket.removeAllListeners();
      nextSocket.close();
    };
  }, []);

  return { socket, status, error };
}

function App() {
  const { socket, status, error } = useChatRuntimeSocket();
  const [inspection, setInspection] = useState<RuntimeInspection | null>(null);
  const [promptRun, setPromptRun] = useState<PromptRunResult | null>(null);
  const [refactorReport, setRefactorReport] = useState<RefactorMetricsReport | null>(null);
  const [contextReport, setContextReport] = useState<ContextEvidenceReport | null>(null);
  const [refactorError, setRefactorError] = useState('');
  const [contextError, setContextError] = useState('');
  const [prompt, setPrompt] = useState(defaultPrompt);
  const [busy, setBusy] = useState<'inspect' | 'prompt' | null>(null);
  const [layerFilter, setLayerFilter] = useState('all');
  const [fitnessFilter, setFitnessFilter] = useState<FitnessFilter>('all');
  const [manualContextRefs, setManualContextRefs] = useState<ManualContextRef[]>([]);
  const [evidenceDraft, setEvidenceDraft] = useState<EvidenceDraft>({
    sourceKind: 'workspace_file',
    path: '',
  });
  const [coordinationResponses, setCoordinationResponses] = useState<Record<string, string>>({});
  const [sourcePreview, setSourcePreview] = useState<SourcePreview>({
    path: '',
    status: 'idle',
  });

  const counts = inspection?.status?.counts;
  const quality = inspection?.status?.quality;
  const liveContextReport = selectLiveContextReport(inspection?.status?.contextEvidence);
  const offlineContextReport = contextReport;
  const eventSummary = promptRun?.eventSummary ?? {};
  const promptEvents = promptRun?.events ?? [];
  const currentLiveCoordinations = liveCoordinations(promptEvents);
  const refactorSummary = refactorReport?.summary;
  const layerOptions = useMemo(() => (
    [...new Set((refactorReport?.modules ?? []).map(module => module.layer))]
      .filter(Boolean)
      .sort()
  ), [refactorReport?.modules]);
  const sortedModules = useMemo(() => (
    [...(refactorReport?.modules ?? [])]
      .filter(module => layerFilter === 'all' || module.layer === layerFilter)
      .filter(module => matchesFitnessFilter(module, fitnessFilter))
      .sort((left, right) => left.score - right.score || left.id.localeCompare(right.id))
  ), [fitnessFilter, layerFilter, refactorReport?.modules]);
  const blockingHotspots = (refactorReport?.hotspots ?? [])
    .filter(hotspot => hotspot.severity === 'blocking');
  const visibleHotspots = (blockingHotspots.length ? blockingHotspots : refactorReport?.hotspots ?? []).slice(0, 8);
  const visibleFitness = useMemo(() => (
    [...(refactorReport?.fitness ?? [])]
      .sort((left, right) => (
        Number(left.status === 'not_configured') - Number(right.status === 'not_configured') ||
        left.moduleId.localeCompare(right.moduleId)
      ))
      .slice(0, 8)
  ), [refactorReport?.fitness]);
  const refactorGuidance = useMemo(() => buildRefactorGuidance(refactorReport), [refactorReport]);
  const globalActions = useMemo(() => buildGlobalActions({
    contextReport: liveContextReport,
    refactorGuidance,
    counts,
  }), [counts, refactorGuidance, liveContextReport]);
  const fitnessCoverage = refactorSummary?.moduleCount
    ? `${Math.round(((refactorSummary.modulesWithFitnessCount ?? 0) / refactorSummary.moduleCount) * 100)}%`
    : '0%';

  const workspacePath = useMemo(() => (
    import.meta.env.VITE_COLLAB_WORKSPACE_PATH ||
    import.meta.env.VITE_COLLAB_ROOT ||
    '/Users/judangs/project/personal/Collab'
  ), []);

  const requestRuntimeInspection = useCallback((options?: { silent?: boolean }) => {
    if (!socket?.connected) return;
    if (!options?.silent) setBusy('inspect');
    socket.once('runtime_inspection', payload => {
      setInspection(payload as RuntimeInspection);
      if (!options?.silent) setBusy(null);
    });
    socket.emit('inspect_runtime', {});
  }, [socket]);

  const inspectRuntime = useCallback(() => requestRuntimeInspection(), [requestRuntimeInspection]);

  const openSourcePreview = useCallback((path: string) => {
    const trimmedPath = path.trim();
    if (!trimmedPath) return;
    setSourcePreview({ path: trimmedPath, status: 'loading' });
    fetch(`/__metrix/source?path=${encodeURIComponent(trimmedPath)}`, { cache: 'no-store' })
      .then(async response => {
        const payload = await response.json() as Partial<SourcePreview>;
        if (!response.ok) {
          throw new Error(typeof payload.error === 'string' ? payload.error : `Source preview failed (${response.status})`);
        }
        setSourcePreview({
          path: payload.path ?? trimmedPath,
          status: 'loaded',
          kind: payload.kind,
          size: payload.size,
          truncated: payload.truncated,
          content: payload.content,
          entries: payload.entries,
        });
      })
      .catch(err => {
        setSourcePreview({
          path: trimmedPath,
          status: 'error',
          error: err instanceof Error ? err.message : 'Source preview failed.',
        });
      });
  }, []);

  const closeSourcePreview = useCallback(() => {
    setSourcePreview({ path: '', status: 'idle' });
  }, []);

  const addManualEvidence = useCallback(() => {
    const ref = manualContextRefFromDraft(evidenceDraft);
    if (!ref) return;
    setManualContextRefs(previous => [...previous, ref]);
    setEvidenceDraft(previous => ({
      ...previous,
      path: '',
    }));
  }, [evidenceDraft]);

  const removeManualEvidence = useCallback((index: number) => {
    setManualContextRefs(previous => previous.filter((_, itemIndex) => itemIndex !== index));
  }, []);

  const submitCoordinationResponse = useCallback((coordination: Record<string, unknown>) => {
    if (!socket?.connected) return;
    const sessionId = coordinationIdOf(coordination);
    if (!sessionId) return;
    const responseText = coordinationResponses[sessionId]?.trim();
    if (!responseText) return;
    socket.emit('submit_coordination_response', {
      sessionId,
      responderId: 'metrix.observer',
      response: { direction: responseText },
    });
    socket.emit('resolve_coordination', {
      coordinationId: sessionId,
      approved: true,
      resolution: { action: 'request_context' },
    });
    setCoordinationResponses(previous => ({ ...previous, [sessionId]: '' }));
    window.setTimeout(() => requestRuntimeInspection({ silent: true }), 300);
  }, [coordinationResponses, requestRuntimeInspection, socket]);

  const runPrompt = useCallback(() => {
    if (!socket?.connected) return;
    setBusy('prompt');
    setPromptRun({
      ok: true,
      status: 'queued',
      events: [],
      eventSummary: {},
      approvals: [],
      coordinations: [],
      negotiations: [],
    });
    const refreshAfterRuntimeEvent = () => {
      window.setTimeout(() => requestRuntimeInspection({ silent: true }), 300);
    };
    socket.once('chat_reply', payload => {
      setPromptRun(previous => ({
        ...(previous ?? {}),
        ok: true,
        status: 'completed',
        finalContent: String(payload?.content ?? previous?.finalContent ?? ''),
      }));
      setBusy(null);
      refreshAfterRuntimeEvent();
    });
    socket.once('approval_requested', payload => {
      setPromptRun(previous => ({
        ...(previous ?? {}),
        ok: true,
        status: 'waiting_approval',
        approvals: [...(previous?.approvals ?? []), payload?.approval ?? payload],
      }));
      setBusy(null);
      refreshAfterRuntimeEvent();
    });
    socket.once('chat_reply_error', payload => {
      setPromptRun(previous => ({
        ...(previous ?? {}),
        ok: false,
        status: 'failed',
        error: String(payload?.message ?? 'Chat prompt failed.'),
      }));
      setBusy(null);
      refreshAfterRuntimeEvent();
    });
    const pushEvent = (kind: string, payload: unknown) => {
      const event = { kind, payload };
      setPromptRun(previous => ({
        ...(previous ?? {}),
        status: previous?.status === 'queued' ? 'running' : previous?.status,
        events: [...(previous?.events ?? []), event],
        eventSummary: {
          ...(previous?.eventSummary ?? {}),
          [kind]: (previous?.eventSummary?.[kind] ?? 0) + 1,
        },
        coordinations: kind === 'coordination_requested'
          ? [...(previous?.coordinations ?? []), (payload as { coordination?: unknown }).coordination ?? payload]
          : previous?.coordinations,
        negotiations: kind === 'negotiation_session_started'
          ? [...(previous?.negotiations ?? []), (payload as { session?: unknown }).session ?? payload]
          : previous?.negotiations,
      }));
      if (shouldRefreshInspectionForEvent(kind, payload)) refreshAfterRuntimeEvent();
    };
    const liveEvents = [
      'chat_reply_started',
      'runtime_manifest_snapshot',
      'run_trace_event',
      'chat_trace_event',
      'negotiation_session_started',
      'coordination_requested',
      'orchestrator_run_started',
      'sub_agent_run_started',
      'chat_reply_delta',
    ];
    liveEvents.forEach(event => socket.off(event));
    liveEvents.forEach(event => socket.on(event, payload => pushEvent(event, payload)));
    socket.emit('send_chat_prompt', {
      teamId: 'product',
      userId: 'test.collab',
      content: prompt,
      history: [],
      providerId: 'codex',
      model: 'gpt-5.5',
      reasoningEffort: 'high',
      workspacePath,
      contextRefs: manualContextRefs,
    });
  }, [manualContextRefs, prompt, requestRuntimeInspection, socket, workspacePath]);

  useEffect(() => {
    if (status === 'connected') inspectRuntime();
  }, [inspectRuntime, status]);

  useEffect(() => {
    fetch('/metrics/refactor-coupling-report.json', { cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error(`Metrics report unavailable (${response.status})`);
        return response.json() as Promise<RefactorMetricsReport>;
      })
      .then(report => {
        setRefactorReport(report);
        setRefactorError('');
      })
      .catch(err => {
        setRefactorReport(null);
        setRefactorError(err instanceof Error ? err.message : 'Metrics report unavailable.');
      });
  }, []);

  useEffect(() => {
    fetch('/metrics/context-evidence-report.json', { cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error(`Context evidence report unavailable (${response.status})`);
        return response.json() as Promise<ContextEvidenceReport>;
      })
      .then(report => {
        setContextReport(report);
        setContextError('');
      })
      .catch(err => {
        setContextReport(null);
        setContextError(err instanceof Error ? err.message : 'Context evidence report unavailable.');
      });
  }, []);

  return (
    <main className="appFrame">
      <aside className="sideNav" aria-label="Metrix Observer navigation">
        <div className="brandMark">
          <span>MO</span>
          <div>
            <strong>Metrix</strong>
            <small>Observer</small>
          </div>
        </div>
        <nav className="sideNavLinks">
          <a href="#global-status">Overview</a>
          <a href="#context-engineering">Context</a>
          <a href="#coordination-approval">Coordination</a>
          <a href="#refactor-metrics">Refactor</a>
          <a href="#runtime-trace">Runtime</a>
          <a href="#validation">Validation</a>
        </nav>
        <div className="sideNavFooter">
          <span className={`statusPill ${status}`}><span />{status}</span>
          <small>{workspacePath}</small>
        </div>
      </aside>

      <section className="appShell">
      <header className="topbar">
        <div className="commandTitle">
          <p className="eyebrow">Collab Runtime Operations</p>
          <h1>Runtime Command Center</h1>
          <p>Context evidence, coordination state, refactor risk, and runtime traces in one operating surface.</p>
        </div>
        <div className="headerActions">
          <div className={`statusPill ${status}`}>
            <span />
            {status}
          </div>
          <button type="button" onClick={inspectRuntime} disabled={status !== 'connected' || busy === 'inspect'}>
            {busy === 'inspect' ? 'Inspecting...' : 'Inspect Runtime'}
          </button>
        </div>
      </header>

      {error ? <p className="errorBanner">{error}</p> : null}

      <nav className="summaryRail" aria-label="Observer summary navigation">
        <a href="#global-status">
          <span>Health</span>
          <strong>{status}</strong>
        </a>
        <a href="#context-evidence">
          <span>Missing Context</span>
          <strong>{liveContextReport ? liveContextReport.summary.missingRequirementCount : '-'}</strong>
        </a>
        <a href="#coordination-approval">
          <span>Coordination</span>
          <strong>{liveContextReport ? liveContextReport.summary.activeContextRequestCount : counts?.activeNegotiations ?? '-'}</strong>
        </a>
        <a href="#refactor-quality">
          <span>Refactor Score</span>
          <strong>{refactorSummary?.averageScore ?? '-'}</strong>
        </a>
        <a href="#validation">
          <span>Validation</span>
          <strong>{(refactorSummary?.fitnessFailureCount ?? 0) + (refactorSummary?.modulesMissingFitnessCount ?? 0)}</strong>
        </a>
      </nav>

      <nav className="purposeNav" aria-label="Observer purpose navigation">
        <a href="#context-engineering">
          <strong>Context Engineering</strong>
          <span>prompt, evidence, coordination, runtime trace</span>
        </a>
        <a href="#refactor-metrics">
          <strong>Refactor Metrics</strong>
          <span>coupling, fitness, hotspots, module health</span>
        </a>
      </nav>

      <section id="global-status" className="panel overviewBand observerBand">
        <div className="panelHeader">
          <div>
            <p className="eyebrow">Global Status</p>
            <h2>Action Queue</h2>
          </div>
          <span className="routeBadge">{globalActions.length} signals</span>
        </div>
        <section className="grid statsGrid">
          <StatCard label="Active Orchestrator" value={counts?.activeOrchestratorRuns} />
          <StatCard label="Active Subagents" value={counts?.activeSubAgentRuns} />
          <StatCard label="Active Negotiations" value={counts?.activeNegotiations ?? liveContextReport?.summary.activeContextRequestCount} tone={(counts?.activeNegotiations ?? liveContextReport?.summary.activeContextRequestCount) ? 'warn' : 'good'} />
          <StatCard label="Pending Approvals" value={counts?.pendingApprovals} tone={counts?.pendingApprovals ? 'warn' : 'good'} />
          <StatCard label="Missing Context" value={liveContextReport ? liveContextReport.summary.missingRequirementCount : '-'} tone={liveContextReport?.summary.missingRequirementCount ? 'warn' : 'neutral'} />
          <StatCard label="Manifest Snapshots" value={liveContextReport ? liveContextReport.summary.manifestSnapshotCount : eventSummary.runtime_manifest_snapshot ?? '-'} tone={(liveContextReport?.summary.manifestSnapshotCount ?? eventSummary.runtime_manifest_snapshot) ? 'good' : 'neutral'} />
          <StatCard label="Refactor Score" value={refactorSummary?.averageScore} tone={scoreTone(refactorSummary?.averageScore ?? 0)} />
          <StatCard label="Fitness Coverage" value={fitnessCoverage} tone={(refactorSummary?.modulesMissingFitnessCount ?? 0) ? 'warn' : 'good'} />
        </section>
        <ul className="guidanceList actionQueue">
          {globalActions.map(item => (
            <li key={item.id}>
              <span className={`scoreBadge ${actionTone(item.priority)}`}>{item.priority}</span>
              <strong>
                <a href={actionAnchorFor(item.source)}>{item.source ? `${item.source} · ${item.title}` : item.title}</a>
              </strong>
              <span>{item.detail}</span>
              <small>{item.action}</small>
            </li>
          ))}
          {globalActions.length === 0 ? <li>현재 즉시 처리할 action signal이 없습니다.</li> : null}
        </ul>
      </section>

      <section id="context-engineering" className="purposeBand observerBand">
        <div className="purposeHeader">
          <div>
            <p className="eyebrow">Context Engineering</p>
            <h2>Prompt Control, Evidence, Negotiation</h2>
          </div>
          <span>workspace evidence and live runtime signals</span>
        </div>
      </section>

      <section className="grid twoColumns">
        <section id="context-evidence" className="panel observerBand">
          <div className="panelHeader">
            <div>
              <p className="eyebrow">Context Evidence</p>
            <h2>Requirements & Candidates</h2>
            </div>
            <span className="routeBadge">
              {liveContextReport?.source ?? 'no-live-evidence'} · {liveContextReport?.generatedAt ? new Date(liveContextReport.generatedAt).toLocaleTimeString('ko-KR') : 'waiting'}
            </span>
          </div>
          {contextError ? <p className="errorBanner">{contextError}</p> : null}
          <section className="grid contextStats">
            <StatCard label="Missing" value={liveContextReport ? liveContextReport.summary.missingRequirementCount : '-'} tone={liveContextReport?.summary.missingRequirementCount ? 'warn' : 'neutral'} />
            <StatCard label="Partial" value={liveContextReport ? liveContextReport.summary.partialRequirementCount : '-'} />
            <StatCard label="Candidates" value={liveContextReport ? liveContextReport.summary.candidateCount : '-'} />
            <StatCard label="Loaded" value={liveContextReport ? liveContextReport.summary.loadedCandidateCount : '-'} tone={liveContextReport?.summary.loadedCandidateCount ? 'good' : 'neutral'} />
          </section>
          <section className="inlineControlPanel">
            <div className="panelHeader compactHeader">
              <div>
                <p className="eyebrow">Workspace Evidence</p>
                <h2>Prompt Context Sources</h2>
              </div>
              <span className="routeBadge">{manualContextRefs.length} refs</span>
            </div>
            <div className="formGrid">
              <label>
                <span>Kind</span>
                <select value={evidenceDraft.sourceKind} onChange={event => setEvidenceDraft(previous => ({ ...previous, sourceKind: event.target.value as EvidenceDraft['sourceKind'] }))}>
                  <option value="workspace_file">Workspace file</option>
                  <option value="workspace_directory">Workspace directory</option>
                </select>
              </label>
              <label>
                <span>Workspace path</span>
                <input value={evidenceDraft.path} onChange={event => setEvidenceDraft(previous => ({ ...previous, path: event.target.value }))} placeholder="resources/plan or apps/web/..." />
              </label>
            </div>
            <div className="buttonRow">
              <button type="button" onClick={addManualEvidence}>Add Evidence</button>
            </div>
            <ul className="eventList denseList manualEvidenceList">
              {manualContextRefs.map((ref, index) => (
                <li key={`${ref.kind}-${index}`}>
                  <strong>
                    <SourceButton path={ref.path} onOpen={openSourcePreview}>{manualContextLabel(ref)}</SourceButton>
                  </strong>
                  <button type="button" className="ghostButton" onClick={() => removeManualEvidence(index)}>Remove</button>
                </li>
              ))}
              {manualContextRefs.length === 0 ? <li>이번 prompt에 추가된 workspace evidence가 없습니다.</li> : null}
            </ul>
          </section>
          <div className="tableWrap compactTableWrap">
            <table className="metricTable compactTable">
              <thead>
                <tr>
                  <th>Requirement</th>
                  <th>Status</th>
                  <th>Candidates</th>
                  <th>Next</th>
                </tr>
              </thead>
              <tbody>
                {(liveContextReport?.requirements ?? []).map(requirement => {
                  const requirementCandidates = candidatesFor(liveContextReport, requirement.id);
                  const resolution = resolutionFor(liveContextReport, requirement.id);
                  return (
                    <tr key={requirement.id}>
                      <td>
                        <strong>{requirement.kind}</strong>
                        <small>{requirement.source} · {requirement.requiredBy}</small>
                      </td>
                      <td><span className={`scoreBadge ${evidenceStatusTone(requirement.status)}`}>{requirement.status}</span></td>
                      <td>
                        <span>{requirementCandidates.length}</span>
                        <small className="inlineSources">
                          {requirementCandidates.slice(0, 2).map(item => {
                            const sourcePath = item.path ?? item.sourceRef;
                            return sourcePath ? (
                              <SourceButton key={item.id} path={sourcePath} onOpen={openSourcePreview}>{sourcePath}</SourceButton>
                            ) : (
                              <span key={item.id}>{item.kind}</span>
                            );
                          })}
                          {requirementCandidates.length === 0 ? 'no candidates' : null}
                        </small>
                      </td>
                      <td>
                        <span>{resolution?.nextAction ?? '-'}</span>
                        <small>{resolution?.unresolvedReason}</small>
                      </td>
                    </tr>
                  );
                })}
                {!liveContextReport ? (
                  <tr><td colSpan={4}>Live context evidence가 아직 없습니다. Inspect Runtime 또는 Run Prompt 이후 현재 실행 기준으로 표시됩니다.</td></tr>
                ) : liveContextReport.requirements.length === 0 ? (
                  <tr><td colSpan={4}>현재 실행에서 관측된 context requirement가 없습니다.</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        <section id="coordination-approval" className="panel observerBand">
          <div className="panelHeader">
            <div>
              <p className="eyebrow">Coordination & Approval</p>
              <h2>Decision Flow</h2>
            </div>
            <span className="routeBadge">{liveContextReport ? `${liveContextReport.summary.staleNegotiationCount} stale` : 'no-live-evidence'}</span>
          </div>
          <section className="grid contextStats">
            <StatCard label="Active Requests" value={liveContextReport?.summary.activeContextRequestCount ?? counts?.activeNegotiations ?? 0} tone={(liveContextReport?.summary.activeContextRequestCount ?? counts?.activeNegotiations) ? 'warn' : 'good'} />
            <StatCard label="Context Requests" value={liveContextReport ? liveContextReport.summary.contextRequestedCount : '-'} />
            <StatCard label="Pending Approvals" value={promptRun?.approvals?.length ?? counts?.pendingApprovals ?? 0} tone={(promptRun?.approvals?.length ?? counts?.pendingApprovals) ? 'warn' : 'good'} />
            <StatCard label="Stale" value={liveContextReport ? liveContextReport.summary.staleNegotiationCount : '-'} tone={liveContextReport?.summary.staleNegotiationCount ? 'warn' : 'neutral'} />
          </section>
          <ul className="eventList denseList">
            {currentLiveCoordinations.map((coordination, index) => (
              <li key={`live-${textValue(coordination.id, String(index))}`}>
                <strong>live · {textValue(coordination.kind, 'coordination')} · {textValue(coordination.recommendedAction)}</strong>
                <span>{textValue(coordination.status, 'open')} · {textValue(coordination.title, 'Coordination requested')}</span>
                <small>{textValue(coordination.summary, textValue(coordination.id, 'live coordination'))}</small>
                {coordinationIdOf(coordination) ? (
                  <div className="responseBox">
                    <textarea
                      className="compactTextarea"
                      value={coordinationResponses[coordinationIdOf(coordination) ?? ''] ?? ''}
                      onChange={event => setCoordinationResponses(previous => ({
                        ...previous,
                        [coordinationIdOf(coordination) ?? '']: event.target.value,
                      }))}
                      placeholder="AI가 요청한 보완 지침이나 evidence 설명을 입력하세요."
                    />
                    <button type="button" onClick={() => submitCoordinationResponse(coordination)}>Submit Response</button>
                  </div>
                ) : null}
              </li>
            ))}
            {(liveContextReport?.coordinations ?? []).slice(0, 5).map(coordination => (
              <li key={`${coordination.id}-${coordination.responseCount}`}>
                <strong>{coordination.kind ?? 'coordination'} · {coordination.recommendedAction ?? '-'}</strong>
                <span>{coordination.status} · responses {coordination.responseCount} · continuation {coordination.continuationStatus}</span>
                <small>{coordination.unresolvedReason ?? coordination.lastResponseSummary ?? coordination.id}</small>
                {coordination.status === 'open' ? (
                  <div className="responseBox">
                    <textarea
                      className="compactTextarea"
                      value={coordinationResponses[coordination.id] ?? ''}
                      onChange={event => setCoordinationResponses(previous => ({
                        ...previous,
                        [coordination.id]: event.target.value,
                      }))}
                      placeholder="AI가 요청한 보완 지침이나 evidence 설명을 입력하세요."
                    />
                    <button type="button" onClick={() => submitCoordinationResponse(coordination as unknown as Record<string, unknown>)}>Submit Response</button>
                  </div>
                ) : null}
              </li>
            ))}
            {(liveContextReport?.coordinations.length ?? 0) === 0 && currentLiveCoordinations.length === 0
              ? <li>현재 coordination projection이 없습니다.</li>
              : null}
          </ul>
        </section>
      </section>

      <section id="refactor-metrics" className="purposeBand observerBand">
        <div className="purposeHeader">
          <div>
            <p className="eyebrow">Refactor Metrics</p>
            <h2>Module Coupling, Fitness, Structural Risk</h2>
          </div>
          <span>module health and actionable refactor evidence</span>
        </div>
      </section>

      <section id="refactor-quality" className="panel observerBand">
        <div className="panelHeader">
          <div>
            <p className="eyebrow">Refactor Quality</p>
            <h2>Coupling, Fitness & Migration</h2>
          </div>
          <span className="routeBadge">
            {refactorReport?.generatedAt ? new Date(refactorReport.generatedAt).toLocaleTimeString('ko-KR') : 'no-report'}
          </span>
        </div>
        {refactorError ? <p className="errorBanner">{refactorError}</p> : null}
        <section className="grid refactorStats">
          <StatCard label="Refactor Score" value={refactorSummary?.averageScore} tone={scoreTone(refactorSummary?.averageScore ?? 0)} />
          <StatCard label="Modules" value={refactorSummary?.moduleCount} />
          <StatCard label="Fitness Coverage" value={fitnessCoverage} tone={(refactorSummary?.modulesMissingFitnessCount ?? 0) ? 'warn' : 'good'} />
          <StatCard label="Boundary Map" value={refactorSummary?.officialBoundaryCount ?? 0} tone="good" />
          <StatCard label="Discovered" value={refactorSummary?.discoveredWorkspaceCount ?? 0} tone={refactorSummary?.discoveredWorkspaceCount ? 'warn' : 'good'} />
          <StatCard label="Missing Fitness" value={refactorSummary?.modulesMissingFitnessCount ?? 0} tone={refactorSummary?.modulesMissingFitnessCount ? 'warn' : 'good'} />
          <StatCard label="Generated Ignored" value={refactorSummary?.generatedSourceFileCount ?? 0} />
          <StatCard label="Cycles" value={refactorSummary?.cycleCount} tone={refactorSummary?.cycleCount ? 'warn' : 'good'} />
          <StatCard label="Encapsulation" value={refactorSummary?.encapsulationViolationCount} tone={refactorSummary?.encapsulationViolationCount ? 'warn' : 'good'} />
          <StatCard label="Fitness Failures" value={refactorSummary?.fitnessFailureCount ?? 0} tone={refactorSummary?.fitnessFailureCount ? 'warn' : 'good'} />
          <StatCard label="Baseline Regressions" value={refactorSummary?.baselineRegressionCount ?? 0} tone={refactorSummary?.baselineRegressionCount ? 'warn' : 'good'} />
        </section>

        <section className="guidancePanel">
          <div>
            <p className="eyebrow">Refactor Queue</p>
            <h2>Actionable Signals</h2>
          </div>
          <ul className="guidanceList">
            {refactorGuidance.map(item => (
              <li key={item.id}>
                <span className={`scoreBadge ${guidanceTone(item.priority)}`}>{item.priority}</span>
                <strong>{item.title}</strong>
                <span>{item.detail}</span>
                <small>{item.action}</small>
              </li>
            ))}
            {refactorGuidance.length === 0 ? <li>현재 표시할 리팩토링 후보가 없습니다.</li> : null}
          </ul>
        </section>

        <div className="filterBar">
          <label>
            <span>Layer</span>
            <select value={layerFilter} onChange={event => setLayerFilter(event.target.value)}>
              <option value="all">All layers</option>
              {layerOptions.map(layer => <option key={layer} value={layer}>{layer}</option>)}
            </select>
          </label>
          <label>
            <span>Fitness</span>
            <select value={fitnessFilter} onChange={event => setFitnessFilter(event.target.value as FitnessFilter)}>
              <option value="all">All fitness</option>
              <option value="configured">Configured</option>
              <option value="missing">Missing</option>
              <option value="pass">Pass</option>
              <option value="warn">Warn</option>
              <option value="fail">Fail</option>
            </select>
          </label>
          <strong>{sortedModules.length}/{refactorReport?.modules.length ?? 0} modules</strong>
        </div>

        <div className="tableWrap">
          <table className="metricTable">
            <thead>
              <tr>
                <th>Module</th>
                <th>Layer</th>
                <th>Source</th>
                <th>Score</th>
                <th>Size</th>
                <th>Tests</th>
                <th>DDD</th>
                <th>Fan In</th>
                <th>Fan Out</th>
                <th>Instability</th>
                <th>Cycles</th>
                <th>Migration</th>
                <th>Fitness</th>
              </tr>
            </thead>
            <tbody>
              {sortedModules.map(module => (
                <tr key={module.id}>
                  <td>
                    <strong>{module.id}</strong>
                    <small>{module.packageName ?? module.workspaceName ?? module.root}</small>
                    <small><SourceButton path={module.root} onOpen={openSourcePreview}>{module.root}</SourceButton></small>
                  </td>
                  <td><span className="layerBadge">{module.layer}</span></td>
                  <td>
                    <span>{sourceLabel(module.boundarySource)}</span>
                    <small>{module.packageScripts.slice(0, 4).join(', ') || 'no package scripts'}</small>
                  </td>
                  <td><span className={`scoreBadge ${scoreTone(module.score)}`}>{module.score}</span></td>
                  <td>
                    <span>{module.fileCount} files</span>
                    <small>{module.sourceLineCount.toLocaleString('ko-KR')} LOC</small>
                    {(module.generatedSourceFileCount ?? 0) > 0 ? <small>{module.generatedSourceFileCount} generated ignored</small> : null}
                  </td>
                  <td>
                    <span>{module.testFileCount ?? 0} tests</span>
                    <small>{ratio(module.testFileCount, module.fileCount)} file ratio</small>
                  </td>
                  <td>
                    <span>D {module.domainFileCount ?? 0} / A {module.applicationFileCount ?? 0}</span>
                    <small>Adapters {module.adapterFileCount ?? 0}</small>
                  </td>
                  <td>{module.fanIn}</td>
                  <td>{module.fanOut}</td>
                  <td>{percent(module.instability)}</td>
                  <td>{module.circularDependencyCount}</td>
                  <td>
                    <span>{module.compatibilityWrapperCount} wrappers</span>
                    <small>{module.deprecatedAliasCount} deprecated</small>
                  </td>
                  <td>
                    <span className={`scoreBadge ${statusTone(moduleFitnessStatus(module))}`}>
                      {statusLabel(moduleFitnessStatus(module))}
                    </span>
                  </td>
                </tr>
              ))}
              {sortedModules.length === 0 ? (
                <tr>
                  <td colSpan={13}>필터 조건에 맞는 모듈이 없습니다.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <section className="grid twoColumns compactColumns">
          <div className="stackPanel">
            <p className="eyebrow">Fitness</p>
            <ul className="eventList">
              {visibleFitness.map(result => (
                <li key={result.id}>
                  <strong>{result.id} · {statusLabel(result.status)}</strong>
                  <span>{result.summary}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="stackPanel">
            <p className="eyebrow">Hotspots</p>
            <ul className="eventList">
              {visibleHotspots.map(hotspot => (
                <li key={`${hotspot.moduleId}-${hotspot.file}-${hotspot.reason}`}>
                  <strong>{hotspot.moduleId} · {hotspot.reason}</strong>
                  <span><SourceButton path={hotspot.file} onOpen={openSourcePreview}>{hotspot.file}</SourceButton></span>
                  <small>{hotspot.value}/{hotspot.threshold} · {hotspot.suggestion}</small>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </section>

      <section className="grid twoColumns">
        <section id="runtime-trace" className="panel observerBand">
          <div className="panelHeader">
            <div>
              <p className="eyebrow">Runtime Trace</p>
              <h2>Prompt, Route & Events</h2>
            </div>
            <span className="routeBadge">{promptRun?.status ?? liveContextReport?.routeContract?.routeKind ?? 'not-run'}</span>
          </div>
          <textarea value={prompt} onChange={event => setPrompt(event.target.value)} />
          <div className="buttonRow runtimeControls">
            <button type="button" onClick={runPrompt} disabled={status !== 'connected' || busy === 'prompt'}>
              {busy === 'prompt' ? 'Running...' : 'Run Prompt'}
            </button>
            <button type="button" onClick={inspectRuntime} disabled={status !== 'connected' || busy === 'inspect'}>
              {busy === 'inspect' ? 'Inspecting...' : 'Inspect Runtime'}
            </button>
            <span className="routeBadge">{manualContextRefs.length} evidence refs attached</span>
          </div>
          <div className="decisionGrid">
            <StatCard label="Runtime Manifest" value={eventSummary.runtime_manifest_snapshot ?? liveContextReport?.summary.manifestSnapshotCount ?? 0} tone={(eventSummary.runtime_manifest_snapshot ?? liveContextReport?.summary.manifestSnapshotCount) ? 'good' : 'warn'} />
            <StatCard label="Trace Events" value={eventSummary.run_trace_event ?? liveContextReport?.summary.runTraceEventCount ?? 0} />
            <StatCard label="Route" value={liveContextReport?.routeContract?.routeKind ?? '-'} />
            <StatCard label="Agents" value={liveContextReport?.routeContract?.selectedAgents?.length ?? 0} />
          </div>
          <ul className="eventList timelineList">
            {promptEvents.slice(-10).map((event, index) => (
              <li key={`${event.kind}-${index}`}>
                <strong><a href={eventAnchor(event)}>{timelineLabel(event)}</a></strong>
                <small>{event.kind}</small>
              </li>
            ))}
            {promptEvents.length === 0 ? <li>실행 이벤트가 아직 없습니다.</li> : null}
          </ul>
          <p className="reasonText">{promptRun?.finalContent ?? promptRun?.error ?? liveContextReport?.routeContract?.trace?.reasoning ?? 'Prompt를 실행하면 실제 runtime event와 route contract가 표시됩니다.'}</p>
          <JsonBlock value={{
            eventSummary: promptRun?.eventSummary ?? liveContextReport?.eventSummary,
            routeContract: liveContextReport?.routeContract,
            routingContextSummary: liveContextReport?.routingContextSummary,
          }} />
        </section>

        <section id="validation" className="panel observerBand">
          <div className="panelHeader">
            <div>
              <p className="eyebrow">Validation</p>
              <h2>Commands & Fixtures</h2>
            </div>
            <span className="routeBadge">{offlineContextReport?.validation?.length ?? 0} offline checks</span>
          </div>
          <ul className="eventList denseList">
            {(offlineContextReport?.validation ?? []).map(item => (
              <li key={item.id}>
                <strong>{item.id} · {item.status}</strong>
                <span>{item.command}</span>
              </li>
            ))}
            {(offlineContextReport?.validation?.length ?? 0) === 0 ? <li>Offline context evidence validation report가 없습니다.</li> : null}
            {offlineContextReport ? (
              <li>
                <strong>Offline Context Evidence Fixture</strong>
                <span>
                  missing {offlineContextReport.summary.missingRequirementCount} · candidates {offlineContextReport.summary.candidateCount} · loaded {offlineContextReport.summary.loadedCandidateCount}
                </span>
                <small>현재 runtime 상태가 아니라 smoke/fixture 검증 참고값입니다.</small>
              </li>
            ) : null}
          </ul>
          <section className="grid contextStats validationStats">
            <StatCard label="Quality Profiles" value={quality?.profileCount} />
            <StatCard label="Pending Proposals" value={quality?.pendingProposalCount} />
            <StatCard label="Recent Completed" value={counts?.recentCompleted} tone="good" />
            <StatCard label="Recent Failed" value={counts?.recentFailed} tone={counts?.recentFailed ? 'warn' : 'neutral'} />
          </section>
        </section>
      </section>

      <section className="grid twoColumns">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <p className="eyebrow">Runtime Inspection</p>
              <h2>Public Projection</h2>
            </div>
            <span>{inspection?.inspectedAt ? new Date(inspection.inspectedAt).toLocaleTimeString('ko-KR') : '-'}</span>
          </div>
          <JsonBlock value={inspection?.status} />
        </section>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <p className="eyebrow">Prompt Events</p>
              <h2>Observed Contract</h2>
            </div>
            <span>{promptRun?.approvals?.length ? 'approval required' : 'no approval'}</span>
          </div>
          <ul className="eventList">
            {Object.entries(eventSummary).map(([event, count]) => <li key={event}>{event}: {count}</li>)}
          </ul>
        </section>
      </section>

      <SourcePreviewPanel preview={sourcePreview} onClose={closeSourcePreview} onOpen={openSourcePreview} />
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
