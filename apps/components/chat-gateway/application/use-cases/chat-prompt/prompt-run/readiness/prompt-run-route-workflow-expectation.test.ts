import { describe, expect, it } from 'vitest';
import {
  projectConversationRouteWorkflowExpectation,
  type AgentWorkflowRouteContract,
} from '@collab/feature-conversation/read-model';
import {
  projectPromptRunRouteWorkflowExpectation,
} from './prompt-run-route-workflow-expectation.js';

describe('projectPromptRunRouteWorkflowExpectation', () => {
  it('preserves conversation route workflow expectation fields for gateway handoff trace', () => {
    const contract = routeContract();
    const workflowRefs = ['loop:harness-develop'];
    const findings = ['trace_review'];

    const conversationProjection = projectConversationRouteWorkflowExpectation({
      contract,
      workflowRefs,
      findings,
    });
    const gatewayProjection = projectPromptRunRouteWorkflowExpectation({
      contract,
      workflowRefs,
      findings,
    });

    expect(withoutSource(gatewayProjection)).toEqual(withoutSource(conversationProjection));
    expect(gatewayProjection.source).toBe('gateway_route_handoff_projection');
    expect(conversationProjection.source).toBe('conversation_read_model');
  });
});

function withoutSource<T extends { readonly source: string }>(
  value: T,
): Omit<T, 'source'> {
  const { source: _source, ...rest } = value;
  return rest;
}

function routeContract(): AgentWorkflowRouteContract {
  return {
    id: 'route-1',
    requestRefId: 'request-1',
    routeKind: 'workspace_edit_plan',
    topology: 'orchestrator_worker',
    selectedAgents: [
      { agentId: 'agent-1', role: 'workspace_editor', reason: 'can edit workspace files' },
      { agentId: 'agent-2', role: 'validator', reason: 'can validate generated changes' },
    ],
    modelSelection: {
      tier: 'strong',
      providerId: 'openai',
      modelId: 'gpt-5.5',
    },
    contextPlan: {
      requiredKinds: ['workspace_file', 'workspace_directory'],
      optionalKinds: ['plan_document'],
      missingKinds: ['workspace_file'],
    },
    toolPolicy: {
      workspaceEdit: 'approval_required',
      webSearch: 'disabled',
      localTools: 'guided',
    },
    approvalPolicy: {
      required: true,
      reason: 'workspace edit requires approval',
    },
    controlPlane: {
      artifactExpectations: [{
        id: 'artifact-1',
        kind: 'patch',
        title: 'Patch plan',
        count: 1,
        required: true,
      }],
      surfaces: [{
        id: 'surface-1',
        kind: 'permission_gate',
        title: 'Workspace edit approval',
        summary: 'Approve before workspace edits.',
        blocking: true,
        requiredDecision: 'user',
        recommendedAction: 'promote_to_approval',
        coordinationKind: 'permission_gate',
        permission: 'workspace_edit',
        approvalKind: 'workspace_edit',
        actions: [{
          id: 'promote_to_approval',
          label: 'Approve',
          description: 'Continue to approval.',
        }],
      }],
    },
    trace: {
      classifier: 'deterministic',
      confidence: 0.82,
      reasoning: 'test route',
      evidenceIds: ['asksBeforeWrite', 'hasWorkspaceTarget'],
      policyRuleIds: ['policy:workspace-edit-approval'],
    },
  };
}
