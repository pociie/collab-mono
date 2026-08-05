import { createHmac } from 'node:crypto';
import type { ModelProvider, TeamModelSettings } from '../../../domain/prompt-run/index.js';
import type {
  CollabAgentEntry,
  LocalWorkflowDeclaration,
} from '../../../domain/prompt-run/index.js';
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

function defaultModelProviders(): ModelProvider[] {
  return DEFAULT_MODEL_PROVIDERS.map(provider => ({
    ...provider,
    models: [...provider.models],
  }));
}

const TEAM_SERVICE_URL = process.env['TEAM_SERVICE_URL'] ?? 'http://localhost:3003';

// team 서비스가 응답 없이 멈췄을 때(다운이 아니라 행) chat 파이프라인 전체가
// 영원히 대기하는 것을 막기 위한 타임아웃. 일반 조회는 수 ms~수백 ms면 끝나야 한다.
const TEAM_SETTINGS_TIMEOUT_MS = 8_000;
const PERSONAL_AGENT_SETTINGS_PATH = '/team/personal-agent-settings';

// ── Team service HTTP client — fetches Preset-configured providers/auth ───────

export async function fetchTeamModelSettings(
  teamId: string,
  userId: string,
): Promise<TeamModelSettings> {
  let agentSettingsRes: Response;
  let personalSettingsRes: Response;
  try {
    [agentSettingsRes, personalSettingsRes] = await Promise.all([
      fetch(`${TEAM_SERVICE_URL}/team/agent-settings?teamId=${encodeURIComponent(teamId)}`, {
        signal: AbortSignal.timeout(TEAM_SETTINGS_TIMEOUT_MS),
      }),
      fetch(
        `${TEAM_SERVICE_URL}${PERSONAL_AGENT_SETTINGS_PATH}?userId=${encodeURIComponent(userId)}`,
        {
          headers: teamSettingsServiceAuthHeaders({
            method: 'GET',
            path: PERSONAL_AGENT_SETTINGS_PATH,
            userId,
          }),
          signal: AbortSignal.timeout(TEAM_SETTINGS_TIMEOUT_MS),
        },
      ),
    ]);
  } catch (err) {
    if (err instanceof Error && err.name === 'TimeoutError') {
      throw new Error('팀 설정 조회 시간이 초과되었습니다. team 서비스 상태를 확인해 주세요.');
    }
    throw err;
  }

  if (!agentSettingsRes.ok) throw new Error(`팀 설정 조회 실패: ${agentSettingsRes.status}`);
  if (!personalSettingsRes.ok)
    throw new Error(`개인 설정 조회 실패: ${personalSettingsRes.status}`);

  return projectTeamModelSettings(
    (await agentSettingsRes.json()) as TeamAgentSettingsPayload,
    (await personalSettingsRes.json()) as PersonalAgentSettingsPayload,
  );
}

export function teamSettingsServiceAuthHeaders(input: {
  method: 'GET' | 'PATCH';
  path: string;
  userId: string;
  env?: NodeJS.ProcessEnv;
  now?: () => number;
}): Record<string, string> {
  const secret = (input.env ?? process.env).COLLAB_TEAM_SETTINGS_SERVICE_SECRET?.trim();
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) return {};
  const timestamp = String((input.now ?? Date.now)());
  const payload = createTeamSettingsServiceAuthPayload({ ...input, timestamp });
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return {
    'x-collab-team-settings-timestamp': timestamp,
    'x-collab-team-settings-signature': `v1:${signature}`,
  };
}

function createTeamSettingsServiceAuthPayload(input: {
  timestamp: string;
  method: 'GET' | 'PATCH';
  path: string;
  userId: string;
}): string {
  const userId = input.userId.trim();
  if (!/^\d{13}$/u.test(input.timestamp)) throw new Error('invalid timestamp');
  if (!input.path.startsWith('/team/') || input.path.includes('\n')) throw new Error('invalid path');
  if (!userId || userId.length > 256 || /[\n\r]/u.test(userId)) throw new Error('invalid userId');
  return ['collab-team-settings/v1', input.timestamp, input.method, input.path, userId].join('\n');
}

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

export function projectTeamModelSettings(
  agentSettings: TeamAgentSettingsPayload,
  personalSettings: PersonalAgentSettingsPayload,
): TeamModelSettings {
  const modelAuth = projectModelConnectionsForChat(personalSettings.modelAuth);
  const configuredProviders = agentSettings.modelProviders ?? [];
  const modelProviders =
    configuredProviders.length > 0 ? configuredProviders : defaultModelProviders();

  return {
    defaultModel: agentSettings.defaultModel,
    modelProviders: mergeConnectionModelsIntoProviders(modelProviders, modelAuth),
    modelAuth,
    entries: agentSettings.entries ?? [],
    declarations: agentSettings.declarations ?? [],
    contextEvidence: agentSettings.contextEvidence,
  };
}
