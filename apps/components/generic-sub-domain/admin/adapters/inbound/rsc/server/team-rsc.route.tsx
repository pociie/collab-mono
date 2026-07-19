import type { ReactNode } from 'react';
import { renderToReadableStream } from '@vitejs/plugin-rsc/rsc';
import type { StorageEndpointStatusDto } from '../../../../read-model.js';
import type { TeamServiceClient } from '../../../outbound/http-client/index.js';
import { createTeamRscComponents } from './team-rsc-components.js';

export interface TeamRscRouteOptions {
  teamClient: TeamServiceClient;
  teamServiceUrl: string;
  workspaceServiceUrl: string;
  activeUserId?: string;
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

  const {
    TeamNavigationServer,
    TeamDashboardServer,
    TeamMembersServer,
    TeamProjectsServer,
    TeamMemberProfileServer,
    StorageSelectorServer,
  } = createTeamRscComponents({
    dashboardReader: {
      read: teamId => options.teamClient.getDashboardSummary(teamId),
    },
    navigationReader: {
      read: activeTeamId => options.teamClient.getNavigation(activeTeamId),
    },
    storageConfigReader: {
      read: async () => toStorageConfigStatus(await options.teamClient.getStorageStatus()),
    },
    adminBaseUrl: options.teamServiceUrl,
    synchronizedAdminUrls: [options.workspaceServiceUrl],
  });

  const viewParam = url.searchParams.get('view') ?? url.searchParams.get('panel');
  const view = VALID_VIEWS.find(candidate => candidate === viewParam) ?? 'dashboard';

  let node: ReactNode;

  if (view === 'member-profile') {
    const teamId = url.searchParams.get('teamId') ?? '';
    const userId = url.searchParams.get('userId') || options.activeUserId || '';
    node = <TeamMemberProfileServer teamId={teamId} userId={userId} />;
  } else if (view === 'storage') {
    node = <StorageSelectorServer />;
  } else if (view === 'navigation') {
    node = (
      <TeamNavigationServer activeTeamId={url.searchParams.get('activeTeamId') ?? undefined} />
    );
  } else {
    const teamId = url.searchParams.get('teamId') ?? '';
    if (!teamId) {
      return new Response('teamId is required', { status: 400 });
    }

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
