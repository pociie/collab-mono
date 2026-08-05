import type {
  TeamModelSettings,
} from '../../../../../domain/prompt-run/index.js';
import type {
  ChatPromptClientPort,
} from '../../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../../domain/prompt-run/index.js';
import type {
  WorkflowAIReasoningEffort,
} from '../../../../ports/outbound/runtime/index.js';
import type {
  ChatContextReviewerFactory,
} from '../../../../ports/outbound/context/context-reviewer.js';
import type {
  ModelClientFactory,
} from '../../../../ports/outbound/runtime/runtime-model-client.js';
import type {
  ReplyErrorPublisher,
} from '../../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  RuntimeModelInteractions,
} from '../../../../ports/outbound/runtime/runtime-model-interactions.js';
import type { RuntimeRouteSession } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import {
  PromptRunModelExecutionAvailability,
} from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunModelExecutionCollaboration,
  type PromptRunModelExecutionReadiness,
} from './prompt-run-model-execution-collaboration.js';
import {
  PromptRunUnavailableResponse,
} from '../response/prompt-run-unavailable-response.js';

export interface PromptRunModelReadinessInput {
  readonly client: ChatPromptClientPort;
  readonly teamSettings: TeamModelSettings;
  readonly providerId?: string;
  readonly model?: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly runtimeRouteSession: RuntimeRouteSession;
}

export class PromptRunModelReadiness {
  private constructor(private readonly context: {
    readonly modelClientFactory: ModelClientFactory;
    readonly contextReviewerFactory: ChatContextReviewerFactory;
    readonly runtimeModelInteractions: RuntimeModelInteractions;
    readonly clientPublisher: ReplyErrorPublisher;
  }) {}

  static from(input: {
    readonly modelClientFactory: ModelClientFactory;
    readonly contextReviewerFactory: ChatContextReviewerFactory;
    readonly runtimeModelInteractions: RuntimeModelInteractions;
    readonly clientPublisher: ReplyErrorPublisher;
  }): PromptRunModelReadiness {
    return new PromptRunModelReadiness(input);
  }

  prepare(input: PromptRunModelReadinessInput): PromptRunModelExecutionReadiness {
    const modelExecution = PromptRunModelExecutionCollaboration.from({
      modelClientFactory: this.context.modelClientFactory,
      contextReviewerFactory: this.context.contextReviewerFactory,
      runtimeModelInteractions: this.context.runtimeModelInteractions,
    }).prepare({
      modelProviders: input.teamSettings.modelProviders,
      modelAuth: input.teamSettings.modelAuth,
      providerId: input.providerId,
      model: input.model,
      reasoningEffort: input.reasoningEffort,
      runtimeRouteSession: input.runtimeRouteSession,
    });
    const unavailableMessage = PromptRunModelExecutionAvailability
      .from(modelExecution)
      .unavailableMessage();
    if (unavailableMessage) {
      PromptRunUnavailableResponse.from({
        clientPublisher: this.context.clientPublisher,
      }).publish({
        client: input.client,
        message: unavailableMessage,
        requestRef: input.requestRef,
        taskRef: input.taskRef,
      });
    }
    return modelExecution;
  }
}
