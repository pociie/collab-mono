import { describe, expect, it } from 'vitest';
import type {
  AgentWorkflowRouteContract,
} from '@collab/feature-conversation/read-model';
import {
  PromptRouteControl,
} from './prompt-route-control.js';

function routeContract(): AgentWorkflowRouteContract {
  return {
    id: 'route-1',
    requestRefId: 'req-1',
    routeKind: 'workspace_edit_plan',
    topology: 'direct',
    selectedAgents: [],
    modelSelection: { tier: 'default' },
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
      artifactExpectations: [{
        id: 'mockup',
        kind: 'design_mockup',
        title: 'Dashboard mockup',
        count: 2,
        required: true,
        acceptanceHint: '시안은 workspace edit 범위를 벗어나면 안 됩니다.',
      }],
      surfaces: [{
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
      }],
    },
    trace: {
      classifier: 'deterministic',
      confidence: 0.8,
      reasoning: 'test route contract',
      evidenceIds: [],
      policyRuleIds: [],
    },
  };
}

describe('PromptRouteControl', () => {
  it('exposes route control negotiation requests without leaking control-plane details to callers', () => {
    const routeControl = PromptRouteControl.fromRouteContract(routeContract());

    expect(routeControl.id()).toBe('route-1');
    expect(routeControl.permissionGate()).toMatchObject({
      id: 'workspace-permission',
      permission: 'workspace.edit',
    });
    expect(routeControl.permissionGateStep()).toMatchObject({
      kind: 'available',
      surface: {
        id: 'workspace-permission',
      },
    });
    expect(routeControl.artifactExpectations()).toEqual(routeContract().controlPlane.artifactExpectations);
    expect(routeControl.negotiationRequests({ includePermissionGates: true })).toEqual([
      expect.objectContaining({
        title: '워크스페이스 파일 작성 권한',
        kind: 'permission_gate',
        requestedPermissions: ['workspace.edit'],
      }),
    ]);
  });
});
