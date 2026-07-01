import {
  createAgentRuntimeDriverForModel,
  createDefaultAgentRuntimeDriverFactoryDependencies,
  type AgentRuntimeDriverFactoryDependencies,
  type WorkflowAIClientFactory,
} from '../adapters/outbound/model-execution/agent-runtime-driver-factory.js';
import {
  createWorkflowAIClientForModel,
} from '../adapters/outbound/model-execution/workflow-ai-client-factory.js';
import type {
  RuntimeDriverSessionCollaborators,
} from '../application/runtime-driver-session.js';

export interface RuntimeModelAdapters {
  readonly createWorkflowAIClient: typeof createWorkflowAIClientForModel;
  readonly createAgentRuntimeDriver: typeof createAgentRuntimeDriverForModel;
}

export interface RuntimeModelAdaptersOptions {
  readonly workflowAIClientFactory?: WorkflowAIClientFactory;
  readonly runtimeSession?: RuntimeDriverSessionCollaborators;
  readonly agentRuntimeDriverFactoryDependencies?: Partial<AgentRuntimeDriverFactoryDependencies>;
}

export function runtimeModelAdapters(options: RuntimeModelAdaptersOptions = {}): RuntimeModelAdapters {
  const workflowAIClientFactory = options.workflowAIClientFactory;
  return {
    createWorkflowAIClient: workflowAIClientFactory
      ? input => workflowAIClientFactory.create(input)
      : createWorkflowAIClientForModel,
    createAgentRuntimeDriver(input, overrides = {}) {
      const defaultDependencies = createDefaultAgentRuntimeDriverFactoryDependencies({
        workflowAIClientFactory,
        runtimeSession: options.runtimeSession,
      });
      return createAgentRuntimeDriverForModel(input, {
        ...defaultDependencies,
        ...options.agentRuntimeDriverFactoryDependencies,
        ...overrides,
      });
    },
  };
}
