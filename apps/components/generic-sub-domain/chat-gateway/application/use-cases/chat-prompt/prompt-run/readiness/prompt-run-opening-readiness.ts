import type {
  ConversationRequestRef,
} from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type {
  SubmitPromptRequest,
} from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import {
  RoutedPromptRequest,
} from '../../prompt-route/index.js';
import {
  createPromptRunOpeningReadinessContext,
  type PromptRunOpeningReadinessContext,
  type PromptRunOpeningReadinessContextInput,
} from './prompt-run-opening-readiness-collaborators.js';
import type {
  PromptRunWorkflowContext,
} from './prompt-run-workflow-context.js';
import {
  projectPromptRunRouteWorkflowExpectation,
  type PromptRunRouteWorkflowExpectation,
} from './prompt-run-route-workflow-expectation.js';

export type {
  PromptRunOpeningReadinessContext,
  PromptRunOpeningReadinessContextInput,
  PromptRunRequestIdProvider,
} from './prompt-run-opening-readiness-collaborators.js';
export type {
  PromptRunWorkflowContext,
  PromptRunWorkflowContextPreparationInput,
  PromptRunWorkflowContextProvider,
} from './prompt-run-workflow-context.js';
export type {
  PromptRunRouteWorkflowExpectation,
} from './prompt-run-route-workflow-expectation.js';

export interface PromptRunOpeningSnapshot {
  readonly workspacePath?: string;
  readonly routedPrompt: RoutedPromptRequest;
  readonly requestRef: ConversationRequestRef;
  readonly workflowContext: PromptRunWorkflowContext;
  readonly routeWorkflowExpectation: PromptRunRouteWorkflowExpectation;
}

export class PromptRunOpeningReadiness {
  private constructor(private readonly context: PromptRunOpeningReadinessContext) {}

  static from(input: PromptRunOpeningReadinessContextInput): PromptRunOpeningReadiness {
    return new PromptRunOpeningReadiness(
      createPromptRunOpeningReadinessContext(input),
    );
  }

  prepare(request: SubmitPromptRequest): PromptRunOpeningSnapshot {
    const workspacePath = this.context.workspaceRootResolver.resolve({
      explicitWorkspacePath: request.workspacePath,
      contextRefs: request.contextRefs,
    });
    const requestRefId = this.context.requestId();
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
    return {
      workspacePath,
      routedPrompt,
      requestRef,
      workflowContext,
      routeWorkflowExpectation,
    };
  }
}
