import type { TeamServiceClient } from '@collab/app-admin';
import type { ProjectWorkspaceSnapshotDto } from '../../../../read-model.js';
import type { WorkspaceServiceClient } from '../../../outbound/http-client/index.js';
import { authorizeBoardResource } from '../../../../application/security-control/board-authorization.js';
import type { BoardHttpAuthorityResolver } from '../../http/security/board-http-authority.js';
import { safeBoardErrorResponse } from '../../http/security/safe-http-error.js';

export interface ProjectSnapshotRouteOptions {
  workspaceClient: WorkspaceServiceClient;
  teamClient: TeamServiceClient;
  authorityResolver: BoardHttpAuthorityResolver;
}

export async function handleProjectSnapshotRoute(
  request: Request,
  url: URL,
  options: ProjectSnapshotRouteOptions,
): Promise<Response> {
  const teamId = url.searchParams.get('teamId') ?? '';
  const projectId = url.searchParams.get('projectId') ?? '';
  const requestedUserId = url.searchParams.get('userId') ?? undefined;

  const authority = await options.authorityResolver.resolve({
    headers: Object.fromEntries(request.headers.entries()),
  });
  const decision = authorizeBoardResource(authority, { teamId, projectId }, 'read');
  if (!decision.allowed) return decisionResponse(decision.reason);
  if (requestedUserId && requestedUserId !== decision.principalId) {
    return safeBoardErrorResponse(404, 'resource.not-found');
  }
  const userId = decision.principalId;

  const [workspaceData, teamCtx] = await Promise.all([
    options.workspaceClient.getWorkspaceData({ teamId, projectId }),
    options.teamClient.getWorkspaceContext(teamId, userId),
  ]);

  const usersByName = new Map(teamCtx.users.map(user => [user.displayName, user.userId]));

  if (workspaceData.source === 'none') {
    return safeBoardErrorResponse(503, 'internal.unavailable', true);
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
      detail: mission.detail,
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
        detail: goal.detail,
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
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'private, no-store',
    },
  });
}

function decisionResponse(reason: 'unauthenticated' | 'forbidden' | 'not-found'): Response {
  if (reason === 'unauthenticated') return safeBoardErrorResponse(401, 'auth.unauthenticated');
  if (reason === 'forbidden') return safeBoardErrorResponse(403, 'auth.forbidden');
  return safeBoardErrorResponse(404, 'resource.not-found');
}
