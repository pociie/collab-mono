import type {
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import {
  CoordinationOutcome,
  CoordinationResolution,
  CoordinationResolutionRequest,
} from '../../../../domain/coordination/index.js';
import type {
  CoordinationNegotiationSessionRecord,
} from '../../../../domain/coordination/index.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  NegotiationResolutionPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import {
  settleCoordinationResolution,
  type NegotiationResolutionWorkflowResult,
  type NegotiationWorkflowClientPort,
  type NegotiationWorkflowRunPort,
} from '../settlement/coordination-resolution-settlement.js';

export interface NegotiationResolutionClock {
  now(): number;
}

const systemNegotiationResolutionClock: NegotiationResolutionClock = {
  now: () => Date.now(),
};

export class NegotiationResolutionWorkflowService {
  constructor(
    private readonly clientPublisher: NegotiationResolutionPublisher,
    private readonly clock: NegotiationResolutionClock = systemNegotiationResolutionClock,
  ) {}

  apply<Client extends NegotiationWorkflowClientPort>(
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
    const action = request?.actionFor({ recommendedAction: session.recommendedAction })
      ?? session.recommendedAction;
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
    return settleCoordinationResolution(ctx, conclusion);
  }
}
