// ── Local type mirrors ─────────────────────────────────────────────────────────
// Mirrors @collab/service-team contracts to avoid a cross-app dependency
// (apps/services/chat does not depend on @collab/service-team).

export interface ModelProviderDto {
  id: string;
  kind: 'anthropic' | 'openai' | 'ollama';
  baseUrl?: string;
  models: string[];
}

export interface ModelAuthEntryDto {
  providerId: string;
  selectedModel?: string;
  reasoningEffort?: 'low' | 'medium' | 'high';
  toolPolicy?: {
    executionProfile?: 'strict' | 'guided' | 'loosePersonal';
    webSearch?: 'disabled' | 'allowed';
    browserFetch?: 'disabled' | 'allowed';
    fileRead?: 'disabled' | 'workspaceOnly' | 'allowedRoots';
    shellCommand?: 'disabled' | 'readOnly' | 'allowed';
    workspaceEdit?: 'disabled' | 'proposalOnly' | 'allowed';
    providerNativeTools?: 'disabled' | 'allowed';
    approvedRoots?: string[];
    blockedPatterns?: string[];
  };
  connectionMethod?: 'apiKey' | 'cli' | 'cloudSignin' | 'localHttp';
  authenticated?: boolean;
  apiKey?: string;
  baseUrl?: string;
  organization?: string;
  checkedAt?: string;
}

export interface LocalAgentDefinitionDto {
  id: string;
  name?: string;
  tier: 'team' | 'personal';
  scope: string[];
  instructions?: string;
  skills?: string[];
  mcps?: string[];
  initScript?: string;
}

export interface TeamAgentPolicyDto {
  allowModelOverride: boolean;
  allowInstructionAppend: boolean;
  requiresApproval: boolean;
  preferredModel: string;
  preferredProvider?: string;
}

export interface CollabAgentEntryDto {
  agent: LocalAgentDefinitionDto;
  policy: TeamAgentPolicyDto;
}

export interface LocalWorkflowDeclarationDto {
  id: string;
  fromAgentId: string;
  toAgentId: string;
  spec: { trigger: string; context: string; autoRoute: boolean };
  policy: { maxSessionWait: string; maxCoordination: number };
  confidencePolicy?: {
    threshold: number;
    spawnBudgetHint: number;
    lowConfidenceAction: 'request_context' | 'add_review_agent' | 'request_approval' | 'stop';
  };
  markdown?: string;
}

export interface TeamModelSettings {
  defaultModel?: string;
  modelProviders: ModelProviderDto[];
  modelAuth: ModelAuthEntryDto[];
  entries: CollabAgentEntryDto[];
  declarations: LocalWorkflowDeclarationDto[];
}

const DEFAULT_MODEL_PROVIDERS: readonly ModelProviderDto[] = [
  {
    id: 'claude',
    kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    models: ['claude-sonnet-4-6', 'claude-opus-4-8', 'claude-haiku-4-5-20251001'],
  },
  {
    id: 'codex',
    kind: 'openai',
    models: ['codex-mini-latest', 'o3', 'o4-mini'],
  },
  {
    id: 'ollama',
    kind: 'ollama',
    models: [
      'gemma4:31b-cloud',
    ],
  },
];

function defaultModelProviders(): ModelProviderDto[] {
  return DEFAULT_MODEL_PROVIDERS.map(provider => ({
    ...provider,
    models: [...provider.models],
  }));
}

const TEAM_SERVICE_URL = process.env['TEAM_SERVICE_URL'] ?? 'http://localhost:3003';

// team 서비스가 응답 없이 멈췄을 때(다운이 아니라 행) chat 파이프라인 전체가
// 영원히 대기하는 것을 막기 위한 타임아웃. 일반 조회는 수 ms~수백 ms면 끝나야 한다.
const TEAM_SETTINGS_TIMEOUT_MS = 8_000;

// ── Team service HTTP client — fetches Preset-configured providers/auth ───────

export async function fetchTeamModelSettings(teamId: string, userId: string): Promise<TeamModelSettings> {
  let agentSettingsRes: Response;
  let personalSettingsRes: Response;
  try {
    [agentSettingsRes, personalSettingsRes] = await Promise.all([
      fetch(`${TEAM_SERVICE_URL}/team/agent-settings?teamId=${encodeURIComponent(teamId)}`, {
        signal: AbortSignal.timeout(TEAM_SETTINGS_TIMEOUT_MS),
      }),
      fetch(`${TEAM_SERVICE_URL}/team/personal-agent-settings?userId=${encodeURIComponent(userId)}`, {
        signal: AbortSignal.timeout(TEAM_SETTINGS_TIMEOUT_MS),
      }),
    ]);
  } catch (err) {
    if (err instanceof Error && err.name === 'TimeoutError') {
      throw new Error('팀 설정 조회 시간이 초과되었습니다. team 서비스 상태를 확인해 주세요.');
    }
    throw err;
  }

  if (!agentSettingsRes.ok) throw new Error(`팀 설정 조회 실패: ${agentSettingsRes.status}`);
  if (!personalSettingsRes.ok) throw new Error(`개인 설정 조회 실패: ${personalSettingsRes.status}`);

  const agentSettings = await agentSettingsRes.json() as {
    defaultModel?: string;
    modelProviders?: ModelProviderDto[];
    entries?: CollabAgentEntryDto[];
    declarations?: LocalWorkflowDeclarationDto[];
  };
  const personalSettings = await personalSettingsRes.json() as { modelAuth?: ModelAuthEntryDto[] };
  const modelProviders = agentSettings.modelProviders ?? [];

  return {
    defaultModel: agentSettings.defaultModel,
    modelProviders: modelProviders.length > 0 ? modelProviders : defaultModelProviders(),
    modelAuth: personalSettings.modelAuth ?? [],
    entries: agentSettings.entries ?? [],
    declarations: agentSettings.declarations ?? [],
  };
}
