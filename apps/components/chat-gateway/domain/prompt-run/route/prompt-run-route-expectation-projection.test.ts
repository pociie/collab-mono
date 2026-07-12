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

  it('copies arrays so prompt-run views cannot mutate conversation evidence', () => {
    const selectedAgentIds = ['writer'];
    const missingContextKinds = ['workspace_file'];
    const snapshot = PromptRunRouteExpectationProjection.from({
      runId: 'run-1',
      expectation: expectation({
        selectedAgentIds,
        missingContextKinds,
      }),
    });

    expect(snapshot.selectedAgentIds).toEqual(['writer']);
    expect(snapshot.selectedAgentIds).not.toBe(selectedAgentIds);
    expect(snapshot.missingContextKinds).toEqual(['workspace_file']);
    expect(snapshot.missingContextKinds).not.toBe(missingContextKinds);
  });
});
