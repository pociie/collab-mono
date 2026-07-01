import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';
import { JsonBlock } from '../primitives/JsonBlock';
import { MetricTile } from '../primitives/MetricTile';

type ConnectionStatus = 'connecting' | 'connected' | 'error' | 'closed';

type PromptEvent = {
  kind?: string;
  payload?: unknown;
};

type PromptRunResult = {
  ok?: boolean;
  status?: string;
  finalContent?: string;
  approvals?: unknown[];
  events?: PromptEvent[];
  eventSummary?: Record<string, number>;
  error?: string;
};

type RuntimeInspection = {
  inspectedAt?: string;
  status?: unknown;
};

type ContextEvidenceReport = {
  summary: {
    manifestSnapshotCount: number;
    runTraceEventCount: number;
    missingRequirementCount: number;
    activeContextRequestCount: number;
  };
  routeContract?: {
    id?: string;
    routeKind?: string;
    topology?: string;
    selectedAgents?: Array<{ agentId?: string; role?: string; reason?: string }>;
    modelSelection?: { providerId?: string; modelId?: string; tier?: string };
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
  eventSummary: Record<string, number>;
};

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
    const payload = event.payload as { event?: { type?: unknown; content?: unknown } } | undefined;
    return `${String(payload?.event?.type ?? 'chat_trace_event')} · ${String(payload?.event?.content ?? 'trace')}`;
  }
  return event.kind ?? 'runtime event';
}

function eventAnchor(event: PromptEvent): string {
  if (event.kind === 'coordination_requested' || event.kind === 'negotiation_session_started') return '#coordination-approval';
  return '#runtime-trace';
}

function confidenceLabel(confidence: number | undefined): string {
  if (typeof confidence !== 'number') return '-';
  return `${Math.round(confidence * 100)}%`;
}

function statusTone(status: string | undefined, connectionStatus: ConnectionStatus): 'good' | 'warn' | 'neutral' {
  if (connectionStatus === 'error' || connectionStatus === 'closed') return 'warn';
  if (status === 'completed') return 'good';
  if (status === 'failed' || status === 'waiting_approval') return 'warn';
  return 'neutral';
}

export function RuntimeTraceWorkspace({
  status,
  busy,
  prompt,
  promptRun,
  liveContextReport,
  eventSummary,
  promptEvents,
  manualEvidenceCount,
  inspection,
  onPromptChange,
  onRunPrompt,
  onInspectRuntime,
}: {
  status: ConnectionStatus;
  busy: 'inspect' | 'prompt' | null;
  prompt: string;
  promptRun: PromptRunResult | null;
  liveContextReport: ContextEvidenceReport | null;
  eventSummary: Record<string, number>;
  promptEvents: PromptEvent[];
  manualEvidenceCount: number;
  inspection: RuntimeInspection | null;
  onPromptChange: (value: string) => void;
  onRunPrompt: () => void;
  onInspectRuntime: () => void;
}) {
  const routeContract = liveContextReport?.routeContract;
  const selectedAgents = routeContract?.selectedAgents ?? [];
  const missingKinds = routeContract?.contextPlan?.missingKinds ?? [];
  const requiredKinds = routeContract?.contextPlan?.requiredKinds ?? [];
  const resultText = promptRun?.finalContent ?? promptRun?.error ?? routeContract?.trace?.reasoning;

  return (
    <section id="runtime-trace" className="panel observerBand runtimeTracePanel">
      <div className="panelHeader">
        <div>
          <p className="eyebrow">Runtime Trace</p>
          <h2>Prompt, Route & Events</h2>
        </div>
        <Badge variant="route" tone={statusTone(promptRun?.status, status)}>
          {promptRun?.status ?? routeContract?.routeKind ?? 'not-run'}
        </Badge>
      </div>

      <section className="runtimePromptPanel">
        <label>
          <span>Prompt</span>
          <textarea value={prompt} onChange={event => onPromptChange(event.target.value)} />
        </label>
        <div className="buttonRow runtimeControls">
          <Button variant="primary" onClick={onRunPrompt} disabled={status !== 'connected' || busy === 'prompt'}>
            {busy === 'prompt' ? 'Running...' : 'Run Prompt'}
          </Button>
          <Button onClick={onInspectRuntime} disabled={status !== 'connected' || busy === 'inspect'}>
            {busy === 'inspect' ? 'Inspecting...' : 'Inspect Runtime'}
          </Button>
          <Badge variant="route">{manualEvidenceCount} evidence refs attached</Badge>
        </div>
      </section>

      <div className="decisionGrid">
        <MetricTile label="Runtime Manifest" value={eventSummary.runtime_manifest_snapshot ?? liveContextReport?.summary.manifestSnapshotCount ?? 0} tone={(eventSummary.runtime_manifest_snapshot ?? liveContextReport?.summary.manifestSnapshotCount) ? 'good' : 'warn'} />
        <MetricTile label="Trace Events" value={eventSummary.run_trace_event ?? liveContextReport?.summary.runTraceEventCount ?? 0} />
        <MetricTile label="Route" value={routeContract?.routeKind ?? '-'} />
        <MetricTile label="Agents" value={selectedAgents.length} />
        <MetricTile label="Confidence" value={confidenceLabel(routeContract?.trace?.confidence)} />
        <MetricTile label="Missing Context" value={liveContextReport?.summary.missingRequirementCount ?? '-'} tone={liveContextReport?.summary.missingRequirementCount ? 'warn' : 'neutral'} />
      </div>

      <section className="routeSummaryGrid">
        <div className="stackPanel">
          <p className="eyebrow">Route Contract</p>
          <dl className="detailMetricList">
            <div><dt>Topology</dt><dd>{routeContract?.topology ?? '-'}</dd></div>
            <div><dt>Classifier</dt><dd>{routeContract?.trace?.classifier ?? '-'}</dd></div>
            <div><dt>Model</dt><dd>{[routeContract?.modelSelection?.providerId, routeContract?.modelSelection?.modelId, routeContract?.modelSelection?.tier].filter(Boolean).join(' · ') || '-'}</dd></div>
            <div><dt>Required</dt><dd>{requiredKinds.join(', ') || '-'}</dd></div>
            <div><dt>Missing</dt><dd>{missingKinds.join(', ') || '-'}</dd></div>
          </dl>
        </div>
        <div className="stackPanel">
          <p className="eyebrow">Selected Agents</p>
          <ul className="eventList denseList">
            {selectedAgents.map((agent, index) => (
              <li key={`${agent.agentId ?? 'agent'}-${index}`}>
                <strong>{agent.agentId ?? 'unknown agent'} · {agent.role ?? '-'}</strong>
                <span>{agent.reason ?? 'No route reason provided.'}</span>
              </li>
            ))}
            {selectedAgents.length === 0 ? <li>선택된 route agent가 아직 없습니다.</li> : null}
          </ul>
        </div>
      </section>

      <ul className="eventList timelineList">
        {promptEvents.slice(-10).map((event, index) => (
          <li key={`${event.kind}-${index}`}>
            <strong><a href={eventAnchor(event)}>{timelineLabel(event)}</a></strong>
            <small>#{index + 1} · {event.kind}</small>
          </li>
        ))}
        {promptEvents.length === 0 ? <li>실행 이벤트가 아직 없습니다.</li> : null}
      </ul>

      <p className="reasonText">{resultText ?? 'Prompt를 실행하면 실제 runtime event와 route contract가 표시됩니다.'}</p>

      <details className="evidenceDetails">
        <summary>Runtime Evidence</summary>
        <div className="grid twoColumns compactColumns">
          <div>
            <p className="eyebrow">Route Projection</p>
            <JsonBlock value={{
              eventSummary: promptRun?.eventSummary ?? liveContextReport?.eventSummary,
              routeContract,
              routingContextSummary: liveContextReport?.routingContextSummary,
            }} />
          </div>
          <div>
            <p className="eyebrow">Runtime Inspection</p>
            <Badge variant="route">{inspection?.inspectedAt ? new Date(inspection.inspectedAt).toLocaleTimeString('ko-KR') : 'not-inspected'}</Badge>
            <JsonBlock value={inspection?.status} />
          </div>
        </div>
      </details>
    </section>
  );
}
