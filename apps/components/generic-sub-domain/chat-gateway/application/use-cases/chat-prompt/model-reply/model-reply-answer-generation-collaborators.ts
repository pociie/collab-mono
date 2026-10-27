import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  PrepareCompanionAgentTurn,
  PrepareDynamicWorkflowExecution,
  GenerateAgentReply,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  RuntimeAnswerPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  ModelReplyAnswerGenerationCollaboration,
} from '../../../ports/outbound/run/run-response-collaboration.js';
import type {
  AgentRuntimeDriverFactoryPort,
} from '../../../ports/outbound/runtime/runtime-model-client.js';
import {
  consumeLegacyModelReplyStream,
  type LegacyModelReplyStreamInput,
  type LegacyModelReplyStreamResult,
} from './legacy-model-reply-stream.js';
import {
  completeModelReplyResponse,
  type CompleteModelReplyResponseCommand,
} from './model-reply-response-completion.js';
import {
  generateRuntimeTextResponse,
  type RuntimeTextResponseGenerationInput,
  type RuntimeTextResponseGenerationResult,
} from '../runtime-text/runtime-text-response-generation.js';
import type { ExecuteBoundedModelLoop } from '../../../ports/inbound/chat-runtime-use-case-ports.js';

export interface RuntimeTextResponseGenerator {
  (input: RuntimeTextResponseGenerationInput): Promise<RuntimeTextResponseGenerationResult>;
}

export interface LegacyModelReplyStreamConsumer {
  (input: LegacyModelReplyStreamInput): Promise<LegacyModelReplyStreamResult>;
}

export interface ModelReplyResponseCompleter {
  (input: CompleteModelReplyResponseCommand): Promise<SubAgentRun>;
}

export interface ModelReplyAnswerGenerationContext {
  readonly client: ChatPromptClientPort;
  readonly runs: ModelReplyAnswerGenerationCollaboration;
  readonly clientPublisher: RuntimeAnswerPublisher;
  readonly agentRuntimeDriverFactory: AgentRuntimeDriverFactoryPort;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly generateAgentReply: GenerateAgentReply;
  readonly useUnifiedRuntimeDriver: boolean;
  readonly executeBoundedModelLoop: ExecuteBoundedModelLoop;
  readonly generateRuntimeText: RuntimeTextResponseGenerator;
  readonly consumeLegacyStream: LegacyModelReplyStreamConsumer;
  readonly completeResponse: ModelReplyResponseCompleter;
}

export interface ModelReplyAnswerGenerationContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: ModelReplyAnswerGenerationCollaboration;
  readonly clientPublisher: RuntimeAnswerPublisher;
  readonly agentRuntimeDriverFactory: AgentRuntimeDriverFactoryPort;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly generateAgentReply: GenerateAgentReply;
  readonly useUnifiedRuntimeDriver: boolean;
  readonly executeBoundedModelLoop: ExecuteBoundedModelLoop;
  readonly generateRuntimeText?: RuntimeTextResponseGenerator;
  readonly consumeLegacyStream?: LegacyModelReplyStreamConsumer;
  readonly completeResponse?: ModelReplyResponseCompleter;
}

export const createModelReplyAnswerGenerationContext = (
  input: ModelReplyAnswerGenerationContextInput,
): ModelReplyAnswerGenerationContext => ({
  client: input.client,
  runs: input.runs,
  clientPublisher: input.clientPublisher,
  agentRuntimeDriverFactory: input.agentRuntimeDriverFactory,
  prepareDynamicWorkflowExecution: input.prepareDynamicWorkflowExecution,
  prepareCompanionAgentTurn: input.prepareCompanionAgentTurn,
  generateAgentReply: input.generateAgentReply,
  useUnifiedRuntimeDriver: input.useUnifiedRuntimeDriver,
  executeBoundedModelLoop: input.executeBoundedModelLoop,
  generateRuntimeText: input.generateRuntimeText ?? generateRuntimeTextResponse,
  consumeLegacyStream: input.consumeLegacyStream ?? consumeLegacyModelReplyStream,
  completeResponse: input.completeResponse ?? completeModelReplyResponse,
});
