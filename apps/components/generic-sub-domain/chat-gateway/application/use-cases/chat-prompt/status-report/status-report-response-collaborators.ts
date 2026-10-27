import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  EvaluateContextSufficiency,
  GenerateAgentReply,
  MergeDynamicWorkflowConsensus,
  PrepareRuntimeExecution,
  RunNegotiationSession,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  RouteAnswerPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  StatusReportResponseCollaboration,
} from '../../../ports/outbound/run/run-response-collaboration.js';
import type {
  AgentRuntimeDriverFactoryPort,
} from '../../../ports/outbound/runtime/runtime-model-client.js';
import type {
  HandoffReloadRequestStore,
} from '../../../ports/outbound/session/handoff-reload-request-store.js';
import type {
  ApprovalQueue,
} from '../prompt-run/collaboration/prompt-run-approval-collaborations.js';
import type {
  NegotiationSessions,
} from '../prompt-run/collaboration/prompt-run-negotiation-collaborations.js';
import {
  type StatusReportAnswerGenerationInput,
  StatusReportAnswerGeneration,
} from './status-report-answer-generation.js';
import {
  type StatusReportPreExecutionInterruptionInput,
  StatusReportPreExecutionInterruptionResponse,
} from './status-report-pre-execution-interruption-response.js';
import {
  type StatusReportRunOpeningInput,
  StatusReportRunOpening,
} from './status-report-run-opening.js';
import {
  type StatusReportRuntimePreparationInput,
  StatusReportRuntimePreparation,
} from './status-report-runtime-preparation.js';
import type {
  ManifestPreparationResult,
} from '../runtime-manifest/runtime-manifest-preparation.js';
import type { ExecuteBoundedModelLoop } from '../../../ports/inbound/chat-runtime-use-case-ports.js';

export interface StatusReportResponseDependencies {
  readonly approvals: ApprovalQueue;
  readonly negotiations: NegotiationSessions;
  readonly runs: StatusReportResponseCollaboration;
  readonly clientPublisher: RouteAnswerPublisher;
  readonly agentRuntimeDriverFactory: AgentRuntimeDriverFactoryPort;
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
  readonly mergeDynamicWorkflowConsensus: MergeDynamicWorkflowConsensus;
  readonly runNegotiationSession: RunNegotiationSession;
  readonly useUnifiedRuntimeDriver: boolean;
  readonly executeBoundedModelLoop: ExecuteBoundedModelLoop;
  readonly handoffReloadRequests?: HandoffReloadRequestStore;
}

export interface StatusReportRunOpener {
  open(input: StatusReportRunOpeningInput): SubAgentRun;
}

export interface StatusReportRuntimePreparer {
  prepare(input: StatusReportRuntimePreparationInput): ManifestPreparationResult;
}

export interface StatusReportPreExecutionInterruptionPublisher {
  publish(input: StatusReportPreExecutionInterruptionInput): void;
}

export interface StatusReportAnswerGenerator {
  generate(input: StatusReportAnswerGenerationInput): Promise<void>;
}

export interface StatusReportResponseContext {
  readonly client: ChatPromptClientPort;
  readonly runOpening: StatusReportRunOpener;
  readonly runtimePreparation: StatusReportRuntimePreparer;
  readonly preExecutionInterruptionResponse: StatusReportPreExecutionInterruptionPublisher;
  readonly answerGeneration: StatusReportAnswerGenerator;
}

export interface StatusReportResponseContextInput extends StatusReportResponseDependencies {
  readonly client: ChatPromptClientPort;
  readonly evaluateSufficiency: EvaluateContextSufficiency;
  readonly generateAgentReply: GenerateAgentReply;
  readonly runOpening?: StatusReportRunOpener;
  readonly runtimePreparation?: StatusReportRuntimePreparer;
  readonly preExecutionInterruptionResponse?: StatusReportPreExecutionInterruptionPublisher;
  readonly answerGeneration?: StatusReportAnswerGenerator;
}

export const createStatusReportResponseContext = (
  input: StatusReportResponseContextInput,
): StatusReportResponseContext => ({
  client: input.client,
  runOpening: input.runOpening ?? StatusReportRunOpening.from({
    client: input.client,
    runs: input.runs,
  }),
  runtimePreparation: input.runtimePreparation ?? StatusReportRuntimePreparation.from({
    client: input.client,
    runs: input.runs,
    prepareRuntimeExecution: input.prepareRuntimeExecution,
    evaluateSufficiency: input.evaluateSufficiency,
    handoffReloadRequests: input.handoffReloadRequests,
  }),
  preExecutionInterruptionResponse: input.preExecutionInterruptionResponse
    ?? StatusReportPreExecutionInterruptionResponse.from({
      runNegotiationSession: input.runNegotiationSession,
      negotiations: input.negotiations,
      runs: input.runs,
      clientPublisher: input.clientPublisher,
      client: input.client,
    }),
  answerGeneration: input.answerGeneration ?? StatusReportAnswerGeneration.from({
    client: input.client,
    runs: input.runs,
    approvals: input.approvals,
    clientPublisher: input.clientPublisher,
    agentRuntimeDriverFactory: input.agentRuntimeDriverFactory,
    mergeDynamicWorkflowConsensus: input.mergeDynamicWorkflowConsensus,
    generateAgentReply: input.generateAgentReply,
    useUnifiedRuntimeDriver: input.useUnifiedRuntimeDriver,
    executeBoundedModelLoop: input.executeBoundedModelLoop,
  }),
});
