import type {
  EvaluateContextSufficiency,
  GenerateAgentReply,
  GenerateStructuredOutput,
} from '@collab/feature-agent-runtime/inbound';
import type {
  ContextReviewer,
} from '../context/index.js';
import type {
  WorkflowAIClient,
} from './runtime-read-model.js';

export const RUNTIME_MODEL_INTERACTIONS = Symbol('RUNTIME_MODEL_INTERACTIONS');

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
