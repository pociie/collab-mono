import { describe, expect, it } from 'vitest';
import type {
  AgentWorkflowRouteContract,
} from '../read-model.js';
import {
  projectConversationRouteExecutionExpectation,
  projectConversationRouteWorkflowExpectation,
} from '../read-model.js';

function routeContract(
  input?: Partial<AgentWorkflowRouteContract>,
): AgentWorkflowRouteContract {
  return {
    id: 'route-1',
    requestRefId: 'request-1',
    routeKind: 'workspace_edit_plan',
    topology: 'orchestrator_worker',
    selectedAgents: [{
      agentId: 'writer',
      role: 'workspace_editor',
      reason: 'Workspace edit requested.',
    }],
    modelSelection: {
      tier: 'default',
    },
    contextPlan: {
      requiredKinds: ['workspace_file'],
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
      reason: 'Workspace edit approval required.',
      approvalKind: 'workspace_edit',
    },
    governanceOutcome: {
      allowed: true,
      status: 'needs_approval',
      stopCondition: 'route_governance_needs_approval',
      requiredActions: ['settle_approval'],
      policyRuleIds: ['workspace-edit-approval'],
    },
    controlPlane: {
      artifactExpectations: [],
      surfaces: [],
    },
    trace: {
      classifier: 'deterministic',
      confidence: 0.82,
      reasoning: 'Workspace edit route.',
      evidenceIds: ['intent-1'],
      policyRuleIds: ['workspace-edit-approval'],
    },
    ...input,
  };
}

describe('projectConversationRouteExecutionExpectation', () => {
  it('projects a route contract into conversation-owned execution expectation evidence', () => {
    expect(projectConversationRouteExecutionExpectation(routeContract())).toEqual({
      routeId: 'route-1',
      routeKind: 'workspace_edit_plan',
      topology: 'orchestrator_worker',
      selectedAgentIds: ['writer'],
      modelTier: 'default',
      missingContextKinds: [],
      approvalRequired: true,
      governanceAllowed: true,
      governanceStatus: 'needs_approval',
      blockedReason: undefined,
      stopCondition: 'route_governance_needs_approval',
      requiredActions: ['settle_approval'],
      policyRuleIds: ['workspace-edit-approval'],
      workspaceEdit: 'approval_required',
      webSearch: 'disabled',
      localTools: 'guided',
      canExecuteWithoutHumanDecision: false,
    });
  });

  it('allows execution without human decision only when approval and missing context are absent', () => {
    expect(projectConversationRouteExecutionExpectation(routeContract({
      approvalPolicy: {
        required: false,
      },
      governanceOutcome: {
        allowed: true,
        status: 'ready',
        requiredActions: [],
        policyRuleIds: [],
      },
      contextPlan: {
        requiredKinds: ['workspace_file'],
        optionalKinds: [],
        missingKinds: [],
      },
    })).canExecuteWithoutHumanDecision).toBe(true);

    expect(projectConversationRouteExecutionExpectation(routeContract({
      approvalPolicy: {
        required: false,
      },
      governanceOutcome: {
        allowed: true,
        status: 'needs_context',
        stopCondition: 'route_governance_needs_context',
        requiredActions: ['provide_context:workspace_file'],
        policyRuleIds: [],
      },
      contextPlan: {
        requiredKinds: ['workspace_file'],
        optionalKinds: [],
        missingKinds: ['workspace_file'],
      },
    })).canExecuteWithoutHumanDecision).toBe(false);
  });
});

describe('projectConversationRouteWorkflowExpectation', () => {
  it('projects route-owned workflow expectation without changing the route contract', () => {
    expect(projectConversationRouteWorkflowExpectation({
      contract: routeContract(),
      workflowRefs: ['loop:plan-review'],
      findings: ['report_only'],
    })).toEqual({
      routeId: 'route-1',
      requestRefId: 'request-1',
      routeKind: 'workspace_edit_plan',
      topology: 'orchestrator_worker',
      workflowRefs: ['loop:plan-review'],
      routeLevelAgentRoles: ['workspace_editor'],
      requiredEvidenceKinds: [
        'route_contract',
        'route_trace',
        'governance:needs_approval',
        'stop_condition:route_governance_needs_approval',
        'trace:intent-1',
        'policy:workspace-edit-approval',
        'required_action:settle_approval',
      ],
      outputContractKinds: [
        'route_workflow_expectation',
        'agent_role_expectation',
        'approval_requirement',
      ],
      coordinationRequired: true,
      coordinationKinds: [
        'approval_required',
        'multi_agent_topology',
      ],
      findings: ['report_only'],
      source: 'conversation_read_model',
    });
  });

  it('marks missing context as coordination material and keeps arrays isolated', () => {
    const expectation = projectConversationRouteWorkflowExpectation({
      contract: routeContract({
        topology: 'direct',
      approvalPolicy: {
        required: false,
      },
      governanceOutcome: {
        allowed: true,
        status: 'needs_context',
        stopCondition: 'route_governance_needs_context',
        requiredActions: ['provide_context:workspace_file'],
        policyRuleIds: [],
      },
      contextPlan: {
          requiredKinds: ['workspace_file'],
          optionalKinds: [],
          missingKinds: ['workspace_file'],
        },
      }),
      workflowRefs: ['loop:context'],
      findings: ['needs_context'],
    });

    expect(expectation.coordinationRequired).toBe(true);
    expect(expectation.coordinationKinds).toEqual(['missing_context']);
    expect(expectation.requiredEvidenceKinds).toContain('missing_context:workspace_file');
    expect(expectation.outputContractKinds).toContain('context_requirement');

    const mutableExpectation = expectation as unknown as {
      workflowRefs: string[];
      findings: string[];
      requiredEvidenceKinds: string[];
    };
    mutableExpectation.workflowRefs.push('mutated');
    mutableExpectation.findings.push('mutated');
    mutableExpectation.requiredEvidenceKinds.push('mutated');

    expect(projectConversationRouteWorkflowExpectation({
      contract: routeContract({
        topology: 'direct',
      approvalPolicy: {
        required: false,
      },
      governanceOutcome: {
        allowed: true,
        status: 'needs_context',
        stopCondition: 'route_governance_needs_context',
        requiredActions: ['provide_context:workspace_file'],
        policyRuleIds: [],
      },
      contextPlan: {
          requiredKinds: ['workspace_file'],
          optionalKinds: [],
          missingKinds: ['workspace_file'],
        },
      }),
      workflowRefs: ['loop:context'],
      findings: ['needs_context'],
    })).toMatchObject({
      workflowRefs: ['loop:context'],
      findings: ['needs_context'],
      requiredEvidenceKinds: [
        'route_contract',
        'route_trace',
        'governance:needs_context',
        'stop_condition:route_governance_needs_context',
        'trace:intent-1',
        'policy:workspace-edit-approval',
        'required_action:provide_context:workspace_file',
        'missing_context:workspace_file',
      ],
    });
  });

  it('projects blocked and review-required governance into workflow coordination material', () => {
    expect(projectConversationRouteWorkflowExpectation({
      contract: routeContract({
        governanceOutcome: {
          allowed: false,
          status: 'blocked',
          blockedReason: '워크스페이스 쓰기 권한이 없습니다.',
          stopCondition: '워크스페이스 쓰기 권한이 없습니다.',
          requiredActions: ['resolve_policy:workspace-write-requires-access'],
          policyRuleIds: ['workspace-write-requires-access'],
        },
      }),
    })).toMatchObject({
      coordinationRequired: true,
      coordinationKinds: [
        'governance_blocked',
        'approval_required',
        'multi_agent_topology',
      ],
      requiredEvidenceKinds: expect.arrayContaining([
        'governance:blocked',
        'stop_condition:워크스페이스 쓰기 권한이 없습니다.',
        'required_action:resolve_policy:workspace-write-requires-access',
      ]),
      outputContractKinds: expect.arrayContaining(['route_stop_condition']),
    });

    expect(projectConversationRouteWorkflowExpectation({
      contract: routeContract({
        routeKind: 'failure_recovery',
        topology: 'direct',
        approvalPolicy: { required: false },
        governanceOutcome: {
          allowed: true,
          status: 'review_required',
          stopCondition: 'route_governance_review_required',
          requiredActions: ['record_human_or_reviewer_decision'],
          policyRuleIds: [],
        },
      }),
    })).toMatchObject({
      coordinationRequired: true,
      coordinationKinds: ['review_required'],
      outputContractKinds: expect.arrayContaining(['review_requirement']),
    });
  });
});
