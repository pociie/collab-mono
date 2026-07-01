import { useCallback, useMemo, useState } from 'react';
import {
  actionAnchorFor,
  actionTone,
  buildGlobalActions,
  buildRefactorGuidance,
  coordinationIdOf,
  getFitnessCoverage,
  getLayerOptions,
  getSortedModules,
  getVisibleFitness,
  getVisibleHotspots,
  liveCoordinations,
  scoreTone,
  selectLiveContextReport,
  shouldRefreshInspectionForEvent,
  type FitnessFilter,
  type PromptRunResult,
  type RuntimeInspection,
} from './observer-view-model';
import { useObserverReports } from './useObserverReports';
import { useRuntimeSocket } from './useRuntimeSocket';
import { ContextEvidenceWorkspace, type EvidenceDraft, type ManualContextRef } from '../components/context-evidence/ContextEvidenceWorkspace';
import { SourcePreviewPanel, type SourcePreviewState } from '../components/detail/SourcePreview';
import { AppFrame, CommandBar, RiskOverviewNav, WorkspaceSwitcher } from '../components/layout/AppShell';
import { Badge } from '../components/primitives/Badge';
import { MetricTile } from '../components/primitives/MetricTile';
import { RefactorQualityWorkspace } from '../components/refactor-quality/RefactorQualityWorkspace';
import { RuntimeTraceWorkspace } from '../components/runtime-trace/RuntimeTraceWorkspace';
import { ValidationWorkspace } from '../components/validation/ValidationWorkspace';

type SourcePreview = SourcePreviewState;

const defaultPrompt = [
  '현재 harness와 observer metric을 보여주는 운영용 React 화면을 만들어줘.',
  '기존 workspace/dashboard 패턴을 따르고 chat runtime의 public inspection projection을 사용해줘.',
].join(' ');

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

export function MetrixObserverApp() {
  const { socket, status, error } = useRuntimeSocket();
  const { refactorReport, contextReport, refactorError, contextError } = useObserverReports();
  const [inspection, setInspection] = useState<RuntimeInspection | null>(null);
  const [promptRun, setPromptRun] = useState<PromptRunResult | null>(null);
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
  const layerOptions = useMemo(() => getLayerOptions(refactorReport), [refactorReport]);
  const sortedModules = useMemo(() => getSortedModules(refactorReport, { layerFilter, fitnessFilter }), [fitnessFilter, layerFilter, refactorReport]);
  const visibleHotspots = useMemo(() => getVisibleHotspots(refactorReport), [refactorReport]);
  const visibleFitness = useMemo(() => getVisibleFitness(refactorReport), [refactorReport]);
  const refactorGuidance = useMemo(() => buildRefactorGuidance(refactorReport), [refactorReport]);
  const globalActions = useMemo(() => buildGlobalActions({
    contextReport: liveContextReport,
    refactorGuidance,
    counts,
  }), [counts, refactorGuidance, liveContextReport]);
  const fitnessCoverage = getFitnessCoverage(refactorReport);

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

  const riskOverviewItems = [
    { href: '#global-status', label: 'Health', value: status },
    {
      href: '#context-evidence',
      label: 'Missing Context',
      value: liveContextReport ? liveContextReport.summary.missingRequirementCount : '-',
    },
    {
      href: '#coordination-approval',
      label: 'Coordination',
      value: liveContextReport ? liveContextReport.summary.activeContextRequestCount : counts?.activeNegotiations ?? '-',
    },
    { href: '#refactor-quality', label: 'Refactor Score', value: refactorSummary?.averageScore ?? '-' },
    {
      href: '#validation',
      label: 'Validation',
      value: (refactorSummary?.fitnessFailureCount ?? 0) + (refactorSummary?.modulesMissingFitnessCount ?? 0),
    },
  ];

  const workspaceItems = [
    {
      href: '#context-engineering',
      title: 'Context Engineering',
      detail: 'prompt, evidence, coordination, runtime trace',
    },
    {
      href: '#refactor-metrics',
      title: 'Refactor Metrics',
      detail: 'coupling, fitness, hotspots, module health',
    },
    {
      href: '#runtime-trace',
      title: 'Runtime & Validation',
      detail: 'route contract, trace events, verification gaps',
    },
  ];

  return (
    <AppFrame status={status} workspacePath={workspacePath}>
      <CommandBar
        status={status}
        busy={busy}
        onInspect={inspectRuntime}
        inspectDisabled={status !== 'connected' || busy === 'inspect'}
      />

      {error ? <p className="errorBanner">{error}</p> : null}

      <RiskOverviewNav items={riskOverviewItems} />

      <WorkspaceSwitcher items={workspaceItems} />

      <section id="global-status" className="panel overviewBand observerBand">
        <div className="panelHeader">
          <div>
            <p className="eyebrow">Global Status</p>
            <h2>Risk Overview</h2>
          </div>
          <Badge variant="route">{globalActions.length} signals</Badge>
        </div>
        <section className="grid statsGrid">
          <MetricTile label="Active Orchestrator" value={counts?.activeOrchestratorRuns} />
          <MetricTile label="Active Subagents" value={counts?.activeSubAgentRuns} />
          <MetricTile label="Active Negotiations" value={counts?.activeNegotiations ?? liveContextReport?.summary.activeContextRequestCount} tone={(counts?.activeNegotiations ?? liveContextReport?.summary.activeContextRequestCount) ? 'warn' : 'good'} />
          <MetricTile label="Pending Approvals" value={counts?.pendingApprovals} tone={counts?.pendingApprovals ? 'warn' : 'good'} />
          <MetricTile label="Missing Context" value={liveContextReport ? liveContextReport.summary.missingRequirementCount : '-'} tone={liveContextReport?.summary.missingRequirementCount ? 'warn' : 'neutral'} />
          <MetricTile label="Manifest Snapshots" value={liveContextReport ? liveContextReport.summary.manifestSnapshotCount : eventSummary.runtime_manifest_snapshot ?? '-'} tone={(liveContextReport?.summary.manifestSnapshotCount ?? eventSummary.runtime_manifest_snapshot) ? 'good' : 'neutral'} />
          <MetricTile label="Refactor Score" value={refactorSummary?.averageScore} tone={scoreTone(refactorSummary?.averageScore ?? 0)} />
          <MetricTile label="Fitness Coverage" value={fitnessCoverage} tone={(refactorSummary?.modulesMissingFitnessCount ?? 0) ? 'warn' : 'good'} />
        </section>
        <ul className="guidanceList actionQueue">
          {globalActions.map(item => (
            <li key={item.id}>
              <Badge tone={actionTone(item.priority)}>{item.priority}</Badge>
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

      <ContextEvidenceWorkspace
        liveContextReport={liveContextReport}
        contextError={contextError}
        manualContextRefs={manualContextRefs}
        evidenceDraft={evidenceDraft}
        currentLiveCoordinations={currentLiveCoordinations}
        coordinationResponses={coordinationResponses}
        activeNegotiationCount={counts?.activeNegotiations}
        pendingApprovalCount={promptRun?.approvals?.length ?? counts?.pendingApprovals ?? 0}
        onEvidenceKindChange={sourceKind => setEvidenceDraft(previous => ({ ...previous, sourceKind }))}
        onEvidencePathChange={path => setEvidenceDraft(previous => ({ ...previous, path }))}
        onAddManualEvidence={addManualEvidence}
        onRemoveManualEvidence={removeManualEvidence}
        onOpenSourcePreview={openSourcePreview}
        onCoordinationResponseChange={(id, value) => setCoordinationResponses(previous => ({ ...previous, [id]: value }))}
        onSubmitCoordinationResponse={submitCoordinationResponse}
      />

      <section id="refactor-metrics" className="purposeBand observerBand">
        <div className="purposeHeader">
          <div>
            <p className="eyebrow">Refactor Metrics</p>
            <h2>Module Coupling, Fitness, Structural Risk</h2>
          </div>
          <span>module health and actionable refactor evidence</span>
        </div>
      </section>

      <RefactorQualityWorkspace
        refactorReport={refactorReport}
        refactorError={refactorError}
        refactorGuidance={refactorGuidance}
        sortedModules={sortedModules}
        visibleFitness={visibleFitness}
        visibleHotspots={visibleHotspots}
        layerOptions={layerOptions}
        layerFilter={layerFilter}
        fitnessFilter={fitnessFilter}
        fitnessCoverage={fitnessCoverage}
        onLayerFilterChange={setLayerFilter}
        onFitnessFilterChange={setFitnessFilter}
        onOpenSourcePreview={openSourcePreview}
      />

      <section className="grid twoColumns investigationWorkspace runtimeWorkspace">
        <RuntimeTraceWorkspace
          status={status}
          busy={busy}
          prompt={prompt}
          promptRun={promptRun}
          liveContextReport={liveContextReport}
          eventSummary={eventSummary}
          promptEvents={promptEvents}
          manualEvidenceCount={manualContextRefs.length}
          inspection={inspection}
          onPromptChange={setPrompt}
          onRunPrompt={runPrompt}
          onInspectRuntime={inspectRuntime}
        />
        <ValidationWorkspace
          offlineContextReport={offlineContextReport}
          validationActions={globalActions.filter(item => item.source === 'Validation')}
          quality={quality}
          counts={counts}
        />
      </section>

      <SourcePreviewPanel preview={sourcePreview} onClose={closeSourcePreview} onOpen={openSourcePreview} />
    </AppFrame>
  );
}
