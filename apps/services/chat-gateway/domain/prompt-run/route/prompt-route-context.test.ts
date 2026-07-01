import { describe, expect, it } from 'vitest';
import type {
  AgentWorkflowRouteContract,
} from '@collab/feature-conversation/read-model';
import {
  PromptRouteContext,
} from './prompt-route-context.js';

function routeContract(): AgentWorkflowRouteContract {
  return {
    id: 'route-1',
    requestRefId: 'req-1',
    routeKind: 'workspace_edit_plan',
    topology: 'chain',
    selectedAgents: [],
    modelSelection: { tier: 'default' },
    contextPlan: {
      requiredKinds: ['workspace_file'],
      optionalKinds: ['session_continuation', 'mission_doc'],
      missingKinds: ['workspace_file'],
    },
    toolPolicy: {
      workspaceEdit: 'approval_required',
      webSearch: 'allowed',
      localTools: 'guided',
    },
    approvalPolicy: {
      required: true,
      approvalKind: 'workspace_edit',
    },
    controlPlane: {
      artifactExpectations: [],
      surfaces: [],
    },
    trace: {
      classifier: 'deterministic',
      confidence: 0.9,
      reasoning: 'test',
      evidenceIds: ['evidence-1'],
      policyRuleIds: [],
    },
  };
}

describe('PromptRouteContext', () => {
  it('exposes only the route context needed for evidence materialization and continuation recovery', () => {
    const routeContext = PromptRouteContext.fromRouteContract(routeContract());

    expect(routeContext.id()).toBe('route-1');
    expect(routeContext.missingRequirementKinds()).toEqual(['workspace_file']);
    expect(routeContext.contextEvidenceRouteContext()).toEqual({
      id: 'route-1',
      requiredKinds: ['workspace_file'],
      missingKinds: ['workspace_file'],
    });
    expect(routeContext.continuationRouteContext()).toEqual({
      id: 'route-1',
      routeKind: 'workspace_edit_plan',
      topology: 'chain',
      evidenceRefs: ['evidence-1'],
      requiredContextKinds: ['workspace_file'],
      optionalContextKinds: ['session_continuation', 'mission_doc'],
    });
    expect(routeContext.runtimeClaimRouteSnapshot()).toEqual({
      id: 'route-1',
      routeKind: 'workspace_edit_plan',
      topology: 'chain',
      selectedAgentIds: [],
      modelTier: 'default',
      approvalRequired: true,
      requiredContextKinds: ['workspace_file'],
      missingContextKinds: ['workspace_file'],
    });
    expect(routeContext.routingRouteSnapshot()).toEqual({
      id: 'route-1',
      routeKind: 'workspace_edit_plan',
      topology: 'chain',
      classifier: 'deterministic',
      confidence: 0.9,
      evidenceRefs: ['evidence-1'],
      policyRuleIds: [],
    });
  });
});
