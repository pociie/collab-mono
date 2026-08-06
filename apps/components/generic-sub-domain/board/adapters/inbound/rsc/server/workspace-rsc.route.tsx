import type { ReactNode } from 'react';
import { renderToReadableStream } from '@vitejs/plugin-rsc/rsc';
import type { TeamServiceClient } from '@collab/app-admin';
import type { WorkspaceServiceClient } from '../../../outbound/http-client/index.js';
import { WORKSPACE_PLUGIN_REGISTRY } from '../plugins/plugin-registry.js';
import { createWorkspaceViewerSettingsReader } from '../plugins/viewer-settings-reader.js';
import { createWorkspaceRscComponents } from './workspace-rsc-components.js';
import {
  authorizeBoardResource,
  canUseBoardUserScopedRead,
  verifiedSubject,
} from '../../../../application/security-control/board-authorization.js';
import { BoardHttpAuthorityResolver } from '../../http/security/board-http-authority.js';
import { safeBoardErrorResponse } from '../../http/security/safe-http-error.js';

export interface WorkspaceRscRouteOptions {
  workspaceClient: WorkspaceServiceClient;
  teamClient: TeamServiceClient;
  authorityResolver: BoardHttpAuthorityResolver;
}

type Lane = 'pool' | 'mine' | 'others';
const VALID_LANES: Lane[] = ['pool', 'mine', 'others'];

export async function handleWorkspaceRscRoute(
  request: Request,
  url: URL,
  options: WorkspaceRscRouteOptions,
): Promise<Response> {
  if (url.pathname !== '/workspace.rsc') {
    return safeBoardErrorResponse(404, 'resource.not-found');
  }

  const authority = await options.authorityResolver.resolve({
    headers: Object.fromEntries(request.headers.entries()),
  });
  if (!canUseBoardUserScopedRead(authority)) {
    return authority.kind === 'public' || authority.kind === 'setup'
      ? safeBoardErrorResponse(401, 'auth.unauthenticated')
      : safeBoardErrorResponse(403, 'auth.forbidden');
  }
  const subject = verifiedSubject(authority)!;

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
  const requestedUserId = url.searchParams.get('userId') ?? undefined;
  if (requestedUserId && requestedUserId !== subject.principalId) {
    return safeBoardErrorResponse(404, 'resource.not-found');
  }
  const userId = subject.principalId;
  const activeDocId = url.searchParams.get('docId') ?? undefined;

  let node: ReactNode;
  if (view === 'documents' || view === 'viewer') {
    const decision = authorizeBoardResource(authority, { teamId }, 'read');
    if (!decision.allowed) return decisionResponse(decision.reason);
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
    const decision = authorizeBoardResource(authority, { teamId }, 'read');
    if (!decision.allowed) return decisionResponse(decision.reason);
    node = <DashboardDeadlineServer teamId={teamId} />;
  } else if (view === 'lane' && lane) {
    const decision = authorizeBoardResource(authority, { teamId }, 'read');
    if (!decision.allowed) return decisionResponse(decision.reason);
    node = <MissionLaneForTeamServer teamId={teamId} lane={lane} />;
  } else {
    const missionId = url.searchParams.get('missionId') ?? '';
    if (!missionId) return safeBoardErrorResponse(404, 'resource.not-found');
    node = lane ? (
      <MissionLaneServer missionId={missionId} lane={lane} />
    ) : (
      <MissionWorkspaceServer missionId={missionId} />
    );
  }

  const stream = renderToReadableStream(node);

  return new Response(stream, {
    headers: {
      'content-type': 'text/x-component;charset=utf-8',
      'cache-control': 'private, no-store',
    },
  });
}

function decisionResponse(reason: 'unauthenticated' | 'forbidden' | 'not-found'): Response {
  if (reason === 'unauthenticated') return safeBoardErrorResponse(401, 'auth.unauthenticated');
  if (reason === 'forbidden') return safeBoardErrorResponse(403, 'auth.forbidden');
  return safeBoardErrorResponse(404, 'resource.not-found');
}
