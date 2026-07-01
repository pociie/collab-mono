import type {
  AgentExecutionSelection,
  AgentRuntimeDriver,
} from '../../../application/ports/outbound/runtime/agent-runtime-driver.js';
import type {
  ServerAgentRuntimeDriverRequest,
  ServerAgentRuntimeDriverResolution,
  ServerAIClientRequest,
  ServerAIClientResolution,
} from '../../../application/ports/outbound/runtime/runtime-model-client.js';
import type {
  WorkflowAIClient,
} from '../../../application/ports/outbound/runtime/runtime-read-model.js';

// 클라이언트 타임아웃(600s)보다 30초 짧게 설정해 서버가 먼저 구체적인 에러를 내도록 한다.
// Claude extended thinking / 파일 분석 등 장시간 추론이 필요한 작업을 지원.
const CHAT_CLI_TIMEOUT_MS = 570_000; // 9분 30초

export interface ServerRuntimeModelAdapterFactory {
  createWorkflowAIClient(input: {
    readonly providers: ServerAIClientRequest['providers'];
    readonly credentials: ServerAIClientRequest['auth'];
    readonly preferredProviderId?: string;
    readonly preferredModel?: string;
    readonly preferredReasoningEffort?: ServerAIClientRequest['preferredReasoningEffort'];
    readonly cliTimeoutMs: number;
  }): {
    readonly ok: boolean;
    readonly client?: WorkflowAIClient;
    readonly message?: string;
  };
  createAgentRuntimeDriver(input: {
    readonly providers: ServerAgentRuntimeDriverRequest['providers'];
    readonly credentials: ServerAgentRuntimeDriverRequest['auth'];
    readonly preferredProviderId?: string;
    readonly preferredModel?: string;
    readonly preferredReasoningEffort?: ServerAgentRuntimeDriverRequest['preferredReasoningEffort'];
    readonly preferredSurface?: ServerAgentRuntimeDriverRequest['preferredSurface'];
    readonly requiresNativeHandoff?: boolean;
    readonly requiresNativeMcp?: boolean;
    readonly cliTimeoutMs: number;
  }): {
    readonly ok: boolean;
    readonly driver?: AgentRuntimeDriver;
    readonly selection?: AgentExecutionSelection;
    readonly message?: string;
  };
}

export function createServerAIClient(
  adapters: ServerRuntimeModelAdapterFactory,
  request: ServerAIClientRequest,
): ServerAIClientResolution {
  const creation = adapters.createWorkflowAIClient({
    providers: request.providers,
    credentials: request.auth,
    preferredProviderId: request.preferredProviderId,
    preferredModel: request.preferredModel,
    preferredReasoningEffort: request.preferredReasoningEffort,
    cliTimeoutMs: CHAT_CLI_TIMEOUT_MS,
  });

  if (!creation.ok || !creation.client) {
    return { client: null, error: creation.message };
  }

  return { client: creation.client };
}

export function createServerAgentRuntimeDriver(
  adapters: ServerRuntimeModelAdapterFactory,
  request: ServerAgentRuntimeDriverRequest,
): ServerAgentRuntimeDriverResolution {
  const creation = adapters.createAgentRuntimeDriver({
    providers: request.providers,
    credentials: request.auth,
    preferredProviderId: request.preferredProviderId,
    preferredModel: request.preferredModel,
    preferredReasoningEffort: request.preferredReasoningEffort,
    preferredSurface: request.preferredSurface,
    requiresNativeHandoff: request.requiresNativeHandoff,
    requiresNativeMcp: request.requiresNativeMcp,
    cliTimeoutMs: CHAT_CLI_TIMEOUT_MS,
  });

  if (!creation.ok || !creation.driver) {
    return {
      driver: null,
      selection: creation.selection,
      error: creation.message,
    };
  }

  return {
    driver: creation.driver,
    selection: creation.selection,
  };
}
