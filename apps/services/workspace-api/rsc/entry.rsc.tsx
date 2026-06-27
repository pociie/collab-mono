import type { ReactNode } from 'react';
import { renderToReadableStream } from '@vitejs/plugin-rsc/rsc';
import { createWorkspaceRscComponents } from '@collab/feature-workspace-model/rsc';
import { createWorkspaceServiceClient } from '@collab/workspace-contracts/client';
import { createTeamServiceClient } from '@collab/team-contracts/client';
import type { ProjectWorkspaceSnapshotDto } from '@collab/workspace-contracts';
import { WORKSPACE_PLUGIN_REGISTRY } from './plugin-registry.js';
import { createWorkspaceViewerSettingsReader } from './viewer-settings-reader.js';

const workspaceClient = createWorkspaceServiceClient({
  baseUrl: process.env['WORKSPACE_SERVICE_URL'] ?? 'http://localhost:3002',
});

const teamClient = createTeamServiceClient({
  baseUrl: process.env['TEAM_SERVICE_URL'] ?? 'http://localhost:3003',
});

const {
  DashboardDocumentBoardServer,
  DashboardDocumentViewerServer,
  MissionWorkspaceServer,
  MissionLaneServer,
  MissionLaneForTeamServer,
  DashboardDeadlineServer,
} = createWorkspaceRscComponents({
  missionSummaryReader: {
    read: missionId => workspaceClient.getMissionSummary(missionId),
  },
  dashboardOverviewReader: {
    read: (teamId, activeDocId) => workspaceClient.getDashboardOverview(teamId, activeDocId),
  },
  dashboardDeadlineReader: {
    read: teamId => workspaceClient.getDashboardDeadlines(teamId),
  },
  viewerPluginRegistry: WORKSPACE_PLUGIN_REGISTRY,
  viewerSettingsReader: createWorkspaceViewerSettingsReader(teamClient),
});

type Lane = 'pool' | 'mine' | 'others';
const VALID_LANES: Lane[] = ['pool', 'mine', 'others'];

async function handleProjectSnapshot(url: URL): Promise<Response> {
  const teamId = url.searchParams.get('teamId') ?? '';
  const projectId = url.searchParams.get('projectId') ?? '';
  const userId = url.searchParams.get('userId') ?? '';

  if (!teamId || !projectId || !userId) {
    return new Response('teamId, projectId, and userId are required', { status: 400 });
  }

  const [workspaceData, teamCtx] = await Promise.all([
    workspaceClient.getWorkspaceData({ teamId, projectId }),
    teamClient.getWorkspaceContext(teamId, userId),
  ]);

  // Resolve assigneeName → assigneeId using team users
  const usersByName = new Map(teamCtx.users.map(u => [u.displayName, u.userId]));

  const snapshot: ProjectWorkspaceSnapshotDto = {
    revision: workspaceData.revision,
    source: workspaceData.source,
    syncedAt: workspaceData.syncedAt,
    diagnostics: workspaceData.diagnostics,
    documents: workspaceData.documents,
    missions: workspaceData.missions.map(m => ({
      id: m.id,
      title: m.title,
      teamId: m.teamId,
      projectId: m.projectId,
      workAreaId: m.workAreaId,
      status: m.status,
      source: m.source,
      fromDocId: m.fromDocId,
      reportId: m.reportId,
      goals: m.goals.map(g => ({
        id: g.id,
        missionId: g.missionId,
        title: g.title,
        category: g.category,
        order: g.order,
        status: g.status,
        progress: g.progress,
        assigneeId: g.assigneeId ?? (g.assigneeName ? usersByName.get(g.assigneeName) : undefined),
        eta: g.eta,
        due: g.due,
        suggestedAgentKinds: g.suggestedAgentKinds,
        source: g.source,
        fromDocId: g.fromDocId,
      })),
    })),
    users: teamCtx.users,
    teams: teamCtx.teams,
    memberships: teamCtx.memberships,
    projects: teamCtx.projects,
    workAreas: teamCtx.workAreas,
    personalContext: teamCtx.personalContext,
  };

  return new Response(JSON.stringify(snapshot), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname === '/workspace/project-snapshot') {
    return handleProjectSnapshot(url);
  }

  if (url.pathname !== '/workspace.rsc') {
    return new Response('RSC route not found', { status: 404 });
  }

  const view = url.searchParams.get('view') ?? 'mission';
  const teamId = url.searchParams.get('teamId') ?? '';
  const laneParam = url.searchParams.get('lane');
  const lane = VALID_LANES.find(l => l === laneParam);
  const userId = url.searchParams.get('userId') || process.env['VIEWER_USER_ID'] || '';
  const activeDocId = url.searchParams.get('docId') ?? undefined;

  let node: ReactNode;
  if (view === 'documents' || view === 'viewer') {
    if (!teamId) return new Response('teamId is required', { status: 400 });
    if (view === 'documents') {
      node = <DashboardDocumentBoardServer teamId={teamId} />;
    } else {
      node = <DashboardDocumentViewerServer teamId={teamId} userId={userId || undefined} activeDocId={activeDocId} />;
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
    node = lane
      ? <MissionLaneServer missionId={missionId} lane={lane} />
      : <MissionWorkspaceServer missionId={missionId} />;
  }

  const stream = renderToReadableStream(node);

  return new Response(stream, {
    headers: { 'content-type': 'text/x-component;charset=utf-8' },
  });
}

if (import.meta.hot) {
  import.meta.hot.accept();
}
