import type { WorkflowAIClient, WorkflowAIReasoningEffort } from '@collab/feature-agent';
import { createWorkflowAIClientForModel, NodeCliCommandRunner } from '@collab/feature-agent';
import type { ModelAuthEntryDto, ModelProviderDto } from './team-settings-client.js';

// 클라이언트 타임아웃(600s)보다 30초 짧게 설정해 서버가 먼저 구체적인 에러를 내도록 한다.
// Claude extended thinking / 파일 분석 등 장시간 추론이 필요한 작업을 지원.
const CHAT_CLI_TIMEOUT_MS = 570_000; // 9분 30초
const chatCliRunner = new NodeCliCommandRunner({ timeoutMs: CHAT_CLI_TIMEOUT_MS });

export interface ServerAIClientRequest {
  readonly providers: readonly ModelProviderDto[];
  readonly auth: readonly ModelAuthEntryDto[];
  readonly preferredProviderId?: string;
  readonly preferredModel?: string;
  readonly preferredReasoningEffort?: WorkflowAIReasoningEffort;
}

export interface ServerAIClientResolution {
  readonly client: WorkflowAIClient | null;
  readonly error?: string;
}

export function createServerAIClient(request: ServerAIClientRequest): ServerAIClientResolution {
  const creation = createWorkflowAIClientForModel({
    providers: request.providers,
    credentials: request.auth,
    preferredProviderId: request.preferredProviderId,
    preferredModel: request.preferredModel,
    preferredReasoningEffort: request.preferredReasoningEffort,
    runner: chatCliRunner,
  });

  if (!creation.ok) {
    return { client: null, error: creation.message };
  }

  return { client: creation.client };
}
