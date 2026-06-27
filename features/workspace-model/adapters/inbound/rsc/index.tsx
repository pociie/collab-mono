import { createElement } from 'react';
import type { ReactNode } from 'react';
import type {
  MissionGoalSummaryView,
  MissionWorkspaceSummaryReader,
} from '../../../application/ports/outbound/mission-workspace-summary-reader.js';
import type {
  WorkspaceDashboardOverviewView,
  WorkspaceDashboardOverviewReader,
} from '../../../application/ports/outbound/dashboard-overview-reader.js';
import type {
  WorkspaceDashboardDeadlineReader,
} from '../../../application/ports/outbound/dashboard-deadline-reader.js';
import type {
  DocumentViewerPlugin,
  DocumentViewerPluginRegistry,
  PluginContext,
  BlockRenderer,
  PluginShellProps,
} from '../../../application/ports/outbound/document-viewer-plugin.js';
import type {
  WorkspaceViewerSettings,
  WorkspaceViewerSettingsReader,
} from '../../../application/ports/outbound/viewer-settings-reader.js';

const EMPTY_VIEWER_SETTINGS: WorkspaceViewerSettings = { slotPluginMap: {} };
const asReactNode = (node: unknown): ReactNode => node as ReactNode;
import {
  DashboardDocumentBoard,
  DashboardDocumentViewer,
  DashboardDeadlineList,
  GoalWorkspaceList,
} from '../react/index.js';

// ── 플러그인 파이프라인 ────────────────────────────────────────────────────────

function createPluginPipeline(plugins: DocumentViewerPlugin[]) {
  return {
    async transform(
      overview: WorkspaceDashboardOverviewView,
      ctx: PluginContext,
    ): Promise<WorkspaceDashboardOverviewView> {
      let result = overview;
      for (const plugin of plugins) {
        if (plugin.transformOverview) {
          result = await plugin.transformOverview(result, ctx);
        }
      }
      return result;
    },

    resolveRenderers(): Partial<Record<string, BlockRenderer>> {
      const merged: Partial<Record<string, BlockRenderer>> = {};
      for (const plugin of plugins) {
        if (plugin.blockRenderers) {
          Object.assign(merged, plugin.blockRenderers);
        }
      }
      return merged;
    },

    applyWrappers(node: ReactNode, overview: WorkspaceDashboardOverviewView): ReactNode {
      let result = node;
      for (const plugin of [...plugins].reverse()) {
        if (plugin.ShellComponent) {
          // ShellComponent becomes a Fiber node: React tracks it as a named component,
          // enabling per-plugin Suspense, error boundaries, and RSC streaming identity.
          const ShellComponent = plugin.ShellComponent as (props: PluginShellProps) => ReactNode | Promise<ReactNode>;
          result = createElement(ShellComponent, { overview, children: result });
        } else if (plugin.wrapViewer) {
          result = asReactNode(plugin.wrapViewer(result, overview));
        }
      }
      return result;
    },
  };
}

const GOAL_CLASS_NAMES = {
  list: 'rsc-goal-list',
  empty: 'rsc-goal-list__empty',
  root: 'rsc-goal-card',
  header: 'rsc-goal-card__header',
  title: 'rsc-goal-card__title',
  statusBadge: 'rsc-goal-card__status',
  statusDot: 'rsc-goal-card__status-dot',
  meta: 'rsc-goal-card__meta',
  progressWrap: 'rsc-goal-card__progress',
  progressFill: 'rsc-goal-card__progress-fill',
  progressLabel: 'rsc-goal-card__progress-label',
  eta: 'rsc-goal-card__eta',
  agentList: 'rsc-goal-card__agents',
  agentBadge: 'rsc-goal-card__agent',
  owner: 'rsc-goal-card__owner',
  ownerAvatar: 'rsc-goal-card__owner-avatar',
};

export type MissionLane = 'pool' | 'mine' | 'others';

const MISSION_LANE_COPY: Record<
  MissionLane,
  { label: string; subtitle: string }
> = {
  pool: {
    label: 'Mission Pool',
    subtitle: '할당을 기다리는 작업',
  },
  mine: {
    label: '내 작업',
    subtitle: '현재 실행 중',
  },
  others: {
    label: '팀원 작업',
    subtitle: '조정 또는 확인 대기',
  },
};

function MissionLaneView({
  goals,
  lane,
}: {
  goals: MissionGoalSummaryView[];
  lane: MissionLane;
}) {
  const copy = MISSION_LANE_COPY[lane];
  return (
    <div className="rsc-mission-lane" data-lane={lane}>
      <header className="rsc-mission-lane__header">
        <span className="rsc-mission-lane__accent" />
        <div>
          <strong>{copy.label}</strong>
          <small>{copy.subtitle}</small>
        </div>
        <b>{goals.length}</b>
      </header>
      <GoalWorkspaceList goals={goals} classNames={GOAL_CLASS_NAMES} />
    </div>
  );
}

export interface WorkspaceRscDependencies {
  missionSummaryReader: MissionWorkspaceSummaryReader;
  dashboardOverviewReader: WorkspaceDashboardOverviewReader;
  dashboardDeadlineReader: WorkspaceDashboardDeadlineReader;
  viewerPluginRegistry?: DocumentViewerPluginRegistry;
  viewerSettingsReader?: WorkspaceViewerSettingsReader;
}

function filterByLane(
  goals: MissionGoalSummaryView[],
  lane: MissionLane,
): MissionGoalSummaryView[] {
  switch (lane) {
    case 'pool':
      return goals.filter(goal => goal.status === 'planned');
    case 'mine':
      return goals.filter(goal => goal.status === 'executing');
    case 'others':
      return goals.filter(goal => goal.status === 'decision_pending');
  }
}

export function createWorkspaceRscComponents({
  missionSummaryReader,
  dashboardOverviewReader,
  dashboardDeadlineReader,
  viewerPluginRegistry,
  viewerSettingsReader,
}: WorkspaceRscDependencies) {
  async function DashboardDocumentBoardServer({ teamId }: { teamId: string }) {
    const data = await dashboardOverviewReader.read(teamId);
    return <DashboardDocumentBoard overview={data} />;
  }

  async function DashboardDocumentViewerServer({
    teamId,
    userId,
    activeDocId,
  }: {
    teamId: string;
    userId?: string;
    activeDocId?: string;
  }) {
    const [overview, viewerSettings] = await Promise.all([
      dashboardOverviewReader.read(teamId, activeDocId),
      userId && viewerSettingsReader
        ? viewerSettingsReader.read(userId).catch(() => EMPTY_VIEWER_SETTINGS)
        : Promise.resolve(EMPTY_VIEWER_SETTINGS),
    ]);

    const activePluginIds = viewerSettings.slotPluginMap['doc-viewer'] ?? [];

    if (!viewerPluginRegistry || activePluginIds.length === 0) {
      return <DashboardDocumentViewer overview={overview} />;
    }

    const plugins = activePluginIds
      .map((id: string) => viewerPluginRegistry.get(id))
      .filter((p): p is DocumentViewerPlugin => p !== undefined);

    try {
      const pipeline = createPluginPipeline(plugins);
      const enriched = await pipeline.transform(overview, { teamId });
      const renderers = pipeline.resolveRenderers();
      let node = (
        <DashboardDocumentViewer
          overview={enriched}
          renderers={renderers}
          pluginActive={plugins.length > 0}
        />
      );
      node = pipeline.applyWrappers(node, enriched) as typeof node;
      return node;
    } catch (err) {
      console.error('[DashboardDocumentViewerServer] plugin pipeline failed, falling back to plain viewer:', err);
      return <DashboardDocumentViewer overview={overview} />;
    }
  }

  async function MissionLaneForTeamServer({
    teamId,
    lane,
  }: {
    teamId: string;
    lane: MissionLane;
  }) {
    const overview = await dashboardOverviewReader.read(teamId);
    const data = await missionSummaryReader.read(overview.activeMissionId);
    const goals = filterByLane(data.goals, lane);
    return <MissionLaneView goals={goals} lane={lane} />;
  }

  async function MissionWorkspaceServer({ missionId }: { missionId: string }) {
    const data = await missionSummaryReader.read(missionId);
    return <GoalWorkspaceList goals={data.goals} classNames={GOAL_CLASS_NAMES} />;
  }

  async function MissionLaneServer({
    missionId,
    lane,
  }: {
    missionId: string;
    lane: MissionLane;
  }) {
    const data = await missionSummaryReader.read(missionId);
    const goals = filterByLane(data.goals, lane);
    return <MissionLaneView goals={goals} lane={lane} />;
  }

  async function DashboardDeadlineServer({ teamId }: { teamId: string }) {
    const data = await dashboardDeadlineReader.read(teamId);
    return <DashboardDeadlineList deadline={data} />;
  }

  return {
    DashboardDocumentBoardServer,
    DashboardDocumentViewerServer,
    MissionWorkspaceServer,
    MissionLaneServer,
    MissionLaneForTeamServer,
    DashboardDeadlineServer,
  };
}
