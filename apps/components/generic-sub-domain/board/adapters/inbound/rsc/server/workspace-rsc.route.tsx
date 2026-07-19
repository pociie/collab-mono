import type { ReactNode } from 'react';
import { renderToReadableStream } from '@vitejs/plugin-rsc/rsc';
import type { TeamServiceClient } from '@collab/app-admin';
import type { WorkspaceServiceClient } from '../../../outbound/http-client/index.js';
import { WORKSPACE_PLUGIN_REGISTRY } from '../plugins/plugin-registry.js';
import { createWorkspaceViewerSettingsReader } from '../plugins/viewer-settings-reader.js';
import { createWorkspaceRscComponents } from './workspace-rsc-components.js';

export interface WorkspaceRscRouteOptions {
  workspaceClient: WorkspaceServiceClient;
  teamClient: TeamServiceClient;
  viewerUserId?: string;
}

type Lane = 'pool' | 'mine' | 'others';
const VALID_LANES: Lane[] = ['pool', 'mine', 'others'];

export async function handleWorkspaceRscRoute(
  url: URL,
  options: WorkspaceRscRouteOptions,
): Promise<Response> {
  if (url.pathname !== '/workspace.rsc') {
    return new Response('RSC route not found', { status: 404 });
  }

  const {
    DashboardDocumentBoardServer,
    DashboardDocumentViewerServer,
    MissionWorkspaceServer,
    MissionLaneServer,
    MissionLaneForTeamServer,
    DashboardDeadlineServer,
  } = createWorkspaceRscComponents({
    missionSummaryReader: {
      read: missionId => options.workspaceClient.getMissionSummary(missionId),
    },
    dashboardOverviewReader: {
      read: (teamId, activeDocId) =>
        options.workspaceClient.getDashboardOverview(teamId, activeDocId),
    },
    dashboardDeadlineReader: {
      read: teamId => options.workspaceClient.getDashboardDeadlines(teamId),
    },
    viewerPluginRegistry: WORKSPACE_PLUGIN_REGISTRY,
    viewerSettingsReader: createWorkspaceViewerSettingsReader(options.teamClient),
  });

  const view = url.searchParams.get('view') ?? 'mission';
  const teamId = url.searchParams.get('teamId') ?? '';
  const laneParam = url.searchParams.get('lane');
  const lane = VALID_LANES.find(candidate => candidate === laneParam);
  const userId = url.searchParams.get('userId') || options.viewerUserId || '';
  const activeDocId = url.searchParams.get('docId') ?? undefined;

  let node: ReactNode;
  if (view === 'documents' || view === 'viewer') {
    if (!teamId) return new Response('teamId is required', { status: 400 });
    if (view === 'documents') {
      node = <DashboardDocumentBoardServer teamId={teamId} />;
    } else {
      node = (
        <DashboardDocumentViewerServer
          teamId={teamId}
          userId={userId || undefined}
          activeDocId={activeDocId}
        />
      );
    }
  } else if (view === 'deadline') {
    if (!teamId) return new Response('teamId is required', { status: 400 });
    node = <DashboardDeadlineServer teamId={teamId} />;
  } else if (view === 'lane' && lane) {
    if (!teamId) return new Response('teamId is required', { status: 400 });
    node = <MissionLaneForTeamServer teamId={teamId} lane={lane} />;
  } else {
    const missionId = url.searchParams.get('missionId') ?? '';
    if (!missionId) return new Response('missionId is required', { status: 400 });
    node = lane ? (
      <MissionLaneServer missionId={missionId} lane={lane} />
    ) : (
      <MissionWorkspaceServer missionId={missionId} />
    );
  }

  const stream = renderToReadableStream(node);

  return new Response(stream, {
    headers: { 'content-type': 'text/x-component;charset=utf-8' },
  });
}
