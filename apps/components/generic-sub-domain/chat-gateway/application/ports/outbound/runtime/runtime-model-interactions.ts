import type {
  EvaluateContextSufficiency,
  GenerateAgentReply,
  GenerateStructuredOutput,
  RuntimeRouteSession as AgentRuntimeRouteSession,
} from '@collab/feature-agent-runtime/inbound';
import type { ContextReviewer } from '../context/index.js';
import type { WorkflowAIClient } from './runtime-read-model.js';

export const RUNTIME_MODEL_INTERACTIONS = Symbol('RUNTIME_MODEL_INTERACTIONS');

/** Opaque route-session identity exposed only through this approved feature boundary port. */
export type RuntimeRouteSession = AgentRuntimeRouteSession;

export interface RuntimeModelInteractionUseCases {
  readonly generateAgentReply: GenerateAgentReply;
  readonly generateStructuredOutput: GenerateStructuredOutput;
  readonly evaluateContextSufficiency?: EvaluateContextSufficiency;
}

export interface RuntimeModelInteractions {
  prepare(input: {
    readonly workflowClient: WorkflowAIClient;
    readonly contextReviewer?: ContextReviewer;
  }): RuntimeModelInteractionUseCases;
}
