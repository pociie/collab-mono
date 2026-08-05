import { describe, expect, it, vi } from 'vitest';
import type { AgentWorkflowRouteContract } from '@collab/feature-conversation/read-model';
import type { RouteInstructionRequestOutput } from '@collab/feature-conversation/inbound';
import type { PromptRunRoutingContext } from '../../../../../domain/prompt-run/index.js';
import { RoutedPromptRequest } from '../../prompt-route/index.js';
import { PromptRunStructuredRouteReadiness } from './prompt-run-structured-route-readiness.js';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';

function routeContract(
  routeKind: AgentWorkflowRouteContract['routeKind'],
): AgentWorkflowRouteContract {
  return {
    id: 'route-1',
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
    },
    controlPlane: {
      artifactExpectations: [],
      surfaces: [],
    },
    trace: {
      classifier: 'deterministic',
      confidence: 0.8,
      reasoning: 'test',
      evidenceIds: [],
      policyRuleIds: [],
    },
  };
}

function routedOutput(
  route: RouteInstructionRequestOutput['route'],
): RouteInstructionRequestOutput {
  return {
    intent: {
      kind: 'reply_requested',
      confidence: 0.8,
      reason: 'test',
      evidence: {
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
      },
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
    routeContract: routeContract(route),
    requestRef: {
      id: 'req-1',
      label: 'Request',
      excerpt: 'Write docs',
    },
  };
}

const routingContext: PromptRunRoutingContext = {
  request: {
    content: 'Write docs',
    attachments: [],
    contextRefKinds: ['workspace_file'],
  },
  workspace: {
    path: '/workspace',
    hasWriteAccess: false,
  },
  availableAgents: [],
  availableWorkflowTopologies: [],
  availableTools: [],
  qualitySignals: [],
};

describe('PromptRunStructuredRouteReadiness', () => {
  it('prepares the structured route through the route readiness collaboration', async () => {
    const workspaceWriteAccess: WorkspaceWriteAccessEvidence = Object.freeze({
      hasWriteAccess: false,
      workspacePath: '/workspace',
      source: 'unavailable',
      evidenceRefs: Object.freeze([]),
    });
    const routedPrompt = RoutedPromptRequest.from(routedOutput('model_response'));
    const resolvedPrompt = RoutedPromptRequest.from(routedOutput('workspace_edit_plan'));
    const routeInstructionRequest = { conduct: vi.fn() };
    const generateStructuredOutput = { conduct: vi.fn() };
    const resolveStructuredRoute = vi.fn(async () => resolvedPrompt);

    const result = await PromptRunStructuredRouteReadiness.from({
      routeInstructionRequest: routeInstructionRequest as never,
      resolveStructuredRoute: resolveStructuredRoute as never,
    }).prepare({
      routedPrompt,
      generateStructuredOutput: generateStructuredOutput as never,
      routingContext,
      content: 'Write docs',
      workspaceWriteAccess,
      requestRef: routedPrompt.requestRef(),
      model: 'gpt-test',
      providerId: 'openai',
    });

    expect(result).toBe(resolvedPrompt);
    expect(resolveStructuredRoute).toHaveBeenCalledWith({
      routedPrompt,
      routeInstructionRequest,
      generateStructuredOutput,
      routingContext,
      content: 'Write docs',
      workspaceWriteAccess,
      requestRef: routedPrompt.requestRef(),
      model: 'gpt-test',
      providerId: 'openai',
    });
  });
});
