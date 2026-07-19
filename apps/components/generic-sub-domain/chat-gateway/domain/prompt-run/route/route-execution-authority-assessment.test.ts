import { describe, expect, it } from 'vitest';
import type {
  AgentWorkflowRouteContract,
} from '@collab/feature-conversation/read-model';
import {
  assessRouteExecutionApprovalRequirement,
  assessRouteExecutionAuthority,
} from '../index.js';

const routeContract = (
  overrides: Partial<AgentWorkflowRouteContract> = {},
): AgentWorkflowRouteContract => ({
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
  ...overrides,
});

describe('assessRouteExecutionAuthority', () => {
  it('constrains workspace writes when runtime tool policy disables edits', () => {
    expect(assessRouteExecutionAuthority({
      contract: routeContract(),
      toolPolicy: { workspaceEdit: 'disabled' },
      workspacePath: '/workspace',
    })).toMatchObject({
      authority: 'plan_only',
      requiresWorkspaceApproval: false,
      requiresHumanDecision: true,
      coordinationSurfaceIds: ['permission'],
      reasons: [
        'route requires write approval',
        'runtime tool policy disables workspace edits',
      ],
    });
  });

  it('requires approval for proposal-only workspace edit execution', () => {
    const assessment = assessRouteExecutionAuthority({
      contract: routeContract(),
      toolPolicy: { workspaceEdit: 'proposalOnly' },
      workspacePath: '/workspace',
    });

    expect(assessment).toMatchObject({
      authority: 'approval_before_write',
      requiresWorkspaceApproval: true,
      requiredCapabilities: ['agent.writer', 'role.doc'],
    });
    expect(assessRouteExecutionApprovalRequirement({
      contract: routeContract(),
      authority: assessment.authority,
      toolPolicy: { workspaceEdit: 'proposalOnly' },
    })).toEqual({
      kind: 'approval_required',
      reason: 'runtime_requires_workspace_proposal',
    });
  });

  it('describes when workspace approval is not required for non-workspace routes', () => {
    expect(assessRouteExecutionApprovalRequirement({
      contract: routeContract({
        routeKind: 'model_response',
      }),
      authority: 'plan_only',
      toolPolicy: { workspaceEdit: 'proposalOnly' },
    })).toEqual({
      kind: 'approval_not_required',
      reason: 'not_workspace_edit_route',
    });
  });
});
