import type { ChatPromptClientPort } from '../../../ports/client/chat-client-port.js';
import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type { PreExecutionInterruptionSnapshot } from '../../../../domain/prompt-run/index.js';
import type {
  NegotiationCoordinationPublisher,
  ReplyStreamPublisher,
  ContextRequiredPublicationCapability,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type { RunNegotiationSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { RunFailureCollaboration } from '../../../ports/outbound/run/run-state-collaboration.js';
import type { NegotiationSessions } from '../prompt-run/collaboration/prompt-run-negotiation-collaborations.js';
import {
  resolvePreExecutionInterruption,
  type ResolvePreExecutionInterruptionCommand,
} from './pre-execution-interruption-resolution.js';
import type {
  ContextRequiredInstructionContext,
  ContextRequiredResponse,
  ContextRequiredWorkflow,
} from '../../../ports/outbound/hitl/context-required-workflow.js';

export type PreExecutionInterruptionResolutionResult =
  | { readonly kind: 'settled' }
  | {
      readonly kind: 'context_provided';
      readonly contextRequestId: string;
      readonly response: ContextRequiredResponse;
    };

export interface PreExecutionInterruptionResolver {
  (
    command: ResolvePreExecutionInterruptionCommand,
  ): Promise<PreExecutionInterruptionResolutionResult>;
}

export interface PromptRunPreExecutionInterruptionResponseContext {
  readonly client: ChatPromptClientPort;
  readonly runNegotiationSession: RunNegotiationSession;
  readonly negotiations: NegotiationSessions;
  readonly runs: RunFailureCollaboration;
  readonly clientPublisher: NegotiationCoordinationPublisher &
    ReplyStreamPublisher &
    ContextRequiredPublicationCapability;
  readonly contextRequiredWorkflow?: ContextRequiredWorkflow;
  readonly resolveInterruption: PreExecutionInterruptionResolver;
}

export interface PromptRunPreExecutionInterruptionResponseDependencies {
  readonly client: ChatPromptClientPort;
  readonly runNegotiationSession: RunNegotiationSession;
  readonly negotiations: NegotiationSessions;
  readonly runs: RunFailureCollaboration;
  readonly clientPublisher: NegotiationCoordinationPublisher &
    ReplyStreamPublisher &
    ContextRequiredPublicationCapability;
  readonly contextRequiredWorkflow?: ContextRequiredWorkflow;
  readonly resolveInterruption?: PreExecutionInterruptionResolver;
}

export interface PublishPromptRunPreExecutionInterruptionInput {
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly subAgentRun: SubAgentRun;
  readonly interruption: PreExecutionInterruptionSnapshot;
  readonly instructionContext?: ContextRequiredInstructionContext;
}

export interface PromptRunPreExecutionInterruptionPublisher {
  publish(
    input: PublishPromptRunPreExecutionInterruptionInput,
  ): Promise<PreExecutionInterruptionResolutionResult>;
}

export const createPromptRunPreExecutionInterruptionResponseContext = (
  input: PromptRunPreExecutionInterruptionResponseDependencies,
): PromptRunPreExecutionInterruptionResponseContext => ({
  client: input.client,
  runNegotiationSession: input.runNegotiationSession,
  negotiations: input.negotiations,
  runs: input.runs,
  clientPublisher: input.clientPublisher,
  contextRequiredWorkflow: input.contextRequiredWorkflow,
  resolveInterruption: input.resolveInterruption ?? resolvePreExecutionInterruption,
});
