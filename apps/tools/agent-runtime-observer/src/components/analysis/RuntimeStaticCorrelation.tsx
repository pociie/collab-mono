import { useMemo, useSyncExternalStore } from 'react';
import type { ModulePriorityView, ObserverData, ObserverViewModel } from '../../observerModel';
import { RuntimeCorrelationAlternateRecipeView } from './runtime-correlation/RuntimeCorrelationAlternateRecipeView';
import {
  createRuntimeCorrelationReadModel,
  type RuntimeCorrelationReadModel,
} from './runtime-correlation/runtimeCorrelationReadModel';
import { RUNTIME_CORRELATION_RECIPE_IDS } from './runtime-correlation/runtimeCorrelationRecipeRegistry';
import {
  createRuntimeCorrelationRecipePreviewStore,
  type RuntimeCorrelationRecipePreviewStore,
} from './runtime-correlation/runtimeCorrelationRecipePreviewStore';

type RuntimeStaticCorrelationProps = {
  modules: ModulePriorityView[];
  viewModel: ObserverViewModel;
  sourceMode: ObserverData['sourceMode'];
  sourceLabel: string;
  selectedModuleId?: string;
  recipePreviewStore: RuntimeCorrelationRecipePreviewStore;
  onSelectModule(id: string): void;
};

export function RuntimeStaticCorrelation(props: RuntimeStaticCorrelationProps) {
  const readModel = createRuntimeCorrelationReadModel({
    modules: props.modules,
    viewModel: props.viewModel,
    sourceMode: props.sourceMode,
    sourceLabel: props.sourceLabel,
    selectedModuleId: props.selectedModuleId,
  });

  return (
    <RuntimeCorrelationRecipeRenderer
      readModel={readModel}
      recipePreviewStore={props.recipePreviewStore}
      onSelectModule={props.onSelectModule}
    />
  );
}

export function RuntimeStaticCorrelationScatter({
  readModel,
  onSelectModule,
}: {
  readModel: RuntimeCorrelationReadModel;
  onSelectModule(id: string): void;
}) {
  const recipePreviewStore = useMemo(createRuntimeCorrelationRecipePreviewStore, []);
  return (
    <RuntimeCorrelationRecipeRenderer
      readModel={readModel}
      recipePreviewStore={recipePreviewStore}
      onSelectModule={onSelectModule}
    />
  );
}

export function RuntimeCorrelationRecipeRenderer({
  readModel,
  recipePreviewStore,
  onSelectModule,
}: {
  readModel: RuntimeCorrelationReadModel;
  recipePreviewStore: RuntimeCorrelationRecipePreviewStore;
  onSelectModule(id: string): void;
}) {
  const recipePreview = useSyncExternalStore(
    recipePreviewStore.subscribe,
    recipePreviewStore.getSnapshot,
    recipePreviewStore.getSnapshot,
  );
  return (
    <section
      id="runtime-static-correlation"
      className="panel correlation-panel"
      data-component="runtime-static-correlation"
      data-active-recipe-id={recipePreview.recipeId}
      aria-labelledby="correlation-title"
    >
      <PanelHeader kicker="런타임 ↔ 정적 상관" labelId="correlation-title" />
      {readModel.emptyState ? (
        <EmptyState
          title={readModel.emptyState.title}
          description={readModel.emptyState.description}
          compact
        />
      ) : recipePreview.recipeId === RUNTIME_CORRELATION_RECIPE_IDS.scatter ? (
        <svg
          className="correlation-chart"
          viewBox="0 0 360 230"
          role="group"
          aria-labelledby="correlation-chart-title correlation-chart-description"
          data-component="runtime-static-correlation-chart"
          data-slot="chart-viewport"
          data-recipe-id={RUNTIME_CORRELATION_RECIPE_IDS.scatter}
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
            {readModel.points.map(point => {
              return (
                <g
                  key={point.id}
                  role="button"
                  tabIndex={0}
                  className="chart-point-button"
                  aria-pressed={point.selected}
                  onClick={() => onSelectModule(point.id)}
                  onKeyDown={event => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelectModule(point.id);
                    }
                  }}
                  aria-label={point.ariaLabel}
                  data-component="correlation-chart-point"
                  data-slot="point"
                  data-module-id={point.id}
                  data-selected={point.selected ? 'true' : 'false'}
                >
                  <circle
                    className={`chart-point tone-${point.tone} ${point.selected ? 'selected' : ''}`}
                    cx={point.x}
                    cy={point.y}
                    r={point.radius}
                    data-slot="point-marker"
                  />
                  {point.selected && point.selectedLabel && (
                    <text
                      className="chart-selected-label"
                      x={Math.min(point.x + 9, 216)}
                      y={Math.max(point.y - 9, 28)}
                      data-slot="selected-label"
                    >
                      {point.selectedLabel}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
          {readModel.tooltip && (
            <g
              className="chart-tooltip"
              transform={readModel.tooltip.transform}
              data-component="correlation-chart-tooltip"
              data-slot="tooltip"
              data-module-id={readModel.tooltip.moduleId}
            >
              <rect width="132" height="68" rx="5" />
              <text
                className="chart-tooltip-title"
                x="8"
                y="15"
                data-slot="tooltip-title"
                data-field="module-name"
              >
                {readModel.tooltip.title}
              </text>
              <text x="8" y="29" data-slot="tooltip-field" data-field="runtime-risk">
                런타임: {readModel.tooltip.fields.runtimeRisk}
              </text>
              <text x="8" y="42" data-slot="tooltip-field" data-field="module-risk">
                모듈: {readModel.tooltip.fields.moduleRisk}
              </text>
              <text x="8" y="55" data-slot="tooltip-field" data-field="confidence">
                신뢰도: {readModel.tooltip.fields.confidence}
              </text>
              <text x="8" y="66" data-slot="tooltip-field" data-field="context">
                맥락: {readModel.tooltip.fields.context}
              </text>
            </g>
          )}
        </svg>
      ) : (
        <RuntimeCorrelationAlternateRecipeView
          recipeId={recipePreview.recipeId}
          props={recipePreview.props}
          readModel={readModel}
          onSelectModule={onSelectModule}
        />
      )}
      <div
        className="chart-insight-card-grid"
        aria-label="런타임 정적 상관 인사이트"
        data-component="correlation-insight-grid"
        data-slot="insight-grid"
      >
        <ChartInsightCard
          title={readModel.insights[0].title}
          description={readModel.insights[0].description}
          insightId={readModel.insights[0].id}
        />
        <ChartInsightCard
          title={readModel.insights[1].title}
          description={readModel.insights[1].description}
          insightId={readModel.insights[1].id}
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
