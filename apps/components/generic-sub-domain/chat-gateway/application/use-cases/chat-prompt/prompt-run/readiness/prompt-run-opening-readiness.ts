import type { ConversationRequestRef } from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type { SubmitPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import { RoutedPromptRequest } from '../../prompt-route/index.js';
import {
  createPromptRunOpeningReadinessContext,
  type PromptRunOpeningReadinessContext,
  type PromptRunOpeningReadinessContextInput,
} from './prompt-run-opening-readiness-collaborators.js';
import type { PromptRunWorkflowContext } from './prompt-run-workflow-context.js';
import {
  projectPromptRunRouteWorkflowExpectation,
  type PromptRunRouteWorkflowExpectation,
} from './prompt-run-route-workflow-expectation.js';

export type {
  PromptRunOpeningReadinessContext,
  PromptRunOpeningReadinessContextInput,
  PromptRunOpeningTimestampProvider,
  PromptRunRequestIdProvider,
} from './prompt-run-opening-readiness-collaborators.js';
export type {
  PromptRunWorkflowContext,
  PromptRunWorkflowContextPreparationInput,
  PromptRunWorkflowContextProvider,
} from './prompt-run-workflow-context.js';
export type { PromptRunRouteWorkflowExpectation } from './prompt-run-route-workflow-expectation.js';

export interface PromptRunOpeningSnapshot {
  readonly workspacePath?: string;
  readonly workspaceWriteAccess: WorkspaceWriteAccessEvidence;
  readonly routedPrompt: RoutedPromptRequest;
  readonly requestRef: ConversationRequestRef;
  readonly workflowContext: PromptRunWorkflowContext;
  readonly routeWorkflowExpectation: PromptRunRouteWorkflowExpectation;
}

export class PromptRunOpeningReadiness {
  private constructor(private readonly context: PromptRunOpeningReadinessContext) {}

  static from(input: PromptRunOpeningReadinessContextInput): PromptRunOpeningReadiness {
    return new PromptRunOpeningReadiness(createPromptRunOpeningReadinessContext(input));
  }

  async prepare(request: SubmitPromptRequest): Promise<PromptRunOpeningSnapshot> {
    const candidateWorkspacePath = this.context.workspaceRootResolver.resolve({
      explicitWorkspacePath: request.workspacePath,
      contextRefs: request.contextRefs,
    });
    const requestRefId = this.context.requestId();
    const observedAt = this.context.now();
    const workspaceWriteAccess = await this.context.workspaceWriteAccessResolver.resolve(
      Object.freeze({
        requestRefId,
        principal: Object.freeze({
          teamId: request.teamId,
          userId: request.userId,
        }),
        ...(candidateWorkspacePath === undefined ? {} : { candidateRoot: candidateWorkspacePath }),
        observedAt,
      }),
    );
    const workspacePath = workspaceWriteAccess.workspacePath;
    const contextRefKinds = request.contextRefs?.map(ref => ref.kind);
    const workflowContext = this.context.workflowContextProvider.prepare({
      content: request.content,
      workspacePath,
      requestRefId,
      request,
      contextRefKinds,
    });
    const routeOutput = this.context.routeInstructionRequest.conduct({
      content: request.content,
      workspacePath,
      hasWriteAccess: workspaceWriteAccess.hasWriteAccess,
      requestRefId,
      requestRef: request.requestRef,
      contextRefKinds,
    });
    const routedPrompt = RoutedPromptRequest.from(routeOutput);
    const routeWorkflowExpectation = projectPromptRunRouteWorkflowExpectation({
      contract: routeOutput.routeContract,
      workflowRefs: workflowContext.workflowRefs,
      findings: workflowContext.findings,
    });
    const requestRef = routedPrompt.requestRef();
    this.context.continuableRequests.remember({
      requestRef,
      request,
      workspacePath,
    });
    try {
      const seedReceipt = this.context.shadowModeObserver.observe({
        requestRefId,
        ...(request.taskRef === undefined ? {} : { taskRefId: request.taskRef.id }),
        content: request.content,
        ...(candidateWorkspacePath === undefined ? {} : { candidateWorkspacePath }),
        legacy: {
          routeKind: routeOutput.routeContract.routeKind,
          topology: routeOutput.routeContract.topology,
          modelTier: routeOutput.routeContract.modelSelection.tier,
          selectedAgentRoles: routeOutput.routeContract.selectedAgents.map(agent => agent.role),
          workspaceLookupPerformed: true,
        },
      });
      if (seedReceipt !== undefined) {
        this.context.shadowModeOpeningSeedStager.stageOpeningSeed({
          requestRefId: requestRef.id,
          ...(request.taskRef === undefined ? {} : { taskRefId: request.taskRef.id }),
          seedReceipt,
        });
      }
    } catch {
      // A replaceable shadow observer must never change the effective opening path.
    }
    return {
      workspacePath,
      workspaceWriteAccess,
      routedPrompt,
      requestRef,
      workflowContext,
      routeWorkflowExpectation,
    };
  }
}
