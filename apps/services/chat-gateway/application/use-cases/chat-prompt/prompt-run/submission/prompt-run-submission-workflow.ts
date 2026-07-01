import type {
  ChatPromptClientConnectionPort,
} from '../../../../ports/client/chat-client-port.js';
import type {
  OrchestratorRun,
} from '../../../../../domain/prompt-run/index.js';
import type {
  SubmitPromptRequest,
} from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import type {
  PromptRunRouteExecutionPreparationInput,
  PromptRunRouteExecutionPreparationSnapshot,
} from '../route/prompt-run-route-execution-preparation.js';
import type {
  PromptRunFailurePublication,
} from '../failure/prompt-run-failure-response.js';
import {
  type PromptRunOpeningSnapshot,
} from '../readiness/prompt-run-opening-readiness.js';
import type {
  PromptRunExecutionStart,
} from '../prepared/prompt-run-prepared-route-execution.js';
import {
  type PromptRouteCollaborationAvailability,
  type PromptRouteCollaborationInput,
} from '../route/prompt-run-route-collaboration-readiness.js';
export interface PromptRunSubmissionWorkflowCollaborators {
  readonly openingReadiness: {
    prepare(request: SubmitPromptRequest): PromptRunOpeningSnapshot;
  };
  readonly routeCollaborationReadiness: {
    readiness(input: PromptRouteCollaborationInput):
      Promise<PromptRouteCollaborationAvailability>;
  };
  readonly routeExecutionPreparation: (client: ChatPromptClientConnectionPort) => {
    prepare(input: PromptRunRouteExecutionPreparationInput): Promise<PromptRunRouteExecutionPreparationSnapshot>;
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
  private constructor(
    private readonly collaborators: PromptRunSubmissionWorkflowCollaborators,
  ) {}

  static compose(collaborators: PromptRunSubmissionWorkflowCollaborators): PromptRunSubmissionWorkflow {
    return new PromptRunSubmissionWorkflow(collaborators);
  }

  async send(client: ChatPromptClientConnectionPort, request: SubmitPromptRequest): Promise<void> {
    const opening = this.collaborators.openingReadiness.prepare(request);
    const { workspacePath, requestRef } = opening;
    const routedPrompt = opening.routedPrompt;
    let orchestratorRun: OrchestratorRun | undefined;

    try {
      const routeCollaborationAvailability = await this.collaborators.routeCollaborationReadiness.readiness({
        client,
        request,
        workspacePath,
        requestRef,
        routedPrompt,
        qualitySnapshot: this.collaborators.qualitySnapshot(),
      });
      const routeCollaboration = routeCollaborationAvailability.routeCollaboration();
      if (!routeCollaboration) return;

      const preparedRouteExecution = await this.collaborators.routeExecutionPreparation(client).prepare({
        client,
        request,
        workspacePath,
        requestRef,
        routeCollaboration,
      });
      orchestratorRun = preparedRouteExecution.orchestratorRun;

      await this.collaborators.preparedRouteExecution.start({
        client,
        requestRef,
        taskRef: request.taskRef,
        promptRoute: preparedRouteExecution.promptRoute,
        routeExecutionHandoff: preparedRouteExecution.routeExecutionHandoff,
      });
    } catch (err) {
      this.collaborators.failureResponse.publish({
        client,
        error: err,
        requestRef,
        taskRef: request.taskRef,
        orchestratorRun,
      });
    }
  }
}
