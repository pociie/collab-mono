import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunPublicStatusViewSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  GenerateAgentReply,
  MergeDynamicWorkflowConsensus,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  ApprovalQueue,
} from '../prompt-run/collaboration/prompt-run-approval-collaborations.js';
import type {
  RuntimeAnswerPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  StatusReportAnswerGenerationCollaboration,
} from '../../../ports/outbound/run/run-response-collaboration.js';
import type {
  AgentRuntimeDriverFactoryPort,
} from '../../../ports/outbound/runtime/runtime-model-client.js';
import {
  consumeLegacyModelReplyStream,
  type LegacyModelReplyStreamInput,
  type LegacyModelReplyStreamResult,
} from '../model-reply/legacy-model-reply-stream.js';
import {
  generateRuntimeTextResponse,
  type RuntimeTextResponseGenerationInput,
  type RuntimeTextResponseGenerationResult,
} from '../runtime-text/runtime-text-response-generation.js';
import type { ExecuteBoundedModelLoop } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import {
  StatusReportResponseCompletion,
} from './status-report-response-completion.js';
import {
  StatusReportPublicStatusView,
} from './status-report-public-status-view.js';

export interface RuntimeTextResponseGenerator {
  (input: RuntimeTextResponseGenerationInput): Promise<RuntimeTextResponseGenerationResult>;
}

export interface LegacyModelReplyStreamConsumer {
  (input: LegacyModelReplyStreamInput): Promise<LegacyModelReplyStreamResult>;
}

export interface StatusReportResponseCompleter {
  completeUnified(input: {
    readonly orchestratorRun: OrchestratorRun;
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
    readonly reply: string;
  }): void;

  completeLegacy(input: {
    readonly orchestratorRun: OrchestratorRun;
    readonly subAgentRun: SubAgentRun;
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
    readonly reply: string;
  }): SubAgentRun;
}

export interface StatusReportPublicStatusReader {
  current(): PromptRunPublicStatusViewSnapshot;
}

export interface StatusReportAnswerGenerationContext {
  readonly client: ChatPromptClientPort;
  readonly runs: StatusReportAnswerGenerationCollaboration;
  readonly approvals: ApprovalQueue;
  readonly clientPublisher: RuntimeAnswerPublisher;
  readonly agentRuntimeDriverFactory: AgentRuntimeDriverFactoryPort;
  readonly mergeDynamicWorkflowConsensus: MergeDynamicWorkflowConsensus;
  readonly generateAgentReply: GenerateAgentReply;
  readonly useUnifiedRuntimeDriver: boolean;
  readonly executeBoundedModelLoop: ExecuteBoundedModelLoop;
  readonly generateRuntimeText: RuntimeTextResponseGenerator;
  readonly consumeLegacyStream: LegacyModelReplyStreamConsumer;
  readonly completeResponse: StatusReportResponseCompleter;
  readonly publicStatusView: StatusReportPublicStatusReader;
}

export interface StatusReportAnswerGenerationContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: StatusReportAnswerGenerationCollaboration;
  readonly approvals: ApprovalQueue;
  readonly clientPublisher: RuntimeAnswerPublisher;
  readonly agentRuntimeDriverFactory: AgentRuntimeDriverFactoryPort;
  readonly mergeDynamicWorkflowConsensus: MergeDynamicWorkflowConsensus;
  readonly generateAgentReply: GenerateAgentReply;
  readonly useUnifiedRuntimeDriver: boolean;
  readonly executeBoundedModelLoop: ExecuteBoundedModelLoop;
  readonly generateRuntimeText?: RuntimeTextResponseGenerator;
  readonly consumeLegacyStream?: LegacyModelReplyStreamConsumer;
  readonly completeResponse?: StatusReportResponseCompleter;
  readonly publicStatusView?: StatusReportPublicStatusReader;
}

export const createStatusReportAnswerGenerationContext = (
  input: StatusReportAnswerGenerationContextInput,
): StatusReportAnswerGenerationContext => ({
  client: input.client,
  runs: input.runs,
  approvals: input.approvals,
  clientPublisher: input.clientPublisher,
  agentRuntimeDriverFactory: input.agentRuntimeDriverFactory,
  mergeDynamicWorkflowConsensus: input.mergeDynamicWorkflowConsensus,
  generateAgentReply: input.generateAgentReply,
  useUnifiedRuntimeDriver: input.useUnifiedRuntimeDriver,
  executeBoundedModelLoop: input.executeBoundedModelLoop,
  generateRuntimeText: input.generateRuntimeText ?? generateRuntimeTextResponse,
  consumeLegacyStream: input.consumeLegacyStream ?? consumeLegacyModelReplyStream,
  completeResponse: input.completeResponse ?? StatusReportResponseCompletion.from({
    client: input.client,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
    mergeDynamicWorkflowConsensus: input.mergeDynamicWorkflowConsensus,
  }),
  publicStatusView: input.publicStatusView ?? StatusReportPublicStatusView.from({
    approvals: input.approvals,
    runs: input.runs,
  }),
});
