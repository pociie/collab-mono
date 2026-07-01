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

export type {
  PromptRunOpeningReadinessContext,
  PromptRunOpeningReadinessContextInput,
  PromptRunRequestIdProvider,
} from './prompt-run-opening-readiness-collaborators.js';

export interface PromptRunOpeningSnapshot {
  readonly workspacePath?: string;
  readonly routedPrompt: RoutedPromptRequest;
  readonly requestRef: ConversationRequestRef;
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
    const routedPrompt = RoutedPromptRequest.from(this.context.routeInstructionRequest.conduct({
      content: request.content,
      workspacePath,
      requestRefId: this.context.requestId(),
      requestRef: request.requestRef,
      contextRefKinds: request.contextRefs?.map(ref => ref.kind),
    }));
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
    };
  }
}
