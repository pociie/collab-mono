import {
  coordinationOpened,
  type CoordinationRequest,
} from './coordination-request.js';
import type {
  WorkflowArtifactExpectation,
  WorkflowControlPlane,
  WorkflowControlSurface,
} from './workflow-control-surface.js';

export function coordinationRequestsForControlPlane(input: {
  readonly controlPlane: WorkflowControlPlane;
  readonly orchestratorRunId: string;
  readonly subAgentRunIds: readonly string[];
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly createdAt: number;
}): readonly CoordinationRequest[] {
  return ControlPlaneCoordination.from(input).requests();
}

export class ControlPlaneCoordination {
  private constructor(
    private readonly controlPlane: WorkflowControlPlane,
    private readonly orchestratorRunId: string,
    private readonly subAgentRunIds: readonly string[],
    private readonly requestRefId: string,
    private readonly taskRefId: string | undefined,
    private readonly createdAt: number,
  ) {}

  static from(input: {
    readonly controlPlane: WorkflowControlPlane;
    readonly orchestratorRunId: string;
    readonly subAgentRunIds: readonly string[];
    readonly requestRefId: string;
    readonly taskRefId?: string;
    readonly createdAt: number;
  }): ControlPlaneCoordination {
    return new ControlPlaneCoordination(
      input.controlPlane,
      input.orchestratorRunId,
      input.subAgentRunIds,
      input.requestRefId,
      input.taskRefId,
      input.createdAt,
    );
  }

  requests(): readonly CoordinationRequest[] {
    return this.controlPlane.surfaces.map(surface => (
      ControlSurfaceCoordination.from({
        surface,
        artifactExpectations: this.controlPlane.artifactExpectations,
        orchestratorRunId: this.orchestratorRunId,
        subAgentRunIds: this.subAgentRunIds,
        requestRefId: this.requestRefId,
        taskRefId: this.taskRefId,
        createdAt: this.createdAt,
      }).request()
    ));
  }
}

class ControlSurfaceCoordination {
  private constructor(
    private readonly surface: WorkflowControlSurface,
    private readonly artifactExpectations: readonly WorkflowArtifactExpectation[],
    private readonly orchestratorRunId: string,
    private readonly subAgentRunIds: readonly string[],
    private readonly requestRefId: string,
    private readonly taskRefId: string | undefined,
    private readonly createdAt: number,
  ) {}

  static from(input: {
    readonly surface: WorkflowControlSurface;
    readonly artifactExpectations: readonly WorkflowArtifactExpectation[];
    readonly orchestratorRunId: string;
    readonly subAgentRunIds: readonly string[];
    readonly requestRefId: string;
    readonly taskRefId?: string;
    readonly createdAt: number;
  }): ControlSurfaceCoordination {
    return new ControlSurfaceCoordination(
      input.surface,
      input.artifactExpectations,
      input.orchestratorRunId,
      input.subAgentRunIds,
      input.requestRefId,
      input.taskRefId,
      input.createdAt,
    );
  }

  request(): CoordinationRequest {
    const artifacts = this.artifacts();
    return coordinationOpened({
      id: `${this.requestRefId}-${this.surface.id}-coordination`,
      orchestratorRunId: this.orchestratorRunId,
      subAgentRunIds: this.subAgentRunIds,
      requestRefId: this.requestRefId,
      taskRefId: this.taskRefId,
      kind: this.surface.coordinationKind,
      status: 'open',
      title: this.surface.title,
      summary: this.surface.summary,
      requiredDecision: this.surface.requiredDecision,
      proposals: [],
      responses: [],
      recommendedAction: this.surface.recommendedAction,
      controlSurface: this.surface,
      artifactExpectations: artifacts.length > 0 ? artifacts : undefined,
      createdAt: this.createdAt,
      updatedAt: this.createdAt,
    });
  }

  private artifacts(): readonly WorkflowArtifactExpectation[] {
    if (!('artifactExpectationIds' in this.surface)) return [];
    const expectedIds = new Set(this.surface.artifactExpectationIds);
    return this.artifactExpectations.filter(expectation => expectedIds.has(expectation.id));
  }
}
