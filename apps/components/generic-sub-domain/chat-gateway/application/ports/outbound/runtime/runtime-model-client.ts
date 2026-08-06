import type { ModelAuthEntry, ModelProvider } from '../../../../domain/prompt-run/index.js';
import type { WorkflowAIReasoningEffort } from './runtime-read-model.js';
import type {
  AgentExecutionSelection,
  AgentRuntimeDriver,
  ExecutionSurface,
} from './agent-runtime-driver.js';
import type { WorkflowAIClient } from './runtime-read-model.js';
import type { RuntimeRouteSession } from './runtime-model-interactions.js';

export const MODEL_CLIENT_FACTORY = Symbol('MODEL_CLIENT_FACTORY');
export const AGENT_RUNTIME_DRIVER_FACTORY = Symbol('AGENT_RUNTIME_DRIVER_FACTORY');

export interface ServerAIClientRequest {
  readonly providers: readonly ModelProvider[];
  readonly auth: readonly ModelAuthEntry[];
  readonly preferredProviderId?: string;
  readonly preferredModel?: string;
  readonly preferredReasoningEffort?: WorkflowAIReasoningEffort;
  /** Private request-lifetime carrier; never projected outside the application. */
  readonly runtimeRouteSession?: RuntimeRouteSession;
}

export interface ServerAIClientResolution {
  readonly client: WorkflowAIClient | null;
  readonly error?: string;
}

export interface ServerAgentRuntimeDriverRequest extends ServerAIClientRequest {
  readonly preferredSurface?: ExecutionSurface;
  readonly requiresNativeHandoff?: boolean;
  readonly requiresNativeMcp?: boolean;
}

export interface ServerAgentRuntimeDriverResolution {
  readonly driver: AgentRuntimeDriver | null;
  readonly selection?: AgentExecutionSelection;
  readonly error?: string;
}

export interface ModelClientFactory {
  create(request: ServerAIClientRequest): ServerAIClientResolution;
}

export interface AgentRuntimeDriverFactoryPort {
  create(request: ServerAgentRuntimeDriverRequest): ServerAgentRuntimeDriverResolution;
}
