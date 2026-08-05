import type { PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import {
  CoordinationOutcome,
  CoordinationResolution,
  CoordinationResolutionRequest,
} from '../../../../domain/coordination/index.js';
import type {
  ContextEvidenceContinuationCommand,
  CoordinationNegotiationSessionRecord,
} from '../../../../domain/coordination/index.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type { NegotiationResolutionPublisher } from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type { ChatPromptClientConnectionPort } from '../../../ports/client/chat-client-port.js';
import {
  settleCoordinationResolution,
  type NegotiationResolutionWorkflowResult,
  type NegotiationWorkflowClientPort,
  type NegotiationWorkflowRunPort,
} from '../settlement/coordination-resolution-settlement.js';

export interface NegotiationResolutionClock {
  now(): number;
}

/** Application-private B2-A seam; production remains dormant until composition injects it. */
export interface NegotiationContinuationReservation {
  reserve(input: {
    readonly command: ContextEvidenceContinuationCommand;
    readonly connectionId: string;
  }): unknown;
}

const systemNegotiationResolutionClock: NegotiationResolutionClock = {
  now: () => Date.now(),
};

export class NegotiationResolutionWorkflowService {
  constructor(
    private readonly clientPublisher: NegotiationResolutionPublisher,
    private readonly clock: NegotiationResolutionClock = systemNegotiationResolutionClock,
    private readonly continuationReservation?: NegotiationContinuationReservation,
  ) {}

  apply<Client extends NegotiationWorkflowClientPort & ChatPromptClientConnectionPort>(
    client: Client,
    input: {
      session: CoordinationNegotiationSessionRecord;
      approved: boolean;
      taskRef?: PromptRunTaskRef;
    },
    runs: NegotiationWorkflowRunPort<Client>,
  ): NegotiationResolutionWorkflowResult {
    const { session } = input;
    const request = CoordinationResolutionRequest.requestFromNegotiation({
      sessionId: session.id,
      approved: input.approved,
    });
    const action =
      request?.actionFor({ recommendedAction: session.recommendedAction }) ??
      session.recommendedAction;
    const outcome = CoordinationOutcome.from(session, action);
    const orchestratorRun = runs.getOrchestratorRun(session.orchestratorRunId);
    const subAgentRuns = session.subAgentRunIds
      .map(id => runs.getSubAgentRun(id))
      .filter((run): run is SubAgentRun => Boolean(run));
    const primaryRun = subAgentRuns[0];
    const ctx = {
      client,
      publisher: this.clientPublisher,
      taskRef: input.taskRef,
      runs,
      orchestratorRun,
      subAgentRuns,
      now: this.clock.now(),
    };

    const conclusion = CoordinationResolution.from(outcome).concludeForExecution({
      primaryRunId: primaryRun?.id,
      subAgentRunIds: subAgentRuns.map(run => run.id),
    });
    const command = conclusion.continuationCommand;
    if (
      conclusion.kind === 'context_continuation_requested' &&
      command !== undefined &&
      exactContinuationCorrelation({
        command,
        connectionId: client.id,
        session,
        orchestratorRun,
        primaryRun,
      })
    ) {
      try {
        this.continuationReservation?.reserve({ command, connectionId: client.id });
      } catch {
        // Private reservation must not alter the existing settlement or continuation.
      }
    }
    return settleCoordinationResolution(ctx, conclusion);
  }
}

function exactContinuationCorrelation(input: {
  readonly command: ContextEvidenceContinuationCommand;
  readonly connectionId: string;
  readonly session: CoordinationNegotiationSessionRecord;
  readonly orchestratorRun: OrchestratorRun | undefined;
  readonly primaryRun: SubAgentRun | undefined;
}): boolean {
  const { command, session, orchestratorRun, primaryRun } = input;
  if (
    !stableConnectionId(input.connectionId) ||
    command.kind !== 'resume_with_context_evidence' ||
    command.status !== 'ready' ||
    command.evidenceKind !== 'coordination_response' ||
    command.coordinationId !== session.id ||
    command.requestRefId !== session.requestRefId ||
    command.orchestratorRunId !== session.orchestratorRunId ||
    orchestratorRun === undefined ||
    orchestratorRun.id !== session.orchestratorRunId ||
    orchestratorRun.requestRefId !== session.requestRefId ||
    primaryRun === undefined ||
    command.subAgentRunId !== primaryRun.id ||
    primaryRun.orchestratorRunId !== orchestratorRun.id ||
    !session.subAgentRunIds.includes(primaryRun.id)
  ) {
    return false;
  }
  return command.loadedContext.every(
    context => context.kind === 'coordination_response' && context.sourceRef === session.id,
  );
}

function stableConnectionId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 256 &&
    value.trim().length > 0 &&
    value.trim() === value
  );
}
