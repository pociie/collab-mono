import type {
  AgentWorkflowRouteContract,
  WorkflowArtifactExpectation,
  WorkflowControlSurface,
} from '../snapshot/prompt-run-conversation-snapshots.js';

type PermissionGateSurface = Extract<WorkflowControlSurface, { kind: 'permission_gate' }>;

export type PermissionGateSurfaceStep =
  | {
      readonly kind: 'available';
      readonly surface: PermissionGateSurface;
    }
  | {
      readonly kind: 'absent';
    };

export interface RouteCoordinationRequest {
  readonly title: string;
  readonly summary: string;
  readonly kind: WorkflowControlSurface['coordinationKind'];
  readonly requestedPermissions?: readonly string[];
  readonly risks?: readonly string[];
  readonly controlSurface: WorkflowControlSurface;
  readonly artifactExpectations?: readonly WorkflowArtifactExpectation[];
}

export class RouteCoordinationPlan {
  private constructor(private readonly routeContract: AgentWorkflowRouteContract) {}

  static fromRouteContract(routeContract: AgentWorkflowRouteContract): RouteCoordinationPlan {
    return new RouteCoordinationPlan(routeContract);
  }

  permissionGate(): PermissionGateSurface | undefined {
    const step = this.permissionGateStep();
    return step.kind === 'available' ? step.surface : undefined;
  }

  permissionGateStep(): PermissionGateSurfaceStep {
    const surface = this.routeContract.controlPlane.surfaces.find(
      (surface): surface is PermissionGateSurface => surface.kind === 'permission_gate',
    );
    return surface
      ? {
          kind: 'available',
          surface,
        }
      : {
          kind: 'absent',
        };
  }

  negotiationRequests(input?: { readonly includePermissionGates?: boolean }): readonly RouteCoordinationRequest[] {
    const artifactExpectations = this.routeContract.controlPlane.artifactExpectations;
    return this.routeContract.controlPlane.surfaces
      .filter(surface => input?.includePermissionGates || surface.kind !== 'permission_gate')
      .map(surface => {
        const requestedPermissions = this.requestedPermissionsFor(surface);
        const risks = this.risksFor(surface, artifactExpectations);
        return {
          title: surface.title,
          summary: surface.summary,
          kind: surface.coordinationKind,
          controlSurface: surface,
          ...(artifactExpectations.length ? { artifactExpectations } : {}),
          ...(requestedPermissions.length ? { requestedPermissions } : {}),
          ...(risks.length ? { risks } : {}),
        };
      });
  }

  private requestedPermissionsFor(surface: WorkflowControlSurface): readonly string[] {
    switch (surface.kind) {
      case 'permission_gate':
        return [surface.permission];
      case 'design_alternative_gallery':
        return ['design.alternative.select'];
      case 'scope_adjustment':
        return ['workflow.scope.adjust'];
      case 'review_checklist':
        return ['workflow.review'];
      case 'clarification_request':
        return [];
    }
  }

  private risksFor(
    surface: WorkflowControlSurface,
    artifactExpectations: readonly WorkflowArtifactExpectation[],
  ): readonly string[] {
    switch (surface.kind) {
      case 'design_alternative_gallery':
        return [
          '선택된 디자인 방향이 후속 구현 범위와 권한 요청에 영향을 줄 수 있습니다.',
          ...artifactExpectations
            .filter(expectation => surface.artifactExpectationIds.includes(expectation.id))
            .flatMap(expectation => expectation.acceptanceHint ? [expectation.acceptanceHint] : []),
        ];
      case 'clarification_request':
        return ['추가 지침 없이 진행하면 사용자 의도와 다른 결과가 생성될 수 있습니다.'];
      case 'permission_gate':
        return ['권한을 수락하면 연결된 작업이 후속 승인 또는 실행 단계로 진행될 수 있습니다.'];
      case 'scope_adjustment':
      case 'review_checklist':
        return [];
    }
  }
}
