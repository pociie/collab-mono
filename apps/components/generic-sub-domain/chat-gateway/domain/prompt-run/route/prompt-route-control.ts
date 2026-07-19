import type {
  AgentWorkflowRouteContract,
  WorkflowArtifactExpectation,
  WorkflowControlSurface,
} from '../snapshot/prompt-run-conversation-snapshots.js';
import {
  RouteCoordinationPlan,
  type RouteCoordinationRequest,
  type PermissionGateSurfaceStep,
} from './route-coordination-plan.js';

type PermissionGateSurface = Extract<WorkflowControlSurface, { kind: 'permission_gate' }>;

export class PromptRouteControl {
  private readonly coordinationPlan: RouteCoordinationPlan;

  private constructor(private readonly routeContract: AgentWorkflowRouteContract) {
    this.coordinationPlan = RouteCoordinationPlan.fromRouteContract(routeContract);
  }

  static fromRouteContract(routeContract: AgentWorkflowRouteContract): PromptRouteControl {
    return new PromptRouteControl(routeContract);
  }

  id(): string {
    return this.routeContract.id;
  }

  permissionGate(): PermissionGateSurface | undefined {
    const step = this.permissionGateStep();
    return step.kind === 'available' ? step.surface : undefined;
  }

  permissionGateStep(): PermissionGateSurfaceStep {
    return this.coordinationPlan.permissionGateStep();
  }

  artifactExpectations(): readonly WorkflowArtifactExpectation[] {
    return this.routeContract.controlPlane.artifactExpectations;
  }

  negotiationRequests(input?: {
    readonly includePermissionGates?: boolean;
  }): readonly RouteCoordinationRequest[] {
    return this.coordinationPlan.negotiationRequests(input);
  }
}
