import { useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import {
  buildObserverViewModel,
  emptyObserverData,
  importObserverJson,
  mergeSocketEvent,
  type ModulePriorityView,
  type ObserverData,
  type ObserverViewModel,
  type RunTraceEvent,
  type Tone,
  type WorkspaceId,
} from './observerModel';

const WORKSPACES: Array<{ id: WorkspaceId; label: string; target: string }> = [
  { id: 'context', label: 'Context', target: 'runtime-risk' },
  { id: 'confidence', label: 'Confidence', target: 'runtime-risk' },
  { id: 'routing', label: 'Coordination', target: 'architecture-signals' },
  { id: 'workflow', label: 'Workflow', target: 'refactor-recommendations' },
  { id: 'refactor', label: 'Refactor', target: 'module-priority' },
  { id: 'trace', label: 'Evidence', target: 'evidence-timeline' },
];

const SOCKET_EVENTS = [
  'orchestrator_run_started',
  'orchestrator_run_updated',
  'sub_agent_run_started',
  'sub_agent_run_updated',
  'run_trace_event',
  'run_status_snapshot',
  'runtime_manifest_snapshot',
  'coordination_requested',
  'coordination_updated',
  'coordination_resolved',
  'approval_requested',
  'approval_updated',
] as const;

const DEFAULT_WORKSPACE_PATH = '/Users/judangs/project/personal/Collab';

type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';

type RuntimeCard = {
  id: string;
  label: string;
  value: string;
  helper: string;
  detail: string;
  tone: Tone;
  sparkline?: number[];
};

type StatusItem = {
  label: string;
  value: string;
  helper: string;
  tone: Tone;
};

export function AgentRuntimeObserverApp() {
  const [data, setData] = useState<ObserverData>(() => emptyObserverData());
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceId>('refactor');
  const [selectedModuleId, setSelectedModuleId] = useState<string | undefined>();
  const [jsonInput, setJsonInput] = useState('');
  const [socketUrl, setSocketUrl] = useState('');
  const [workspacePath, setWorkspacePath] = useState(DEFAULT_WORKSPACE_PATH);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('idle');
  const [connectionMessage, setConnectionMessage] = useState('Live gateway is not connected.');
  const socketRef = useRef<Socket | null>(null);
  const viewModel = useMemo(() => buildObserverViewModel(data), [data]);
  const selectedModule = useMemo(
    () => viewModel.refactor.modules.find(module => module.id === selectedModuleId) ?? viewModel.refactor.modules[0],
    [selectedModuleId, viewModel.refactor.modules],
  );

  useEffect(() => () => {
    socketRef.current?.disconnect();
  }, []);

  useEffect(() => {
    if (!selectedModuleId && viewModel.refactor.modules[0]) {
      setSelectedModuleId(viewModel.refactor.modules[0].id);
    }
    if (selectedModuleId && viewModel.refactor.modules.length > 0 && !viewModel.refactor.modules.some(module => module.id === selectedModuleId)) {
      setSelectedModuleId(viewModel.refactor.modules[0]?.id);
    }
  }, [selectedModuleId, viewModel.refactor.modules]);

  const connectLiveGateway = () => {
    socketRef.current?.disconnect();
    setConnectionStatus('connecting');
    setConnectionMessage('Connecting to chat gateway...');
    const socket = io(socketUrl.trim() || '/chat', {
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
      });
    }
  };

  const disconnectLiveGateway = () => {
    socketRef.current?.disconnect();
    socketRef.current = null;
    setConnectionStatus('idle');
    setConnectionMessage('Live gateway is not connected.');
  };

  const requestSnapshot = () => {
    socketRef.current?.emit('request_run_status', workspacePayload(workspacePath));
  };

  const analyzeWorkspace = () => {
    socketRef.current?.emit('send_chat_prompt', {
      teamId: 'observer-workspace-analysis',
      userId: 'observer-user',
      content: `워크스페이스 ${workspacePath.trim()} 프로젝트의 runtime trace, context readiness, static structure, refactor priority를 분석해줘.`,
      providerId: 'codex',
      model: 'gpt-5-codex',
      history: [],
      workspacePath: workspacePath.trim(),
      contextRefs: [
        {
          kind: 'workspace_directory',
          role: 'target',
          path: workspacePath.trim(),
          title: 'Target workspace root',
        },
      ],
    });
  };

  const importJson = () => {
    setData(importObserverJson(jsonInput));
  };

  const resetData = () => {
    setData(emptyObserverData());
    setJsonInput('');
    setSelectedModuleId(undefined);
  };

  const jumpTo = (workspace: WorkspaceId, target: string) => {
    setActiveWorkspace(workspace);
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(target)?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="observer-shell">
      <WorkspaceSidebar active={activeWorkspace} onSelect={jumpTo} />
      <div className="observer-main">
        <TopControlBar
          status={viewModel.status}
          connectionStatus={connectionStatus}
          connectionMessage={connectionMessage}
          socketUrl={socketUrl}
          workspacePath={workspacePath}
          sourceLabel={viewModel.sourceLabel}
          updatedAtLabel={viewModel.updatedAtLabel}
          onSocketUrlChange={setSocketUrl}
          onWorkspacePathChange={setWorkspacePath}
          onConnect={connectLiveGateway}
          onRefresh={requestSnapshot}
          onAnalyzeWorkspace={analyzeWorkspace}
          onDisconnect={disconnectLiveGateway}
          importValue={jsonInput}
          importErrors={data.importErrors}
          onImportValueChange={setJsonInput}
          onImport={importJson}
          onReset={resetData}
        />
        <main className="dashboard-canvas" aria-label="Agent runtime observer dashboard">
          <PageHeader viewModel={viewModel} connectionStatus={connectionStatus} />
          <RuntimeRiskOverview viewModel={viewModel} />
          <section className="intelligence-grid" aria-label="Runtime and static intelligence">
            <ModulePriorityPanel
              modules={viewModel.refactor.modules}
              selectedModuleId={selectedModule?.id}
              onSelectModule={setSelectedModuleId}
            />
            <div className="analysis-column">
              <RuntimeStaticCorrelationPanel
                modules={viewModel.refactor.modules}
                selectedModuleId={selectedModule?.id}
                onSelectModule={setSelectedModuleId}
              />
              <ArchitectureSignalsPanel viewModel={viewModel} selectedModule={selectedModule} />
            </div>
          </section>
          <section className="investigation-grid" aria-label="Selected module investigation">
            <SelectedModuleDetailPanel module={selectedModule} viewModel={viewModel} />
            <EvidenceTimelinePanel events={viewModel.trace.timeline} selectedModule={selectedModule} />
            <RefactorRecommendationsPanel viewModel={viewModel} selectedModule={selectedModule} />
          </section>
          <SystemStatusStrip
            viewModel={viewModel}
            data={data}
            connectionStatus={connectionStatus}
            connectionMessage={connectionMessage}
          />
        </main>
      </div>
    </div>
  );
}

function workspacePayload(workspacePath: string) {
  const trimmed = workspacePath.trim();
  return trimmed ? { workspacePath: trimmed } : undefined;
}

function WorkspaceSidebar(props: {
  active: WorkspaceId;
  onSelect(workspace: WorkspaceId, target: string): void;
}) {
  return (
    <aside className="workspace-sidebar" aria-label="Observer workspaces">
      <div className="brand-lockup">
        <span className="brand-mark" aria-hidden="true">A</span>
        <div>
          <strong>Agent Runtime</strong>
          <span>Observer</span>
        </div>
      </div>
      <nav className="workspace-nav" aria-label="Dashboard sections">
        {WORKSPACES.map(workspace => (
          <button
            key={workspace.id}
            type="button"
            className={workspace.id === props.active ? 'nav-link active' : 'nav-link'}
            aria-current={workspace.id === props.active ? 'page' : undefined}
            onClick={() => props.onSelect(workspace.id, workspace.target)}
          >
            {workspace.label}
          </button>
        ))}
      </nav>
      <div className="sidebar-note">
        <strong>Option E</strong>
        <span>runtime-led refactor intelligence</span>
      </div>
    </aside>
  );
}

function TopControlBar(props: {
  status: ObserverViewModel['status'];
  connectionStatus: ConnectionStatus;
  connectionMessage: string;
  socketUrl: string;
  workspacePath: string;
  sourceLabel: string;
  updatedAtLabel: string;
  onSocketUrlChange(value: string): void;
  onWorkspacePathChange(value: string): void;
  onConnect(): void;
  onRefresh(): void;
  onAnalyzeWorkspace(): void;
  onDisconnect(): void;
  importValue: string;
  importErrors: string[];
  onImportValueChange(value: string): void;
  onImport(): void;
  onReset(): void;
}) {
  return (
    <header className="top-control-bar">
      <div className={`live-state tone-${toneFromConnection(props.connectionStatus)}`} role="status">
        <span>{props.connectionStatus}</span>
        <strong>{props.status}</strong>
        <em>{props.connectionMessage}</em>
      </div>
      <label className="socket-field">
        <span>Socket URL</span>
        <input
          value={props.socketUrl}
          onChange={event => props.onSocketUrlChange(event.target.value)}
          placeholder="비워두면 /chat namespace"
        />
      </label>
      <label className="socket-field workspace-path-field">
        <span>Workspace Path</span>
        <input
          value={props.workspacePath}
          onChange={event => props.onWorkspacePathChange(event.target.value)}
          placeholder="/Users/judangs/project/personal/Collab"
        />
      </label>
      <div className="top-actions" aria-label="Live gateway controls">
        <button type="button" className="control-button primary" onClick={props.onConnect}>Connect</button>
        <button
          type="button"
          className="control-button"
          onClick={props.onRefresh}
          disabled={props.connectionStatus !== 'connected'}
          title={props.connectionStatus !== 'connected' ? 'Connect live gateway before requesting a snapshot.' : undefined}
        >
          Refresh
        </button>
        <button
          type="button"
          className="control-button"
          onClick={props.onAnalyzeWorkspace}
          disabled={props.connectionStatus !== 'connected' || !props.workspacePath.trim()}
          title={props.connectionStatus !== 'connected'
            ? 'Connect live gateway before analyzing a workspace.'
            : !props.workspacePath.trim()
              ? 'Enter a workspace path before analysis.'
              : undefined}
        >
          Analyze Workspace
        </button>
        <button type="button" className="control-button" onClick={props.onDisconnect}>Disconnect</button>
      </div>
      <div className="source-summary">
        <span>{props.sourceLabel}</span>
        <strong>{props.updatedAtLabel}</strong>
      </div>
      <ImportDrawer
        value={props.importValue}
        errors={props.importErrors}
        onChange={props.onImportValueChange}
        onImport={props.onImport}
        onReset={props.onReset}
      />
    </header>
  );
}

function PageHeader({ viewModel, connectionStatus }: {
  viewModel: ObserverViewModel;
  connectionStatus: ConnectionStatus;
}) {
  const statusText = viewModel.status === 'empty'
    ? 'No runtime evidence connected'
    : viewModel.status === 'ready'
      ? 'Runtime can continue'
      : viewModel.status === 'warning'
        ? 'Review required before continuing'
        : 'Stop and inspect critical signals';
  return (
    <section className="page-header" aria-labelledby="page-title">
      <div>
        <p className="section-kicker">Runtime-led refactor intelligence</p>
        <h1 id="page-title">Agent Runtime Observer</h1>
        <p>
          AI 실행 판단, context readiness, workflow quality, static structure를 한 화면에서 연결해
          다음 리팩토링 우선순위를 결정합니다.
        </p>
      </div>
      <div className={`header-verdict tone-${statusTone(viewModel.status)}`}>
        <span>Current verdict</span>
        <strong>{statusText}</strong>
        <em>{connectionStatus === 'connected' ? 'live telemetry enabled' : 'import JSON or connect live gateway'}</em>
      </div>
    </section>
  );
}

function RuntimeRiskOverview({ viewModel }: { viewModel: ObserverViewModel }) {
  const cards = runtimeCards(viewModel);
  return (
    <section id="runtime-risk" className="runtime-risk-overview" aria-labelledby="runtime-risk-title">
      <PanelHeader
        kicker="Runtime Risk Overview"
        title="먼저 멈춰야 하는 실행 신호"
        helper={`${viewModel.risks.length} active risks · ${viewModel.trace.runTraceEventCount} trace events`}
      />
      <div className="runtime-card-grid">
        {cards.map(card => (
          <article key={card.id} className={`runtime-card tone-${card.tone}`}>
            <div className="card-copy">
              <span>{card.label}</span>
              <strong>{card.value}</strong>
              <em>{card.helper}</em>
            </div>
            {card.sparkline ? <Sparkline values={card.sparkline} tone={card.tone} /> : <p>{card.detail}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}

function ModulePriorityPanel(props: {
  modules: ModulePriorityView[];
  selectedModuleId?: string;
  onSelectModule(id: string): void;
}) {
  const [filter, setFilter] = useState<'all' | 'critical' | 'cycle' | 'low-test'>('all');
  const filteredModules = props.modules.filter(module => {
    if (filter === 'critical') return module.tone === 'danger';
    if (filter === 'cycle') return Boolean(module.hasCycle);
    if (filter === 'low-test') return (module.testRatio ?? 0) < 0.3;
    return true;
  });
  const filters: Array<{ id: typeof filter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: props.modules.length },
    { id: 'critical', label: 'Critical', count: props.modules.filter(module => module.tone === 'danger').length },
    { id: 'cycle', label: 'Cycle', count: props.modules.filter(module => module.hasCycle).length },
    { id: 'low-test', label: 'Low test', count: props.modules.filter(module => (module.testRatio ?? 0) < 0.3).length },
  ];
  return (
    <section id="module-priority" className="panel module-priority-panel" aria-labelledby="module-priority-title">
      <PanelHeader
        kicker="Module Priority"
        title="리팩토링 우선순위"
        helper={`${props.modules.length} modules · row selection drives detail, chart, evidence`}
      />
      <div className="functional-filter-row" aria-label="Module priority filters">
        {filters.map(item => (
          <button
            key={item.id}
            type="button"
            className={filter === item.id ? 'filter-button active' : 'filter-button'}
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            {item.label} <span>{item.count}</span>
          </button>
        ))}
      </div>
      {props.modules.length === 0 ? (
        <EmptyState
          title="정적 구조 리포트가 없습니다."
          description="module score, fan-in/fan-out, cycle, test ratio가 포함된 JSON을 import하면 우선순위 표가 채워집니다."
        />
      ) : filteredModules.length === 0 ? (
        <EmptyState
          title="현재 필터에 해당하는 모듈이 없습니다."
          description="필터를 바꾸거나 다른 정적 구조 리포트를 import하세요."
          compact
        />
      ) : (
        <>
        <div className="module-table-wrap">
          <table className="module-table" aria-describedby="module-priority-description">
            <caption>
              Module refactor priority table. Select a module to update the detail panel, correlation chart, and evidence timeline.
            </caption>
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Module</th>
                <th scope="col">Priority</th>
                <th scope="col">Fan</th>
                <th scope="col">Instability</th>
                <th scope="col">Cycle</th>
                <th scope="col">Test</th>
                <th scope="col">Debt</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredModules.map((module, index) => (
                <tr
                  key={module.id}
                  className={`${module.id === props.selectedModuleId ? 'selected' : ''} tone-${module.tone}`}
                  aria-selected={module.id === props.selectedModuleId}
                  onClick={() => props.onSelectModule(module.id)}
                >
                  <td>{index + 1}</td>
                  <td>
                    <button
                      type="button"
                      className="module-name-button"
                      aria-pressed={module.id === props.selectedModuleId}
                      aria-label={`${module.id === props.selectedModuleId ? 'Selected module' : 'Select module'} ${module.name}. Priority ${Math.round(module.priorityScore)}. Fan in ${module.fanIn ?? 0}, fan out ${module.fanOut ?? 0}. Instability ${formatNumber(module.instability, 2)}. Test ratio ${formatPercent(module.testRatio ?? 0)}.`}
                      onClick={() => props.onSelectModule(module.id)}
                    >
                      <strong>{module.name}</strong>
                      <span>{module.path ?? module.fitnessStatus ?? 'no path captured'}</span>
                      {module.id === props.selectedModuleId && <em className="sr-only">Selected</em>}
                    </button>
                  </td>
                  <td><InlineStatus value={String(Math.round(module.priorityScore))} tone={module.tone} /></td>
                  <td>{module.fanIn ?? 0} / {module.fanOut ?? 0}</td>
                  <td>{formatNumber(module.instability, 2)}</td>
                  <td>{module.hasCycle ? 'yes' : 'no'}</td>
                  <td>{formatPercent(module.testRatio ?? 0)}</td>
                  <td>{Math.round(module.architectureDebtSignal)}</td>
                  <td>{module.recommendedAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p id="module-priority-description" className="sr-only">
            Rows are sorted by calculated refactor priority. The selected row controls the module detail panel, runtime/static chart point, and related evidence timeline.
          </p>
        </div>
        <div className="module-card-list" aria-label="Mobile module priority cards">
          {filteredModules.map((module, index) => (
            <article
              key={`${module.id}-card`}
              className={`module-card tone-${module.tone} ${module.id === props.selectedModuleId ? 'selected' : ''}`}
            >
              <button
                type="button"
                className="module-card-button"
                aria-pressed={module.id === props.selectedModuleId}
                aria-label={`${module.id === props.selectedModuleId ? 'Selected module' : 'Select module'} ${module.name}. Rank ${index + 1}. Priority ${Math.round(module.priorityScore)}. Cycle ${module.hasCycle ? 'detected' : 'not detected'}. Test ratio ${formatPercent(module.testRatio ?? 0)}. Recommended action ${module.recommendedAction}.`}
                onClick={() => props.onSelectModule(module.id)}
              >
                <span>Rank {index + 1}</span>
                <strong>{module.name}</strong>
                <em>{module.path ?? module.fitnessStatus ?? 'no path captured'}</em>
              </button>
              <dl>
                <div><dt>Priority</dt><dd><InlineStatus value={String(Math.round(module.priorityScore))} tone={module.tone} /></dd></div>
                <div><dt>Fan</dt><dd>{module.fanIn ?? 0} / {module.fanOut ?? 0}</dd></div>
                <div><dt>Instability</dt><dd>{formatNumber(module.instability, 2)}</dd></div>
                <div><dt>Cycle</dt><dd>{module.hasCycle ? 'yes' : 'no'}</dd></div>
                <div><dt>Test</dt><dd>{formatPercent(module.testRatio ?? 0)}</dd></div>
                <div><dt>Debt</dt><dd>{Math.round(module.architectureDebtSignal)}</dd></div>
              </dl>
              <p>{module.recommendedAction}</p>
            </article>
          ))}
        </div>
        </>
      )}
    </section>
  );
}

function RuntimeStaticCorrelationPanel(props: {
  modules: ModulePriorityView[];
  selectedModuleId?: string;
  onSelectModule(id: string): void;
}) {
  const points = props.modules.slice(0, 14);
  return (
    <section id="runtime-static-correlation" className="panel correlation-panel" aria-labelledby="correlation-title">
      <PanelHeader
        kicker="Runtime + Static"
        title="실행 위험과 구조 위험의 겹침"
        helper="우상단일수록 먼저 분리할 후보입니다."
      />
      {points.length === 0 ? (
        <EmptyState title="상관관계를 그릴 모듈이 없습니다." description="정적 구조 리포트를 import하면 산점도가 생성됩니다." compact />
      ) : (
        <svg className="correlation-chart" viewBox="0 0 360 230" role="group" aria-labelledby="correlation-chart-title correlation-chart-description">
          <title id="correlation-chart-title">Runtime and static risk scatter plot</title>
          <desc id="correlation-chart-description">
            Each point is a selectable module. Higher vertical position means higher runtime priority. Farther right means higher static structure risk.
          </desc>
          <line x1="42" y1="190" x2="330" y2="190" />
          <line x1="42" y1="24" x2="42" y2="190" />
          <text x="42" y="212">static risk</text>
          <text x="4" y="32">runtime risk</text>
          {points.map(module => {
            const x = 54 + clamp((module.instability ?? 0.35) * 236 + (module.fanOut ?? 0) * 1.8, 0, 260);
            const y = 184 - clamp(module.priorityScore * 1.45 + (module.hotspot ?? 0) * 5, 0, 150);
            const selected = module.id === props.selectedModuleId;
            return (
              <g
                key={module.id}
                role="button"
                tabIndex={0}
                className="chart-point-button"
                aria-pressed={selected}
                onClick={() => props.onSelectModule(module.id)}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    props.onSelectModule(module.id);
                  }
                }}
                aria-label={`${selected ? 'Selected module' : 'Select module'} ${module.name}. Runtime priority ${Math.round(module.priorityScore)}. Static instability ${formatNumber(module.instability, 2)}. Architecture debt ${Math.round(module.architectureDebtSignal)}.`}
              >
                <circle className={`chart-point tone-${module.tone} ${selected ? 'selected' : ''}`} cx={x} cy={y} r={selected ? 8 : 5} />
                {selected && (
                  <text className="chart-selected-label" x={Math.min(x + 10, 250)} y={Math.max(y - 10, 24)}>
                    {module.name}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      <div className="insight-list">
        <InsightLine label="Critical modules" value={String(props.modules.filter(module => module.tone === 'danger').length)} tone="danger" />
        <InsightLine label="Cycles" value={String(props.modules.filter(module => module.hasCycle).length)} tone="warn" />
        <InsightLine label="Selected" value={props.modules.find(module => module.id === props.selectedModuleId)?.name ?? 'none'} tone="info" />
      </div>
    </section>
  );
}

function ArchitectureSignalsPanel({ viewModel, selectedModule }: {
  viewModel: ObserverViewModel;
  selectedModule?: ModulePriorityView;
}) {
  const signals = architectureSignals(viewModel, selectedModule);
  return (
    <section id="architecture-signals" className="panel architecture-signals-panel" aria-labelledby="architecture-signals-title">
      <PanelHeader
        kicker="Architecture Signals"
        title="구조 품질 신호"
        helper="static metric을 행동 가능한 신호로 압축합니다."
      />
      <div className="signal-list">
        {signals.map(signal => (
          <article key={signal.label} className={`signal-row tone-${signal.tone}`}>
            <span>{signal.label}</span>
            <strong>{signal.value}</strong>
            <em>{signal.helper}</em>
          </article>
        ))}
      </div>
    </section>
  );
}

function SelectedModuleDetailPanel({ module, viewModel }: {
  module?: ModulePriorityView;
  viewModel: ObserverViewModel;
}) {
  return (
    <section id="selected-module-detail" className="panel selected-module-detail-panel" aria-labelledby="selected-module-title">
      <PanelHeader
        kicker="Selected Module"
        title={module?.name ?? '선택된 모듈 없음'}
        helper={module?.path ?? 'module row를 선택하면 상세 판단이 연결됩니다.'}
      />
      {!module ? (
        <EmptyState title="모듈 상세를 표시할 수 없습니다." description="정적 구조 리포트를 import하고 우선순위 행을 선택하세요." compact />
      ) : (
        <>
          <div className={`module-verdict tone-${module.tone}`}>
            <span>fitness</span>
            <strong>{module.fitnessStatus ?? module.recommendedAction}</strong>
            <em>priority {Math.round(module.priorityScore)} · debt {Math.round(module.architectureDebtSignal)}</em>
          </div>
          <dl className="fact-grid">
            <div><dt>fan-in / fan-out</dt><dd>{module.fanIn ?? 0} / {module.fanOut ?? 0}</dd></div>
            <div><dt>instability</dt><dd>{formatNumber(module.instability, 2)}</dd></div>
            <div><dt>test files</dt><dd>{module.testFileCount ?? 0} · {formatPercent(module.testRatio ?? 0)}</dd></div>
            <div><dt>cycle</dt><dd>{module.hasCycle ? 'detected' : 'not detected'}</dd></div>
            <div><dt>domain/app/adapter</dt><dd>{module.domainFileCount ?? 0} / {module.applicationFileCount ?? 0} / {module.adapterFileCount ?? 0}</dd></div>
            <div><dt>wrapper / alias</dt><dd>{module.compatibilityWrapperCount ?? 0} / {module.deprecatedAliasCount ?? 0}</dd></div>
          </dl>
          <div className="issue-list">
            {moduleIssues(module, viewModel).map((issue, index) => (
              <article key={`${issue.label}-${index}`} className={`issue-row tone-${issue.tone}`}>
                <span>{issue.label}</span>
                <p>{issue.detail}</p>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function EvidenceTimelinePanel({ events, selectedModule }: {
  events: RunTraceEvent[];
  selectedModule?: ModulePriorityView;
}) {
  const visibleEvents = relatedEvents(events, selectedModule).slice(0, 8);
  return (
    <section id="evidence-timeline" className="panel evidence-timeline-panel" aria-labelledby="evidence-timeline-title">
      <PanelHeader
        kicker="Evidence Timeline"
        title="판단 근거 흐름"
        helper={selectedModule ? `${selectedModule.name} related evidence` : `${events.length} runtime events`}
      />
      {visibleEvents.length === 0 ? (
        <EmptyState title="표시할 evidence가 없습니다." description="trace event 또는 runtime report를 import하면 시간순으로 표시됩니다." compact />
      ) : (
        <ol className="evidence-list">
          {visibleEvents.map(event => (
            <li key={event.id} className={`evidence-row tone-${toneFromTraceStatus(event.status, event.type)}`}>
              <span className="event-marker" aria-hidden="true" />
              <div className="event-main">
                <strong>{event.type}</strong>
                <p>{event.summary}</p>
                <code>{event.runId}</code>
                {event.detail !== undefined && (
                  <details className="event-detail">
                    <summary>Inspect source detail</summary>
                    <pre>{JSON.stringify(event.detail, null, 2)}</pre>
                  </details>
                )}
              </div>
              <time>{new Date(event.ts).toLocaleTimeString('ko-KR')}</time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function RefactorRecommendationsPanel({ viewModel, selectedModule }: {
  viewModel: ObserverViewModel;
  selectedModule?: ModulePriorityView;
}) {
  const recommendations = refactorRecommendations(viewModel, selectedModule);
  return (
    <section id="refactor-recommendations" className="panel recommendations-panel" aria-labelledby="recommendations-title">
      <PanelHeader
        kicker="Recommendations"
        title="다음 행동 후보"
        helper="confidence, workflow, structure evidence를 함께 반영합니다."
      />
      <div className="recommendation-list">
        {recommendations.map((recommendation, index) => (
          <article key={`${recommendation.label}-${recommendation.title}-${index}`} className={`recommendation-card tone-${recommendation.tone}`}>
            <span>{recommendation.label}</span>
            <strong>{recommendation.title}</strong>
            <p>{recommendation.rationale}</p>
            <button type="button" className="control-button">Inspect evidence</button>
          </article>
        ))}
      </div>
    </section>
  );
}

function SystemStatusStrip({ viewModel, data, connectionStatus, connectionMessage }: {
  viewModel: ObserverViewModel;
  data: ObserverData;
  connectionStatus: ConnectionStatus;
  connectionMessage: string;
}) {
  const items = systemStatusItems(viewModel, data, connectionStatus, connectionMessage);
  return (
    <section id="system-status" className="system-status-strip" aria-label="System telemetry status">
      {items.map(item => (
        <div key={item.label} className={`status-strip-item tone-${item.tone}`}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
          <em>{item.helper}</em>
        </div>
      ))}
    </section>
  );
}

function ImportDrawer(props: {
  value: string;
  errors: string[];
  onChange(value: string): void;
  onImport(): void;
  onReset(): void;
}) {
  return (
    <details className="import-drawer">
      <summary>Import JSON</summary>
      <div className="import-panel">
        <label className="json-field">
          <span>Runtime JSON</span>
          <textarea
            value={props.value}
            onChange={event => props.onChange(event.target.value)}
            placeholder="run_status_snapshot, trace event 배열, static module report 등을 붙여 넣으세요."
            rows={10}
          />
        </label>
        {props.errors.length > 0 && (
          <div className="error-message" role="alert">{props.errors.join(', ')}</div>
        )}
        <div className="drawer-actions">
          <button
            type="button"
            className="control-button primary"
            onClick={props.onImport}
            disabled={!props.value.trim()}
            title={!props.value.trim() ? 'Paste runtime JSON before importing.' : undefined}
          >
            Import
          </button>
          <button type="button" className="control-button" onClick={props.onReset}>Reset</button>
        </div>
      </div>
    </details>
  );
}

function PanelHeader({ kicker, title, helper }: {
  kicker: string;
  title: string;
  helper: string;
}) {
  return (
    <div className="panel-header">
      <div>
        <p className="section-kicker">{kicker}</p>
        <h2>{title}</h2>
      </div>
      <span>{helper}</span>
    </div>
  );
}

function Sparkline({ values, tone }: { values: number[]; tone: Tone }) {
  const width = 116;
  const height = 34;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1, max - min);
  const points = values.map((value, index) => {
    const x = (index / Math.max(1, values.length - 1)) * width;
    const y = height - ((value - min) / range) * (height - 6) - 3;
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg className={`sparkline tone-${tone}`} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <polyline points={points} />
    </svg>
  );
}

function InlineStatus({ value, tone }: { value: string; tone: Tone }) {
  return <span className={`inline-status tone-${tone}`}>{value}</span>;
}

function InsightLine({ label, value, tone }: { label: string; value: string; tone: Tone }) {
  return (
    <div className={`insight-line tone-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function EmptyState({ title, description, compact = false }: {
  title: string;
  description: string;
  compact?: boolean;
}) {
  return (
    <div className={compact ? 'empty-state compact' : 'empty-state'}>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

function runtimeCards(viewModel: ObserverViewModel): RuntimeCard[] {
  const coordinationOpen = viewModel.routing.coordinations.filter(item => item.status === 'open').length;
  const criticalModule = viewModel.refactor.modules[0];
  const overallTone = statusTone(viewModel.status);
  return [
    {
      id: 'overall-risk',
      label: 'Overall runtime risk',
      value: viewModel.status,
      helper: viewModel.risks[0]?.summary ?? 'no active runtime risk',
      detail: viewModel.risks[0]?.action ?? 'connect live gateway or import a report',
      tone: overallTone,
    },
    {
      id: 'context',
      label: 'Context Readiness',
      value: `${Math.round(viewModel.context.readinessScore)}%`,
      helper: viewModel.context.inspectionStatus,
      detail: `${viewModel.context.missing.length} missing · ${viewModel.context.risky.length} risky`,
      tone: viewModel.context.readinessTone,
      sparkline: metricSpark(viewModel.context.readinessScore, viewModel.context.missing.length + viewModel.context.risky.length),
    },
    {
      id: 'confidence',
      label: 'Execution Confidence',
      value: formatPercent(viewModel.confidence.score),
      helper: `threshold ${formatPercent(viewModel.confidence.threshold)}`,
      detail: viewModel.confidence.decision,
      tone: viewModel.confidence.tone,
      sparkline: metricSpark(viewModel.confidence.score * 100, viewModel.confidence.risks.length),
    },
    {
      id: 'coordination',
      label: 'Coordination Blockers',
      value: String(coordinationOpen),
      helper: `${viewModel.routing.coordinations.length} requests`,
      detail: viewModel.routing.coordinations[0]?.recommendedAction ?? 'no coordination blocker',
      tone: coordinationOpen > 0 ? 'warn' : 'good',
      sparkline: metricSpark(coordinationOpen * 20, viewModel.routing.policyAdjustmentCount),
    },
    {
      id: 'workflow',
      label: 'Workflow Health',
      value: `${Math.round(viewModel.workflow.healthScore)}%`,
      helper: `${viewModel.workflow.metrics.length} harness metrics`,
      detail: viewModel.workflow.observations[0] ?? 'no workflow observation',
      tone: viewModel.workflow.healthScore > 75 ? 'good' : viewModel.workflow.healthScore > 45 ? 'warn' : 'danger',
      sparkline: metricSpark(viewModel.workflow.healthScore, viewModel.workflow.signals.length),
    },
    {
      id: 'static',
      label: 'Static Hotspot',
      value: criticalModule ? String(Math.round(criticalModule.priorityScore)) : '-',
      helper: criticalModule?.name ?? 'no module report',
      detail: criticalModule?.recommendedAction ?? 'import static module quality',
      tone: criticalModule?.tone ?? 'neutral',
    },
  ];
}

function architectureSignals(viewModel: ObserverViewModel, selectedModule?: ModulePriorityView): StatusItem[] {
  return [
    {
      label: 'Cycle pressure',
      value: String(viewModel.refactor.modules.filter(module => module.hasCycle).length),
      helper: selectedModule?.hasCycle ? 'selected module has cycle' : 'cycle count across modules',
      tone: selectedModule?.hasCycle ? 'danger' : viewModel.refactor.modules.some(module => module.hasCycle) ? 'warn' : 'good',
    },
    {
      label: 'Test ratio',
      value: selectedModule ? formatPercent(selectedModule.testRatio ?? 0) : '-',
      helper: 'selected module characterization coverage',
      tone: selectedModule && (selectedModule.testRatio ?? 0) < 0.3 ? 'danger' : 'good',
    },
    {
      label: 'Compatibility debt',
      value: selectedModule ? String((selectedModule.compatibilityWrapperCount ?? 0) + (selectedModule.deprecatedAliasCount ?? 0)) : '-',
      helper: 'wrapper and deprecated alias count',
      tone: selectedModule && selectedModule.architectureDebtSignal > 35 ? 'warn' : 'neutral',
    },
    {
      label: 'Workflow signals',
      value: String(viewModel.workflow.signals.length),
      helper: viewModel.workflow.signals[0]?.metricId ?? 'no quality profile signal',
      tone: viewModel.workflow.signals.some(signal => signal.tone === 'danger') ? 'danger' : viewModel.workflow.signals.length > 0 ? 'warn' : 'neutral',
    },
  ];
}

function moduleIssues(module: ModulePriorityView, viewModel: ObserverViewModel): Array<{ label: string; detail: string; tone: Tone }> {
  const issues: Array<{ label: string; detail: string; tone: Tone }> = [];
  if (module.hasCycle) {
    issues.push({ label: 'Dependency cycle', detail: 'cycle을 먼저 제거해야 영향 범위를 통제할 수 있습니다.', tone: 'danger' });
  }
  if ((module.testRatio ?? 0) < 0.3) {
    issues.push({ label: 'Low test ratio', detail: '리팩토링 전 characterization test 보강이 필요합니다.', tone: 'danger' });
  }
  if (module.architectureDebtSignal > 30) {
    issues.push({ label: 'Architecture debt', detail: 'compatibility wrapper, deprecated alias, adapter 비중을 확인하세요.', tone: 'warn' });
  }
  if (viewModel.confidence.confidenceGap < 0) {
    issues.push({ label: 'Execution confidence', detail: `${formatPercent(viewModel.confidence.score)} confidence가 threshold보다 낮습니다.`, tone: viewModel.confidence.tone });
  }
  return issues.length > 0 ? issues : [{ label: 'No major issue', detail: '현재 선택된 모듈은 관찰 유지 후보입니다.', tone: 'good' }];
}

function relatedEvents(events: RunTraceEvent[], selectedModule?: ModulePriorityView): RunTraceEvent[] {
  if (!selectedModule) return events;
  const tokens = [selectedModule.id, selectedModule.name, selectedModule.path].filter(Boolean).map(value => String(value).toLowerCase());
  const matched = events.filter(event => {
    const haystack = `${event.type} ${event.summary} ${event.runId} ${JSON.stringify(event.detail ?? '')}`.toLowerCase();
    return tokens.some(token => haystack.includes(token));
  });
  const runStateEvents = events.filter(event => ['run_started', 'run_updated', 'run_status'].includes(event.type));
  const merged = [...matched, ...runStateEvents].filter((event, index, list) => (
    list.findIndex(item => item.id === event.id) === index
  )).sort((a, b) => b.ts - a.ts);
  return merged.length > 0 ? merged : events;
}

function refactorRecommendations(viewModel: ObserverViewModel, selectedModule?: ModulePriorityView): Array<{
  label: string;
  title: string;
  rationale: string;
  tone: Tone;
}> {
  const coordinationItems = viewModel.routing.coordinations.slice(0, 2).map(coordination => ({
    label: 'Coordination',
    title: coordination.title,
    rationale: `${coordination.summary} Recommended action: ${coordination.recommendedAction}.`,
    tone: coordination.tone,
  }));
  const workflowItems = viewModel.workflow.proposals.slice(0, 2).map(proposal => ({
    label: 'Workflow proposal',
    title: proposal.title,
    rationale: proposal.rationale,
    tone: proposal.tone,
  }));
  const selectedItems = selectedModule ? [{
    label: 'Selected module',
    title: selectedModule.recommendedAction,
    rationale: `${selectedModule.name} has priority ${Math.round(selectedModule.priorityScore)} with ${formatPercent(selectedModule.testRatio ?? 0)} test ratio.`,
    tone: selectedModule.tone,
  }] : [];
  const confidenceItems = viewModel.confidence.requiredApprovals.slice(0, 1).map(item => ({
    label: 'Approval gate',
    title: item,
    rationale: 'Required approval is blocking execution confidence recovery.',
    tone: 'warn' as Tone,
  }));
  const items = [...selectedItems, ...coordinationItems, ...workflowItems, ...confidenceItems];
  return items.length > 0 ? items : [{
    label: 'Next step',
    title: 'Import runtime and static quality evidence',
    rationale: 'The dashboard needs trace, confidence, context, and module quality data to rank actions.',
    tone: 'neutral',
  }];
}

function systemStatusItems(
  viewModel: ObserverViewModel,
  data: ObserverData,
  connectionStatus: ConnectionStatus,
  connectionMessage: string,
): StatusItem[] {
  const sourceStatus = data.sourceMode === 'imported'
    ? 'stale snapshot'
    : connectionStatus === 'idle'
      ? 'disconnected'
      : connectionStatus;
  const sourceHelper = data.sourceMode === 'imported'
    ? 'Imported report is inspectable but not live; refresh or connect gateway for current telemetry.'
    : connectionStatus === 'idle'
      ? 'Connect live gateway or import JSON to recover telemetry.'
      : connectionMessage;
  return [
    {
      label: 'Data source',
      value: sourceStatus,
      helper: sourceHelper,
      tone: data.sourceMode === 'imported' ? 'warn' : toneFromConnection(connectionStatus),
    },
    {
      label: 'Manifests',
      value: String(viewModel.trace.manifestSnapshotCount),
      helper: viewModel.trace.modelSelection,
      tone: viewModel.trace.manifestSnapshotCount > 0 ? 'good' : 'warn',
    },
    {
      label: 'Trace storage',
      value: String(viewModel.trace.runTraceEventCount),
      helper: `${Math.round(viewModel.trace.traceCompleteness)}% completeness`,
      tone: viewModel.trace.traceCompleteness > 70 ? 'good' : viewModel.trace.traceCompleteness > 35 ? 'warn' : 'danger',
    },
    {
      label: 'Context inspection',
      value: viewModel.context.inspectionStatus,
      helper: `${viewModel.context.budgetRows.length} budget kinds`,
      tone: viewModel.context.readinessTone,
    },
    {
      label: 'Active alerts',
      value: String(viewModel.risks.length + data.importErrors.length),
      helper: data.importErrors[0] ?? viewModel.risks[0]?.title ?? 'no active alert',
      tone: data.importErrors.length > 0 ? 'danger' : viewModel.risks.length > 0 ? 'warn' : 'good',
    },
  ];
}

function metricSpark(base: number, pressure: number): number[] {
  return [base - 6, base - 2, base + pressure, base - 4, base + 3, base - pressure, base + 5, base - 1]
    .map(value => clamp(value, 0, 100));
}

function toneFromTraceStatus(status: RunTraceEvent['status'], type: string): Tone {
  if (status === 'failed' || type.includes('error') || type.includes('guardrail')) return 'danger';
  if (status === 'running' || type.includes('coordination') || type.includes('context')) return 'warn';
  if (type.includes('confidence') || type.includes('routing')) return 'info';
  return 'neutral';
}

function toneFromConnection(status: ConnectionStatus): Tone {
  if (status === 'connected') return 'good';
  if (status === 'connecting') return 'info';
  if (status === 'error') return 'danger';
  if (status === 'disconnected') return 'warn';
  return 'neutral';
}

function statusTone(status: ObserverViewModel['status']): Tone {
  if (status === 'ready') return 'good';
  if (status === 'warning') return 'warn';
  if (status === 'critical') return 'danger';
  return 'neutral';
}

function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function formatNumber(value: number | undefined, digits: number): string {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : '-';
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}
