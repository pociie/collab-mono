import type {
  ModuleRiskFilter,
  ModuleSortKey,
  ModulePriorityView,
  ObserverData,
  ObserverViewModel,
  SortDirection,
  WorkspaceId,
} from '../observerModel';
import { ArchitectureSignals } from './analysis/ArchitectureSignals';
import { HarnessMonitor, type HarnessRunState } from './harness/HarnessMonitor';
import { EvidenceTimeline } from './investigation/EvidenceTimeline';
import { RefactorRecommendations } from './investigation/RefactorRecommendations';
import { SelectedModuleDetail } from './investigation/SelectedModuleDetail';
import { RuntimeStaticCorrelation } from './analysis/RuntimeStaticCorrelation';
import type { RuntimeCorrelationRecipePreviewStore } from './analysis/runtime-correlation/runtimeCorrelationRecipePreviewStore';
import { ModulePriorityTable } from './module-priority/ModulePriorityTable';
import { RuntimeRiskOverview } from './runtime/RuntimeRiskOverview';
import { GlobalCommandBar } from './shell/GlobalCommandBar';
import type { ConnectionStatus, GlobalCommandBarProps } from './shell/GlobalCommandBar';
import { WorkspaceSidebar } from './shell/WorkspaceSidebar';
import { SystemStatusStrip } from './status/SystemStatusStrip';

export type { ConnectionStatus, MonitoringMode } from './shell/GlobalCommandBar';
export type { HarnessRunEventView, HarnessRunState } from './harness/HarnessMonitor';

type ControlProps = GlobalCommandBarProps;

export type OptionEBoardProps = {
  data: ObserverData;
  viewModel: ObserverViewModel;
  filteredModules: ModulePriorityView[];
  searchMatchedModules: ModulePriorityView[];
  moduleRiskFilter: ModuleRiskFilter;
  moduleSortKey: ModuleSortKey;
  moduleSortDirection: SortDirection;
  searchQuery: string;
  selectedModule?: ModulePriorityView;
  selectedModuleId?: string;
  runtimeCorrelationRecipePreviewStore: RuntimeCorrelationRecipePreviewStore;
  activeNavKey: string;
  connectionStatus: ConnectionStatus;
  connectionMessage: string;
  harnessPrompt: string;
  harnessRun: HarnessRunState;
  controls: ControlProps;
  onSelectModule(id: string): void;
  onModuleRiskFilterChange(filter: ModuleRiskFilter): void;
  onModuleSortChange(key: ModuleSortKey, direction: SortDirection): void;
  onResetModuleControls(): void;
  onJumpTo(workspace: WorkspaceId, target: string, key: string): void;
  onHarnessPromptChange(value: string): void;
  onRunHarnessPrompt(): void;
  onCancelHarnessRun(): void;
};

export function OptionEBoard(props: OptionEBoardProps) {
  return (
    <div className="observer-shell">
      <WorkspaceSidebar activeKey={props.activeNavKey} onSelect={props.onJumpTo} />
      <div className="observer-main">
        <GlobalCommandBar {...props.controls} />
        <main className="dashboard-canvas" aria-label="Agent runtime observer dashboard">
          <PageHeader
            viewModel={props.viewModel}
            connectionStatus={props.connectionStatus}
            onRefresh={props.controls.onRequestSnapshot}
          />
          <RuntimeRiskOverview viewModel={props.viewModel} sourceMode={props.data.sourceMode} />
          <ModulePriorityTable
            filteredModules={props.filteredModules}
            moduleRiskFilter={props.moduleRiskFilter}
            moduleSortKey={props.moduleSortKey}
            moduleSortDirection={props.moduleSortDirection}
            selectedModuleId={props.selectedModuleId}
            viewModel={props.viewModel}
            onModuleRiskFilterChange={props.onModuleRiskFilterChange}
            onModuleSortChange={props.onModuleSortChange}
            onResetModuleControls={props.onResetModuleControls}
            onSelectModule={props.onSelectModule}
          />
          <section className="intelligence-grid" aria-label="Runtime and static intelligence">
            <RuntimeStaticCorrelation
              modules={props.filteredModules}
              viewModel={props.viewModel}
              sourceMode={props.data.sourceMode}
              sourceLabel={props.data.sourceLabel}
              selectedModuleId={props.selectedModuleId}
              recipePreviewStore={props.runtimeCorrelationRecipePreviewStore}
              onSelectModule={props.onSelectModule}
            />
            <ArchitectureSignals
              viewModel={props.viewModel}
              onOpenDashboard={() =>
                props.onJumpTo('refactor', 'runtime-static-correlation', 'refactor-intelligence')
              }
            />
          </section>
          <section className="investigation-grid" aria-label="Selected module investigation">
            <SelectedModuleDetail
              module={props.selectedModule}
              viewModel={props.viewModel}
              sourceMode={props.data.sourceMode}
              sourceLabel={props.data.sourceLabel}
            />
            <EvidenceTimeline
              events={filterEvents(props.viewModel.trace.timeline, props.searchQuery)}
              selectedModule={props.selectedModule}
              sourceMode={props.data.sourceMode}
              sourceLabel={props.data.sourceLabel}
              searchQuery={props.searchQuery}
              totalEventCount={props.viewModel.trace.timeline.length}
              hasStaticModules={props.viewModel.refactor.modules.length > 0}
            />
            <RefactorRecommendations
              viewModel={props.viewModel}
              selectedModule={props.selectedModule}
              searchQuery={props.searchQuery}
            />
          </section>
          <SystemStatusStrip
            viewModel={props.viewModel}
            data={props.data}
            connectionStatus={props.connectionStatus}
            connectionMessage={props.connectionMessage}
          />
          <HarnessMonitor
            data={props.data}
            viewModel={props.viewModel}
            workspacePath={props.controls.workspacePath}
            connectionStatus={props.connectionStatus}
            connectionMessage={props.connectionMessage}
            prompt={props.harnessPrompt}
            run={props.harnessRun}
            onPromptChange={props.onHarnessPromptChange}
            onRunPrompt={props.onRunHarnessPrompt}
            onCancelRun={props.onCancelHarnessRun}
            onRequestSnapshot={props.controls.onRequestSnapshot}
          />
        </main>
      </div>
    </div>
  );
}

function filterEvents(events: ObserverViewModel['trace']['timeline'], query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return events;
  return events.filter(event =>
    [
      event.id,
      event.runId,
      event.type,
      event.status,
      event.summary,
      JSON.stringify(event.detail ?? {}),
    ].some(value => value?.toLowerCase().includes(normalized)),
  );
}

function PageHeader({
  viewModel,
  connectionStatus,
  onRefresh,
}: {
  viewModel: ObserverViewModel;
  connectionStatus: ConnectionStatus;
  onRefresh(): void;
}) {
  return (
    <section className="page-header" aria-labelledby="page-title">
      <div className="page-header-copy">
        <h1 id="page-title">리팩터링 인텔리전스 보드</h1>
        <p>Runtime 신호와 정적 분석을 결합하여 리팩토링 우선순위를 제안합니다.</p>
      </div>
      <div className="page-header-tools">
        <span>마지막 업데이트: {viewModel.updatedAtLabel}</span>
        <button
          type="button"
          className="icon-command header-refresh"
          onClick={onRefresh}
          disabled={connectionStatus !== 'connected'}
          title={
            connectionStatus !== 'connected'
              ? '라이브 게이트웨이를 연결한 뒤 스냅샷을 요청할 수 있습니다.'
              : undefined
          }
        >
          새로고침
        </button>
      </div>
    </section>
  );
}
