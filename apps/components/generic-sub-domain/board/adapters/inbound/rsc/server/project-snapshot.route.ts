import type { TeamServiceClient } from '@collab/app-admin';
import type { ProjectWorkspaceSnapshotDto } from '../../../../read-model.js';
import type { WorkspaceServiceClient } from '../../../outbound/http-client/index.js';

export interface ProjectSnapshotRouteOptions {
  workspaceClient: WorkspaceServiceClient;
  teamClient: TeamServiceClient;
}

export async function handleProjectSnapshotRoute(
  url: URL,
  options: ProjectSnapshotRouteOptions,
): Promise<Response> {
  const teamId = url.searchParams.get('teamId') ?? '';
  const projectId = url.searchParams.get('projectId') ?? '';
  const userId = url.searchParams.get('userId') ?? '';

  if (!teamId || !projectId || !userId) {
    return new Response('teamId, projectId, and userId are required', { status: 400 });
  }

  const [workspaceData, teamCtx] = await Promise.all([
    options.workspaceClient.getWorkspaceData({ teamId, projectId }),
    options.teamClient.getWorkspaceContext(teamId, userId),
  ]);

  const usersByName = new Map(teamCtx.users.map(user => [user.displayName, user.userId]));

  if (workspaceData.source === 'none') {
    return new Response('workspace storage is not configured', { status: 503 });
  }

  const snapshot: ProjectWorkspaceSnapshotDto = {
    revision: workspaceData.revision,
    source: workspaceData.source,
    syncedAt: workspaceData.syncedAt,
    diagnostics: workspaceData.diagnostics,
    documents: workspaceData.documents,
    missions: workspaceData.missions.map(mission => ({
      id: mission.id,
      title: mission.title,
      teamId: mission.teamId,
      projectId: mission.projectId,
      workAreaId: mission.workAreaId,
      status: mission.status,
      source: mission.source,
      fromDocId: mission.fromDocId,
      reportId: mission.reportId,
      goals: mission.goals.map(goal => ({
        id: goal.id,
        missionId: goal.missionId,
        title: goal.title,
        category: goal.category,
        order: goal.order,
        status: goal.status,
        progress: goal.progress,
        assigneeId:
          goal.assigneeId ?? (goal.assigneeName ? usersByName.get(goal.assigneeName) : undefined),
        eta: goal.eta,
        due: goal.due,
        suggestedAgentKinds: goal.suggestedAgentKinds,
        source: goal.source,
        fromDocId: goal.fromDocId,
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
