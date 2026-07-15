import { describe, expect, it } from 'vitest';
import {
  PromptRunRouteExpectationProjection,
} from '../index.js';
import type {
  ConversationRouteExecutionExpectation,
} from '@collab/feature-conversation/read-model';

function expectation(
  input?: Partial<ConversationRouteExecutionExpectation>,
): ConversationRouteExecutionExpectation {
  return {
    routeId: 'route-1',
    routeKind: 'workspace_edit_plan',
    topology: 'orchestrator_worker',
    selectedAgentIds: ['writer'],
    modelTier: 'default',
    missingContextKinds: [],
    approvalRequired: false,
    governanceAllowed: true,
    governanceStatus: 'ready',
    requiredActions: [],
    policyRuleIds: [],
    workspaceEdit: 'approval_required',
    webSearch: 'disabled',
    localTools: 'guided',
    canExecuteWithoutHumanDecision: true,
    ...input,
  };
}

describe('PromptRunRouteExpectationProjection', () => {
  it('projects conversation-owned route expectation into a gateway-owned prompt-run view', () => {
    expect(PromptRunRouteExpectationProjection.from({
      runId: 'run-1',
      expectation: expectation(),
    })).toEqual({
      runId: 'run-1',
      routeId: 'route-1',
      routeKind: 'workspace_edit_plan',
      topology: 'orchestrator_worker',
      selectedAgentIds: ['writer'],
      modelTier: 'default',
      missingContextKinds: [],
      approvalRequired: false,
      governanceAllowed: true,
      governanceStatus: 'ready',
      blockedReason: undefined,
      stopCondition: undefined,
      requiredActions: [],
      policyRuleIds: [],
      workspaceEdit: 'approval_required',
      webSearch: 'disabled',
      localTools: 'guided',
      canExecuteWithoutHumanDecision: true,
      status: 'ready',
    });
  });

  it('projects context and approval states without recalculating route meaning', () => {
    expect(PromptRunRouteExpectationProjection.from({
      runId: 'run-1',
      expectation: expectation({
        missingContextKinds: ['workspace_file'],
        canExecuteWithoutHumanDecision: false,
      }),
    })).toMatchObject({
      status: 'needs_context',
      missingContextKinds: ['workspace_file'],
      canExecuteWithoutHumanDecision: false,
    });

    expect(PromptRunRouteExpectationProjection.from({
      runId: 'run-1',
      expectation: expectation({
        approvalRequired: true,
        canExecuteWithoutHumanDecision: false,
      }),
    })).toMatchObject({
      status: 'needs_approval',
      approvalRequired: true,
      canExecuteWithoutHumanDecision: false,
    });
  });

  it('projects blocked and review-required route governance states as execution gates', () => {
    expect(PromptRunRouteExpectationProjection.from({
      runId: 'run-1',
      expectation: expectation({
        governanceAllowed: false,
        governanceStatus: 'blocked',
        blockedReason: '워크스페이스 쓰기 권한이 없습니다.',
        stopCondition: '워크스페이스 쓰기 권한이 없습니다.',
        requiredActions: ['resolve_policy:workspace-write-requires-access'],
        policyRuleIds: ['workspace-write-requires-access'],
        canExecuteWithoutHumanDecision: false,
      }),
    })).toMatchObject({
      status: 'blocked',
      governanceAllowed: false,
      blockedReason: '워크스페이스 쓰기 권한이 없습니다.',
      requiredActions: ['resolve_policy:workspace-write-requires-access'],
      policyRuleIds: ['workspace-write-requires-access'],
    });

    expect(PromptRunRouteExpectationProjection.from({
      runId: 'run-1',
      expectation: expectation({
        governanceStatus: 'review_required',
        stopCondition: 'route_governance_review_required',
        requiredActions: ['record_human_or_reviewer_decision'],
        canExecuteWithoutHumanDecision: false,
      }),
    })).toMatchObject({
      status: 'review_required',
      stopCondition: 'route_governance_review_required',
      requiredActions: ['record_human_or_reviewer_decision'],
    });
  });

  it('copies arrays so prompt-run views cannot mutate conversation evidence', () => {
    const selectedAgentIds = ['writer'];
    const missingContextKinds = ['workspace_file'];
    const requiredActions = ['provide_context:workspace_file'];
    const snapshot = PromptRunRouteExpectationProjection.from({
      runId: 'run-1',
      expectation: expectation({
        selectedAgentIds,
        missingContextKinds,
        requiredActions,
      }),
    });

    expect(snapshot.selectedAgentIds).toEqual(['writer']);
    expect(snapshot.selectedAgentIds).not.toBe(selectedAgentIds);
    expect(snapshot.missingContextKinds).toEqual(['workspace_file']);
    expect(snapshot.missingContextKinds).not.toBe(missingContextKinds);
    expect(snapshot.requiredActions).toEqual(['provide_context:workspace_file']);
    expect(snapshot.requiredActions).not.toBe(requiredActions);
  });
});
