import {
  RUNTIME_CORRELATION_RECIPE_IDS,
  type RuntimeCorrelationRecipeId,
  type RuntimeCorrelationRecipePropValue,
} from './runtimeCorrelationRecipeRegistry';
import type {
  RuntimeCorrelationPointReadModel,
  RuntimeCorrelationReadModel,
} from './runtimeCorrelationReadModel';

export function RuntimeCorrelationAlternateRecipeView({
  recipeId,
  props,
  readModel,
  onSelectModule,
}: {
  recipeId: RuntimeCorrelationRecipeId;
  props: Readonly<Record<string, RuntimeCorrelationRecipePropValue>>;
  readModel: RuntimeCorrelationReadModel;
  onSelectModule(id: string): void;
}) {
  if (recipeId === RUNTIME_CORRELATION_RECIPE_IDS.bubble) {
    return (
      <BubbleRecipeView
        readModel={readModel}
        magnitude={String(props.magnitude)}
        onSelectModule={onSelectModule}
      />
    );
  }
  if (recipeId === RUNTIME_CORRELATION_RECIPE_IDS.heatmap) {
    return (
      <HeatmapRecipeView
        readModel={readModel}
        binCount={Number(props.binCount)}
        cellSummary={String(props.cellSummary)}
        onSelectModule={onSelectModule}
      />
    );
  }
  if (recipeId === RUNTIME_CORRELATION_RECIPE_IDS.smallMultiples) {
    return (
      <SmallMultiplesRecipeView
        readModel={readModel}
        facet={String(props.facet)}
        onSelectModule={onSelectModule}
      />
    );
  }
  return (
    <TableHybridRecipeView
      readModel={readModel}
      emphasis={String(props.emphasis)}
      onSelectModule={onSelectModule}
    />
  );
}

function BubbleRecipeView({
  readModel,
  magnitude,
  onSelectModule,
}: {
  readModel: RuntimeCorrelationReadModel;
  magnitude: string;
  onSelectModule(id: string): void;
}) {
  const values = readModel.points.map(point => magnitudeValue(point, magnitude));
  const maximum = Math.max(1, ...values);
  return (
    <svg
      className="correlation-chart correlation-recipe-bubble"
      viewBox="0 0 360 230"
      role="group"
      aria-labelledby="correlation-bubble-title correlation-bubble-description"
      data-component="runtime-static-correlation-chart"
      data-recipe-id={RUNTIME_CORRELATION_RECIPE_IDS.bubble}
    >
      <title id="correlation-bubble-title">런타임 정적 위험 버블 차트</title>
      <desc id="correlation-bubble-description">
        모든 모듈을 기존 상관 좌표에 유지하고 버블 크기로 {magnitudeLabel(magnitude)} 값을
        표현합니다.
      </desc>
      <ChartAxes />
      {readModel.points.map(point => {
        const radius = 5 + Math.sqrt(magnitudeValue(point, magnitude) / maximum) * 10;
        return (
          <SelectableSvgPoint
            key={point.id}
            point={point}
            onSelectModule={onSelectModule}
          >
            <circle
              className={`chart-point correlation-bubble tone-${point.tone} ${point.selected ? 'selected' : ''}`}
              cx={point.x}
              cy={point.y}
              r={point.selected ? radius + 2 : radius}
              data-slot="bubble-marker"
            />
          </SelectableSvgPoint>
        );
      })}
    </svg>
  );
}

function HeatmapRecipeView({
  readModel,
  binCount,
  cellSummary,
  onSelectModule,
}: {
  readModel: RuntimeCorrelationReadModel;
  binCount: number;
  cellSummary: string;
  onSelectModule(id: string): void;
}) {
  const bins = createHeatmapBins(readModel.points, binCount);
  const maximumCount = Math.max(1, ...bins.map(bin => bin.points.length));
  const cellWidth = 288 / binCount;
  const cellHeight = 162 / binCount;
  return (
    <svg
      className="correlation-chart correlation-recipe-heatmap"
      viewBox="0 0 360 230"
      role="group"
      aria-labelledby="correlation-heatmap-title correlation-heatmap-description"
      data-component="runtime-static-correlation-chart"
      data-recipe-id={RUNTIME_CORRELATION_RECIPE_IDS.heatmap}
    >
      <title id="correlation-heatmap-title">런타임 정적 위험 밀도 히트맵</title>
      <desc id="correlation-heatmap-description">
        모든 모듈을 {binCount} 곱하기 {binCount} 상관 구간에 배치하고{' '}
        {cellSummary === 'max-risk' ? '최대 위험' : '모듈 수'}를 셀 강도로 표현합니다.
      </desc>
      {bins.map(bin => {
        const maxRisk = Math.max(0, ...bin.points.map(point => point.priorityScore));
        const intensity =
          cellSummary === 'max-risk' ? maxRisk / 100 : bin.points.length / maximumCount;
        const x = 42 + bin.xIndex * cellWidth;
        const y = 28 + bin.yIndex * cellHeight;
        return (
          <g
            key={`${bin.xIndex}:${bin.yIndex}`}
            role="group"
            aria-label={`${bin.points.length}개 모듈. ${bin.points.map(point => point.name).join(', ') || '비어 있음'}`}
            data-component="correlation-heatmap-cell"
            data-count={bin.points.length}
          >
            <rect
              className="correlation-heatmap-cell"
              x={x + 1}
              y={y + 1}
              width={Math.max(0, cellWidth - 2)}
              height={Math.max(0, cellHeight - 2)}
              opacity={0.12 + intensity * 0.72}
              rx="3"
            />
            {bin.points.map((point, index) => (
              <SelectableSvgPoint
                key={point.id}
                point={point}
                onSelectModule={onSelectModule}
              >
                <circle
                  className={`correlation-heatmap-point tone-${point.tone}`}
                  cx={x + 8 + (index % 4) * 7}
                  cy={y + 9 + Math.floor(index / 4) * 7}
                  r={point.selected ? 3.2 : 2.2}
                  data-slot="heatmap-module-marker"
                />
              </SelectableSvgPoint>
            ))}
          </g>
        );
      })}
      <ChartAxes />
    </svg>
  );
}

function SmallMultiplesRecipeView({
  readModel,
  facet,
  onSelectModule,
}: {
  readModel: RuntimeCorrelationReadModel;
  facet: string;
  onSelectModule(id: string): void;
}) {
  const groups = groupPoints(readModel.points, facet);
  return (
    <div
      className="correlation-recipe-grid"
      role="group"
      aria-label={`런타임 정적 위험 소형 다중 차트. ${facetLabel(facet)} 기준`}
      data-component="runtime-static-correlation-chart"
      data-recipe-id={RUNTIME_CORRELATION_RECIPE_IDS.smallMultiples}
    >
      {groups.map(group => (
        <section
          key={group.id}
          className="correlation-recipe-facet"
          aria-labelledby={`correlation-facet-${group.id}`}
        >
          <strong id={`correlation-facet-${group.id}`}>
            {group.label} · {group.points.length}
          </strong>
          <div className="correlation-recipe-facet-points">
            {group.points.map(point => (
              <button
                key={point.id}
                type="button"
                className={`correlation-recipe-module tone-${point.tone}`}
                aria-pressed={point.selected}
                aria-label={point.ariaLabel}
                data-module-id={point.id}
                onClick={() => onSelectModule(point.id)}
              >
                <span>{point.name}</span>
                <em>{Math.round(point.priorityScore)}</em>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function TableHybridRecipeView({
  readModel,
  emphasis,
  onSelectModule,
}: {
  readModel: RuntimeCorrelationReadModel;
  emphasis: string;
  onSelectModule(id: string): void;
}) {
  return (
    <div
      className="correlation-recipe-table-wrap"
      role="group"
      aria-label={`런타임 정적 위험 표 혼합 보기. ${emphasisLabel(emphasis)} 강조`}
      data-component="runtime-static-correlation-chart"
      data-recipe-id={RUNTIME_CORRELATION_RECIPE_IDS.tableHybrid}
    >
      <table className="correlation-recipe-table">
        <thead>
          <tr>
            <th scope="col">모듈</th>
            <th scope="col">상관</th>
            <th scope="col">우선</th>
            <th scope="col">부채</th>
          </tr>
        </thead>
        <tbody>
          {readModel.points.map(point => (
            <tr key={point.id} data-selected={point.selected ? 'true' : 'false'}>
              <th scope="row">
                <button
                  type="button"
                  aria-pressed={point.selected}
                  aria-label={point.ariaLabel}
                  data-module-id={point.id}
                  onClick={() => onSelectModule(point.id)}
                >
                  {point.name}
                </button>
              </th>
              <td data-emphasized={emphasis === 'correlation'}>
                {point.correlationStrength.toFixed(2)}
              </td>
              <td data-emphasized={emphasis === 'priority'}>
                {Math.round(point.priorityScore)}
              </td>
              <td data-emphasized={emphasis === 'architectureDebtSignal'}>
                {Math.round(point.architectureDebtSignal)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SelectableSvgPoint({
  point,
  onSelectModule,
  children,
}: {
  point: RuntimeCorrelationPointReadModel;
  onSelectModule(id: string): void;
  children: React.ReactNode;
}) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={point.selected}
      aria-label={point.ariaLabel}
      data-module-id={point.id}
      data-selected={point.selected ? 'true' : 'false'}
      onClick={() => onSelectModule(point.id)}
      onKeyDown={event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelectModule(point.id);
        }
      }}
    >
      {children}
    </g>
  );
}

function ChartAxes() {
  return (
    <g aria-hidden="true" className="correlation-recipe-axes">
      {[58, 104, 150].map(y => (
        <line key={`grid-y-${y}`} x1="42" y1={y} x2="330" y2={y} />
      ))}
      {[112, 184, 256].map(x => (
        <line key={`grid-x-${x}`} x1={x} y1="28" x2={x} y2="190" />
      ))}
      <line x1="42" y1="190" x2="330" y2="190" />
      <line x1="42" y1="28" x2="42" y2="190" />
      <text x="42" y="216">정적 구조 위험</text>
      <text x="4" y="32">런타임 위험</text>
    </g>
  );
}

function magnitudeValue(point: RuntimeCorrelationPointReadModel, magnitude: string) {
  if (magnitude === 'hotspot') return point.hotspot;
  if (magnitude === 'fanOut') return point.fanOut;
  return point.architectureDebtSignal;
}

function magnitudeLabel(magnitude: string) {
  if (magnitude === 'hotspot') return '핫스팟';
  if (magnitude === 'fanOut') return 'fan-out';
  return '아키텍처 부채';
}

function createHeatmapBins(points: RuntimeCorrelationPointReadModel[], binCount: number) {
  const bins = Array.from({ length: binCount * binCount }, (_, index) => ({
    xIndex: index % binCount,
    yIndex: Math.floor(index / binCount),
    points: [] as RuntimeCorrelationPointReadModel[],
  }));
  for (const point of points) {
    const xIndex = clampIndex(Math.floor(((point.x - 42) / 288) * binCount), binCount);
    const yIndex = clampIndex(Math.floor(((point.y - 28) / 162) * binCount), binCount);
    bins[yIndex * binCount + xIndex]?.points.push(point);
  }
  return bins;
}

function clampIndex(value: number, count: number) {
  return Math.max(0, Math.min(count - 1, value));
}

function groupPoints(points: RuntimeCorrelationPointReadModel[], facet: string) {
  const groups = new Map<string, RuntimeCorrelationPointReadModel[]>();
  for (const point of points) {
    const key =
      facet === 'cycle'
        ? point.hasCycle
          ? 'cycle'
          : 'acyclic'
        : facet === 'test-coverage'
          ? point.testRatio < 0.3
            ? 'low'
            : point.testRatio < 0.65
              ? 'medium'
              : 'high'
          : point.tone;
    groups.set(key, [...(groups.get(key) ?? []), point]);
  }
  return [...groups.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([id, groupedPoints]) => ({
      id,
      label: facetGroupLabel(facet, id),
      points: groupedPoints,
    }));
}

function facetGroupLabel(facet: string, id: string) {
  if (facet === 'cycle') return id === 'cycle' ? '순환 있음' : '순환 없음';
  if (facet === 'test-coverage') {
    if (id === 'low') return '낮은 테스트';
    if (id === 'medium') return '중간 테스트';
    return '높은 테스트';
  }
  if (id === 'danger') return '높은 위험';
  if (id === 'warn') return '주의';
  return '안정';
}

function facetLabel(facet: string) {
  if (facet === 'cycle') return '순환';
  if (facet === 'test-coverage') return '테스트 커버리지';
  return '위험 톤';
}

function emphasisLabel(emphasis: string) {
  if (emphasis === 'priority') return '우선순위';
  if (emphasis === 'architectureDebtSignal') return '아키텍처 부채';
  return '상관도';
}
