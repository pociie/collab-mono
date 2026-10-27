import { describe, expect, it } from 'vitest';
import type { AgentRuntimeUserProfile } from '@collab/feature-agent-runtime/read-model';
import type { AgentWorkflowRouteContract } from '@collab/feature-conversation/read-model';
import { PromptRunRuntimeClaimReadiness } from './prompt-run-runtime-claim-readiness.js';
import {
  RoutedPromptRequest,
  type RoutedPromptRequestOutput,
} from '../route/routed-prompt-request.js';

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
      required: false,
      reason: 'test',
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

function routedOutput(route: RoutedPromptRequestOutput['route']): RoutedPromptRequestOutput {
  return {
    intent: {
      kind: 'reply_requested',
      confidence: 0.9,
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
    signalProfile: {} as RoutedPromptRequestOutput['signalProfile'],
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
      excerpt: 'Write files',
    },
  };
}

const profile: AgentRuntimeUserProfile = {
  kind: 'collab-agent-runtime-profile',
  version: 1,
  scope: 'personal',
  profileId: 'active',
  userId: 'user-1',
  generatedAt: '2026-06-30T00:00:00.000Z',
  activeTeamId: 'team-1',
  activeProjectId: 'project-1',
  assignedWorkAreaIds: ['front'],
  overrides: [],
  modelConnections: [{ providerId: 'openai', authenticated: true }],
};

describe('PromptRunRuntimeClaimReadiness', () => {
  it('prepares runtime claim, bound flows, handoff flow, and reasoning trace', () => {
    const routedPrompt = RoutedPromptRequest.from(routedOutput('workspace_edit_plan'));
    const flow = {
      id: 'flow-front',
      fromAgentId: 'writer',
      toAgentId: 'reviewer',
    };

    const readiness = PromptRunRuntimeClaimReadiness.from({
      routedPrompt,
      routingMode: 'single_task',
      routeContext: routedPrompt.routeContext(),
      teamSettings: {
        entries: [
          {
            agent: {
              id: 'writer',
              name: 'Writer',
              tier: 'team',
              scope: ['front'],
            },
            policy: {
              allowModelOverride: true,
              allowInstructionAppend: true,
              requiresApproval: false,
              preferredModel: 'gpt-test',
            },
          },
        ],
        declarations: [flow],
        contextEvidence: {
          workspace_file: [{ kind: 'workspace_file', label: 'Workspace file' }],
        },
      },
      agentRuntimeProfile: profile,
      routingContextSummary: { route: 'workspace_edit_plan' },
    }).prepareTrace({
      runId: 'run-1',
      runKind: 'orchestrator',
    });

    expect(readiness.runtimeRoute).toBe('workspace_edit_plan');
    expect(readiness.runtimeClaim.agent?.agent.id).toBe('writer');
    expect(readiness.runtimeClaim.legacyAutoRouteSelected).toBe(true);
    expect(readiness.primaryFlowId).toBe('flow-front');
    expect(readiness.boundFlowIds).toEqual(['orchestrator-dynamic', 'flow-front']);
    expect(readiness.handoffFlow).toBe(flow);
    expect(readiness.execution.progressMessages).toEqual(
      expect.arrayContaining([
        expect.stringContaining('현재 요청은 single_task 모드'),
        expect.stringContaining('설정된 팀 Agent'),
        expect.stringContaining('Agent Swarm은 선택되지 않아'),
      ]),
    );
    expect(readiness.execution.trace).toMatchObject({
      runId: 'run-1',
      runKind: 'orchestrator',
      type: 'routing_decision',
      detail: {
        runtimeRoute: 'workspace_edit_plan',
        boundFlowIds: ['orchestrator-dynamic', 'flow-front'],
        claimedAgentId: 'writer',
        executionShape: {
          routingMode: 'single_task',
          dynamicWorkflow: true,
        },
      },
    });
  });
});
