import { createTeamServiceClient } from '@collab/app-admin';
import { AdminSessionAuthorityReader } from '../../adapters/outbound/http-client/admin-session-authority.reader.js';
import {
  BOARD_OBO_SESSION_HEADER,
  BOARD_SERVICE_AUDIENCE_HEADER,
  BOARD_SERVICE_ID_HEADER,
  BOARD_SERVICE_TOKEN_HEADER,
  BoardHttpAuthorityResolver,
  BoardServiceIdentityVerifier,
} from '../../adapters/inbound/http/security/board-http-authority.js';
import { createWorkspaceServiceClient } from '../../adapters/outbound/http-client/index.js';
import type { ProjectSnapshotRouteOptions } from '../../adapters/inbound/rsc/server/project-snapshot.route.js';
import type { WorkspaceRscRouteOptions } from '../../adapters/inbound/rsc/server/workspace-rsc.route.js';
import { resolveBoardSecurityRuntimeOptions } from '../security/board-security.options.js';

export interface WorkspaceRscRouteOptionsBundle {
  workspace: WorkspaceRscRouteOptions;
  projectSnapshot: ProjectSnapshotRouteOptions;
}

export async function getWorkspaceRscRouteOptions(
  incomingRequest: Request,
): Promise<WorkspaceRscRouteOptionsBundle> {
  const security = resolveBoardSecurityRuntimeOptions();
  const authorityResolver = new BoardHttpAuthorityResolver(
    new AdminSessionAuthorityReader({ baseUrl: security.adminServiceUrl }),
    new BoardServiceIdentityVerifier(security.serviceIdentities),
  );
  const workspaceClient = createWorkspaceServiceClient({
    baseUrl: process.env['WORKSPACE_SERVICE_URL'] ?? 'http://localhost:3002',
    fetch: workspaceForwardingFetch(incomingRequest),
  });
  const teamClient = createTeamServiceClient({
    baseUrl: process.env['TEAM_SERVICE_URL'] ?? 'http://localhost:3003',
    fetch: teamForwardingFetch(incomingRequest),
  });
  return {
    workspace: { workspaceClient, teamClient, authorityResolver },
    projectSnapshot: { workspaceClient, teamClient, authorityResolver },
  };
}

function workspaceForwardingFetch(incomingRequest: Request): typeof globalThis.fetch {
  return (input, init) => {
    const headers = new Headers(init?.headers);
    const cookie = incomingRequest.headers.get('cookie');
    if (cookie) headers.set('cookie', cookie);
    for (const name of [
      BOARD_SERVICE_ID_HEADER,
      BOARD_SERVICE_AUDIENCE_HEADER,
      BOARD_SERVICE_TOKEN_HEADER,
      BOARD_OBO_SESSION_HEADER,
    ]) {
      const value = incomingRequest.headers.get(name);
      if (value) headers.set(name, value);
    }
    return globalThis.fetch(input, { ...init, headers });
  };
}

function teamForwardingFetch(incomingRequest: Request): typeof globalThis.fetch {
  return (input, init) => {
    const headers = new Headers(init?.headers);
    const cookie = incomingRequest.headers.get('cookie');
    const onBehalfOfSession = incomingRequest.headers.get(BOARD_OBO_SESSION_HEADER);
    if (cookie) headers.set('cookie', cookie);
    if (!cookie && onBehalfOfSession) {
      headers.set('cookie', `collab_session=${encodeURIComponent(onBehalfOfSession)}`);
    }
    return globalThis.fetch(input, { ...init, headers });
  };
}
