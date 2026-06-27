import type { ReactNode } from 'react';
import { renderToReadableStream } from '@vitejs/plugin-rsc/rsc';
import { createTeamRscComponents } from '@collab/feature-team-collaboration/rsc';
import { createTeamServiceClient } from '@collab/team-contracts/client';

const TEAM_SERVICE_URL = process.env['TEAM_SERVICE_URL'] ?? 'http://localhost:3003';
const WORKSPACE_SERVICE_URL =
  process.env['WORKSPACE_SERVICE_URL'] ?? 'http://localhost:3002';

const teamClient = createTeamServiceClient({ baseUrl: TEAM_SERVICE_URL });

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
    read: () => teamClient.getStorageStatus(),
  },
  adminBaseUrl: TEAM_SERVICE_URL,
  synchronizedAdminUrls: [WORKSPACE_SERVICE_URL],
});

type View = 'navigation' | 'members' | 'projects' | 'dashboard' | 'storage' | 'member-profile';
const VALID_VIEWS: View[] = ['navigation', 'members', 'projects', 'dashboard', 'storage', 'member-profile'];

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname !== '/team.rsc') {
    return new Response('RSC route not found', { status: 404 });
  }

  const viewParam = url.searchParams.get('view') ?? url.searchParams.get('panel');
  const view = VALID_VIEWS.find(candidate => candidate === viewParam) ?? 'dashboard';

  let node: ReactNode;

  if (view === 'member-profile') {
    const teamId = url.searchParams.get('teamId') ?? '';
    const userId = url.searchParams.get('userId') || process.env['ACTIVE_USER_ID'] || '';
    node = <TeamMemberProfileServer teamId={teamId} userId={userId} />;
  } else if (view === 'storage') {
    node = <StorageSelectorServer />;
  } else if (view === 'navigation') {
    node = (
      <TeamNavigationServer
        activeTeamId={url.searchParams.get('activeTeamId') ?? undefined}
      />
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

if (import.meta.hot) {
  import.meta.hot.accept();
}
