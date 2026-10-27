import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  EvaluateContextSufficiency,
  GenerateAgentReply,
  PrepareCompanionAgentTurn,
  PrepareDynamicWorkflowExecution,
  PrepareRuntimeExecution,
  RunNegotiationSession,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  RouteAnswerPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  AgentRuntimeDriverFactoryPort,
} from '../../../ports/outbound/runtime/runtime-model-client.js';
import type {
  HandoffReloadRequestStore,
} from '../../../ports/outbound/session/handoff-reload-request-store.js';
import type {
  ModelReplyResponseCollaboration,
} from '../../../ports/outbound/run/run-response-collaboration.js';
import type {
  NegotiationSessions,
} from '../prompt-run/collaboration/prompt-run-negotiation-collaborations.js';
import {
  type ModelReplyAnswerGenerationInput,
  ModelReplyAnswerGeneration,
} from './model-reply-answer-generation.js';
import {
  type ModelReplyPreExecutionInterruptionInput,
  ModelReplyPreExecutionInterruptionResponse,
} from './model-reply-pre-execution-interruption-response.js';
import {
  type ModelReplyRouteControlNegotiationInput,
  ModelReplyRouteControlNegotiationOpening,
} from './model-reply-route-control-negotiation-opening.js';
import {
  type ModelReplyRunOpeningInput,
  ModelReplyRunOpening,
} from './model-reply-run-opening.js';
import {
  type ModelReplyRuntimePreparationInput,
  ModelReplyRuntimePreparation,
} from './model-reply-runtime-preparation.js';
import type {
  ManifestPreparationResult,
} from '../runtime-manifest/runtime-manifest-preparation.js';
import type { ExecuteBoundedModelLoop } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { ContextRequiredWorkflow } from '../../../ports/outbound/hitl/context-required-workflow.js';
import type { PreExecutionInterruptionResolutionResult } from '../pre-execution/prompt-run-pre-execution-interruption-response.js';

export interface ModelReplyResponseDependencies {
  readonly negotiations: NegotiationSessions;
  readonly runs: ModelReplyResponseCollaboration;
  readonly clientPublisher: RouteAnswerPublisher;
  readonly agentRuntimeDriverFactory: AgentRuntimeDriverFactoryPort;
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly runNegotiationSession: RunNegotiationSession;
  readonly useUnifiedRuntimeDriver: boolean;
  readonly executeBoundedModelLoop: ExecuteBoundedModelLoop;
  readonly handoffReloadRequests?: HandoffReloadRequestStore;
  readonly contextRequiredWorkflow: ContextRequiredWorkflow;
}

export interface ModelReplyRunOpener {
  open(input: ModelReplyRunOpeningInput): SubAgentRun;
}

export interface ModelReplyRouteControlNegotiator {
  open(input: ModelReplyRouteControlNegotiationInput): void;
}

export interface ModelReplyRuntimePreparer {
  prepare(input: ModelReplyRuntimePreparationInput): ManifestPreparationResult;
}

export interface ModelReplyPreExecutionInterruptionPublisher {
  publish(
    input: ModelReplyPreExecutionInterruptionInput,
  ): Promise<PreExecutionInterruptionResolutionResult>;
}

export interface ModelReplyAnswerGenerator {
  generate(input: ModelReplyAnswerGenerationInput): Promise<void>;
}

export interface ModelReplyResponseContext {
  readonly client: ChatPromptClientPort;
  readonly runOpening: ModelReplyRunOpener;
  readonly routeControlNegotiation: ModelReplyRouteControlNegotiator;
  readonly runtimePreparation: ModelReplyRuntimePreparer;
  readonly preExecutionInterruptionResponse: ModelReplyPreExecutionInterruptionPublisher;
  readonly answerGeneration: ModelReplyAnswerGenerator;
}

export interface ModelReplyResponseContextInput extends ModelReplyResponseDependencies {
  readonly client: ChatPromptClientPort;
  readonly evaluateSufficiency: EvaluateContextSufficiency;
  readonly generateAgentReply: GenerateAgentReply;
  readonly runOpening?: ModelReplyRunOpener;
  readonly routeControlNegotiation?: ModelReplyRouteControlNegotiator;
  readonly runtimePreparation?: ModelReplyRuntimePreparer;
  readonly preExecutionInterruptionResponse?: ModelReplyPreExecutionInterruptionPublisher;
  readonly answerGeneration?: ModelReplyAnswerGenerator;
}

export const createModelReplyResponseContext = (
  input: ModelReplyResponseContextInput,
): ModelReplyResponseContext => ({
  client: input.client,
  runOpening: input.runOpening ?? ModelReplyRunOpening.from({
    client: input.client,
    runs: input.runs,
  }),
  routeControlNegotiation: input.routeControlNegotiation ?? ModelReplyRouteControlNegotiationOpening.from({
    runNegotiationSession: input.runNegotiationSession,
    negotiations: input.negotiations,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
    client: input.client,
  }),
  runtimePreparation: input.runtimePreparation ?? ModelReplyRuntimePreparation.from({
    client: input.client,
    runs: input.runs,
    prepareRuntimeExecution: input.prepareRuntimeExecution,
    evaluateSufficiency: input.evaluateSufficiency,
    handoffReloadRequests: input.handoffReloadRequests,
  }),
  preExecutionInterruptionResponse: input.preExecutionInterruptionResponse
    ?? ModelReplyPreExecutionInterruptionResponse.from({
      runNegotiationSession: input.runNegotiationSession,
      negotiations: input.negotiations,
      runs: input.runs,
      clientPublisher: input.clientPublisher,
      client: input.client,
      contextRequiredWorkflow: input.contextRequiredWorkflow,
    }),
  answerGeneration: input.answerGeneration ?? ModelReplyAnswerGeneration.from({
    client: input.client,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
    agentRuntimeDriverFactory: input.agentRuntimeDriverFactory,
    prepareDynamicWorkflowExecution: input.prepareDynamicWorkflowExecution,
    prepareCompanionAgentTurn: input.prepareCompanionAgentTurn,
    generateAgentReply: input.generateAgentReply,
    useUnifiedRuntimeDriver: input.useUnifiedRuntimeDriver,
    executeBoundedModelLoop: input.executeBoundedModelLoop,
  }),
});
