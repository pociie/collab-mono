import type { CollabAgentMcpEnv } from './env.js';
import type { CollabClients, PersonalSettingsDto, WorkspaceContextDto } from '../clients/collab-clients.js';

export interface ScopeInput {
  userId?: string;
  teamId?: string;
  projectId?: string;
}

export interface ResolvedScope {
  userId: string;
  teamId: string;
  projectId: string;
  personalSettings?: PersonalSettingsDto;
}

export interface RuntimeContext {
  env: CollabAgentMcpEnv;
  clients: CollabClients;
  resolveScope(input?: ScopeInput): Promise<ResolvedScope>;
  getWorkspaceContext(input?: ScopeInput): Promise<WorkspaceContextDto>;
}

function requiredUserId(env: CollabAgentMcpEnv, input?: ScopeInput): string {
  const userId = input?.userId || env.userId;
  if (!userId) {
    throw new Error(
      'userId is required. Pass userId to the tool or set COLLAB_USER_ID.',
    );
  }
  return userId;
}

export function createRuntimeContext(env: CollabAgentMcpEnv, clients: CollabClients): RuntimeContext {
  return {
    env,
    clients,

    async resolveScope(input = {}) {
      const userId = requiredUserId(env, input);
      let personalSettings: PersonalSettingsDto | undefined;
      try {
        personalSettings = await clients.team.get<PersonalSettingsDto>(
          '/team/personal-settings',
          { userId },
        );
      } catch {
        personalSettings = undefined;
      }

      const teamId = input.teamId || env.teamId || personalSettings?.activeTeamId;
      if (!teamId) {
        throw new Error(
          'teamId is required. Pass teamId, set COLLAB_TEAM_ID, or configure personal settings.',
        );
      }

      const projectId = input.projectId || env.projectId || personalSettings?.activeProjectId;
      if (!projectId) {
        throw new Error(
          'projectId is required. Pass projectId, set COLLAB_PROJECT_ID, or configure personal settings.',
        );
      }

      return { userId, teamId, projectId, personalSettings };
    },

    async getWorkspaceContext(input = {}) {
      const scope = await this.resolveScope(input);
      return clients.team.get<WorkspaceContextDto>('/team/workspace-context', {
        teamId: scope.teamId,
        userId: scope.userId,
      });
    },
  };
}
