import type {
  ModelAuthEntry,
  ModelProvider,
  TeamModelSettings,
} from '../../../domain/prompt-run/index.js';
import type {
  CollabAgentEntry,
  LocalWorkflowDeclaration,
} from '../../../domain/prompt-run/index.js';
import {
  protectedServiceHeaders,
  type ChatGatewayServiceAuthority,
} from '../security/protected-service-request.js';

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

function defaultModelProviders(): ModelProvider[] {
  return DEFAULT_MODEL_PROVIDERS.map(provider => ({
    ...provider,
    models: [...provider.models],
  }));
}

// team 서비스가 응답 없이 멈췄을 때(다운이 아니라 행) chat 파이프라인 전체가
// 영원히 대기하는 것을 막기 위한 타임아웃. 일반 조회는 수 ms~수백 ms면 끝나야 한다.
const TEAM_SETTINGS_TIMEOUT_MS = 8_000;

// ── Team service HTTP client — fetches Preset-configured providers/auth ───────

export async function fetchTeamModelSettings(
  teamId: string,
  userId: string,
  dependencies?: {
    readonly serviceUrl: string;
    readonly authority: ChatGatewayServiceAuthority;
    readonly fetcher?: typeof fetch;
  },
): Promise<TeamModelSettings> {
  if (!dependencies) {
    throw new Error('internal.unavailable');
  }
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

  let agentSettings: {
    defaultModel?: string;
    modelProviders?: ModelProvider[];
    entries?: CollabAgentEntry[];
    declarations?: LocalWorkflowDeclaration[];
    contextEvidence?: TeamModelSettings['contextEvidence'];
  };
  let personalSettings: { modelAuth?: ModelAuthEntry[] };
  try {
    agentSettings = (await agentSettingsRes.json()) as typeof agentSettings;
    personalSettings = (await personalSettingsRes.json()) as typeof personalSettings;
  } catch {
    throw new Error('internal.unavailable');
  }
  const modelProviders = agentSettings.modelProviders ?? [];

  return {
    defaultModel: agentSettings.defaultModel,
    modelProviders: modelProviders.length > 0 ? modelProviders : defaultModelProviders(),
    modelAuth: personalSettings.modelAuth ?? [],
    entries: agentSettings.entries ?? [],
    declarations: agentSettings.declarations ?? [],
    contextEvidence: agentSettings.contextEvidence,
  };
}
