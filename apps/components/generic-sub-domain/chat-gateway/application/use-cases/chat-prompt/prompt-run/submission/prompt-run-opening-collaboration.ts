import type { WorkspaceRootResolver } from '../../../../ports/outbound/workspace/workspace-root-resolver.js';
import type { WorkspaceWriteAccessResolver } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import type { RouteInstructionRequest } from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type { ContinuablePromptRequests } from '../context/context-evidence-continuation.js';
import type { SubmitPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import {
  type PromptRunOpeningSnapshot,
  PromptRunOpeningReadiness,
} from '../readiness/prompt-run-opening-readiness.js';

export interface PromptRunOpeningCollaborationInput {
  readonly workspaceRootResolver: WorkspaceRootResolver;
  readonly workspaceWriteAccessResolver: WorkspaceWriteAccessResolver;
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly continuableRequests: ContinuablePromptRequests;
}

export interface PromptRunOpeningCollaborationFactoryInput {
  readonly workspaceRootResolver: WorkspaceRootResolver;
  readonly workspaceWriteAccessResolver: WorkspaceWriteAccessResolver;
  readonly routeInstructionRequest: RouteInstructionRequest;
}

export class PromptRunOpeningCollaboration {
  private constructor(private readonly readiness: PromptRunOpeningReadiness) {}

  static from(input: PromptRunOpeningCollaborationInput): PromptRunOpeningCollaboration {
    return new PromptRunOpeningCollaboration(
      PromptRunOpeningReadiness.from({
        workspaceRootResolver: input.workspaceRootResolver,
        workspaceWriteAccessResolver: input.workspaceWriteAccessResolver,
        routeInstructionRequest: input.routeInstructionRequest,
        continuableRequests: input.continuableRequests,
      }),
    );
  }

  prepare(request: SubmitPromptRequest): Promise<PromptRunOpeningSnapshot> {
    return this.readiness.prepare(request);
  }
}

export class PromptRunOpeningCollaborationFactory {
  private constructor(private readonly input: PromptRunOpeningCollaborationFactoryInput) {}

  static from(
    input: PromptRunOpeningCollaborationFactoryInput,
  ): PromptRunOpeningCollaborationFactory {
    return new PromptRunOpeningCollaborationFactory(input);
  }

  forRequests(continuableRequests: ContinuablePromptRequests): PromptRunOpeningCollaboration {
    return PromptRunOpeningCollaboration.from({
      workspaceRootResolver: this.input.workspaceRootResolver,
      workspaceWriteAccessResolver: this.input.workspaceWriteAccessResolver,
      routeInstructionRequest: this.input.routeInstructionRequest,
      continuableRequests,
    });
  }
}
