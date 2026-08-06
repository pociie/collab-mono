import type { ModelProvider, TeamModelSettings } from '../../../domain/prompt-run/index.js';
import type {
  CollabAgentEntry,
  LocalWorkflowDeclaration,
} from '../../../domain/prompt-run/index.js';
import {
  protectedServiceHeaders,
  type ChatGatewayServiceAuthority,
} from '../security/protected-service-request.js';
import {
  mergeConnectionModelsIntoProviders,
  projectModelConnectionsForChat,
} from './model-connection-projection.js';

// Mirrors @collab/team-contracts contracts to avoid a cross-app dependency
// while keeping the chat-gateway application port as the local contract owner.
const DEFAULT_MODEL_PROVIDERS: readonly ModelProvider[] = [
  {
    id: 'claude',
    kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    models: ['claude-sonnet-4-6', 'claude-opus-4-8', 'claude-haiku-4-5-20251001'],
  },
  {
    id: 'codex',
    kind: 'openai',
    models: ['gpt-5.5', 'codex-mini-latest', 'o3', 'o4-mini'],
  },
  {
    id: 'ollama',
    kind: 'ollama',
    models: ['gemma4:31b-cloud'],
  },
];

const TEAM_SETTINGS_TIMEOUT_MS = 8_000;

export interface TeamAgentSettingsPayload {
  defaultModel?: string;
  modelProviders?: ModelProvider[];
  entries?: CollabAgentEntry[];
  declarations?: LocalWorkflowDeclaration[];
  contextEvidence?: TeamModelSettings['contextEvidence'];
}

export interface PersonalAgentSettingsPayload {
  modelAuth?: unknown;
}

export async function fetchTeamModelSettings(
  teamId: string,
  userId: string,
  dependencies?: {
    readonly serviceUrl: string;
    readonly authority: ChatGatewayServiceAuthority;
    readonly fetcher?: typeof fetch;
  },
): Promise<TeamModelSettings> {
  if (!dependencies) throw new Error('internal.unavailable');

  const headers = protectedServiceHeaders({
    authority: dependencies.authority,
    audience: 'admin',
    teamId,
    principalId: userId,
  });
  const fetcher = dependencies.fetcher ?? fetch;

  let agentSettingsRes: Response;
  let personalSettingsRes: Response;
  try {
    [agentSettingsRes, personalSettingsRes] = await Promise.all([
      fetcher(
        `${dependencies.serviceUrl}/team/agent-settings?teamId=${encodeURIComponent(teamId)}`,
        {
          cache: 'no-store',
          headers,
          signal: AbortSignal.timeout(TEAM_SETTINGS_TIMEOUT_MS),
        },
      ),
      fetcher(
        `${dependencies.serviceUrl}/team/personal-agent-settings?userId=${encodeURIComponent(userId)}`,
        {
          cache: 'no-store',
          headers,
          signal: AbortSignal.timeout(TEAM_SETTINGS_TIMEOUT_MS),
        },
      ),
    ]);
  } catch {
    throw new Error('internal.unavailable');
  }

  if (!agentSettingsRes.ok || !personalSettingsRes.ok) throw new Error('internal.unavailable');

  try {
    return projectTeamModelSettings(
      (await agentSettingsRes.json()) as TeamAgentSettingsPayload,
      (await personalSettingsRes.json()) as PersonalAgentSettingsPayload,
    );
  } catch {
    throw new Error('internal.unavailable');
  }
}

export function projectTeamModelSettings(
  agentSettings: TeamAgentSettingsPayload,
  personalSettings: PersonalAgentSettingsPayload,
): TeamModelSettings {
  const modelAuth = projectModelConnectionsForChat(personalSettings.modelAuth);
  const configuredProviders = agentSettings.modelProviders ?? [];
  const modelProviders =
    configuredProviders.length > 0
      ? configuredProviders
      : DEFAULT_MODEL_PROVIDERS.map(provider => ({ ...provider, models: [...provider.models] }));

  return {
    defaultModel: agentSettings.defaultModel,
    modelProviders: mergeConnectionModelsIntoProviders(modelProviders, modelAuth),
    modelAuth,
    entries: agentSettings.entries ?? [],
    declarations: agentSettings.declarations ?? [],
    contextEvidence: agentSettings.contextEvidence,
  };
}
