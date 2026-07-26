import type { ObserverData, ObserverViewModel, Tone } from '../../observerModel';

type RuntimeCard = {
  id: string;
  label: string;
  value: string;
  helper: string;
  detail: string;
  tone: Tone;
  sparkline?: number[];
};

export function RuntimeRiskOverview({
  viewModel,
  sourceMode,
}: {
  viewModel: ObserverViewModel;
  sourceMode: ObserverData['sourceMode'];
}) {
  const cards = runtimeCards(viewModel, sourceMode);
  return (
    <section
      id="runtime-risk"
      className="runtime-risk-overview"
      data-component="runtime-risk-overview"
      aria-labelledby="runtime-risk-title"
    >
      <div className="runtime-overview-header">
        <p id="runtime-risk-title" className="section-kicker" data-slot="runtime-risk-title">
          런타임 위험 개요
        </p>
        <span>{`${viewModel.risks.length}개 활성 위험 · ${viewModel.trace.runTraceEventCount}개 trace 이벤트`}</span>
      </div>
      <div className="runtime-card-grid">
        {cards.map(card => (
          <article
            key={card.id}
            className={`runtime-card tone-${card.tone}`}
            data-component="runtime-metric-card"
            data-card-id={card.id}
          >
            <div
              className="card-copy"
              data-component="runtime-card-copy"
              data-slot="metric-card-copy"
            >
              <span className="metric-card-label" data-slot="metric-label">
                {card.label}
              </span>
              <strong className="metric-card-value" data-slot="metric-value">
                {card.value}
              </strong>
              <em className="metric-card-helper" data-slot="metric-helper">
                {card.helper}
              </em>
            </div>
            <div
              className="metric-card-support"
              data-component="runtime-card-support"
              data-slot="metric-card-support"
            >
              {card.sparkline ? (
                <Sparkline values={card.sparkline} tone={card.tone} />
              ) : (
                <p
                  className="metric-card-detail"
                  data-component="runtime-card-detail"
                  data-slot="metric-detail"
                >
                  {card.detail}
                </p>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Sparkline({ values, tone }: { values: number[]; tone: Tone }) {
  const width = 116;
  const height = 34;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1, max - min);
  const points = values
    .map((value, index) => {
      const x = (index / Math.max(1, values.length - 1)) * width;
      const y = height - ((value - min) / range) * (height - 6) - 3;
      return `${x},${y}`;
    })
    .join(' ');
  return (
    <svg
      className={`sparkline tone-${tone}`}
      data-component="metric-sparkline-svg"
      data-slot="metric-sparkline"
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      <polyline
        data-component="metric-sparkline-polyline"
        data-slot="metric-sparkline-polyline"
        points={points}
      />
    </svg>
  );
}

function runtimeCards(
  viewModel: ObserverViewModel,
  sourceMode: ObserverData['sourceMode'],
): RuntimeCard[] {
  const coordinationOpen = viewModel.routing.coordinations.filter(
    item => item.status === 'open',
  ).length;
  const affectedModules = viewModel.refactor.modules.filter(
    module => module.tone === 'danger' || module.tone === 'warn',
  );
  const sourceIsLocalMonitor = viewModel.sourceLabel.toLowerCase().startsWith('local ');
  const hasRuntimeEvidence = viewModel.trace.runTraceEventCount > 0;
  const hasContextEvidence = viewModel.context.inspectionStatus !== 'unknown';
  const hasConfidenceEvidence = viewModel.confidence.decision !== 'unknown';
  const hasWorkflowEvidence =
    hasRuntimeEvidence ||
    viewModel.workflow.signals.length > 0 ||
    viewModel.workflow.observations.length > 0;
  const recentImpact = sourceIsLocalMonitor
    ? affectedModules.length > 0
      ? 'Medium'
      : 'Low'
    : affectedModules.some(module => module.tone === 'danger')
      ? 'High'
      : affectedModules.length > 0
        ? 'Medium'
        : 'Low';
  const overallTone = statusTone(viewModel.status);
  const errorEvents = viewModel.trace.timeline.filter(
    event =>
      event.status === 'failed' ||
      event.type.includes('error') ||
      event.type.includes('verification'),
  ).length;
  const runtimeErrorRate = clamp(
    hasRuntimeEvidence ? (errorEvents / viewModel.trace.runTraceEventCount) * 100 : 0,
    0,
    99,
  );
  const staticOnly =
    sourceMode === 'static-report' || (!hasRuntimeEvidence && affectedModules.length > 0);
  return [
    {
      id: 'overall-risk',
      label: '전체 런타임 위험',
      value:
        sourceMode === 'empty'
          ? '소스 없음'
          : staticOnly
            ? '정적 분석만'
            : viewModel.status === 'critical'
              ? '높음'
              : viewModel.status === 'warning'
                ? '중간'
                : viewModel.status === 'ready'
                  ? '낮음'
                  : viewModel.status,
      helper:
        sourceMode === 'empty'
          ? 'no runtime evidence loaded'
          : staticOnly
            ? `${affectedModules.length} static risks · runtime not collected`
            : (viewModel.risks[0]?.summary ?? 'no active runtime risk'),
      detail:
        sourceMode === 'empty'
          ? 'workspace report, import, 또는 live socket을 연결하세요'
          : staticOnly
            ? 'static module report만 로드되어 runtime 판정은 보류되었습니다.'
            : (viewModel.risks[0]?.action ?? 'connect live gateway or import a report'),
      tone: sourceMode === 'empty' ? 'neutral' : staticOnly ? 'warn' : overallTone,
    },
    {
      id: 'context',
      label: '컨텍스트 준비도',
      value: hasContextEvidence ? `${Math.round(viewModel.context.readinessScore)}%` : '-',
      helper: hasContextEvidence ? viewModel.context.inspectionStatus : 'not collected',
      detail: hasContextEvidence
        ? `${viewModel.context.missing.length} missing · ${viewModel.context.risky.length} risky`
        : 'context inspection evidence is not loaded',
      tone: hasContextEvidence ? viewModel.context.readinessTone : 'neutral',
      sparkline: hasContextEvidence
        ? metricSpark(
            viewModel.context.readinessScore,
            viewModel.context.missing.length + viewModel.context.risky.length,
          )
        : undefined,
    },
    {
      id: 'confidence',
      label: '실행 신뢰도',
      value: hasConfidenceEvidence ? formatPercent(viewModel.confidence.score) : '-',
      helper: hasConfidenceEvidence
        ? `threshold ${formatPercent(viewModel.confidence.threshold)}`
        : 'not collected',
      detail: hasConfidenceEvidence
        ? viewModel.confidence.decision
        : 'confidence trace is not loaded',
      tone: hasConfidenceEvidence ? viewModel.confidence.tone : 'neutral',
      sparkline: hasConfidenceEvidence
        ? metricSpark(viewModel.confidence.score * 100, viewModel.confidence.risks.length)
        : undefined,
    },
    {
      id: 'coordination',
      label: '조율 차단 요소',
      value: String(coordinationOpen),
      helper: `${viewModel.routing.coordinations.length} requests`,
      detail: viewModel.routing.coordinations[0]?.recommendedAction ?? 'no coordination blocker',
      tone: coordinationOpen > 0 ? 'warn' : 'good',
      sparkline: metricSpark(coordinationOpen * 20, viewModel.routing.policyAdjustmentCount),
    },
    {
      id: 'workflow',
      label: '워크플로 상태',
      value: hasWorkflowEvidence ? `${Math.round(viewModel.workflow.healthScore)}%` : '-',
      helper: hasWorkflowEvidence
        ? `${viewModel.workflow.metrics.length} harness metrics`
        : 'not collected',
      detail: hasWorkflowEvidence
        ? (viewModel.workflow.observations[0] ?? 'no workflow observation')
        : 'harness workflow metrics are not loaded',
      tone: hasWorkflowEvidence
        ? viewModel.workflow.healthScore > 75
          ? 'good'
          : viewModel.workflow.healthScore > 45
            ? 'warn'
            : 'danger'
        : 'neutral',
      sparkline: hasWorkflowEvidence
        ? metricSpark(viewModel.workflow.healthScore, viewModel.workflow.signals.length)
        : undefined,
    },
    {
      id: 'runtime-error-rate',
      label: 'Runtime Error Rate',
      value: hasRuntimeEvidence ? `${formatNumber(runtimeErrorRate, 1)}%` : '-',
      helper: hasRuntimeEvidence ? `${errorEvents} flagged events` : 'not collected',
      detail: hasRuntimeEvidence
        ? (viewModel.risks[0]?.title ?? 'runtime trace is stable')
        : 'live/imported runtime trace is not loaded',
      tone: hasRuntimeEvidence
        ? runtimeErrorRate > 40
          ? 'danger'
          : runtimeErrorRate > 15
            ? 'warn'
            : 'good'
        : 'neutral',
      sparkline: hasRuntimeEvidence ? metricSpark(runtimeErrorRate, errorEvents) : undefined,
    },
    {
      id: 'recent-impact',
      label: 'Recent Impact',
      value: viewModel.refactor.modules[0] ? recentImpact : '-',
      helper: `${affectedModules.length} affected modules`,
      detail: viewModel.refactor.modules[0]?.recommendedAction ?? 'import static module quality',
      tone: recentImpact === 'High' ? 'danger' : recentImpact === 'Medium' ? 'warn' : 'good',
    },
  ];
}

function metricSpark(base: number, pressure: number): number[] {
  return [
    base - 6,
    base - 2,
    base + pressure,
    base - 4,
    base + 3,
    base - pressure,
    base + 5,
    base - 1,
  ].map(value => clamp(value, 0, 100));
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
