import type {
  ModelAuthEntry,
  ModelProvider,
} from '../../../../../domain/prompt-run/index.js';
import type {
  EvaluateContextSufficiency,
  GenerateAgentReply,
  GenerateStructuredOutput,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  RuntimeModelInteractions,
} from '../../../../ports/outbound/runtime/runtime-model-interactions.js';
import type {
  ChatContextReviewerFactory,
} from '../../../../ports/outbound/context/context-reviewer.js';
import type {
  ModelClientFactory,
} from '../../../../ports/outbound/runtime/runtime-model-client.js';
import {
  PromptRunAvailableModelExecution,
} from '../../../../../domain/prompt-run/index.js';
import type { RuntimeRouteSession } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';

export type PromptRunModelExecutionReadiness =
  | {
      readonly ok: true;
      readonly modelAuth: readonly ModelAuthEntry[];
      readonly generateAgentReply: GenerateAgentReply;
      readonly generateStructuredOutput: GenerateStructuredOutput;
      readonly evaluateContextSufficiency?: EvaluateContextSufficiency;
    }
  | {
      readonly ok: false;
      readonly message: string;
    };

export class PromptRunModelExecutionCollaboration {
  private constructor(
    private readonly input: {
      readonly modelClientFactory: ModelClientFactory;
      readonly contextReviewerFactory: ChatContextReviewerFactory;
      readonly runtimeModelInteractions: RuntimeModelInteractions;
    },
  ) {}

  static from(input: {
    readonly modelClientFactory: ModelClientFactory;
    readonly contextReviewerFactory: ChatContextReviewerFactory;
    readonly runtimeModelInteractions: RuntimeModelInteractions;
  }): PromptRunModelExecutionCollaboration {
    return new PromptRunModelExecutionCollaboration(input);
  }

  prepare(input: {
    readonly modelProviders: readonly ModelProvider[];
    readonly modelAuth: readonly ModelAuthEntry[];
    readonly providerId?: string;
    readonly model?: string;
    readonly reasoningEffort?: 'low' | 'medium' | 'high';
    readonly runtimeRouteSession: RuntimeRouteSession;
  }): PromptRunModelExecutionReadiness {
    const { client: aiClient, error } = this.input.modelClientFactory.create({
      providers: input.modelProviders,
      auth: input.modelAuth,
      preferredProviderId: input.providerId,
      preferredModel: input.model,
      preferredReasoningEffort: input.reasoningEffort,
      runtimeRouteSession: input.runtimeRouteSession,
    });
    if (!aiClient) {
      return {
        ok: false,
        message: error ?? PromptRunAvailableModelExecution.unconfiguredMessage(),
      };
    }

    const interactions = this.input.runtimeModelInteractions.prepare({
      workflowClient: aiClient,
      contextReviewer: this.input.contextReviewerFactory.create({
        aiClient,
        model: input.model,
        provider: input.providerId,
      }),
    });
    return {
      ok: true,
      modelAuth: input.modelAuth,
      generateAgentReply: interactions.generateAgentReply,
      generateStructuredOutput: interactions.generateStructuredOutput,
      evaluateContextSufficiency: interactions.evaluateContextSufficiency,
    };
  }
}
