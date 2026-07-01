import { createWorkflowAIClientForModel, NodeCliCommandRunner } from '@collab/feature-agent-runtime/model-execution';
import type { WorkflowAIClient } from '@collab/feature-agent-runtime';
import type { ServerAIClientRequest, ServerAIClientResolution } from '../../../application/ports/outbound/chat-prompt-ports.js';

// 클라이언트 타임아웃(600s)보다 30초 짧게 설정해 서버가 먼저 구체적인 에러를 내도록 한다.
// Claude extended thinking / 파일 분석 등 장시간 추론이 필요한 작업을 지원.
const CHAT_CLI_TIMEOUT_MS = 570_000; // 9분 30초
const chatCliRunner = new NodeCliCommandRunner({ timeoutMs: CHAT_CLI_TIMEOUT_MS });

function createTestRuntimeAIClient(): WorkflowAIClient {
  return {
    async generateStructured<T>() {
      return {
        status: 'sufficient',
        missingContextCandidates: [],
        rationale: 'CHAT_GATEWAY_TEST_RUNTIME deterministic context sufficiency verdict.',
      } as T;
    },
    async generateText() {
      return 'CHAT_GATEWAY_TEST_RUNTIME status report completed from deterministic model client.';
    },
    async *streamText() {
      yield { type: 'started' };
      yield {
        type: 'reasoning_summary_delta',
        text: 'Inspecting RunStatusSnapshot from deterministic chat-gateway runtime validation.',
      };
      yield {
        type: 'text_delta',
        text: 'Runtime observer validation saw populated orchestrator and sub-agent trace state.',
      };
      yield {
        type: 'completed',
        text: 'Runtime observer validation saw populated orchestrator and sub-agent trace state.',
      };
    },
  };
}

export function createServerAIClient(request: ServerAIClientRequest): ServerAIClientResolution {
  if (process.env['CHAT_GATEWAY_TEST_RUNTIME'] === '1') {
    return { client: createTestRuntimeAIClient() };
  }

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
