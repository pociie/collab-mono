import type { WorkspaceRootResolver } from '../../../../ports/outbound/workspace/workspace-root-resolver.js';
import type { WorkspaceWriteAccessResolver } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import type { RouteInstructionRequest } from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type { SelectOperatingShape } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { ContinuablePromptRequests } from '../context/context-evidence-continuation.js';
import type { SubmitPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import {
  type PromptRunOpeningSnapshot,
  PromptRunOpeningReadiness,
} from '../readiness/prompt-run-opening-readiness.js';
import type { PromptRunShadowModeObserver } from '../readiness/prompt-run-opening-readiness-collaborators.js';
import type { PromptRunShadowModeOpeningSeedStager } from '../readiness/prompt-run-opening-readiness-collaborators.js';

export interface PromptRunOpeningCollaborationInput {
  readonly workspaceRootResolver: WorkspaceRootResolver;
  readonly workspaceWriteAccessResolver: WorkspaceWriteAccessResolver;
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly selectOperatingShape: SelectOperatingShape;
  readonly continuableRequests: ContinuablePromptRequests;
  readonly shadowModeObserver: PromptRunShadowModeObserver;
  readonly shadowModeOpeningSeedStager?: PromptRunShadowModeOpeningSeedStager;
}

export interface PromptRunOpeningCollaborationFactoryInput {
  readonly workspaceRootResolver: WorkspaceRootResolver;
  readonly workspaceWriteAccessResolver: WorkspaceWriteAccessResolver;
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly selectOperatingShape: SelectOperatingShape;
  readonly shadowModeObserver: PromptRunShadowModeObserver;
  readonly shadowModeOpeningSeedStager?: PromptRunShadowModeOpeningSeedStager;
}

export class PromptRunOpeningCollaboration {
  private constructor(private readonly readiness: PromptRunOpeningReadiness) {}

  static from(input: PromptRunOpeningCollaborationInput): PromptRunOpeningCollaboration {
    return new PromptRunOpeningCollaboration(
      PromptRunOpeningReadiness.from({
        workspaceRootResolver: input.workspaceRootResolver,
        workspaceWriteAccessResolver: input.workspaceWriteAccessResolver,
        routeInstructionRequest: input.routeInstructionRequest,
        selectOperatingShape: input.selectOperatingShape,
        continuableRequests: input.continuableRequests,
        shadowModeObserver: input.shadowModeObserver,
        ...(input.shadowModeOpeningSeedStager === undefined
          ? {}
          : { shadowModeOpeningSeedStager: input.shadowModeOpeningSeedStager }),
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
    return this.ordinaryForRequests(continuableRequests);
  }

  ordinaryForRequests(
    continuableRequests: ContinuablePromptRequests,
  ): PromptRunOpeningCollaboration {
    return this.forRequestsWith(continuableRequests, this.input.shadowModeOpeningSeedStager);
  }

  reservedForRequests(
    continuableRequests: ContinuablePromptRequests,
  ): PromptRunOpeningCollaboration {
    return this.forRequestsWith(continuableRequests);
  }

  private forRequestsWith(
    continuableRequests: ContinuablePromptRequests,
    shadowModeOpeningSeedStager?: PromptRunShadowModeOpeningSeedStager,
  ): PromptRunOpeningCollaboration {
    return PromptRunOpeningCollaboration.from({
      workspaceRootResolver: this.input.workspaceRootResolver,
      workspaceWriteAccessResolver: this.input.workspaceWriteAccessResolver,
      routeInstructionRequest: this.input.routeInstructionRequest,
      selectOperatingShape: this.input.selectOperatingShape,
      continuableRequests,
      shadowModeObserver: this.input.shadowModeObserver,
      ...(shadowModeOpeningSeedStager === undefined ? {} : { shadowModeOpeningSeedStager }),
    });
  }
}
