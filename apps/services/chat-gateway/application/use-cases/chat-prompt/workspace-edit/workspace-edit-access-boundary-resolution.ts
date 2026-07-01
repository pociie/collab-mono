import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  RouteExecutionAuthorityAssessment,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunContextRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRouteControl,
} from '../prompt-route/index.js';
import {
  createWorkspaceEditAccessBoundaryResolutionContext,
  type WorkspaceEditAccessBoundaryResolutionContext,
  type WorkspaceEditAccessBoundaryResolutionContextInput,
} from './workspace-edit-access-boundary-resolution-collaborators.js';

export type {
  WorkspaceEditAccessBoundaryResolutionContext,
  WorkspaceEditAccessBoundaryResolutionContextInput,
  WorkspaceEditAccessBoundaryResponder,
  WorkspaceEditAccessBoundaryRouteControlNegotiator,
  WorkspaceEditAccessBoundaryRunOpener,
} from './workspace-edit-access-boundary-resolution-collaborators.js';

export interface WorkspaceEditAccessBoundaryResolutionInput {
  readonly orchestratorRun: OrchestratorRun;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly instruction: string;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly providerId?: string;
  readonly model?: string;
  readonly flowId: string;
  readonly routeControl: PromptRouteControl;
  readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
}

export class WorkspaceEditAccessBoundaryResolution {
  private constructor(private readonly context: WorkspaceEditAccessBoundaryResolutionContext) {}

  static from(input: WorkspaceEditAccessBoundaryResolutionContextInput): WorkspaceEditAccessBoundaryResolution {
    return new WorkspaceEditAccessBoundaryResolution(
      createWorkspaceEditAccessBoundaryResolutionContext(input),
    );
  }

  resolve(input: WorkspaceEditAccessBoundaryResolutionInput): SubAgentRun {
    const subAgentRun = this.context.runOpening.open({
      orchestratorRun: input.orchestratorRun,
      instruction: input.instruction,
      contextRefs: input.contextRefs,
      providerId: input.providerId,
      model: input.model,
      flowId: input.flowId,
    });
    this.context.routeControlNegotiation.open({
      requestRef: input.requestRef,
      orchestratorRun: input.orchestratorRun,
      primaryRun: subAgentRun,
      routeControl: input.routeControl,
      includePermissionGates: true,
    });
    return this.context.accessBoundaryResponse.publishBlockedByExecutionAuthority({
      subAgentRun,
      orchestratorRun: input.orchestratorRun,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      routeExecutionAuthority: input.routeExecutionAuthority,
    });
  }
}
