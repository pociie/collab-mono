import { describe, expect, it } from 'vitest';
import type {
  AgentWorkflowRouteContract,
} from '@collab/feature-conversation/read-model';
import {
  RouteCoordinationPlan,
} from '../index.js';

const routeContract = (): AgentWorkflowRouteContract => ({
  id: 'route-1',
  requestRefId: 'req-1',
  routeKind: 'workspace_edit_plan',
  topology: 'direct',
  selectedAgents: [],
  modelSelection: {
    tier: 'default',
  },
  contextPlan: {
    requiredKinds: [],
    optionalKinds: [],
    missingKinds: [],
  },
  toolPolicy: {
    workspaceEdit: 'approval_required',
    webSearch: 'disabled',
    localTools: 'guided',
  },
  approvalPolicy: {
    required: true,
    approvalKind: 'workspace_edit',
  },
  controlPlane: {
    artifactExpectations: [
      {
        id: 'mockup',
        kind: 'design_mockup',
        title: 'Dashboard mockup',
        count: 2,
        required: true,
        acceptanceHint: '시안은 workspace edit 범위를 벗어나면 안 됩니다.',
      },
    ],
    surfaces: [
      {
        id: 'design-choice',
        kind: 'design_alternative_gallery',
        title: '디자인 방향 선택',
        summary: '두 가지 디자인 방향 중 하나를 선택해야 합니다.',
        blocking: true,
        requiredDecision: 'user',
        recommendedAction: 'apply_scope_change',
        coordinationKind: 'scope_adjustment',
        actions: [],
        artifactExpectationIds: ['mockup'],
        alternativeCount: 2,
        presentation: 'image_gallery',
        selectionMode: 'single',
      },
      {
        id: 'workspace-permission',
        kind: 'permission_gate',
        title: '워크스페이스 파일 작성 권한',
        summary: '파일 수정을 진행하려면 권한이 필요합니다.',
        blocking: true,
        requiredDecision: 'user',
        recommendedAction: 'promote_to_approval',
        coordinationKind: 'permission_gate',
        actions: [],
        permission: 'workspace.edit',
        approvalKind: 'workspace_edit',
      },
    ],
  },
  trace: {
    classifier: 'deterministic',
    confidence: 0.8,
    reasoning: 'test route contract',
    evidenceIds: [],
    policyRuleIds: [],
  },
});

describe('RouteCoordinationPlan', () => {
  it('opens non-permission control surfaces by default', () => {
    const plan = RouteCoordinationPlan.fromRouteContract(routeContract());

    const requests = plan.negotiationRequests();

    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      title: '디자인 방향 선택',
      kind: 'scope_adjustment',
      requestedPermissions: ['design.alternative.select'],
      risks: [
        '선택된 디자인 방향이 후속 구현 범위와 권한 요청에 영향을 줄 수 있습니다.',
        '시안은 workspace edit 범위를 벗어나면 안 됩니다.',
      ],
    });
  });

  it('can include permission gate requests and expose the primary permission gate', () => {
    const plan = RouteCoordinationPlan.fromRouteContract(routeContract());

    const requests = plan.negotiationRequests({ includePermissionGates: true });
    const permissionGate = plan.permissionGate();
    const permissionGateStep = plan.permissionGateStep();

    expect(requests.map(request => request.title)).toEqual([
      '디자인 방향 선택',
      '워크스페이스 파일 작성 권한',
    ]);
    expect(requests[1]).toMatchObject({
      kind: 'permission_gate',
      requestedPermissions: ['workspace.edit'],
      risks: ['권한을 수락하면 연결된 작업이 후속 승인 또는 실행 단계로 진행될 수 있습니다.'],
    });
    expect(permissionGate?.id).toBe('workspace-permission');
    expect(permissionGateStep).toMatchObject({
      kind: 'available',
      surface: {
        id: 'workspace-permission',
      },
    });
  });

  it('reports an absent permission gate when the route has no permission surface', () => {
    const plan = RouteCoordinationPlan.fromRouteContract({
      ...routeContract(),
      controlPlane: {
        ...routeContract().controlPlane,
        surfaces: routeContract().controlPlane.surfaces.filter(surface => surface.kind !== 'permission_gate'),
      },
    });

    expect(plan.permissionGate()).toBeUndefined();
    expect(plan.permissionGateStep()).toEqual({ kind: 'absent' });
  });
});
