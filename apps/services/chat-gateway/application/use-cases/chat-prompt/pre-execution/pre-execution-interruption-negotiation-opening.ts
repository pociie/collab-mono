import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  CoordinationNegotiationSessionRecord,
} from '../../../../domain/coordination/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  HandoffReviewRequest,
} from '../../../../domain/prompt-run/index.js';
import type {
  NegotiationCoordinationPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  RunNegotiationSession,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  RunFailureCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import type {
  NegotiationSessions,
} from '../prompt-run/collaboration/prompt-run-negotiation-collaborations.js';
import {
  openNegotiationSession,
} from '../negotiation/negotiation-session-opening.js';

export class PreExecutionInterruptionNegotiationOpening {
  private constructor(private readonly context: {
    readonly client: ChatPromptClientPort;
    readonly runNegotiationSession: RunNegotiationSession;
    readonly negotiations: NegotiationSessions;
    readonly runs: RunFailureCollaboration;
    readonly clientPublisher: NegotiationCoordinationPublisher;
  }) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runNegotiationSession: RunNegotiationSession;
    readonly negotiations: NegotiationSessions;
    readonly runs: RunFailureCollaboration;
    readonly clientPublisher: NegotiationCoordinationPublisher;
  }): PreExecutionInterruptionNegotiationOpening {
    return new PreExecutionInterruptionNegotiationOpening(input);
  }

  open(input: {
    readonly requestRef: PromptRunRequestRef;
    readonly orchestratorRun: OrchestratorRun;
    readonly subAgentRun: SubAgentRun;
    readonly handoffReviewRequest: HandoffReviewRequest;
  }): CoordinationNegotiationSessionRecord {
    return openNegotiationSession({
      runNegotiationSession: this.context.runNegotiationSession,
      negotiations: this.context.negotiations,
      runs: this.context.runs,
      clientPublisher: this.context.clientPublisher,
      client: this.context.client,
      requestRef: input.requestRef,
      orchestratorRun: input.orchestratorRun,
      primaryRun: input.subAgentRun,
      subAgentRuns: [],
      title: input.handoffReviewRequest.title,
      summary: input.handoffReviewRequest.summary,
      kind: input.handoffReviewRequest.kind,
      requestedPermissions: input.handoffReviewRequest.requestedPermissions,
      risks: input.handoffReviewRequest.risks,
    });
  }
}
