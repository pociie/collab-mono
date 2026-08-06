import type { ChatPromptClientConnectionPort } from '../../../../ports/client/chat-client-port.js';
import type { OrchestratorRun } from '../../../../../domain/prompt-run/index.js';
import type {
  SubmittedPromptRequest,
  SubmitPromptRequest,
} from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import type { TraceEventPublisher } from '../../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  PromptRunRouteExecutionPreparationInput,
  PromptRunRouteExecutionPreparationSnapshot,
} from '../route/prompt-run-route-execution-preparation.js';
import type { PromptRunFailurePublication } from '../failure/prompt-run-failure-response.js';
import type { PromptRunOpeningSnapshot } from '../readiness/prompt-run-opening-readiness.js';
import type { PromptRunExecutionStart } from '../prepared/prompt-run-prepared-route-execution.js';
import type {
  PromptRouteCollaborationAvailability,
  PromptRouteCollaborationInput,
  PromptRouteCollaborationSnapshot,
} from '../route/prompt-run-route-collaboration-readiness.js';
import type { CloseRuntimeRouteSession } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRunCancellationSessionRegistry } from '../../../../ports/outbound/run/prompt-run-cancellation-session-registry.js';
import type { PromptRunShadowModeAttemptCancellation } from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import type { PromptRunShadowModeBindingLifetimeOwner } from '../lifetime/prompt-run-shadow-mode-binding-lifetime-owner.js';
import type {
  PromptRunShadowModeReservedSubmissionCarrier,
  PromptRunShadowModeReservedSubmissionClaimResult,
  PromptRunShadowModeReservedSubmissionFacts,
} from '../context/prompt-run-shadow-mode-continuation-transfer-coordinator.js';
import type { PromptRunShadowModeFreshContinuationDerivation } from '../readiness/prompt-run-shadow-mode-readiness.js';
import type { ContinuablePromptRequests } from '../context/context-evidence-continuation.js';
import type { PromptRunCommunicationActivation } from '../communication/prompt-run-communication-activation.js';

interface PromptRunShadowModeSubmissionTransfer {
  claimForSubmission<T>(input: {
    readonly carrier: PromptRunShadowModeReservedSubmissionCarrier;
    readonly request: SubmittedPromptRequest;
    readonly connectionId: string;
    readonly accept: (facts: PromptRunShadowModeReservedSubmissionFacts) => T;
  }): PromptRunShadowModeReservedSubmissionClaimResult<T>;
  transferAfterPersistence(input: {
    readonly facts: PromptRunShadowModeReservedSubmissionFacts;
    readonly freshDerivation: PromptRunShadowModeFreshContinuationDerivation;
    readonly persistedSuccessor: OrchestratorRun;
  }): PromptRunShadowModeAttemptCancellation | undefined;
  abandonReservedContinuation(facts: PromptRunShadowModeReservedSubmissionFacts): void;
}

interface PromptRunShadowModeSubmissionContinuationReadiness {
  deriveForContinuation(
    prepared: PromptRunShadowModeReservedSubmissionFacts['preparedReceipt'],
    expectedCorrelation: PromptRunShadowModeReservedSubmissionFacts['correlation'],
  ): PromptRunShadowModeFreshContinuationDerivation | undefined;
}

export interface PromptRunSubmissionWorkflowCollaborators {
  readonly communicationModeEnabled: boolean;
  readonly communicationActivation: PromptRunCommunicationActivation;
  readonly continuableRequests: ContinuablePromptRequests;
  readonly tracePublisher: TraceEventPublisher;
  readonly closeRuntimeRouteSession: CloseRuntimeRouteSession;
  readonly cancellationSessions: PromptRunCancellationSessionRegistry;
  readonly shadowBindingLifetime?: PromptRunShadowModeBindingLifetimeOwner;
  readonly continuationTransfer: PromptRunShadowModeSubmissionTransfer;
  readonly continuationReadiness: PromptRunShadowModeSubmissionContinuationReadiness;
  readonly openingReadiness: {
    prepare(request: SubmitPromptRequest): Promise<PromptRunOpeningSnapshot>;
  };
  readonly reservedOpeningReadiness: {
    prepare(request: SubmitPromptRequest): Promise<PromptRunOpeningSnapshot>;
  };
  readonly routeCollaborationReadiness: {
    readiness(input: PromptRouteCollaborationInput): Promise<PromptRouteCollaborationAvailability>;
  };
  readonly routeExecutionPreparation: (client: ChatPromptClientConnectionPort) => {
    prepare(
      input: PromptRunRouteExecutionPreparationInput,
    ): Promise<PromptRunRouteExecutionPreparationSnapshot>;
  };
  readonly preparedRouteExecution: {
    start(input: PromptRunExecutionStart): Promise<void>;
  };
  readonly failureResponse: {
    publish(input: PromptRunFailurePublication): void;
  };
  readonly qualitySnapshot: () => PromptRouteCollaborationInput['qualitySnapshot'];
}

interface OrdinaryPromptRunSubmissionLane {
  readonly kind: 'ordinary';
}

interface ReservedPromptRunSubmissionCustody {
  state: 'pending' | 'transferred' | 'abandoned';
}

interface ReservedPromptRunSubmissionLane {
  readonly kind: 'reserved';
  readonly claimedFacts?: PromptRunShadowModeReservedSubmissionFacts;
  readonly freshDerivation?: PromptRunShadowModeFreshContinuationDerivation;
  readonly custody?: ReservedPromptRunSubmissionCustody;
}

type PromptRunSubmissionLane = OrdinaryPromptRunSubmissionLane | ReservedPromptRunSubmissionLane;

const ORDINARY_SUBMISSION_LANE: OrdinaryPromptRunSubmissionLane = Object.freeze({
  kind: 'ordinary',
});

export class PromptRunSubmissionWorkflow {
  private constructor(private readonly collaborators: PromptRunSubmissionWorkflowCollaborators) {}

  static compose(
    collaborators: PromptRunSubmissionWorkflowCollaborators,
  ): PromptRunSubmissionWorkflow {
    return new PromptRunSubmissionWorkflow(collaborators);
  }

  async send(client: ChatPromptClientConnectionPort, request: SubmitPromptRequest): Promise<void> {
    await this.sendInLane(client, request, ORDINARY_SUBMISSION_LANE);
  }

  sendReservedContinuation(
    client: ChatPromptClientConnectionPort,
    request: SubmittedPromptRequest,
    carrier: PromptRunShadowModeReservedSubmissionCarrier,
  ): Promise<void> {
    // Lane selection and the exact carrier claim are deliberately synchronous. Even a denied,
    // malformed, expired, mismatched, or throwing private claim remains on the reserved lane.
    const lane = this.claimReservedLane(client, request, carrier);
    return this.sendInLane(client, request, lane).finally(() => {
      this.abandonReservedLane(lane);
    });
  }

  private claimReservedLane(
    client: ChatPromptClientConnectionPort,
    request: SubmittedPromptRequest,
    carrier: PromptRunShadowModeReservedSubmissionCarrier,
  ): ReservedPromptRunSubmissionLane {
    try {
      const claimed = this.collaborators.continuationTransfer.claimForSubmission({
        carrier,
        request,
        connectionId: client.id,
        accept: facts => facts,
      });
      if (claimed?.status === 'claimed') {
        const custody: ReservedPromptRunSubmissionCustody = { state: 'pending' };
        return Object.freeze({
          kind: 'reserved',
          claimedFacts: claimed.value,
          custody,
        });
      }
    } catch {
      // Private transfer failure selects suppression-only and cannot restore ordinary binding.
    }
    return Object.freeze({ kind: 'reserved' });
  }

  private async sendInLane(
    client: ChatPromptClientConnectionPort,
    request: SubmitPromptRequest,
    initialLane: PromptRunSubmissionLane,
  ): Promise<void> {
    if (initialLane.kind === 'ordinary' && this.collaborators.communicationModeEnabled === true) {
      const commitment = this.collaborators.communicationActivation.commit({ request });
      if (commitment !== undefined) {
        await this.collaborators.communicationActivation.executeCommitted({
          client,
          commitment,
          continuableRequests: this.collaborators.continuableRequests,
        });
        return;
      }
    }

    const openingReadiness =
      initialLane.kind === 'ordinary'
        ? this.collaborators.openingReadiness
        : this.collaborators.reservedOpeningReadiness;
    const opening = await openingReadiness.prepare(request);
    const submissionLane = this.deriveFreshContinuation(initialLane);
    if (
      submissionLane.kind === 'reserved' &&
      submissionLane.claimedFacts !== undefined &&
      submissionLane.freshDerivation === undefined
    ) {
      this.abandonReservedLane(submissionLane);
    }
    const { workspacePath, workspaceWriteAccess, requestRef } = opening;
    const routedPrompt = opening.routedPrompt;
    let candidateResult;
    if (submissionLane.kind === 'ordinary') {
      try {
        candidateResult = this.collaborators.shadowBindingLifetime?.createCandidate({
          requestRefId: requestRef.id,
          ...(request.taskRef === undefined ? {} : { taskRefId: request.taskRef.id }),
          claimedPrincipal: {
            connectionId: client.id,
            claimedTeamId: request.teamId,
            claimedUserId: request.userId,
          },
          expiresAt: Date.now() + 300_000,
        });
      } catch {
        // The private shadow candidate must never change the effective route outcome.
      }
    }
    let bindingCandidate;
    switch (candidateResult?.status) {
      case 'completed':
        bindingCandidate = candidateResult.value;
        break;
    }

    try {
      const routeCollaborationAvailability =
        await this.collaborators.routeCollaborationReadiness.readiness({
          client,
          request,
          workspaceWriteAccess,
          requestRef,
          routedPrompt,
          routeWorkflowExpectation: opening.routeWorkflowExpectation,
          qualitySnapshot: this.collaborators.qualitySnapshot(),
        });
      const routeCollaboration = routeCollaborationAvailability.routeCollaboration();
      // Capture ownership before trace publication or any later throwable work.
      const runtimeRouteSession = routeCollaboration?.runtimeRouteSession;
      let orchestratorRun: OrchestratorRun | undefined;
      let cancellationSessionRegistered = false;
      let attachedAttemptCancellation: PromptRunShadowModeAttemptCancellation | undefined;

      try {
        publishRouteWorkflowExpectationTrace(
          this.collaborators.tracePublisher,
          client,
          opening,
          request.taskRef,
          routeCollaboration,
        );
        if (!routeCollaboration) return;

        const preparedRouteExecution = await this.collaborators
          .routeExecutionPreparation(client)
          .prepare({
            client,
            request,
            workspacePath,
            requestRef,
            routeCollaboration,
          });
        orchestratorRun = preparedRouteExecution.orchestratorRun;
        if (submissionLane.kind === 'ordinary' && bindingCandidate !== undefined) {
          try {
            const attached = this.collaborators.shadowBindingLifetime?.attach({
              candidate: bindingCandidate,
              persistedOrchestratorRunId: orchestratorRun.id,
            });
            switch (attached?.status) {
              case 'completed':
                attachedAttemptCancellation = attached.value.attemptCancellation;
                break;
            }
          } catch {
            // A private attachment failure leaves the existing execution unchanged.
          }
        } else if (
          submissionLane.kind === 'reserved' &&
          submissionLane.claimedFacts !== undefined &&
          submissionLane.freshDerivation !== undefined
        ) {
          attachedAttemptCancellation = this.transferReservedLane(
            submissionLane,
            submissionLane.claimedFacts,
            submissionLane.freshDerivation,
            orchestratorRun,
          );
        }
        let cancellationSession;
        try {
          cancellationSession = this.collaborators.cancellationSessions.register({
            orchestratorRunId: orchestratorRun.id,
            runtimeRouteSession: routeCollaboration.runtimeRouteSession,
            ...(attachedAttemptCancellation === undefined
              ? {}
              : { attemptCancellation: attachedAttemptCancellation }),
          });
        } catch (error) {
          try {
            attachedAttemptCancellation?.cancelAttempt();
          } catch {
            // Preserve the established registration failure.
          }
          throw error;
        }
        cancellationSessionRegistered = true;

        await this.collaborators.preparedRouteExecution.start({
          client,
          requestRef,
          taskRef: request.taskRef,
          promptRoute: preparedRouteExecution.promptRoute,
          routeExecutionHandoff: preparedRouteExecution.routeExecutionHandoff,
          cancellationSignal: cancellationSession.cancellationSignal,
        });
      } catch (err) {
        this.collaborators.failureResponse.publish({
          client,
          error: err,
          requestRef,
          taskRef: request.taskRef,
          orchestratorRun,
        });
      } finally {
        if (runtimeRouteSession) {
          if (cancellationSessionRegistered && orchestratorRun) {
            this.collaborators.cancellationSessions.settle({
              orchestratorRunId: orchestratorRun.id,
              runtimeRouteSession,
            });
          } else {
            this.collaborators.closeRuntimeRouteSession.close(runtimeRouteSession);
          }
        }
      }
    } finally {
      if (submissionLane.kind === 'ordinary' && bindingCandidate !== undefined) {
        try {
          this.collaborators.shadowBindingLifetime?.discard(bindingCandidate);
        } catch {
          // Submission-local private cleanup cannot replace the effective outcome.
        }
      }
    }
  }

  private deriveFreshContinuation(lane: PromptRunSubmissionLane): PromptRunSubmissionLane {
    if (lane.kind === 'ordinary' || lane.claimedFacts === undefined) return lane;
    try {
      const freshDerivation = this.collaborators.continuationReadiness.deriveForContinuation(
        lane.claimedFacts.preparedReceipt,
        lane.claimedFacts.correlation,
      );
      if (freshDerivation !== undefined) {
        return Object.freeze({ ...lane, freshDerivation });
      }
    } catch {
      // Fresh private proof failure leaves effective continuation unbound and suppressed.
    }
    return lane;
  }

  private transferReservedLane(
    lane: ReservedPromptRunSubmissionLane,
    claimedFacts: PromptRunShadowModeReservedSubmissionFacts,
    freshDerivation: PromptRunShadowModeFreshContinuationDerivation,
    persistedSuccessor: OrchestratorRun,
  ): PromptRunShadowModeAttemptCancellation | undefined {
    try {
      const attemptCancellation = this.collaborators.continuationTransfer.transferAfterPersistence({
        facts: claimedFacts,
        freshDerivation,
        persistedSuccessor,
      });
      if (attemptCancellation !== undefined) {
        if (lane.custody !== undefined) lane.custody.state = 'transferred';
        return attemptCancellation;
      }
    } catch {
      // Private transfer failure leaves the exact successor on the existing unbound path.
    }
    this.abandonReservedLane(lane);
    return undefined;
  }

  private abandonReservedLane(lane: PromptRunSubmissionLane): void {
    if (
      lane.kind !== 'reserved' ||
      lane.claimedFacts === undefined ||
      lane.custody?.state !== 'pending'
    ) {
      return;
    }
    lane.custody.state = 'abandoned';
    try {
      this.collaborators.continuationTransfer.abandonReservedContinuation(lane.claimedFacts);
    } catch {
      // Best-effort private cleanup must never replace the effective submission outcome.
    }
  }
}

function publishRouteWorkflowExpectationTrace(
  publisher: TraceEventPublisher,
  client: ChatPromptClientConnectionPort,
  opening: PromptRunOpeningSnapshot,
  taskRef: SubmitPromptRequest['taskRef'],
  routeCollaboration?: PromptRouteCollaborationSnapshot,
): void {
  const expectation =
    routeCollaboration?.routeWorkflowExpectation ?? opening.routeWorkflowExpectation;
  const routedPrompt = routeCollaboration?.routedPrompt ?? opening.routedPrompt;
  publisher.traceEvent(client, {
    event: {
      type: 'route_workflow_expectation',
      summary: `Conversation route ${expectation.routeKind} uses ${expectation.topology} topology.`,
      routeKind: expectation.routeKind,
      topology: expectation.topology,
      routeWorkflowExpectation: expectation,
      routeContract: routedPrompt.routeContext().routingRouteSnapshot(),
      routeExecutionExpectation: routedPrompt.routeExecutionExpectation(),
    },
    requestRef: opening.requestRef,
    taskRef,
  });
}
