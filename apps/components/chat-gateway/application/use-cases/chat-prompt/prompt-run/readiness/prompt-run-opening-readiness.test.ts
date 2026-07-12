import { describe, expect, it, vi } from 'vitest';
import type {
  RouteInstructionRequestOutput,
} from '@collab/feature-conversation/inbound';
import type {
  AgentWorkflowRouteContract,
} from '@collab/feature-conversation/read-model';
import {
  ContinuablePromptRequests,
} from '../context/context-evidence-continuation.js';
import {
  PromptRunOpeningReadiness,
} from './prompt-run-opening-readiness.js';

function routeContract(): AgentWorkflowRouteContract {
  return {
    id: 'route-1',
    requestRefId: 'req-1',
    routeKind: 'model_response',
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

describe('PromptRunOpeningReadiness', () => {
  it('resolves workspace, opens deterministic route, and remembers continuation snapshot', () => {
    const continuableRequests = new ContinuablePromptRequests();
    const routeInstructionRequest = {
      conduct: vi.fn((input): RouteInstructionRequestOutput => ({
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
        route: 'model_response',
        routeContract: {
          ...routeContract(),
          requestRefId: input.requestRefId,
        },
        requestRef: {
          id: input.requestRefId,
          label: 'Request',
          excerpt: input.content,
        },
      })),
    };

    const readiness = PromptRunOpeningReadiness.from({
      workspaceRootResolver: {
        resolve: vi.fn(() => '/workspace/project'),
      },
      routeInstructionRequest,
      continuableRequests,
      requestId: () => 'req-fixed',
    }).prepare({
      teamId: 'team-1',
      userId: 'user-1',
      content: 'Write docs',
      history: [{ role: 'user', content: 'Earlier' }],
      taskRef: { id: 'task-1', label: 'Task' },
      contextRefs: [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }],
    });

    expect(routeInstructionRequest.conduct).toHaveBeenCalledWith(expect.objectContaining({
      content: 'Write docs',
      workspacePath: '/workspace/project',
      requestRefId: 'req-fixed',
      contextRefKinds: ['workspace_file'],
    }));
    expect(readiness.workspacePath).toBe('/workspace/project');
    expect(readiness.requestRef.id).toBe('req-fixed');
    expect(readiness.routedPrompt.runtimeRoute()).toBe('model_response');
    expect(readiness.workflowContext).toEqual({
      workflowRefs: [],
      findings: [],
      source: 'empty',
    });
    expect(readiness.routeWorkflowExpectation).toMatchObject({
      routeId: 'route-1',
      requestRefId: 'req-fixed',
      routeKind: 'model_response',
      topology: 'direct',
      workflowRefs: [],
      coordinationRequired: false,
      source: 'gateway_route_handoff_projection',
    });
    expect(continuableRequests.requestRefById(readiness.requestRef.id)).toEqual(readiness.requestRef);
    expect(continuableRequests.taskRefByRequestId(readiness.requestRef.id)).toEqual({
      id: 'task-1',
      label: 'Task',
    });
  });

  it('preserves prepared workflow context without changing route request material', () => {
    const continuableRequests = new ContinuablePromptRequests();
    const routeInstructionRequest = {
      conduct: vi.fn((input): RouteInstructionRequestOutput => ({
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
        route: 'model_response',
        routeContract: {
          ...routeContract(),
          requestRefId: input.requestRefId,
        },
        requestRef: {
          id: input.requestRefId,
          label: 'Request',
          excerpt: input.content,
        },
      })),
    };
    const workflowContextProvider = {
      prepare: vi.fn(() => ({
        workflowRefs: ['loop:plan-review', 'phase:opening'],
        findings: ['report_only'],
        source: 'prepared' as const,
      })),
    };

    const readiness = PromptRunOpeningReadiness.from({
      workspaceRootResolver: {
        resolve: vi.fn(() => '/workspace/project'),
      },
      routeInstructionRequest,
      continuableRequests,
      requestId: () => 'req-fixed',
      workflowContextProvider,
    }).prepare({
      teamId: 'team-1',
      userId: 'user-1',
      content: 'Write docs',
      history: [],
      contextRefs: [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }],
    });

    expect(workflowContextProvider.prepare).toHaveBeenCalledWith({
      content: 'Write docs',
      workspacePath: '/workspace/project',
      requestRefId: 'req-fixed',
      contextRefKinds: ['workspace_file'],
      request: expect.objectContaining({
        teamId: 'team-1',
        userId: 'user-1',
        content: 'Write docs',
      }),
    });
    expect(routeInstructionRequest.conduct).toHaveBeenCalledWith(expect.objectContaining({
      content: 'Write docs',
      workspacePath: '/workspace/project',
      requestRefId: 'req-fixed',
      contextRefKinds: ['workspace_file'],
    }));
    expect(routeInstructionRequest.conduct.mock.calls[0]?.[0]).not.toHaveProperty('workflowRefs');
    expect(readiness.workflowContext).toEqual({
      workflowRefs: ['loop:plan-review', 'phase:opening'],
      findings: ['report_only'],
      source: 'prepared',
    });
    expect(readiness.routeWorkflowExpectation).toMatchObject({
      workflowRefs: ['loop:plan-review', 'phase:opening'],
      findings: ['report_only'],
      source: 'gateway_route_handoff_projection',
    });
    expect(readiness.routedPrompt.runtimeRoute()).toBe('model_response');
  });
});
