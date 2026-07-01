import { useMemo, useState } from 'react';
import { SourceButton } from '../detail/SourcePreview';
import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';
import { DataTable, EmptyTableRow } from '../primitives/DataTable';
import { MetricTile } from '../primitives/MetricTile';
import { Toolbar } from '../primitives/Toolbar';

export type RefactorMetricStatus = 'pass' | 'warn' | 'fail' | 'not_configured';
export type RefactorBoundarySource = 'module-boundary-map' | 'workspace-discovered' | string;
export type FitnessFilter = 'all' | 'configured' | 'missing' | RefactorMetricStatus;

type RefactorModuleMetric = {
  id: string;
  layer: string;
  root: string;
  packageName?: string;
  workspaceName?: string;
  boundarySource: RefactorBoundarySource;
  hasFitness: boolean;
  packageScripts: string[];
  fileCount: number;
  generatedSourceFileCount?: number;
  sourceLineCount: number;
  testFileCount?: number;
  domainFileCount?: number;
  applicationFileCount?: number;
  adapterFileCount?: number;
  fanIn: number;
  fanOut: number;
  instability: number;
  circularDependencyCount: number;
  forbiddenDependencyCount: number;
  encapsulationViolationCount: number;
  deprecatedAliasCount: number;
  compatibilityWrapperCount: number;
  hotspotCount: number;
  fitnessStatus: RefactorMetricStatus;
  score: number;
};

type RefactorHotspot = {
  file: string;
  moduleId: string;
  reason: string;
  severity: 'info' | 'warning' | 'blocking';
  value: number;
  threshold: number;
  suggestion: string;
};

type RefactorFitnessResult = {
  id: string;
  moduleId: string;
  status: RefactorMetricStatus;
  command: string;
  summary: string;
  durationMs: number;
};

type RefactorMetricsReport = {
  generatedAt: string;
  summary: {
    moduleCount: number;
    officialBoundaryCount?: number;
    discoveredWorkspaceCount?: number;
    modulesWithFitnessCount?: number;
    modulesMissingFitnessCount?: number;
    generatedSourceFileCount?: number;
    averageScore: number;
    failCount: number;
    warnCount: number;
    cycleCount: number;
    forbiddenDependencyCount: number;
    encapsulationViolationCount: number;
    hotspotCount: number;
    blockingHotspotCount: number;
    fitnessFailureCount?: number;
    fitnessWarningCount?: number;
    baselineRegressionCount?: number;
  };
  modules: RefactorModuleMetric[];
  hotspots: RefactorHotspot[];
  cycles: Array<{ kind?: string; modules: string[]; files: string[]; severity: string }>;
  fitness: RefactorFitnessResult[];
};

type RefactorGuidance = {
  id: string;
  priority: 'now' | 'next' | 'watch';
  source?: string;
  title: string;
  detail: string;
  action: string;
};

type ModuleSort = 'risk-desc' | 'score-asc' | 'fanout-desc' | 'loc-desc' | 'module-asc';

function scoreTone(score: number): 'good' | 'warn' | 'neutral' {
  if (score >= 85) return 'good';
  if (score < 70) return 'warn';
  return 'neutral';
}

function statusTone(status: RefactorMetricStatus | undefined): 'good' | 'warn' | 'neutral' {
  if (status === 'pass') return 'good';
  if (status === 'fail' || status === 'warn') return 'warn';
  return 'neutral';
}

function percent(value: number | undefined): string {
  if (typeof value !== 'number') return '0%';
  return `${Math.round(value * 100)}%`;
}

function ratio(numerator: number | undefined, denominator: number | undefined): string {
  if (!numerator || !denominator) return '0%';
  return `${Math.round((numerator / denominator) * 100)}%`;
}

function statusLabel(status: RefactorMetricStatus | undefined): string {
  if (status === 'not_configured') return 'not configured';
  return status ?? '-';
}

function sourceLabel(source: RefactorBoundarySource | undefined): string {
  if (source === 'module-boundary-map') return 'boundary map';
  if (source === 'workspace-discovered') return 'workspace';
  return source ?? '-';
}

function moduleFitnessStatus(module: RefactorModuleMetric): RefactorMetricStatus {
  return module.hasFitness ? module.fitnessStatus : 'not_configured';
}

function guidanceTone(priority: RefactorGuidance['priority']): 'good' | 'warn' | 'neutral' {
  if (priority === 'watch') return 'good';
  if (priority === 'now') return 'warn';
  return 'neutral';
}

function moduleRiskCount(module: RefactorModuleMetric): number {
  return module.circularDependencyCount +
    module.forbiddenDependencyCount +
    module.encapsulationViolationCount +
    module.hotspotCount;
}

function moduleSearchText(module: RefactorModuleMetric): string {
  return [
    module.id,
    module.layer,
    module.root,
    module.packageName,
    module.workspaceName,
    module.boundarySource,
    ...module.packageScripts,
  ].filter(Boolean).join(' ').toLowerCase();
}

function sortModules(modules: RefactorModuleMetric[], sort: ModuleSort): RefactorModuleMetric[] {
  return [...modules].sort((left, right) => {
    if (sort === 'score-asc') return left.score - right.score || left.id.localeCompare(right.id);
    if (sort === 'fanout-desc') return right.fanOut - left.fanOut || left.id.localeCompare(right.id);
    if (sort === 'loc-desc') return right.sourceLineCount - left.sourceLineCount || left.id.localeCompare(right.id);
    if (sort === 'module-asc') return left.id.localeCompare(right.id);
    return moduleRiskCount(right) - moduleRiskCount(left) || left.score - right.score || left.id.localeCompare(right.id);
  });
}

export function RefactorQualityWorkspace({
  refactorReport,
  refactorError,
  refactorGuidance,
  sortedModules,
  visibleFitness,
  visibleHotspots,
  layerOptions,
  layerFilter,
  fitnessFilter,
  fitnessCoverage,
  onLayerFilterChange,
  onFitnessFilterChange,
  onOpenSourcePreview,
}: {
  refactorReport: RefactorMetricsReport | null;
  refactorError: string;
  refactorGuidance: RefactorGuidance[];
  sortedModules: RefactorModuleMetric[];
  visibleFitness: RefactorFitnessResult[];
  visibleHotspots: RefactorHotspot[];
  layerOptions: string[];
  layerFilter: string;
  fitnessFilter: FitnessFilter;
  fitnessCoverage: string;
  onLayerFilterChange: (layer: string) => void;
  onFitnessFilterChange: (filter: FitnessFilter) => void;
  onOpenSourcePreview: (path: string) => void;
}) {
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [moduleQuery, setModuleQuery] = useState('');
  const [moduleSort, setModuleSort] = useState<ModuleSort>('risk-desc');
  const refactorSummary = refactorReport?.summary;
  const visibleModules = useMemo(() => {
    const query = moduleQuery.trim().toLowerCase();
    const filtered = query
      ? sortedModules.filter(module => moduleSearchText(module).includes(query))
      : sortedModules;
    return sortModules(filtered, moduleSort);
  }, [moduleQuery, moduleSort, sortedModules]);
  const selectedModule = useMemo(() => (
    visibleModules.find(module => module.id === selectedModuleId) ?? visibleModules[0]
  ), [selectedModuleId, visibleModules]);
  const selectedHotspots = useMemo(() => (
    selectedModule
      ? (refactorReport?.hotspots ?? []).filter(hotspot => hotspot.moduleId === selectedModule.id).slice(0, 6)
      : []
  ), [refactorReport?.hotspots, selectedModule]);
  const selectedFitness = useMemo(() => (
    selectedModule
      ? (refactorReport?.fitness ?? []).filter(result => result.moduleId === selectedModule.id).slice(0, 4)
      : []
  ), [refactorReport?.fitness, selectedModule]);
  const selectedCycles = useMemo(() => (
    selectedModule
      ? (refactorReport?.cycles ?? []).filter(cycle => cycle.modules.includes(selectedModule.id)).slice(0, 3)
      : []
  ), [refactorReport?.cycles, selectedModule]);

  return (
    <section id="refactor-quality" className="panel observerBand">
      <div className="panelHeader">
        <div>
          <p className="eyebrow">Refactor Quality</p>
          <h2>Coupling, Fitness & Migration</h2>
        </div>
        <Badge variant="route">
          {refactorReport?.generatedAt ? new Date(refactorReport.generatedAt).toLocaleTimeString('ko-KR') : 'no-report'}
        </Badge>
      </div>
      {refactorError ? <p className="errorBanner">{refactorError}</p> : null}
      <section className="grid refactorStats">
        <MetricTile label="Refactor Score" value={refactorSummary?.averageScore} tone={scoreTone(refactorSummary?.averageScore ?? 0)} />
        <MetricTile label="Modules" value={refactorSummary?.moduleCount} />
        <MetricTile label="Fitness Coverage" value={fitnessCoverage} tone={(refactorSummary?.modulesMissingFitnessCount ?? 0) ? 'warn' : 'good'} />
        <MetricTile label="Boundary Map" value={refactorSummary?.officialBoundaryCount ?? 0} tone="good" />
        <MetricTile label="Discovered" value={refactorSummary?.discoveredWorkspaceCount ?? 0} tone={refactorSummary?.discoveredWorkspaceCount ? 'warn' : 'good'} />
        <MetricTile label="Missing Fitness" value={refactorSummary?.modulesMissingFitnessCount ?? 0} tone={refactorSummary?.modulesMissingFitnessCount ? 'warn' : 'good'} />
        <MetricTile label="Generated Ignored" value={refactorSummary?.generatedSourceFileCount ?? 0} />
        <MetricTile label="Cycles" value={refactorSummary?.cycleCount} tone={refactorSummary?.cycleCount ? 'warn' : 'good'} />
        <MetricTile label="Encapsulation" value={refactorSummary?.encapsulationViolationCount} tone={refactorSummary?.encapsulationViolationCount ? 'warn' : 'good'} />
        <MetricTile label="Fitness Failures" value={refactorSummary?.fitnessFailureCount ?? 0} tone={refactorSummary?.fitnessFailureCount ? 'warn' : 'good'} />
        <MetricTile label="Baseline Regressions" value={refactorSummary?.baselineRegressionCount ?? 0} tone={refactorSummary?.baselineRegressionCount ? 'warn' : 'good'} />
      </section>

      <section className="guidancePanel">
        <div>
          <p className="eyebrow">Refactor Queue</p>
          <h2>Actionable Signals</h2>
        </div>
        <ul className="guidanceList">
          {refactorGuidance.map(item => (
            <li key={item.id}>
              <Badge tone={guidanceTone(item.priority)}>{item.priority}</Badge>
              <strong>{item.title}</strong>
              <span>{item.detail}</span>
              <small>{item.action}</small>
            </li>
          ))}
          {refactorGuidance.length === 0 ? <li>현재 표시할 리팩토링 후보가 없습니다.</li> : null}
        </ul>
      </section>

      <Toolbar
        meta={(
          <span>
            <strong>{visibleModules.length}</strong>/{refactorReport?.modules.length ?? 0} modules
          </span>
        )}
      >
        <label className="searchField">
          <span>Search</span>
          <input
            value={moduleQuery}
            onChange={event => setModuleQuery(event.target.value)}
            placeholder="module, package, root, script..."
          />
        </label>
        <label>
          <span>Layer</span>
          <select value={layerFilter} onChange={event => onLayerFilterChange(event.target.value)}>
            <option value="all">All layers</option>
            {layerOptions.map(layer => <option key={layer} value={layer}>{layer}</option>)}
          </select>
        </label>
        <label>
          <span>Fitness</span>
          <select value={fitnessFilter} onChange={event => onFitnessFilterChange(event.target.value as FitnessFilter)}>
            <option value="all">All fitness</option>
            <option value="configured">Configured</option>
            <option value="missing">Missing</option>
            <option value="pass">Pass</option>
            <option value="warn">Warn</option>
            <option value="fail">Fail</option>
          </select>
        </label>
        <label>
          <span>Sort</span>
          <select value={moduleSort} onChange={event => setModuleSort(event.target.value as ModuleSort)}>
            <option value="risk-desc">Risk signals</option>
            <option value="score-asc">Lowest score</option>
            <option value="fanout-desc">Fan-out</option>
            <option value="loc-desc">Source LOC</option>
            <option value="module-asc">Module name</option>
          </select>
        </label>
        <Button
          variant="ghost"
          onClick={() => {
            setModuleQuery('');
            setModuleSort('risk-desc');
            onLayerFilterChange('all');
            onFitnessFilterChange('all');
          }}
        >
          Reset
        </Button>
      </Toolbar>

      <DataTable ariaLabel="Refactor module metrics">
          <thead>
            <tr>
              <th>Module</th>
              <th>Layer</th>
              <th>Source</th>
              <th>Score</th>
              <th>Size</th>
              <th>Tests</th>
              <th>DDD</th>
              <th>Fan In</th>
              <th>Fan Out</th>
              <th>Instability</th>
              <th>Cycles</th>
              <th>Migration</th>
              <th>Fitness</th>
            </tr>
          </thead>
          <tbody>
            {visibleModules.map(module => (
              <tr
                key={module.id}
                className={`${selectedModule?.id === module.id ? 'selectedRow ' : ''}clickableRow`.trim()}
                onClick={() => setSelectedModuleId(module.id)}
              >
                <td>
                  <button type="button" className="inlineSelectButton" onClick={() => setSelectedModuleId(module.id)}>
                    {module.id}
                  </button>
                  <small>{module.packageName ?? module.workspaceName ?? module.root}</small>
                  <small><SourceButton path={module.root} onOpen={onOpenSourcePreview}>{module.root}</SourceButton></small>
                </td>
                <td><Badge variant="layer">{module.layer}</Badge></td>
                <td>
                  <span>{sourceLabel(module.boundarySource)}</span>
                  <small>{module.packageScripts.slice(0, 4).join(', ') || 'no package scripts'}</small>
                </td>
                <td><Badge tone={scoreTone(module.score)}>{module.score}</Badge></td>
                <td>
                  <span>{module.fileCount} files</span>
                  <small>{module.sourceLineCount.toLocaleString('ko-KR')} LOC</small>
                  {(module.generatedSourceFileCount ?? 0) > 0 ? <small>{module.generatedSourceFileCount} generated ignored</small> : null}
                </td>
                <td>
                  <span>{module.testFileCount ?? 0} tests</span>
                  <small>{ratio(module.testFileCount, module.fileCount)} file ratio</small>
                </td>
                <td>
                  <span>D {module.domainFileCount ?? 0} / A {module.applicationFileCount ?? 0}</span>
                  <small>Adapters {module.adapterFileCount ?? 0}</small>
                </td>
                <td>{module.fanIn}</td>
                <td>{module.fanOut}</td>
                <td>{percent(module.instability)}</td>
                <td>{module.circularDependencyCount}</td>
                <td>
                  <span>{module.compatibilityWrapperCount} wrappers</span>
                  <small>{module.deprecatedAliasCount} deprecated</small>
                </td>
                <td>
                  <Badge tone={statusTone(moduleFitnessStatus(module))}>
                    {statusLabel(moduleFitnessStatus(module))}
                  </Badge>
                </td>
              </tr>
            ))}
            {visibleModules.length === 0 ? (
              <EmptyTableRow colSpan={13} title="검색/필터 조건에 맞는 모듈이 없습니다.">
                filter를 초기화하거나 module id, root path, package script 기준으로 다시 검색하세요.
              </EmptyTableRow>
            ) : null}
          </tbody>
      </DataTable>

      <section className="grid twoColumns compactColumns refactorDetailColumns">
        <div className="stackPanel moduleDetailPanel">
          <p className="eyebrow">Selected Module</p>
          {selectedModule ? (
            <>
              <div className="moduleDetailHeader">
                <strong>{selectedModule.id}</strong>
                <Badge tone={scoreTone(selectedModule.score)}>{selectedModule.score}</Badge>
              </div>
              <dl className="detailMetricList">
                <div><dt>Root</dt><dd><SourceButton path={selectedModule.root} onOpen={onOpenSourcePreview}>{selectedModule.root}</SourceButton></dd></div>
                <div><dt>Risk Signals</dt><dd>{moduleRiskCount(selectedModule)}</dd></div>
                <div><dt>Boundary</dt><dd>{sourceLabel(selectedModule.boundarySource)}</dd></div>
                <div><dt>Fitness</dt><dd>{statusLabel(moduleFitnessStatus(selectedModule))}</dd></div>
                <div><dt>Fan In / Out</dt><dd>{selectedModule.fanIn} / {selectedModule.fanOut}</dd></div>
                <div><dt>Migration Debt</dt><dd>{selectedModule.compatibilityWrapperCount} wrappers, {selectedModule.deprecatedAliasCount} deprecated</dd></div>
              </dl>
            </>
          ) : (
            <p className="sourceEmpty">모듈을 선택하면 관련 risk와 검증 evidence가 표시됩니다.</p>
          )}
        </div>
        <div className="stackPanel">
          <p className="eyebrow">Module Risk Evidence</p>
          <ul className="eventList">
            {selectedHotspots.map(hotspot => (
              <li key={`${hotspot.moduleId}-${hotspot.file}-${hotspot.reason}`}>
                <strong>{hotspot.severity} · {hotspot.reason}</strong>
                <span><SourceButton path={hotspot.file} onOpen={onOpenSourcePreview}>{hotspot.file}</SourceButton></span>
                <small>{hotspot.value}/{hotspot.threshold} · {hotspot.suggestion}</small>
              </li>
            ))}
            {selectedCycles.map((cycle, index) => (
              <li key={`${cycle.severity}-${index}`}>
                <strong>{cycle.severity} · {cycle.kind ?? 'cycle'}</strong>
                <span>{cycle.modules.join(' -> ')}</span>
                <small>{cycle.files.slice(0, 3).join(', ')}</small>
              </li>
            ))}
            {selectedModule && selectedHotspots.length === 0 && selectedCycles.length === 0 ? <li>선택한 모듈의 hotspot/cycle evidence가 없습니다.</li> : null}
            {!selectedModule ? visibleHotspots.map(hotspot => (
              <li key={`${hotspot.moduleId}-${hotspot.file}-${hotspot.reason}`}>
                <strong>{hotspot.moduleId} · {hotspot.reason}</strong>
                <span><SourceButton path={hotspot.file} onOpen={onOpenSourcePreview}>{hotspot.file}</SourceButton></span>
                <small>{hotspot.value}/{hotspot.threshold} · {hotspot.suggestion}</small>
              </li>
            )) : null}
          </ul>
        </div>
      </section>

      <section className="grid twoColumns compactColumns">
        <div className="stackPanel">
          <p className="eyebrow">Selected Fitness</p>
          <ul className="eventList">
            {selectedFitness.map(result => (
              <li key={result.id}>
                <strong>{result.id} · {statusLabel(result.status)}</strong>
                <span>{result.summary}</span>
                <small>{result.command} · {result.durationMs}ms</small>
              </li>
            ))}
            {selectedModule && selectedFitness.length === 0 ? <li>선택한 모듈에 연결된 fitness result가 없습니다.</li> : null}
            {!selectedModule ? visibleFitness.map(result => (
              <li key={result.id}>
                <strong>{result.id} · {statusLabel(result.status)}</strong>
                <span>{result.summary}</span>
              </li>
            )) : null}
          </ul>
        </div>
        <div className="stackPanel">
          <p className="eyebrow">Top Hotspots</p>
          <ul className="eventList">
            {visibleHotspots.map(hotspot => (
              <li key={`${hotspot.moduleId}-${hotspot.file}-${hotspot.reason}`}>
                <strong>{hotspot.moduleId} · {hotspot.reason}</strong>
                <span><SourceButton path={hotspot.file} onOpen={onOpenSourcePreview}>{hotspot.file}</SourceButton></span>
                <small>{hotspot.value}/{hotspot.threshold} · {hotspot.suggestion}</small>
              </li>
            ))}
            {visibleHotspots.length === 0 ? <li>표시할 hotspot이 없습니다.</li> : null}
          </ul>
        </div>
      </section>
    </section>
  );
}
