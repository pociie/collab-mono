import type { ObserverData, ObserverViewModel, Tone } from '../../observerModel';
import { ChatGatewayRscPanel } from '../chat-rsc/ChatGatewayRscPanel';

export type HarnessRunStatus =
  | 'idle'
  | 'unavailable'
  | 'queued'
  | 'running'
  | 'waiting_approval'
  | 'completed'
  | 'failed';

export type HarnessRunEventView = {
  id: string;
  kind: string;
  summary: string;
  ts: number;
};

export type HarnessRunState = {
  status: HarnessRunStatus;
  sourceLabel: string;
  prompt?: string;
  runId?: string;
  submittedAt?: number;
  completedAt?: number;
  finalContent?: string;
  error?: string;
  eventSummary: Record<string, number>;
  events: HarnessRunEventView[];
};

export function HarnessMonitor(props: {
  data: ObserverData;
  viewModel: ObserverViewModel;
  workspacePath: string;
  connectionStatus: string;
  connectionMessage: string;
  prompt: string;
  run: HarnessRunState;
  onPromptChange(value: string): void;
  onRunPrompt(): void;
  onCancelRun(): void;
  onRequestSnapshot(): void;
}) {
  const connected = props.connectionStatus === 'connected';
  const statusTone = statusToneForRun(props.run.status, connected);
  const rawMetrics = props.viewModel.workflow.metrics;
  const insights = harnessInsights(props.viewModel, props.data);

  return (
    <section
      id="harness-monitor"
      className="panel harness-monitor-panel"
      data-component="harness-monitor"
      aria-labelledby="harness-monitor-title"
    >
      <div className="panel-header harness-monitor-header">
        <div>
          <p className="section-kicker">하네스 엔지니어링</p>
          <h2 id="harness-monitor-title">하네스 모니터</h2>
        </div>
        <span>
          {connected
            ? '라이브 프롬프트 게이트웨이 준비됨'
            : '프롬프트 실행을 위해 게이트웨이를 연결하세요'}
        </span>
      </div>

      <div className="harness-monitor-grid">
        <form
          className="harness-prompt-console"
          data-component="harness-prompt-console"
          onSubmit={event => {
            event.preventDefault();
            props.onRunPrompt();
          }}
        >
          <div className="harness-console-head">
            <div>
              <span>프롬프트 실행 콘솔</span>
              <strong className={`tone-${statusTone}`}>{runStatusLabel(props.run.status)}</strong>
            </div>
            <em>{props.run.runId ?? props.run.sourceLabel}</em>
          </div>
          <label className="harness-prompt-field">
            <span>채팅 프롬프트</span>
            <textarea
              value={props.prompt}
              onChange={event => props.onPromptChange(event.target.value)}
              placeholder="하네스 엔지니어링으로 검증할 실제 작업 프롬프트를 입력하세요."
              rows={5}
            />
          </label>
          <div className="harness-run-meta" aria-label="Harness run metadata">
            <span title={props.workspacePath}>
              워크스페이스 · {compactPath(props.workspacePath)}
            </span>
            <span>게이트웨이 · {props.connectionStatus}</span>
            <span>소스 · {props.run.sourceLabel}</span>
          </div>
          <p className="harness-status-message">
            {runStatusMessage(props.run, props.connectionMessage, connected)}
          </p>
          <div className="harness-console-actions">
            <button
              type="submit"
              className="control-button primary"
              disabled={!connected || !props.prompt.trim()}
              title={
                !connected
                  ? '하네스 프롬프트 실행 전 채팅 게이트웨이를 연결하세요.'
                  : !props.prompt.trim()
                    ? '하네스 작업을 실행하기 전에 프롬프트를 입력하세요.'
                    : undefined
              }
            >
              프롬프트 실행
            </button>
            <button
              type="button"
              className="control-button"
              onClick={props.onCancelRun}
              disabled={!connected || !props.run.runId}
              title={
                !connected
                  ? '실행 취소 전 채팅 게이트웨이를 연결하세요.'
                  : !props.run.runId
                    ? '취소할 활성 하네스 실행이 없습니다.'
                    : undefined
              }
            >
              취소
            </button>
            <button
              type="button"
              className="control-button"
              onClick={props.onRequestSnapshot}
              disabled={!connected}
              title={
                !connected ? '라이브 실행 스냅샷 요청 전 채팅 게이트웨이를 연결하세요.' : undefined
              }
            >
              스냅샷 요청
            </button>
          </div>
        </form>

        <div className="harness-run-summary" data-component="harness-run-summary">
          <MetricTile
            label="워크플로 상태"
            value={`${Math.round(props.viewModel.workflow.healthScore)}%`}
            helper="통합 하네스 품질"
            tone={
              props.viewModel.workflow.healthScore >= 70
                ? 'good'
                : props.viewModel.workflow.healthScore >= 45
                  ? 'warn'
                  : 'danger'
            }
          />
          <MetricTile
            label="Trace 완성도"
            value={`${Math.round(props.viewModel.trace.traceCompleteness)}%`}
            helper={`${props.viewModel.trace.runTraceEventCount}개 trace 이벤트`}
            tone={
              props.viewModel.trace.traceCompleteness >= 70
                ? 'good'
                : props.viewModel.trace.traceCompleteness >= 35
                  ? 'warn'
                  : 'danger'
            }
          />
          <MetricTile
            label="조율"
            value={String(
              props.viewModel.routing.coordinations.filter(item => item.status === 'open').length,
            )}
            helper="열린 차단 요청"
            tone={
              props.viewModel.routing.coordinations.some(item => item.tone === 'danger')
                ? 'danger'
                : 'neutral'
            }
          />
        </div>

        <div
          className="harness-metric-board"
          data-component="harness-metric-board"
          aria-label="하네스 원본 워크플로 메트릭"
        >
          {rawMetrics.map(metric => (
            <MetricTile
              key={metric.id}
              label={metric.label}
              value={metric.value}
              helper={metric.helper}
              tone={metric.tone}
              compact
            />
          ))}
        </div>

        <ChatGatewayRscPanel components={props.data.renderableComponents} />

        <div
          className="harness-insight-list"
          data-component="harness-insight-list"
          aria-label="하네스 통합 인사이트"
        >
          {insights.map(insight => (
            <article key={insight.id} className={`harness-insight tone-${insight.tone}`}>
              <span>{insight.label}</span>
              <strong>{insight.summary}</strong>
              <p>{insight.detail}</p>
              <em>{insight.action}</em>
            </article>
          ))}
        </div>

        <div
          className="harness-event-feed"
          data-component="harness-event-feed"
          aria-label="하네스 프롬프트 실행 이벤트"
        >
          <div className="harness-feed-head">
            <span>Run Events</span>
            <strong>{props.run.events.length}</strong>
          </div>
          {props.run.events.length === 0 ? (
            <div className="empty-state compact">
              <strong>아직 prompt run event가 없습니다.</strong>
              <p>
                gateway 연결 후 프롬프트를 실행하면 실제 chat/runtime/approval/coordination event가
                표시됩니다.
              </p>
            </div>
          ) : (
            <ol>
              {props.run.events.slice(-12).map(event => (
                <li key={event.id}>
                  <span>{event.kind}</span>
                  <p>{event.summary}</p>
                  <time>{formatTime(event.ts)}</time>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}

function MetricTile({
  label,
  value,
  helper,
  tone,
  compact = false,
}: {
  label: string;
  value: string;
  helper: string;
  tone: Tone;
  compact?: boolean;
}) {
  return (
    <article className={`harness-metric-tile tone-${tone} ${compact ? 'compact' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <p>{helper}</p>
    </article>
  );
}

function harnessInsights(
  viewModel: ObserverViewModel,
  data: ObserverData,
): Array<{
  id: string;
  label: string;
  summary: string;
  detail: string;
  action: string;
  tone: Tone;
}> {
  const metricValue = (id: string) =>
    viewModel.workflow.metrics.find(metric => metric.id === id)?.value ?? 'N/A';
  const hasHarnessEvidence =
    data.sourceMode === 'live' ||
    data.sourceMode === 'imported' ||
    viewModel.trace.runTraceEventCount > 0 ||
    viewModel.workflow.metrics.length > 0;
  return [
    {
      id: 'prompt-readiness',
      label: 'Prompt Readiness Risk',
      summary: hasHarnessEvidence
        ? `${Math.round(viewModel.context.readinessScore)}% context readiness`
        : 'not collected',
      detail: hasHarnessEvidence
        ? `confidence ${Math.round(viewModel.confidence.score * 100)}%, missing context ${viewModel.context.missing.length}, missing refs ${metricValue('missing_refs')}`
        : 'workspace report, import, or live prompt run evidence is required.',
      action:
        viewModel.context.readinessScore >= 75
          ? 'ready to monitor next prompt'
          : 'context와 evidence ref를 먼저 보강',
      tone: hasHarnessEvidence ? viewModel.context.readinessTone : 'neutral',
    },
    {
      id: 'coordination-friction',
      label: 'Coordination Friction',
      summary: `${viewModel.routing.coordinations.filter(item => item.status === 'open').length} open requests`,
      detail: `approval gate ${metricValue('approval_gate')}, feedback resolved ${metricValue('feedback')}`,
      action: viewModel.routing.coordinations.some(item => item.status === 'open')
        ? 'open coordination과 approval 응답 확인'
        : 'coordination blocker 없음',
      tone: viewModel.routing.coordinations.some(item => item.tone === 'danger')
        ? 'danger'
        : viewModel.routing.coordinations.length > 0
          ? 'warn'
          : 'good',
    },
    {
      id: 'instrumentation-gap',
      label: 'Instrumentation Gap',
      summary: `${Math.round(viewModel.trace.traceCompleteness)}% trace completeness`,
      detail: `${viewModel.trace.manifestSnapshotCount} manifests, ${viewModel.trace.runTraceEventCount} events, missing refs ${metricValue('missing_refs')}`,
      action:
        viewModel.trace.traceCompleteness >= 70
          ? 'trace audit 가능'
          : 'runtime_manifest_snapshot과 evidence refs 보강',
      tone:
        viewModel.trace.traceCompleteness >= 70
          ? 'good'
          : viewModel.trace.traceCompleteness >= 35
            ? 'warn'
            : 'danger',
    },
    {
      id: 'test-first',
      label: 'Test First Signal',
      summary: viewModel.refactor.modules[0]
        ? viewModel.refactor.modules[0].name
        : 'no static module',
      detail: viewModel.refactor.modules[0]
        ? `priority ${Math.round(viewModel.refactor.modules[0].priorityScore)}, test ${Math.round((viewModel.refactor.modules[0].testRatio ?? 0) * 100)}%, action ${viewModel.refactor.modules[0].recommendedAction}`
        : 'static refactor report is not loaded.',
      action:
        viewModel.refactor.modules[0]?.tone === 'danger'
          ? 'prompt 실행 전 characterization test 후보 확인'
          : 'runtime run과 static risk를 함께 관찰',
      tone: viewModel.refactor.modules[0]?.tone ?? 'neutral',
    },
  ];
}

function runStatusLabel(status: HarnessRunStatus) {
  if (status === 'waiting_approval') return 'waiting approval';
  return status.replace('_', ' ');
}

function runStatusMessage(run: HarnessRunState, connectionMessage: string, connected: boolean) {
  if (!connected) return `Gateway unavailable · ${connectionMessage}`;
  if (run.status === 'idle')
    return '실제 chat gateway에 연결되어 있습니다. 프롬프트를 실행하면 live event가 수집됩니다.';
  if (run.status === 'failed') return run.error ?? 'Prompt run failed.';
  if (run.status === 'completed')
    return run.finalContent ? compactText(run.finalContent) : 'Prompt run completed.';
  if (run.status === 'waiting_approval')
    return 'Approval 또는 coordination 응답을 기다리는 중입니다.';
  if (run.status === 'queued') return 'Prompt submitted. Waiting for runtime events.';
  if (run.status === 'running') return 'Prompt run is streaming runtime events.';
  return connectionMessage;
}

function statusToneForRun(status: HarnessRunStatus, connected: boolean): Tone {
  if (!connected || status === 'unavailable') return 'warn';
  if (status === 'failed') return 'danger';
  if (status === 'completed') return 'good';
  if (status === 'running' || status === 'queued' || status === 'waiting_approval') return 'info';
  return 'neutral';
}

function compactPath(path: string) {
  const parts = path.split('/').filter(Boolean);
  if (parts.length <= 2) return path || 'No workspace selected';
  return `${parts[parts.length - 2]}/${parts[parts.length - 1]}`;
}

function compactText(value: string) {
  return value.length > 140 ? `${value.slice(0, 137)}...` : value;
}

function formatTime(ts: number) {
  return new Intl.DateTimeFormat('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(ts));
}
