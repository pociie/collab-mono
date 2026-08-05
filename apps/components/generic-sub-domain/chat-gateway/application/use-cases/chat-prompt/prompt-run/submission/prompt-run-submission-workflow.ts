import type { ChatPromptClientConnectionPort } from '../../../../ports/client/chat-client-port.js';
import type { OrchestratorRun } from '../../../../../domain/prompt-run/index.js';
import type { SubmitPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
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
export interface PromptRunSubmissionWorkflowCollaborators {
  readonly tracePublisher: TraceEventPublisher;
  readonly closeRuntimeRouteSession: CloseRuntimeRouteSession;
  readonly cancellationSessions: PromptRunCancellationSessionRegistry;
  readonly shadowBindingLifetime?: PromptRunShadowModeBindingLifetimeOwner;
  readonly openingReadiness: {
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

export class PromptRunSubmissionWorkflow {
  private constructor(private readonly collaborators: PromptRunSubmissionWorkflowCollaborators) {}

  static compose(
    collaborators: PromptRunSubmissionWorkflowCollaborators,
  ): PromptRunSubmissionWorkflow {
    return new PromptRunSubmissionWorkflow(collaborators);
  }

  async send(client: ChatPromptClientConnectionPort, request: SubmitPromptRequest): Promise<void> {
    const opening = await this.collaborators.openingReadiness.prepare(request);
    const { workspacePath, workspaceWriteAccess, requestRef } = opening;
    const routedPrompt = opening.routedPrompt;
    let candidateResult;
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
        if (bindingCandidate !== undefined) {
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
      if (bindingCandidate !== undefined) {
        try {
          this.collaborators.shadowBindingLifetime?.discard(bindingCandidate);
        } catch {
          // Submission-local private cleanup cannot replace the effective outcome.
        }
      }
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
