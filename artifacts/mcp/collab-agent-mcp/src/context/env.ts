export interface CollabAgentMcpEnv {
  userId?: string;
  teamId?: string;
  projectId?: string;
  webApp: string;
  teamApi: string;
  workspaceApi: string;
  chatApi: string;
  draftEndpoint?: string;
  workspaceRoots: string[];
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/$/, '');
}

function fromPort(port: string | undefined, fallback: number): string {
  return `http://localhost:${port || fallback}`;
}

export function loadEnv(): CollabAgentMcpEnv {
  return {
    userId: process.env['COLLAB_USER_ID'] || process.env['ACTIVE_USER_ID'] || process.env['USER_ID'],
    teamId: process.env['COLLAB_TEAM_ID'] || process.env['ACTIVE_TEAM_ID'],
    projectId: process.env['COLLAB_PROJECT_ID'] || process.env['ACTIVE_PROJECT_ID'],
    webApp: trimTrailingSlash(
      process.env['COLLAB_WEB_URL'] ||
      process.env['COLLAB_WEB_APP'] ||
      fromPort(process.env['WEB_PORT'], 5173),
    ),
    teamApi: trimTrailingSlash(
      process.env['COLLAB_TEAM_API'] ||
      process.env['TEAM_SERVICE_URL'] ||
      fromPort(process.env['TEAM_PORT'], 3003),
    ),
    workspaceApi: trimTrailingSlash(
      process.env['COLLAB_WORKSPACE_API'] ||
      process.env['WORKSPACE_SERVICE_URL'] ||
      fromPort(process.env['WORKSPACE_PORT'], 3002),
    ),
    chatApi: trimTrailingSlash(
      process.env['COLLAB_CHAT_API'] ||
      process.env['CHAT_SERVICE_URL'] ||
      fromPort(process.env['CHAT_PORT'], 3001),
    ),
    draftEndpoint: process.env['COLLAB_CHAT_DRAFT_ENDPOINT'],
    workspaceRoots: [
      ...(process.env['COLLAB_WORKSPACE_ROOTS'] ?? '')
        .split(':')
        .map(entry => entry.trim())
        .filter(Boolean),
      process.env['COLLAB_ROOT'],
      process.cwd(),
    ].filter((entry): entry is string => Boolean(entry)),
  };
}
