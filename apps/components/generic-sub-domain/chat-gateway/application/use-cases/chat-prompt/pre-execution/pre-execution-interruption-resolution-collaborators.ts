import type { ChatPromptClientPort } from '../../../ports/client/chat-client-port.js';
import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type { CoordinationNegotiationSessionRecord } from '../../../../domain/coordination/index.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type {
  NegotiationCoordinationPublisher,
  ReplyStreamPublisher,
  ContextRequiredPublicationCapability,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type { RunNegotiationSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  HandoffReviewRequest,
  PromptReplyDeliverySnapshot,
} from '../../../../domain/prompt-run/index.js';
import type { NegotiationSessions } from '../prompt-run/collaboration/prompt-run-negotiation-collaborations.js';
import type { RunFailureCollaboration } from '../../../ports/outbound/run/run-state-collaboration.js';
import type { PromptRunShadowModeBindingHoldCollaboration } from '../prompt-run/lifetime/prompt-run-terminal-lifetime-notifier.js';
import { PreExecutionInterruptionReplyDelivery } from './pre-execution-interruption-reply-delivery.js';
import { PreExecutionInterruptionNegotiationOpening } from './pre-execution-interruption-negotiation-opening.js';
import type { ContextRequiredWorkflow } from '../../../ports/outbound/hitl/context-required-workflow.js';

export interface PreExecutionInterruptionReplyPublisher {
  publish(input: {
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
    readonly replyDelivery: PromptReplyDeliverySnapshot;
  }): void;
}

export interface PreExecutionInterruptionNegotiationOpener {
  open(input: {
    readonly requestRef: PromptRunRequestRef;
    readonly orchestratorRun: OrchestratorRun;
    readonly subAgentRun: SubAgentRun;
    readonly handoffReviewRequest: HandoffReviewRequest;
  }): CoordinationNegotiationSessionRecord;
}

export interface PreExecutionInterruptionResolutionDependencies {
  readonly client: ChatPromptClientPort;
  readonly runNegotiationSession: RunNegotiationSession;
  readonly negotiations: NegotiationSessions;
  readonly runs: RunFailureCollaboration & PromptRunShadowModeBindingHoldCollaboration;
  readonly clientPublisher: NegotiationCoordinationPublisher &
    ReplyStreamPublisher &
    ContextRequiredPublicationCapability;
  readonly contextRequiredWorkflow?: ContextRequiredWorkflow;
  readonly now?: () => number;
  readonly replyDelivery?: PreExecutionInterruptionReplyPublisher;
  readonly negotiationOpening?: PreExecutionInterruptionNegotiationOpener;
}

export interface PreExecutionInterruptionResolutionContext {
  readonly client: ChatPromptClientPort;
  readonly runs: RunFailureCollaboration & PromptRunShadowModeBindingHoldCollaboration;
  readonly now: () => number;
  readonly replyDelivery: PreExecutionInterruptionReplyPublisher;
  readonly negotiationOpening: PreExecutionInterruptionNegotiationOpener;
  readonly clientPublisher: ContextRequiredPublicationCapability;
  readonly contextRequiredWorkflow?: ContextRequiredWorkflow;
}

export const createPreExecutionInterruptionResolutionContext = (
  input: PreExecutionInterruptionResolutionDependencies,
): PreExecutionInterruptionResolutionContext => ({
  client: input.client,
  runs: input.runs,
  now: input.now ?? Date.now,
  replyDelivery:
    input.replyDelivery ??
    PreExecutionInterruptionReplyDelivery.from({
      client: input.client,
      clientPublisher: input.clientPublisher,
    }),
  negotiationOpening:
    input.negotiationOpening ??
    PreExecutionInterruptionNegotiationOpening.from({
      client: input.client,
      runNegotiationSession: input.runNegotiationSession,
      negotiations: input.negotiations,
      runs: input.runs,
      clientPublisher: input.clientPublisher,
    }),
  clientPublisher: input.clientPublisher,
  contextRequiredWorkflow: input.contextRequiredWorkflow,
});
