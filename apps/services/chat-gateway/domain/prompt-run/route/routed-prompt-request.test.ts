import { describe, expect, it } from 'vitest';
import type {
  RouteInstructionRequestOutput,
} from '@collab/feature-conversation/inbound';
import type {
  AgentWorkflowRouteContract,
  LlmRouteJudgement,
} from '@collab/feature-conversation/read-model';
import {
  RoutedPromptRequest,
} from './routed-prompt-request.js';

function routeContract(id: string, routeKind: AgentWorkflowRouteContract['routeKind']): AgentWorkflowRouteContract {
  return {
    id,
    requestRefId: 'req-1',
    routeKind,
    topology: 'direct',
    selectedAgents: [],
    modelSelection: { tier: 'default' },
    contextPlan: {
      requiredKinds: [],
      optionalKinds: [],
      missingKinds: [],
    },
    toolPolicy: {
      workspaceEdit: 'disabled',
      webSearch: 'disabled',
      localTools: 'guided',
    },
    approvalPolicy: {
      required: false,
      reason: 'read-only route',
    },
    controlPlane: {
      artifactExpectations: [],
      surfaces: [],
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

function routedOutput(input: {
  route?: RouteInstructionRequestOutput['route'];
  contractId?: string;
  confidence?: number;
} = {}): RouteInstructionRequestOutput {
  const route = input.route ?? 'model_response';
  const evidence = {
    asksForStatus: 0,
    asksForExplanation: 0,
    asksForPlan: 0,
    asksForReview: 0,
    asksForConfirmation: 0,
    asksForCancel: 0,
    asksForContext: 0,
    asksForAgentConfiguration: 0,
    asksForWorkflowManagement: 0,
    asksForFailureRecovery: 0,
    hasHighRiskAction: 0,
    authorizesWrite: 0,
    deniesWrite: 0,
    asksBeforeWrite: 0,
    hasWorkspaceTarget: 0,
    hasCodeTarget: 0,
    hasDocumentTarget: 0,
    hasUiTarget: 0,
    hasConfigTarget: 0,
    hasConcreteTarget: false,
  };
  return {
    intent: {
      kind: 'reply_requested',
      confidence: input.confidence ?? 0.6,
      reason: 'test',
      evidence,
      writePermission: 'not_applicable',
      targetType: 'unknown',
      targetRefs: [],
    },
    signalProfile: {} as RouteInstructionRequestOutput['signalProfile'],
    continuationSignal: {
      present: false,
      phrases: [],
      scopeHint: 'unknown',
      confidence: 0,
      shouldRequireStateMatch: false,
    },
    route,
    routeContract: routeContract(input.contractId ?? 'route-1', route),
    requestRef: {
      id: 'req-1',
      label: 'Request',
      excerpt: 'Hello',
    },
  };
}

const judgement: LlmRouteJudgement = {
  primaryIntent: 'edit_workspace',
  workflowTopology: 'direct',
  actionAuthority: 'write_after_approval',
  complexity: 'compound',
  risk: 'medium',
  needsHumanDecision: true,
  needsMoreContext: false,
  selectedAgentIds: ['writer'],
  requiredCapabilities: ['workspace.edit'],
  requiredContextKinds: ['workspace_file'],
  recommendedModelTier: 'strong',
  confidence: 0.82,
  reasoning: 'workspace edit',
};

describe('RoutedPromptRequest', () => {
  it('exposes the gateway routing view from a conversation route result', () => {
    const routed = RoutedPromptRequest.from(routedOutput());

    expect(routed.requestRef().id).toBe('req-1');
    expect(routed.route()).toBe('model_response');
    expect(routed.promptRoute().answerTarget().kind).toBe('model_reply');
    expect(routed.runtimeRoute()).toBe('model_response');
    expect(routed.routeContext().id()).toBe('route-1');
    expect(routed.routeContext().contextEvidenceRouteContext()).toEqual({
      id: 'route-1',
      requiredKinds: [],
      missingKinds: [],
    });
    expect(routed.routeExecutionAuthority().runtimePolicyFor({
      toolPolicy: { workspaceEdit: 'disabled' },
    })).toMatchObject({
      authority: 'plan_only',
      requiresWorkspaceApproval: false,
    });
    expect(routed.structuredRouterGate()).toEqual({
      routeKind: 'model_response',
      intentKind: 'reply_requested',
      writePermission: 'not_applicable',
      confidence: 0.6,
    });
    expect(routed.requiresStructuredRouterConsultation()).toBe(true);
    expect(routed.structuredRouterConsultation().step()).toEqual({ kind: 'consult' });
    const highConfidenceRoute = RoutedPromptRequest.from(routedOutput({ confidence: 0.99 }));
    expect(highConfidenceRoute.requiresStructuredRouterConsultation()).toBe(false);
    expect(highConfidenceRoute.structuredRouterConsultation().step()).toEqual({ kind: 'skip' });
  });

  it('records the selected structured route decision with the updated route contract', () => {
    const routed = RoutedPromptRequest
      .from(routedOutput())
      .selectStructuredRoute(routedOutput({
        route: 'workspace_edit_plan',
        contractId: 'route-structured',
        confidence: 0.88,
    }), judgement);

    expect(routed.route()).toBe('workspace_edit_plan');
    expect(routed.routeContext().id()).toBe('route-structured');
    expect(routed.runtimeRoute()).toBe('workspace_edit_plan');
    expect(routed.structuredRouteDecision()).toEqual({
      kind: 'selected',
      route: 'workspace_edit_plan',
      routeSnapshot: routed.routeContext().routingRouteSnapshot(),
      judgement,
      signalProfile: routedOutput({ route: 'workspace_edit_plan', contractId: 'route-structured', confidence: 0.88 }).signalProfile,
    });
  });

  it('settles structured judgement results through selected output callback or fallback', () => {
    const routed = RoutedPromptRequest.from(routedOutput({ contractId: 'deterministic' }));
    const selected = routed.settleStructuredRoute({
      judgementResult: { ok: true, judgement },
      selectedOutputFor: () => routedOutput({
        route: 'workspace_edit_plan',
        contractId: 'route-structured',
        confidence: 0.88,
      }),
    });

    expect(selected.route()).toBe('workspace_edit_plan');
    expect(selected.structuredRouteDecision()).toMatchObject({
      kind: 'selected',
      route: 'workspace_edit_plan',
      routeSnapshot: { id: 'route-structured' },
      judgement,
    });

    const fallback = routed.settleStructuredRoute({
      judgementResult: { ok: false, error: 'model error' },
      selectedOutputFor: () => {
        throw new Error('selectedOutputFor should not be called');
      },
    });

    expect(fallback.route()).toBe('model_response');
    expect(fallback.structuredRouteDecision()).toEqual({
      kind: 'fallback',
      routeSnapshot: routed.routeContext().routingRouteSnapshot(),
      error: 'model error',
    });
  });

  it('keeps the deterministic route contract when structured routing fails', () => {
    const routed = RoutedPromptRequest
      .from(routedOutput({ contractId: 'deterministic' }))
      .fallbackStructuredRoute('model error');

    expect(routed.routeContext().id()).toBe('deterministic');
    expect(routed.structuredRouteDecision()).toEqual({
      kind: 'fallback',
      routeSnapshot: routed.routeContext().routingRouteSnapshot(),
      error: 'model error',
    });
  });
});
