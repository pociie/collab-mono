import type {
  ModulePriorityView,
  ModuleRiskFilter,
  ModuleSortKey,
  ObserverViewModel,
  SortDirection,
  Tone,
} from '../../observerModel';

type ModulePriorityTableProps = {
  filteredModules: ModulePriorityView[];
  moduleRiskFilter: ModuleRiskFilter;
  moduleSortKey: ModuleSortKey;
  moduleSortDirection: SortDirection;
  selectedModuleId?: string;
  viewModel: ObserverViewModel;
  onModuleRiskFilterChange(filter: ModuleRiskFilter): void;
  onModuleSortChange(key: ModuleSortKey, direction: SortDirection): void;
  onResetModuleControls(): void;
  onSelectModule(id: string): void;
};

const RISK_FILTER_OPTIONS: Array<{ value: ModuleRiskFilter; label: string }> = [
  { value: 'all', label: '전체 위험' },
  { value: 'high', label: '높음' },
  { value: 'medium', label: '중간' },
  { value: 'low', label: '낮음' },
];

const SORT_OPTIONS: Array<{ value: ModuleSortKey; label: string }> = [
  { value: 'priority', label: '우선순위' },
  { value: 'module', label: '모듈' },
  { value: 'fanIn', label: 'Fan-in' },
  { value: 'fanOut', label: 'Fan-out' },
  { value: 'cycles', label: '순환' },
  { value: 'hotspot', label: 'Hotspot' },
  { value: 'testRatio', label: '테스트 비율' },
  { value: 'migrationDebt', label: '전환 부채' },
];

export function ModulePriorityTable(props: ModulePriorityTableProps) {
  const rows = props.filteredModules.slice(0, 12);
  return (
    <section
      id="module-priority"
      className="panel module-priority-table-panel"
      data-component="module-priority-table"
      aria-labelledby="module-priority-title"
    >
      <div className="module-priority-header">
        <div>
          <p id="module-priority-title" className="section-kicker">
            모듈 우선순위
          </p>
          <strong>{props.filteredModules.length}개 모듈 정렬됨</strong>
        </div>
        <div className="module-summary-strip" aria-label="모듈 우선순위 요약">
          {props.viewModel.refactor.summary.map(item => (
            <article key={item.id} className={`module-summary-card tone-${item.tone}`}>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </article>
          ))}
        </div>
      </div>
      <div className="module-filter-row" data-component="module-filter-row">
        <span data-slot="module-filter-count">{props.filteredModules.length}개 표시</span>
        <label>
          <span>위험</span>
          <select
            value={props.moduleRiskFilter}
            onChange={event =>
              props.onModuleRiskFilterChange(event.target.value as ModuleRiskFilter)
            }
          >
            {RISK_FILTER_OPTIONS.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>정렬</span>
          <select
            value={props.moduleSortKey}
            onChange={event =>
              props.onModuleSortChange(
                event.target.value as ModuleSortKey,
                props.moduleSortDirection,
              )
            }
          >
            {SORT_OPTIONS.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="module-sort-direction"
          onClick={() =>
            props.onModuleSortChange(
              props.moduleSortKey,
              props.moduleSortDirection === 'desc' ? 'asc' : 'desc',
            )
          }
        >
          {props.moduleSortDirection === 'desc' ? '내림차순' : '오름차순'}
        </button>
        <button
          type="button"
          className="module-reset-control"
          onClick={props.onResetModuleControls}
        >
          초기화
        </button>
      </div>
      <div className="module-table-viewport" data-component="module-table-viewport">
        <div
          className="module-table-grid module-table"
          data-component="module-table-grid"
          role="table"
          aria-label="모듈 리팩터링 우선순위 표"
          aria-describedby="module-priority-title"
        >
          <div className="module-table-head" data-component="module-table-head" role="row">
            {[
              '#',
              '모듈',
              '위험',
              '맥락',
              '신뢰도',
              '조율',
              'In',
              'Out',
              '순환',
              '핫스팟',
              '테스트',
              '부채',
              '작업',
            ].map(label => (
              <span key={label} role="columnheader">
                {label}
              </span>
            ))}
          </div>
          <div className="module-table-body" data-component="module-table-body" role="rowgroup">
            {rows.length > 0 ? (
              rows.map((module, index) => {
                const signals = moduleRowSignals(module, props.viewModel);
                const selected = module.id === props.selectedModuleId;
                return (
                  <button
                    key={module.id}
                    type="button"
                    className={`module-table-row module-name-button tone-${module.tone}${selected ? ' selected' : ''}`}
                    data-component="module-table-row"
                    data-module-id={module.id}
                    data-selected={selected ? 'true' : 'false'}
                    role="row"
                    aria-label={`${module.name}. Priority ${Math.round(module.priorityScore)}. Runtime risk ${signals.riskLabel}. Test ratio ${formatPercent(module.testRatio)}. Recommended action ${module.recommendedAction}.`}
                    aria-pressed={selected}
                    aria-selected={selected}
                    onClick={() => props.onSelectModule(module.id)}
                  >
                    <span className="module-rank-cell" data-slot="module-rank" role="cell">
                      {index + 1}
                    </span>
                    <span
                      className="module-identity-cell"
                      data-component="module-identity-cell"
                      role="cell"
                    >
                      <strong data-slot="module-primary">{module.name}</strong>
                      <em data-slot="module-secondary">{module.path ?? module.id}</em>
                    </span>
                    <Badge
                      value={signals.riskLabel}
                      tone={module.tone}
                      slotName="module-runtime-risk"
                    />
                    <Metric
                      value={signals.contextLabel}
                      tone={signals.contextTone}
                      slotName="module-context"
                    />
                    <Metric
                      value={signals.confidenceLabel}
                      tone={signals.confidenceTone}
                      slotName="module-confidence"
                    />
                    <Metric
                      value={String(signals.blockers)}
                      tone={signals.blockers > 0 ? 'warn' : 'good'}
                      slotName="module-coordination"
                    />
                    <Metric value={String(module.fanIn ?? 0)} slotName="module-fan-in" />
                    <Metric value={String(module.fanOut ?? 0)} slotName="module-fan-out" />
                    <Metric
                      value={module.hasCycle ? '있음' : '없음'}
                      tone={module.hasCycle ? 'danger' : 'good'}
                      slotName="module-cycles"
                    />
                    <Metric value={String(module.hotspot ?? 0)} slotName="module-hotspot" />
                    <Metric
                      value={formatPercent(module.testRatio)}
                      tone={(module.testRatio ?? 1) < 0.3 ? 'danger' : 'good'}
                      slotName="module-test-ratio"
                    />
                    <Metric
                      value={String(Math.round(module.architectureDebtSignal))}
                      tone={module.architectureDebtSignal >= 30 ? 'warn' : 'good'}
                      slotName="module-migration-debt"
                    />
                    <span
                      className="module-action-cell"
                      data-slot="module-recommended-action"
                      role="cell"
                    >
                      {module.recommendedAction}
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="module-table-empty" data-component="module-table-empty">
                <strong>표시할 모듈이 없습니다.</strong>
                <span>
                  workspace analysis 또는 static module report import 후 모듈 우선순위가 표시됩니다.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Badge({ value, tone, slotName }: { value: string; tone: Tone; slotName: string }) {
  return (
    <span className={`module-risk-badge tone-${tone}`} data-slot={slotName} role="cell">
      {value}
    </span>
  );
}

function Metric({ value, tone, slotName }: { value: string; tone?: Tone; slotName: string }) {
  return (
    <span
      className={tone ? `module-table-metric tone-${tone}` : 'module-table-metric'}
      data-slot={slotName}
      role="cell"
    >
      {value}
    </span>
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
  const blockers = Math.min(
    9,
    viewModel.routing.coordinations.filter(coordination => coordination.status === 'open').length +
      (module.hasCycle ? 1 : 0) +
      ((module.testRatio ?? 0) < 0.3 ? 1 : 0),
  );
  return {
    riskLabel: hasRuntimeEvidence
      ? priority >= 85
        ? '심각'
        : priority >= 65
          ? '높음'
          : priority >= 40
            ? '중간'
            : '낮음'
      : '정적',
    contextLabel: hasContextEvidence ? `${contextReadiness}%` : 'N/A',
    contextTone: hasContextEvidence ? percentTone(contextReadiness) : 'neutral',
    confidenceLabel: hasConfidenceEvidence ? `${confidencePercent}%` : 'N/A',
    confidenceTone: hasConfidenceEvidence ? percentTone(confidencePercent) : 'neutral',
    blockers,
  };
}

function percentTone(value: number): Tone {
  if (value >= 75) return 'good';
  if (value >= 50) return 'warn';
  return 'danger';
}

function formatPercent(value: number | undefined) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '-';
  return `${Math.round(value * 100)}%`;
}

function clamp(value: number, min = 0, max = 100) {
  return Math.min(max, Math.max(min, value));
}
