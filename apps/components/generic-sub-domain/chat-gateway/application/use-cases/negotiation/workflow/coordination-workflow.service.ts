import type {
  ChatPromptClientConnectionPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import {
  CoordinationNegotiationSession,
  type ContextEvidenceContinuationCommand,
  CoordinationResolutionRequest,
  CoordinationResponseSubmission,
  coordinationFromNegotiation,
  type CoordinationDecisionAction,
  type CoordinationResolutionRequestSnapshot,
} from '../../../../domain/coordination/index.js';
import {
  PromptRunCoordinationResponseEvidence,
} from '../../../../domain/prompt-run/index.js';
import type {
  CoordinationNegotiationSessionRecord,
} from '../../../../domain/coordination/index.js';
import type {
  OrchestratorRun,
  OrchestratorRunPatch,
  RunTraceEventDraft,
  RunTraceEvent,
  SubAgentRunPatch,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  CoordinationWorkflowPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  RunStatusSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type {
  NegotiationResolutionWorkflowResult,
  NegotiationWorkflowClientPort,
  NegotiationWorkflowRunPort,
} from '../settlement/coordination-resolution-settlement.js';
import type {
  NegotiationResolution,
  NegotiationResponseSubmission,
} from '../registry/negotiation-registry.service.js';
import type {
  CoordinationResolutionCommandRequest,
  CoordinationResponseSubmissionCommandRequest,
  NegotiationResolutionCommandRequest,
  ResolveCoordination,
  ResolveNegotiation,
  SubmitCoordinationResponse,
} from '../../../ports/inbound/coordination-use-case-ports.js';

export interface CoordinationSessions {
  resolve(input: {
    sessionId: string;
    action?: CoordinationDecisionAction;
    rejected?: boolean;
    resolvedAt: number;
  }): NegotiationResolution;
  submitResponse(input: {
    sessionId: string;
    responderId: string;
    response: unknown;
    submittedAt: number;
  }): NegotiationResponseSubmission;
}

export interface CoordinationRuns {
  getSubAgentRun(id: string): SubAgentRun | undefined;
  getOrchestratorRun(id: string): OrchestratorRun | undefined;
  markCancelled(runId: string): void;
  updateSubAgentRun(
    client: NegotiationWorkflowClientPort,
    run: SubAgentRun,
    patch: SubAgentRunPatch,
  ): SubAgentRun;
  updateOrchestratorRun(
    client: NegotiationWorkflowClientPort,
    run: OrchestratorRun,
    patch: OrchestratorRunPatch,
  ): OrchestratorRun;
  emitRunTrace(
    client: NegotiationWorkflowClientPort,
    event: RunTraceEventDraft,
  ): RunTraceEvent;
}

export interface CoordinationResolutionApplier {
  apply<Client extends NegotiationWorkflowClientPort>(
    client: Client,
    input: {
      session: CoordinationNegotiationSessionRecord;
      approved: boolean;
      taskRef?: PromptRunTaskRef;
    },
    runs: NegotiationWorkflowRunPort<Client>,
  ): NegotiationResolutionWorkflowResult;
}

export interface CoordinationStatusReader {
  snapshot(): RunStatusSnapshot;
}

export interface CoordinationContinuationRequests {
  taskRefByRequestId(requestId: string): PromptRunTaskRef | undefined;
  resumeWithContextEvidence(
    client: ChatPromptClientConnectionPort,
    command: ContextEvidenceContinuationCommand,
  ): Promise<unknown>;
}

export interface CoordinationWorkflowClock {
  now(): number;
}

const systemCoordinationWorkflowClock: CoordinationWorkflowClock = {
  now: () => Date.now(),
};

export class CoordinationWorkflowService implements
  ResolveNegotiation,
  ResolveCoordination,
  SubmitCoordinationResponse {
  constructor(
    private readonly negotiations: CoordinationSessions,
    private readonly negotiationResolution: CoordinationResolutionApplier,
    private readonly runs: CoordinationRuns,
    private readonly runStatus: CoordinationStatusReader,
    private readonly chatPrompts: CoordinationContinuationRequests,
    private readonly clientPublisher: CoordinationWorkflowPublisher,
    private readonly clock: CoordinationWorkflowClock = systemCoordinationWorkflowClock,
  ) {}

  resolve<Client extends NegotiationWorkflowClientPort & ChatPromptClientConnectionPort>(
    client: Client,
    request: CoordinationResolutionRequestSnapshot,
  ): void {
    const resolution = this.negotiations.resolve({
      sessionId: request.sessionId,
      action: request.action,
      rejected: request.rejected,
      resolvedAt: this.clock.now(),
    });
    if (resolution.outcome === 'missing') return;

    const result = this.negotiationResolution.apply(client, {
      session: resolution.session,
      approved: request.approved,
      taskRef: this.chatPrompts.taskRefByRequestId(resolution.session.requestRefId),
    }, this.runApplications());

    this.clientPublisher.negotiationSessionUpdated(client, resolution.session);
    this.publishCoordinationState(client, resolution.session);
    this.emitRunStatusSnapshot(client);

    if (result.continuationCommand) {
      void this.chatPrompts.resumeWithContextEvidence(client, result.continuationCommand);
    }
  }

  resolveNegotiation<Client extends NegotiationWorkflowClientPort & ChatPromptClientConnectionPort>(
    client: Client,
    input: NegotiationResolutionCommandRequest,
  ): void {
    const resolutionRequest = CoordinationResolutionRequest.requestFromNegotiation(input);
    if (!resolutionRequest) return;
    this.resolve(client, resolutionRequest.snapshot());
  }

  resolveCoordination<Client extends NegotiationWorkflowClientPort & ChatPromptClientConnectionPort>(
    client: Client,
    input: CoordinationResolutionCommandRequest,
  ): void {
    const resolutionRequest = CoordinationResolutionRequest.requestFromCoordination(input);
    if (!resolutionRequest) return;
    this.resolve(client, resolutionRequest.snapshot());
  }

  submitResponse<Client extends NegotiationWorkflowClientPort>(
    client: Client,
    input: CoordinationResponseSubmissionCommandRequest,
  ): void {
    const responseSubmission = CoordinationResponseSubmission.from(input).readySubmission();
    if (!responseSubmission) return;

    const submission = this.negotiations.submitResponse({
      sessionId: responseSubmission.sessionId,
      responderId: responseSubmission.responderId,
      response: responseSubmission.response,
      submittedAt: this.clock.now(),
    });
    if (submission.outcome === 'missing') return;

    const trace = PromptRunCoordinationResponseEvidence.from({
      session: submission.session,
      responderId: responseSubmission.responderId,
      response: responseSubmission.response,
    }).primaryRunTrace();
    if (trace) {
      this.runs.emitRunTrace(client, trace);
    }

    this.clientPublisher.coordinationUpdated(client, coordinationFromNegotiation(submission.session));
    this.clientPublisher.negotiationSessionUpdated(client, submission.session);
    this.emitRunStatusSnapshot(client);
  }

  private emitRunStatusSnapshot(client: NegotiationWorkflowClientPort): void {
    this.clientPublisher.runStatusSnapshot(client, this.runStatus.snapshot());
  }

  private publishCoordinationState(
    client: NegotiationWorkflowClientPort,
    session: CoordinationNegotiationSessionRecord,
  ): void {
    const coordination = coordinationFromNegotiation(session);
    const state = CoordinationNegotiationSession.from(session).state();
    if (state.clientEventType() === 'coordination_resolved') {
      this.clientPublisher.coordinationResolved(client, coordination);
      return;
    }
    this.clientPublisher.coordinationUpdated(client, coordination);
  }

  private runApplications<Client extends NegotiationWorkflowClientPort>(): NegotiationWorkflowRunPort<Client> {
    return {
      getSubAgentRun: id => this.runs.getSubAgentRun(id),
      getOrchestratorRun: id => this.runs.getOrchestratorRun(id),
      markCancelled: id => this.runs.markCancelled(id),
      updateSubAgentRun: (client, run, patch) => this.runs.updateSubAgentRun(client, run, patch),
      updateOrchestratorRun: (client, run, patch) => this.runs.updateOrchestratorRun(client, run, patch),
      emitRunTrace: (client, event) => this.runs.emitRunTrace(client, event),
    };
  }
}
