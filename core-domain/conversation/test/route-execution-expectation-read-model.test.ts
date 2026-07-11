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
        'trace:intent-1',
        'policy:workspace-edit-approval',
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
        'trace:intent-1',
        'policy:workspace-edit-approval',
        'missing_context:workspace_file',
      ],
    });
  });
});
