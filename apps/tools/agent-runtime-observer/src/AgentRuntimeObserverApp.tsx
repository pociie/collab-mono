import { useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import {
  OptionEBoard,
  type ConnectionStatus,
  type HarnessRunEventView,
  type HarnessRunState,
  type MonitoringMode,
} from './components/OptionEBoard';
import {
  buildObserverViewModel,
  emptyObserverData,
  importObserverJson,
  mergeSocketEvent,
  type ModuleRiskFilter,
  type ModuleSortKey,
  type ObserverData,
  type SortDirection,
  type WorkspaceId,
} from './observerModel';
import { loadWorkspaceObserverData } from './data/workspaceReportLoader';
import { resolveDesignPreviewHostConfig } from './design-preview-host/designPreviewConfig';
import { RuntimeDesignBridge } from './design-preview-host/RuntimeDesignBridge';
import { createRuntimeCorrelationReadModel } from './components/analysis/runtime-correlation/runtimeCorrelationReadModel';
import { createRuntimeCorrelationRecipePreviewStore } from './components/analysis/runtime-correlation/runtimeCorrelationRecipePreviewStore';

const SOCKET_EVENTS = [
  'orchestrator_run_started',
  'orchestrator_run_updated',
  'sub_agent_run_started',
  'sub_agent_run_updated',
  'run_trace_event',
  'run_status_snapshot',
  'chat_component_ready',
  'chat_component_updated',
  'chat_component_removed',
  'runtime_manifest_snapshot',
  'coordination_requested',
  'coordination_updated',
  'coordination_resolved',
  'approval_requested',
  'approval_updated',
  'chat_reply_started',
  'chat_reply_delta',
  'chat_reasoning_delta',
  'chat_trace_event',
  'chat_reply',
  'chat_reply_error',
  'negotiation_session_started',
] as const;

const DEFAULT_WORKSPACE_PATH = '/Users/judangs/project/personal/front/collab-mono';

export function AgentRuntimeObserverApp() {
  const [data, setData] = useState<ObserverData>(() => emptyObserverData());
  const [, setActiveWorkspace] = useState<WorkspaceId>('refactor');
  const [activeNavKey, setActiveNavKey] = useState('overview');
  const [selectedModuleId, setSelectedModuleId] = useState<string | undefined>();
  const [jsonInput, setJsonInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [moduleRiskFilter, setModuleRiskFilter] = useState<ModuleRiskFilter>('all');
  const [moduleSortKey, setModuleSortKey] = useState<ModuleSortKey>('priority');
  const [moduleSortDirection, setModuleSortDirection] = useState<SortDirection>('desc');
  const [socketUrl, setSocketUrl] = useState('');
  const initialQueryConfig = useMemo(readInitialQueryConfig, []);
  const [workspacePath, setWorkspacePath] = useState(initialQueryConfig.workspacePath);
  const [monitoringMode, setMonitoringMode] = useState<MonitoringMode>(
    initialQueryConfig.monitoringMode,
  );
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('idle');
  const [connectionMessage, setConnectionMessage] = useState('Live gateway is not connected.');
  const [harnessPrompt, setHarnessPrompt] = useState('');
  const [harnessRun, setHarnessRun] = useState<HarnessRunState>(() => emptyHarnessRunState());
  const socketRef = useRef<Socket | null>(null);
  const autoAnalyzeStartedRef = useRef(false);

  const designPreviewHostConfig = useMemo(resolveDesignPreviewHostConfig, []);
  const runtimeCorrelationRecipePreviewStore = useMemo(
    createRuntimeCorrelationRecipePreviewStore,
    [],
  );
  const viewModel = useMemo(() => buildObserverViewModel(data), [data]);
  const alertCount = useMemo(
    () =>
      viewModel.risks.length +
      data.importErrors.length +
      data.coordinations.filter(item => item.status === 'open').length +
      data.approvals.filter(item => item.status === 'pending' || item.status === 'open').length,
    [data.approvals, data.coordinations, data.importErrors.length, viewModel.risks.length],
  );
  const searchMatchedModules = useMemo(
    () => filterModules(viewModel.refactor.modules, searchQuery),
    [searchQuery, viewModel.refactor.modules],
  );
  const filteredModules = useMemo(
    () =>
      sortModules(
        filterModulesByRisk(searchMatchedModules, moduleRiskFilter),
        moduleSortKey,
        moduleSortDirection,
      ),
    [moduleRiskFilter, moduleSortDirection, moduleSortKey, searchMatchedModules],
  );
  const selectedModule = useMemo(
    () =>
      filteredModules.find(module => module.id === selectedModuleId) ??
      filteredModules[0] ??
      viewModel.refactor.modules.find(module => module.id === selectedModuleId) ??
      viewModel.refactor.modules[0],
    [filteredModules, selectedModuleId, viewModel.refactor.modules],
  );
  const runtimeCorrelationReadModel = useMemo(
    () =>
      createRuntimeCorrelationReadModel({
        modules: filteredModules,
        viewModel,
        sourceMode: data.sourceMode,
        sourceLabel: data.sourceLabel,
        selectedModuleId: selectedModule?.id,
      }),
    [data.sourceLabel, data.sourceMode, filteredModules, selectedModule?.id, viewModel],
  );

  useEffect(
    () => () => {
      socketRef.current?.disconnect();
    },
    [],
  );

  useEffect(() => {
    const handleImportJson = (event: Event) => {
      const raw = (event as CustomEvent<unknown>).detail;
      if (typeof raw !== 'string') return;
      setData(importObserverJson(raw));
      setSelectedModuleId(undefined);
    };
    window.addEventListener('agent-runtime-observer:import-json', handleImportJson);
    return () => window.removeEventListener('agent-runtime-observer:import-json', handleImportJson);
  }, []);

  useEffect(() => {
    if (!initialQueryConfig.autoAnalyze || autoAnalyzeStartedRef.current) {
      return;
    }
    autoAnalyzeStartedRef.current = true;
    void analyzeWorkspace();
  }, [initialQueryConfig.autoAnalyze]);

  useEffect(() => {
    if (!selectedModuleId && viewModel.refactor.modules[0]) {
      setSelectedModuleId(viewModel.refactor.modules[0].id);
    }
    if (
      selectedModuleId &&
      viewModel.refactor.modules.length > 0 &&
      !viewModel.refactor.modules.some(module => module.id === selectedModuleId)
    ) {
      setSelectedModuleId(viewModel.refactor.modules[0]?.id);
    }
  }, [selectedModuleId, viewModel.refactor.modules]);

  const connectLiveGateway = (nextSocketUrl?: string) => {
    socketRef.current?.disconnect();
    setConnectionStatus('connecting');
    setConnectionMessage('Connecting to chat gateway...');
    const socket = io(nextSocketUrl?.trim() || socketUrl.trim() || '/chat', {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 3,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnectionStatus('connected');
      setConnectionMessage(`Connected · ${socket.id ?? 'socket'}`);
      socket.emit('request_run_status', workspacePayload(workspacePath));
    });
    socket.on('disconnect', reason => {
      setConnectionStatus('disconnected');
      setConnectionMessage(`Disconnected · ${reason}`);
    });
    socket.on('connect_error', error => {
      setConnectionStatus('error');
      setConnectionMessage(error.message);
    });

    for (const eventName of SOCKET_EVENTS) {
      socket.on(eventName, payload => {
        setData(current => mergeSocketEvent(current, { kind: eventName, ...payload }));
        setHarnessRun(current => recordHarnessSocketEvent(current, eventName, payload));
      });
    }
  };

  useEffect(() => {
    const handleConnectSocket = (event: Event) => {
      const raw = (event as CustomEvent<unknown>).detail;
      connectLiveGateway(typeof raw === 'string' ? raw : undefined);
    };
    window.addEventListener('agent-runtime-observer:connect-socket', handleConnectSocket);
    return () =>
      window.removeEventListener('agent-runtime-observer:connect-socket', handleConnectSocket);
  }, [socketUrl, workspacePath]);

  const disconnectLiveGateway = () => {
    socketRef.current?.disconnect();
    socketRef.current = null;
    setConnectionStatus('idle');
    setConnectionMessage('Live gateway is not connected.');
  };

  const requestSnapshot = () => {
    socketRef.current?.emit('request_run_status', workspacePayload(workspacePath));
  };

  const runHarnessPrompt = () => {
    const content = harnessPrompt.trim();
    const socket = socketRef.current;
    if (!content) {
      setHarnessRun(current => ({
        ...current,
        status: 'unavailable',
        sourceLabel: 'Prompt required',
        error: 'Harness prompt is required before running a live task.',
      }));
      return;
    }
    if (!socket?.connected) {
      setHarnessRun(current => ({
        ...current,
        status: 'unavailable',
        sourceLabel: 'Gateway not connected',
        error: 'Connect the chat gateway before running a harness prompt.',
      }));
      return;
    }
    const requestId = `observer-request-${Date.now()}`;
    const taskId = `observer-task-${Date.now()}`;
    const submittedAt = Date.now();
    setHarnessRun({
      status: 'queued',
      sourceLabel: 'Live chat gateway',
      prompt: content,
      runId: taskId,
      submittedAt,
      eventSummary: { send_chat_prompt: 1 },
      events: [
        {
          id: `send_chat_prompt-${submittedAt}`,
          kind: 'send_chat_prompt',
          summary: 'Prompt submitted to chat gateway.',
          ts: submittedAt,
        },
      ],
    });
    socket.emit('send_chat_prompt', {
      teamId: 'product',
      userId: 'agent-runtime-observer',
      content,
      history: [],
      providerId: 'codex',
      model: 'gpt-5.5',
      reasoningEffort: 'high',
      workspacePath: workspacePath.trim() || undefined,
      contextRefs: [],
      requestRef: {
        id: requestId,
        label: 'Agent Runtime Observer prompt',
        excerpt: content.slice(0, 160),
      },
      taskRef: {
        id: taskId,
        label: 'Harness monitor prompt run',
        status: 'queued',
      },
    });
  };

  const cancelHarnessRun = () => {
    const socket = socketRef.current;
    if (!socket?.connected || !harnessRun.runId) {
      setHarnessRun(current => ({
        ...current,
        status: 'unavailable',
        sourceLabel: socket?.connected ? 'No active run' : 'Gateway not connected',
        error: socket?.connected
          ? 'No active harness run can be cancelled.'
          : 'Connect the chat gateway before cancelling a run.',
      }));
      return;
    }
    socket.emit('cancel_run', { runId: harnessRun.runId });
    setHarnessRun(current =>
      appendHarnessRunEvent(
        current,
        'cancel_run',
        'Cancellation requested for the active harness run.',
      ),
    );
  };

  const analyzeWorkspace = async () => {
    const trimmedWorkspacePath = workspacePath.trim();
    if (!trimmedWorkspacePath) {
      setConnectionMessage('Workspace path is required before local analysis.');
      return;
    }
    setConnectionMessage(
      `Loading ${monitoringMode} workspace reports · ${compactPath(trimmedWorkspacePath)}`,
    );
    try {
      const nextData = await loadWorkspaceObserverData(trimmedWorkspacePath, monitoringMode);
      setData(nextData);
      setSelectedModuleId(undefined);
      const reportCount = nextData.sourceReports?.length ?? 0;
      setConnectionMessage(
        reportCount > 0
          ? `Loaded ${reportCount} workspace reports · ${compactPath(trimmedWorkspacePath)}`
          : `No workspace reports found · ${compactPath(trimmedWorkspacePath)}`,
      );
    } catch (error) {
      setData({
        ...emptyObserverData(),
        updatedAt: Date.now(),
        importErrors: [
          error instanceof Error ? error.message : 'Workspace report analysis failed.',
        ],
      });
      setSelectedModuleId(undefined);
      setConnectionMessage(
        error instanceof Error ? error.message : 'Workspace report analysis failed.',
      );
    }
  };

  const importJson = () => {
    setData(importObserverJson(jsonInput));
  };

  const resetData = () => {
    setData(emptyObserverData());
    setJsonInput('');
    setSelectedModuleId(undefined);
  };

  const jumpTo = (workspace: WorkspaceId, target: string, key: string) => {
    setActiveWorkspace(workspace);
    setActiveNavKey(key);
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(target)?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <>
      {designPreviewHostConfig.enabled ? (
        <RuntimeDesignBridge
          allowedOrigins={designPreviewHostConfig.allowedOrigins}
          runtimeCorrelationReadModel={runtimeCorrelationReadModel}
          runtimeCorrelationRecipePreviewStore={runtimeCorrelationRecipePreviewStore}
        />
      ) : null}
      <OptionEBoard
        data={data}
        viewModel={viewModel}
        filteredModules={filteredModules}
        searchMatchedModules={searchMatchedModules}
        moduleRiskFilter={moduleRiskFilter}
        moduleSortKey={moduleSortKey}
        moduleSortDirection={moduleSortDirection}
        searchQuery={searchQuery}
        selectedModule={selectedModule}
        selectedModuleId={selectedModule?.id}
        runtimeCorrelationRecipePreviewStore={runtimeCorrelationRecipePreviewStore}
        activeNavKey={activeNavKey}
        connectionStatus={connectionStatus}
        connectionMessage={connectionMessage}
        harnessPrompt={harnessPrompt}
        harnessRun={harnessRun}
        onSelectModule={setSelectedModuleId}
        onModuleRiskFilterChange={setModuleRiskFilter}
        onModuleSortChange={(key, direction) => {
          setModuleSortKey(key);
          setModuleSortDirection(direction);
        }}
        onResetModuleControls={() => {
          setModuleRiskFilter('all');
          setModuleSortKey('priority');
          setModuleSortDirection('desc');
        }}
        onJumpTo={jumpTo}
        onHarnessPromptChange={setHarnessPrompt}
        onRunHarnessPrompt={runHarnessPrompt}
        onCancelHarnessRun={cancelHarnessRun}
        controls={{
          connectionStatus,
          connectionMessage,
          socketUrl,
          workspacePath,
          monitoringMode,
          sourceLabel: viewModel.sourceLabel,
          updatedAtLabel: viewModel.updatedAtLabel,
          alertCount,
          searchValue: searchQuery,
          onSearchValueChange: setSearchQuery,
          onSocketUrlChange: setSocketUrl,
          onWorkspacePathChange: setWorkspacePath,
          onMonitoringModeChange: setMonitoringMode,
          onConnect: connectLiveGateway,
          onRequestSnapshot: requestSnapshot,
          onAnalyzeWorkspace: analyzeWorkspace,
          onDisconnect: disconnectLiveGateway,
          importValue: jsonInput,
          importErrors: data.importErrors,
          onImportValueChange: setJsonInput,
          onImport: importJson,
          onReset: resetData,
        }}
      />
    </>
  );
}

function workspacePayload(workspacePath: string) {
  const trimmed = workspacePath.trim();
  return trimmed ? { workspacePath: trimmed } : undefined;
}

function readInitialQueryConfig() {
  if (typeof window === 'undefined') {
    return {
      workspacePath: DEFAULT_WORKSPACE_PATH,
      monitoringMode: 'combined' as MonitoringMode,
      autoAnalyze: false,
    };
  }

  const query = new URLSearchParams(window.location.search);
  const queryMode = query.get('monitoringMode');
  return {
    workspacePath: query.get('workspacePath') || DEFAULT_WORKSPACE_PATH,
    monitoringMode: isMonitoringMode(queryMode) ? queryMode : 'combined',
    autoAnalyze: query.get('observerAutoAnalyze') === '1',
  };
}

function isMonitoringMode(value: string | null): value is MonitoringMode {
  return value === 'combined' || value === 'harness' || value === 'refactor';
}

function emptyHarnessRunState(): HarnessRunState {
  return {
    status: 'idle',
    sourceLabel: 'No live prompt run',
    eventSummary: {},
    events: [],
  };
}

function recordHarnessSocketEvent(
  current: HarnessRunState,
  kind: (typeof SOCKET_EVENTS)[number],
  payload: unknown,
): HarnessRunState {
  const summary = summarizeHarnessSocketEvent(kind, payload);
  const next = appendHarnessRunEvent(current, kind, summary, payload);
  const runId = current.runId ?? runIdFromPayload(payload);
  if (kind === 'chat_reply') {
    return {
      ...next,
      status: 'completed',
      runId,
      sourceLabel: 'Live chat gateway',
      completedAt: Date.now(),
      finalContent: stringFromPayload(payload, 'content') ?? current.finalContent,
    };
  }
  if (kind === 'chat_reply_error') {
    return {
      ...next,
      status: 'failed',
      runId,
      sourceLabel: 'Live chat gateway',
      completedAt: Date.now(),
      error: stringFromPayload(payload, 'message') ?? 'Chat prompt failed.',
    };
  }
  if (kind === 'approval_requested') {
    return {
      ...next,
      status: 'waiting_approval',
      runId,
      sourceLabel: 'Live chat gateway',
    };
  }
  if (
    kind === 'chat_reply_started' ||
    kind === 'chat_reply_delta' ||
    kind === 'chat_reasoning_delta' ||
    kind === 'chat_trace_event' ||
    kind === 'run_trace_event' ||
    kind === 'orchestrator_run_started' ||
    kind === 'sub_agent_run_started'
  ) {
    return {
      ...next,
      status:
        current.status === 'idle' || current.status === 'unavailable' || current.status === 'queued'
          ? 'running'
          : current.status,
      runId,
      sourceLabel: 'Live chat gateway',
    };
  }
  return runId ? { ...next, runId, sourceLabel: 'Live chat gateway' } : next;
}

function appendHarnessRunEvent(
  current: HarnessRunState,
  kind: string,
  summary: string,
  payload?: unknown,
): HarnessRunState {
  const ts = Date.now();
  const event: HarnessRunEventView = {
    id: `${kind}-${ts}-${current.events.length}`,
    kind,
    summary,
    ts,
  };
  return {
    ...current,
    sourceLabel: payload ? 'Live chat gateway' : current.sourceLabel,
    eventSummary: {
      ...current.eventSummary,
      [kind]: (current.eventSummary[kind] ?? 0) + 1,
    },
    events: [...current.events, event],
  };
}

function summarizeHarnessSocketEvent(kind: string, payload: unknown) {
  const record = isRecord(payload) ? payload : {};
  if (kind === 'chat_reply_started') return 'Chat prompt accepted by gateway.';
  if (kind === 'chat_reply_delta')
    return stringFromRecord(record, 'delta') ?? 'Assistant response streamed.';
  if (kind === 'chat_reasoning_delta') return 'Reasoning summary streamed.';
  if (kind === 'chat_reply') return 'Chat prompt completed.';
  if (kind === 'chat_reply_error')
    return stringFromRecord(record, 'message') ?? 'Chat prompt failed.';
  if (kind === 'chat_trace_event') {
    const trace = isRecord(record.event) ? record.event : {};
    return (
      stringFromRecord(trace, 'content') ??
      stringFromRecord(trace, 'summary') ??
      stringFromRecord(trace, 'type') ??
      'Chat trace event captured.'
    );
  }
  if (kind === 'run_trace_event') {
    const trace = isRecord(record.event) ? record.event : {};
    return (
      stringFromRecord(trace, 'summary') ??
      stringFromRecord(trace, 'type') ??
      'Runtime trace event captured.'
    );
  }
  if (kind === 'approval_requested') return 'Approval requested during prompt run.';
  if (kind === 'coordination_requested') return 'Coordination requested during prompt run.';
  if (kind === 'runtime_manifest_snapshot') return 'Runtime manifest snapshot received.';
  if (kind === 'run_status_snapshot') return 'Run status snapshot received.';
  if (kind === 'chat_component_ready') return 'RSC component became available.';
  if (kind === 'chat_component_updated') return 'RSC component updated.';
  if (kind === 'chat_component_removed') return 'RSC component removed.';
  return kind.replace(/_/g, ' ');
}

function runIdFromPayload(payload: unknown): string | undefined {
  if (!isRecord(payload)) return undefined;
  const taskRef = isRecord(payload.taskRef) ? payload.taskRef : undefined;
  const requestRef = isRecord(payload.requestRef) ? payload.requestRef : undefined;
  return (
    stringFromRecord(taskRef, 'id') ??
    stringFromRecord(requestRef, 'id') ??
    stringFromRecord(payload, 'runId') ??
    stringFromRecord(payload, 'id')
  );
}

function stringFromPayload(payload: unknown, key: string): string | undefined {
  return isRecord(payload) ? stringFromRecord(payload, key) : undefined;
}

function stringFromRecord(
  record: Record<string, unknown> | undefined,
  key: string,
): string | undefined {
  const value = record?.[key];
  return typeof value === 'string' ? value : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function compactPath(path: string) {
  const trimmed = path.trim();
  if (!trimmed) return 'No workspace selected';
  const parts = trimmed.split('/').filter(Boolean);
  if (parts.length <= 2) return trimmed;
  return `${parts[parts.length - 2]}/${parts[parts.length - 1]}`;
}

function filterModules(
  modules: ReturnType<typeof buildObserverViewModel>['refactor']['modules'],
  query: string,
) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return modules;
  return modules.filter(module =>
    [module.id, module.name, module.path, module.fitnessStatus, module.recommendedAction].some(
      value => value?.toLowerCase().includes(normalized),
    ),
  );
}

function filterModulesByRisk(
  modules: ReturnType<typeof buildObserverViewModel>['refactor']['modules'],
  filter: ModuleRiskFilter,
) {
  if (filter === 'all') return modules;
  const toneByFilter = {
    high: 'danger',
    medium: 'warn',
    low: 'good',
  } satisfies Record<Exclude<ModuleRiskFilter, 'all'>, string>;
  return modules.filter(module => module.tone === toneByFilter[filter]);
}

function sortModules(
  modules: ReturnType<typeof buildObserverViewModel>['refactor']['modules'],
  sortKey: ModuleSortKey,
  direction: SortDirection,
) {
  const multiplier = direction === 'asc' ? 1 : -1;
  return [...modules].sort((left, right) => {
    const result = compareModuleSortValue(
      moduleSortValue(left, sortKey),
      moduleSortValue(right, sortKey),
    );
    if (result !== 0) return result * multiplier;
    return left.name.localeCompare(right.name);
  });
}

function moduleSortValue(
  module: ReturnType<typeof buildObserverViewModel>['refactor']['modules'][number],
  sortKey: ModuleSortKey,
) {
  if (sortKey === 'priority') return module.priorityScore;
  if (sortKey === 'module') return module.name;
  if (sortKey === 'fanIn') return module.fanIn ?? 0;
  if (sortKey === 'fanOut') return module.fanOut ?? 0;
  if (sortKey === 'cycles') return module.hasCycle ? 1 : 0;
  if (sortKey === 'hotspot') return module.hotspot ?? 0;
  if (sortKey === 'testRatio') return module.testRatio ?? 0;
  return module.architectureDebtSignal;
}

function compareModuleSortValue(left: string | number, right: string | number) {
  if (typeof left === 'string' || typeof right === 'string')
    return String(left).localeCompare(String(right));
  return left - right;
}
