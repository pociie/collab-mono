import type { ReactNode } from 'react';
import { randomUUID } from 'node:crypto';
import { renderToReadableStream } from '@vitejs/plugin-rsc/rsc';
import type { StorageEndpointStatusDto } from '../../../../read-model.js';
import type { TeamServiceClient } from '../../../outbound/http-client/index.js';
import { createTeamRscComponents } from './team-rsc-components.js';
import {
  authorizeTeamScope,
  canManageStorage,
  type RequestAuthority,
} from '../../../../application/security-control/request-authority.js';

export interface TeamRscRouteOptions {
  teamClient: TeamServiceClient;
  teamClientForRequest?: (request: Request) => TeamServiceClient;
  resolveAuthority: (request: Request) => Promise<RequestAuthority>;
  teamServiceUrl: string;
  workspaceServiceUrl: string;
}

type View = 'navigation' | 'members' | 'projects' | 'dashboard' | 'storage' | 'member-profile';
const VALID_VIEWS: View[] = [
  'navigation',
  'members',
  'projects',
  'dashboard',
  'storage',
  'member-profile',
];

export async function handleTeamRscRoute(
  request: Request,
  options: TeamRscRouteOptions,
): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname !== '/team.rsc') {
    return new Response('RSC route not found', { status: 404 });
  }

  let authority: RequestAuthority;
  try {
    authority = await options.resolveAuthority(request);
  } catch {
    return safeRscError(401, 'auth.unauthenticated');
  }
  if (authority.kind === 'public' || authority.kind === 'setup') {
    return safeRscError(401, 'auth.unauthenticated');
  }
  if (
    authority.kind === 'service' &&
    (!authority.capabilities.includes('team:read') || !authority.onBehalfOf)
  ) {
    return safeRscError(403, 'auth.forbidden');
  }
  const teamClient = options.teamClientForRequest?.(request) ?? options.teamClient;

  const {
    TeamNavigationServer,
    TeamDashboardServer,
    TeamMembersServer,
    TeamProjectsServer,
    TeamMemberProfileServer,
    StorageSelectorServer,
  } = createTeamRscComponents({
    dashboardReader: {
      read: teamId => teamClient.getDashboardSummary(teamId),
    },
    navigationReader: {
      read: activeTeamId => teamClient.getNavigation(activeTeamId),
    },
    storageConfigReader: {
      read: async () => toStorageConfigStatus(await teamClient.getStorageStatus()),
    },
    adminBaseUrl: options.teamServiceUrl,
    synchronizedAdminUrls: [options.workspaceServiceUrl],
  });

  const viewParam = url.searchParams.get('view') ?? url.searchParams.get('panel');
  const view = VALID_VIEWS.find(candidate => candidate === viewParam) ?? 'dashboard';

  let node: ReactNode;

  if (view === 'member-profile') {
    const teamId = url.searchParams.get('teamId') ?? '';
    const decision = authorizeTeamScope(authority, teamId, 'read', 'team:read');
    if (!decision.allowed) return decisionResponse(decision.reason);
    const userId = url.searchParams.get('userId') ?? decision.principalId;
    node = <TeamMemberProfileServer teamId={teamId} userId={userId} />;
  } else if (view === 'storage') {
    if (!canManageStorage(authority)) return safeRscError(403, 'auth.forbidden');
    node = <StorageSelectorServer />;
  } else if (view === 'navigation') {
    const memberships = subjectMemberships(authority);
    if (memberships.length === 0) return safeRscError(404, 'resource.not-found');
    const requestedTeamId = url.searchParams.get('activeTeamId') ?? undefined;
    const activeTeamId =
      memberships.find(membership => membership.teamId === requestedTeamId)?.teamId ??
      memberships[0]?.teamId;
    node = <TeamNavigationServer activeTeamId={activeTeamId} />;
  } else {
    const teamId = url.searchParams.get('teamId') ?? '';
    if (!teamId) {
      return safeRscError(404, 'resource.not-found');
    }
    const decision = authorizeTeamScope(authority, teamId, 'read', 'team:read');
    if (!decision.allowed) return decisionResponse(decision.reason);

    if (view === 'members') {
      node = <TeamMembersServer teamId={teamId} />;
    } else if (view === 'projects') {
      node = <TeamProjectsServer teamId={teamId} />;
    } else {
      node = <TeamDashboardServer teamId={teamId} />;
    }
  }

  const stream = renderToReadableStream(node);

  return new Response(stream, {
    headers: { 'content-type': 'text/x-component;charset=utf-8' },
  });
}

function subjectMemberships(authority: RequestAuthority) {
  return authority.kind === 'browser'
    ? authority.memberships
    : authority.kind === 'service' &&
        authority.capabilities.includes('team:read') &&
        authority.onBehalfOf
      ? authority.onBehalfOf.memberships
      : [];
}

function decisionResponse(reason: 'unauthenticated' | 'forbidden' | 'not-found'): Response {
  if (reason === 'unauthenticated') return safeRscError(401, 'auth.unauthenticated');
  if (reason === 'not-found') return safeRscError(404, 'resource.not-found');
  return safeRscError(403, 'auth.forbidden');
}

function safeRscError(
  status: number,
  code: 'auth.unauthenticated' | 'auth.forbidden' | 'resource.not-found',
): Response {
  return Response.json(
    {
      code,
      retryable: false,
      correlationId: `admin_${randomUUID()}`,
    },
    { status, headers: { 'Cache-Control': 'private, no-store' } },
  );
}

function toStorageConfigStatus(status: StorageEndpointStatusDto) {
  return {
    current: status.current,
    available: status.available,
    vaultPath:
      typeof status.details?.['obsidianApiUrl'] === 'string'
        ? status.details['obsidianApiUrl']
        : undefined,
    notionConfigured: status.configured.notion,
    revision: status.revision,
    lastSyncedAt: status.lastSyncedAt,
    itemCount: status.itemCount,
    refreshMs: status.refreshMs,
    error: status.error,
  };
}
