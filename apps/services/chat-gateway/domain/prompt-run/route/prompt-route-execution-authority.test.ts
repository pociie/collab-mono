import { describe, expect, it } from 'vitest';
import type {
  AgentWorkflowRouteContract,
} from '@collab/feature-conversation/read-model';
import {
  PromptRouteExecutionAuthority,
} from './prompt-route-execution-authority.js';

function routeContract(): AgentWorkflowRouteContract {
  return {
    id: 'route-1',
    requestRefId: 'req-1',
    routeKind: 'workspace_edit_plan',
    topology: 'direct',
    selectedAgents: [{
      agentId: 'writer',
      role: 'doc',
      reason: 'workspace edit',
    }],
    modelSelection: { tier: 'default' },
    contextPlan: {
      requiredKinds: [],
      optionalKinds: [],
      missingKinds: ['workspace_file'],
    },
    toolPolicy: {
      workspaceEdit: 'approval_required',
      webSearch: 'disabled',
      localTools: 'guided',
    },
    approvalPolicy: {
      required: true,
      approvalKind: 'workspace_edit',
      reason: 'route requires write approval',
    },
    controlPlane: {
      artifactExpectations: [],
      surfaces: [{
        id: 'permission',
        kind: 'permission_gate',
        title: '권한 확인',
        summary: '파일 쓰기 권한이 필요합니다.',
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
      confidence: 0.9,
      reasoning: 'test',
      evidenceIds: [],
      policyRuleIds: [],
    },
  };
}

describe('PromptRouteExecutionAuthority', () => {
  it('materializes runtime execution authority from route intent and active runtime policy', () => {
    const authority = PromptRouteExecutionAuthority.fromRouteContract(routeContract());

    expect(authority.runtimePolicyFor({
      toolPolicy: { workspaceEdit: 'proposalOnly' },
      workspacePath: '/workspace',
    })).toMatchObject({
      authority: 'approval_before_write',
      requiresWorkspaceApproval: true,
      requiresHumanDecision: true,
      requiredCapabilities: ['agent.writer', 'role.doc'],
      missingContextKinds: ['workspace_file'],
      coordinationSurfaceIds: ['permission'],
      reasons: [
        'route requires write approval',
        'missing context: workspace_file',
        'runtime tool policy requires approval before workspace writes',
      ],
    });
  });
});
