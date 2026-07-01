import {
  createEvaluateContextSufficiencyUseCase,
} from '../application/use-cases/evaluate-context-sufficiency-use-case.js';
import {
  createGenerateAgentReplyUseCase,
} from '../application/use-cases/generate-agent-reply-use-case.js';
import {
  createGenerateStructuredOutputUseCase,
} from '../application/use-cases/generate-structured-output-use-case.js';
import type {
  EvaluateContextSufficiency,
} from '../application/ports/inbound/evaluate-context-sufficiency.js';
import type {
  GenerateAgentReply,
} from '../application/ports/inbound/generate-agent-reply.js';
import type {
  GenerateStructuredOutput,
} from '../application/ports/inbound/generate-structured-output.js';
import type {
  ContextReviewer,
} from '../application/ports/outbound/context-reviewer.js';
import type {
  WorkflowAIClient,
} from '../application/ports/outbound/workflow-ai-client.js';

export type {
  ContextReviewer,
  ContextReviewInput,
} from '../application/ports/outbound/context-reviewer.js';
export type {
  WorkflowAIClient,
  WorkflowAIChatInput,
  WorkflowAIChatMessage,
  WorkflowAIClientInput,
  WorkflowAIContextAttachment,
  WorkflowAIReasoningEffort,
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
  WorkflowAIToolExecutionProfile,
  WorkflowAIToolPolicy,
} from '../application/ports/outbound/workflow-ai-client.js';

export interface ModelInteractionUseCases {
  readonly generateAgentReply: GenerateAgentReply;
  readonly generateStructuredOutput: GenerateStructuredOutput;
  readonly evaluateContextSufficiency?: EvaluateContextSufficiency;
}

export interface ModelInteractionInput {
  readonly workflowClient: WorkflowAIClient;
  readonly contextReviewer?: ContextReviewer;
}

export function modelInteractionUseCases(
  input: ModelInteractionInput,
): ModelInteractionUseCases {
  return {
    generateAgentReply: createGenerateAgentReplyUseCase(input.workflowClient),
    generateStructuredOutput: createGenerateStructuredOutputUseCase(input.workflowClient),
    evaluateContextSufficiency: input.contextReviewer
      ? createEvaluateContextSufficiencyUseCase(input.contextReviewer)
      : undefined,
  };
}
