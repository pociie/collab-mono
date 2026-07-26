import type {
  ModulePriorityView,
  ObserverData,
  ObserverViewModel,
  Tone,
} from '../../observerModel';

type RuntimeStaticCorrelationProps = {
  modules: ModulePriorityView[];
  viewModel: ObserverViewModel;
  sourceMode: ObserverData['sourceMode'];
  sourceLabel: string;
  selectedModuleId?: string;
  onSelectModule(id: string): void;
};

export function RuntimeStaticCorrelation(props: RuntimeStaticCorrelationProps) {
  const points = props.modules.slice(0, 14);
  const selectedModule = props.modules.find(module => module.id === props.selectedModuleId);
  const selectedSignals = selectedModule
    ? moduleRowSignals(selectedModule, props.viewModel)
    : undefined;
  const chartPoint = (module: ModulePriorityView) => ({
    x: 54 + clamp(correlationStrength(module) * 252, 0, 252),
    y:
      186 -
      clamp(module.priorityScore * 1.33 + Math.min(1, (module.hotspot ?? 0) / 8) * 19, 0, 150),
  });
  const chartPointRadius = (module: ModulePriorityView, selected: boolean) =>
    selected ? 7.2 : module.tone === 'danger' ? 6.4 : 5.4;
  const selectedPoint = selectedModule ? chartPoint(selectedModule) : undefined;

  return (
    <section
      id="runtime-static-correlation"
      className="panel correlation-panel"
      data-component="runtime-static-correlation"
      aria-labelledby="correlation-title"
    >
      <PanelHeader kicker="런타임 ↔ 정적 상관" labelId="correlation-title" />
      {points.length === 0 ? (
        <EmptyState
          title={correlationEmptyCopy(props.sourceMode, props.sourceLabel).title}
          description={correlationEmptyCopy(props.sourceMode, props.sourceLabel).description}
          compact
        />
      ) : (
        <svg
          className="correlation-chart"
          viewBox="0 0 360 230"
          role="group"
          aria-labelledby="correlation-chart-title correlation-chart-description"
          data-component="runtime-static-correlation-chart"
          data-slot="chart-viewport"
        >
          <title id="correlation-chart-title">런타임과 정적 위험 산점도</title>
          <desc id="correlation-chart-description">
            각 점은 선택 가능한 모듈입니다. 위로 갈수록 런타임 우선순위가 높고, 오른쪽으로 갈수록
            정적 구조 위험이 높습니다.
          </desc>
          <g data-component="correlation-chart-grid" data-slot="grid-layer">
            {[58, 104, 150].map(y => (
              <line
                key={`grid-y-${y}`}
                className="chart-grid-line"
                x1="42"
                y1={y}
                x2="330"
                y2={y}
              />
            ))}
            {[112, 184, 256].map(x => (
              <line
                key={`grid-x-${x}`}
                className="chart-grid-line"
                x1={x}
                y1="28"
                x2={x}
                y2="190"
              />
            ))}
            <line x1="42" y1="190" x2="330" y2="190" />
            <line x1="42" y1="28" x2="42" y2="190" />
          </g>
          <g data-component="correlation-chart-axis-labels" data-slot="axis-labels">
            <text className="chart-axis-label" x="42" y="216" data-slot="axis-label" data-axis="x">
              모듈 위험 (복잡도 + 테스트 + 마이그레이션)
            </text>
            <text className="chart-axis-label" x="4" y="32" data-slot="axis-label" data-axis="y">
              런타임 위험
            </text>
            {[
              { label: '심각', className: 'critical' },
              { label: '높음', className: 'high' },
              { label: '중간', className: 'medium' },
              { label: '낮음', className: 'low' },
            ].map((level, index) => (
              <text
                key={level.className}
                className={`chart-level-label risk-${level.className}`}
                x={index === 1 ? 16 : index === 3 ? 22 : 8}
                y={[60, 106, 152, 186][index]}
                data-slot="axis-level-label"
                data-axis="y"
              >
                {level.label}
              </text>
            ))}
            {['낮음', '중간', '높음', '심각'].map((label, index) => (
              <text
                key={`x-${label}`}
                className="chart-level-label"
                x={[62, 148, 244, 306][index]}
                y="203"
                data-slot="axis-level-label"
                data-axis="x"
              >
                {label}
              </text>
            ))}
          </g>
          <g data-component="correlation-chart-points" data-slot="point-layer">
            {points.map(module => {
              const { x, y } = chartPoint(module);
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
                  aria-label={`${selected ? '선택된 모듈' : '모듈 선택'} ${module.name}. 런타임 우선순위 ${Math.round(module.priorityScore)}. 정적 불안정도 ${formatNumber(module.instability, 2)}. 모듈 위험 ${moduleRiskLabel(module)}. 정적 상관도 ${formatNumber(correlationStrength(module), 2)}.`}
                  data-component="correlation-chart-point"
                  data-slot="point"
                  data-module-id={module.id}
                  data-selected={selected ? 'true' : 'false'}
                >
                  <circle
                    className={`chart-point tone-${module.tone} ${selected ? 'selected' : ''}`}
                    cx={x}
                    cy={y}
                    r={chartPointRadius(module, selected)}
                    data-slot="point-marker"
                  />
                  {selected && (
                    <text
                      className="chart-selected-label"
                      x={Math.min(x + 9, 216)}
                      y={Math.max(y - 9, 28)}
                      data-slot="selected-label"
                    >
                      {compactChartLabel(module.name)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
          {selectedModule && selectedPoint && selectedSignals && (
            <g
              className="chart-tooltip"
              transform={`translate(${Math.min(selectedPoint.x + 12, 212)} ${Math.max(selectedPoint.y - 18, 38)})`}
              data-component="correlation-chart-tooltip"
              data-slot="tooltip"
              data-module-id={selectedModule.id}
            >
              <rect width="132" height="68" rx="5" />
              <text
                className="chart-tooltip-title"
                x="8"
                y="15"
                data-slot="tooltip-title"
                data-field="module-name"
              >
                {compactChartLabel(selectedModule.name, 22)}
              </text>
              <text x="8" y="29" data-slot="tooltip-field" data-field="runtime-risk">
                런타임: {selectedSignals.riskLabel}
              </text>
              <text x="8" y="42" data-slot="tooltip-field" data-field="module-risk">
                모듈: {moduleRiskLabel(selectedModule)}
              </text>
              <text x="8" y="55" data-slot="tooltip-field" data-field="confidence">
                신뢰도: {selectedSignals.confidenceLabel}
              </text>
              <text x="8" y="66" data-slot="tooltip-field" data-field="context">
                맥락: {selectedSignals.contextLabel}
              </text>
            </g>
          )}
        </svg>
      )}
      <div
        className="chart-insight-card-grid"
        aria-label="런타임 정적 상관 인사이트"
        data-component="correlation-insight-grid"
        data-slot="insight-grid"
      >
        <ChartInsightCard
          title={
            selectedModule
              ? `${correlationBand(correlationStrength(selectedModule))} (${formatNumber(correlationStrength(selectedModule), 2)})`
              : '상관 신호 없음'
          }
          description={
            selectedModule
              ? `Runtime 위험과 정적 위험이 같은 방향으로 상승합니다.`
              : '모듈을 선택하면 runtime/static 상관 근거가 표시됩니다.'
          }
          insightId="correlation-band"
        />
        <ChartInsightCard
          title="우상단 (위험 중첩)"
          description={
            selectedModule
              ? `${compactChartLabel(selectedModule.name, 24)}은 ${selectedSignals?.riskLabel ?? '알 수 없음'} 런타임 / ${moduleRiskLabel(selectedModule)} 구조 위험에 위치합니다.`
              : '우상단 후보를 선택해 상세 evidence와 추천 작업을 연결하세요.'
          }
          insightId="risk-overlap"
        />
      </div>
    </section>
  );
}

function PanelHeader({ kicker, labelId }: { kicker: string; labelId: string }) {
  return (
    <div className="panel-header">
      <p id={labelId} className="section-kicker">
        {kicker}
      </p>
    </div>
  );
}

function ChartInsightCard({
  title,
  description,
  insightId,
}: {
  title: string;
  description: string;
  insightId: string;
}) {
  return (
    <article
      className="chart-insight-card"
      data-component="correlation-insight-card"
      data-slot="insight-card"
      data-insight-id={insightId}
    >
      <strong data-slot="insight-title">{title}</strong>
      <p data-slot="insight-description">{description}</p>
    </article>
  );
}

function EmptyState({
  title,
  description,
  compact = false,
}: {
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

function moduleRowSignals(module: ModulePriorityView, viewModel: ObserverViewModel) {
  const priority = Math.round(module.priorityScore);
  const hasRuntimeEvidence = viewModel.trace.runTraceEventCount > 0;
  const hasContextEvidence = viewModel.context.inspectionStatus !== 'unknown';
  const hasConfidenceEvidence = viewModel.confidence.decision !== 'unknown';
  const contextReadiness = Math.round(
    clamp(
      viewModel.context.readinessScore -
        priority * 0.18 -
        (module.hasCycle ? 6 : 0) +
        (module.testRatio ?? 0) * 8,
    ),
  );
  const confidencePercent = Math.round(
    clamp(
      viewModel.confidence.score * 100 -
        Math.max(0, priority - 60) * 0.35 -
        (module.hasCycle ? 4 : 0),
    ),
  );
  const openCoordinations = viewModel.routing.coordinations.filter(
    coordination => coordination.status === 'open',
  ).length;
  const blockers = Math.min(
    9,
    openCoordinations + (module.hasCycle ? 1 : 0) + ((module.testRatio ?? 0) < 0.3 ? 1 : 0),
  );
  const migrationDebt =
    module.architectureDebtSignal >= 30
      ? '높음'
      : module.architectureDebtSignal >= 15
        ? '중간'
        : '낮음';
  return {
    riskLabel: hasRuntimeEvidence
      ? priority >= 85
        ? '심각'
        : priority >= 65
          ? '높음'
          : priority >= 40
            ? '중간'
            : '낮음'
      : '정적 분석만',
    contextReadiness,
    contextLabel: hasContextEvidence ? `${contextReadiness}%` : 'N/A',
    contextTone: hasContextEvidence ? percentTone(contextReadiness) : 'neutral',
    confidencePercent,
    confidenceLabel: hasConfidenceEvidence ? `${confidencePercent}%` : 'N/A',
    confidenceTone: hasConfidenceEvidence ? percentTone(confidencePercent) : 'neutral',
    blockers,
    migrationDebt,
  };
}

function correlationEmptyCopy(sourceMode: ObserverData['sourceMode'], sourceLabel: string) {
  if (sourceLabel === 'No workspace reports found') {
    return {
      title: '비교할 workspace module이 없습니다.',
      description:
        'refactor-coupling report가 없어 runtime/static correlation을 그리지 않았습니다.',
    };
  }
  if (sourceMode === 'context-report') {
    return {
      title: '정적 module 축이 없습니다.',
      description:
        'context evidence만 로드되어 correlation의 static module risk 축을 계산하지 못했습니다.',
    };
  }
  if (sourceMode === 'empty') {
    return {
      title: '상관관계를 그릴 소스가 없습니다.',
      description: 'workspace report, runtime import, 또는 live socket snapshot을 먼저 로드하세요.',
    };
  }
  return {
    title: '상관관계를 그릴 모듈이 없습니다.',
    description:
      '정적 구조 리포트를 import하거나 workspace analysis를 실행하면 산점도가 생성됩니다.',
  };
}

function moduleRiskLabel(module: ModulePriorityView) {
  if (module.architectureDebtSignal >= 45 || module.hasCycle || (module.testRatio ?? 0) < 0.25)
    return '심각';
  if (module.architectureDebtSignal >= 30 || (module.hotspot ?? 0) >= 5) return '높음';
  if (module.architectureDebtSignal >= 15 || (module.testRatio ?? 0) < 0.5) return '중간';
  return '낮음';
}

function correlationBand(value: number) {
  if (value >= 0.7) return '높은 상관';
  if (value >= 0.45) return '중간 상관';
  return '낮은 상관';
}

function compactChartLabel(label: string, maxLength = 18) {
  return label.length > maxLength ? `${label.slice(0, maxLength - 3)}...` : label;
}

function percentTone(value: number): Tone {
  if (value >= 75) return 'good';
  if (value >= 50) return 'warn';
  return 'danger';
}

function correlationStrength(module: ModulePriorityView) {
  return clamp(
    (module.instability ?? 0) * 0.55 +
      Math.min(1, (module.fanOut ?? 0) / 32) * 0.25 +
      Math.min(1, module.priorityScore / 100) * 0.2,
    0,
    1,
  );
}

function formatNumber(value: number | undefined, digits: number): string {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : '-';
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}
