import type {
  CollabAgentEntryDto,
  LocalWorkflowDeclarationDto,
  ModelAuthEntryDto,
  ModelProviderDto,
  TeamModelSettings,
} from '../../../application/ports/outbound/chat-prompt-ports.js';
import { createDaprServiceInvocationUrl } from '@collab/app-infra/dapr/invocation';

// Mirrors the team API application contract to avoid a cross-app dependency
// while keeping the chat-gateway application port as the local contract owner.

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

const TEAM_SERVICE_URL = createDaprServiceInvocationUrl({
  appId: process.env['TEAM_APP_ID'] ?? 'team-api',
});

// team 서비스가 응답 없이 멈췄을 때(다운이 아니라 행) chat 파이프라인 전체가
// 영원히 대기하는 것을 막기 위한 타임아웃. 일반 조회는 수 ms~수백 ms면 끝나야 한다.
const TEAM_SETTINGS_TIMEOUT_MS = 8_000;

function testRuntimeTeamModelSettings(): TeamModelSettings {
  return {
    defaultModel: 'test-runtime-model',
    modelProviders: [
      {
        id: 'codex',
        kind: 'openai',
        models: ['test-runtime-model'],
      },
    ],
    modelAuth: [
      {
        providerId: 'codex',
        selectedModel: 'test-runtime-model',
        connectionMethod: 'cli',
        authenticated: true,
        checkedAt: new Date(0).toISOString(),
        toolPolicy: {
          executionProfile: 'guided',
          webSearch: 'disabled',
          browserFetch: 'disabled',
          fileRead: 'workspaceOnly',
          shellCommand: 'readOnly',
          workspaceEdit: 'proposalOnly',
          providerNativeTools: 'disabled',
        },
      },
    ],
    entries: [
      {
        agent: {
          id: 'observer-runtime-validator',
          name: 'Observer Runtime Validator',
          tier: 'team',
          scope: ['plan', 'review', 'front'],
          instructions: 'Validate runtime observer state without external model calls.',
          skills: [],
          mcps: [],
        },
        policy: {
          allowModelOverride: true,
          allowInstructionAppend: false,
          requiresApproval: false,
          preferredModel: 'test-runtime-model',
          preferredProvider: 'codex',
        },
      },
    ],
    declarations: [
      {
        id: 'observer-runtime-validation',
        fromAgentId: 'observer-runtime-validator',
        toAgentId: 'observer-runtime-validator',
        spec: {
          trigger: 'status review validation',
          context: 'Validate populated run status and trace events for observer UI.',
          autoRoute: true,
        },
        policy: {
          maxSessionWait: '0s',
          maxCoordination: 0,
        },
        confidencePolicy: {
          threshold: 0.7,
          spawnBudgetHint: 1,
          lowConfidenceAction: 'request_context',
        },
      },
    ],
  };
}

// ── Team service HTTP client — fetches Preset-configured providers/auth ───────

export async function fetchTeamModelSettings(teamId: string, userId: string): Promise<TeamModelSettings> {
  if (process.env['CHAT_GATEWAY_TEST_RUNTIME'] === '1') {
    return testRuntimeTeamModelSettings();
  }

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
