import { describe, expect, it } from 'vitest';
import {
  WorkspaceEditApprovalReviewOutcome,
} from './workspace-edit-approval-review-outcome.js';

const routeExecutionAuthority = {
  authority: 'approval_before_write' as const,
  requiresWorkspaceApproval: true,
  requiresHumanDecision: true,
  expectedArtifacts: [],
  requiredCapabilities: [],
  missingContextKinds: [],
  coordinationSurfaceIds: ['permission'],
  reasons: ['route requires approval'],
};

function outcome(input?: {
  readonly shouldStop?: boolean;
  readonly shouldRequestContext?: boolean;
}) {
  return WorkspaceEditApprovalReviewOutcome.afterNegotiation({
    orchestratorRun: { id: 'orch-1' },
    subAgentRun: { id: 'sub-1' },
    requestRef: { id: 'req-1' },
    plan: { summary: 'edit plan' },
    manifest: { id: 'manifest-1' },
    handoffPackageIds: ['handoff-1'],
    contextRefs: [{ path: 'README.md' }],
    toolPolicy: { workspaceEdit: 'proposalOnly' },
    policyMode: 'proposalOnly',
    routeExecutionAuthority,
    consensus: { decision: 'proceed' },
    gate: {
      shouldStop: input?.shouldStop,
      shouldRequestContext: input?.shouldRequestContext,
      summary: 'approval gate',
    },
    negotiationSessionId: 'nego-1',
  });
}

describe('WorkspaceEditApprovalReviewOutcome', () => {
  it('closes before approval when the gate stops or requests more context', () => {
    expect(outcome({ shouldStop: true }).kind()).toBe('closed_before_approval');
    expect(outcome({ shouldRequestContext: true }).step()).toEqual(expect.objectContaining({
      kind: 'closed_before_approval',
    }));
  });

  it('builds the closed gate context from the approval review', () => {
    const review = outcome({ shouldStop: true });

    expect(review.closedGateContext()).toEqual({
      policyMode: 'proposalOnly',
      plan: { summary: 'edit plan' },
      routeExecutionAuthority,
      consensus: { decision: 'proceed' },
      gate: {
        shouldStop: true,
        shouldRequestContext: undefined,
        summary: 'approval gate',
      },
      negotiationSessionId: 'nego-1',
    });
    expect(review.closedBeforeApprovalContext()).toEqual({
      policyMode: 'proposalOnly',
      plan: { summary: 'edit plan' },
      routeExecutionAuthority,
      consensus: { decision: 'proceed' },
      gate: {
        shouldStop: true,
        shouldRequestContext: undefined,
        summary: 'approval gate',
      },
      negotiationSessionId: 'nego-1',
    });
    expect(review.waitingApprovalRequestInput()).toBeUndefined();
  });

  it('builds approval request and waiting approval inputs when approval can proceed', () => {
    const review = outcome();
    const approvalRequest = { id: 'approval-1' };

    expect(review.kind()).toBe('waiting_for_approval');
    expect(review.step()).toEqual(expect.objectContaining({
      kind: 'waiting_for_approval',
      approvalRequestInput: expect.objectContaining({
        requestRef: { id: 'req-1' },
      }),
    }));
    expect(review.approvalRequestInput()).toEqual({
      orchestratorRun: { id: 'orch-1' },
      subAgentRun: { id: 'sub-1' },
      requestRef: { id: 'req-1' },
      plan: { summary: 'edit plan' },
      manifest: { id: 'manifest-1' },
      handoffPackageIds: ['handoff-1'],
      contextRefs: [{ path: 'README.md' }],
      toolPolicy: { workspaceEdit: 'proposalOnly' },
      routeExecutionAuthority,
      consensus: { decision: 'proceed' },
      gate: {
        shouldStop: undefined,
        shouldRequestContext: undefined,
        summary: 'approval gate',
      },
    });
    expect(review.waitingApprovalRequestInput()).toEqual(review.approvalRequestInput());
    expect(review.closedBeforeApprovalContext()).toBeUndefined();
    expect(review.waitingForApprovalInput({
      taskRef: { id: 'task-1' },
      workspacePath: '/workspace',
      teamId: 'team-1',
      userId: 'user-1',
      agentId: 'writer',
      approvalRequest,
    })).toEqual({
      subAgentRun: { id: 'sub-1' },
      requestRef: { id: 'req-1' },
      taskRef: { id: 'task-1' },
      workspacePath: '/workspace',
      teamId: 'team-1',
      userId: 'user-1',
      agentId: 'writer',
      policyMode: 'proposalOnly',
      negotiationSessionId: 'nego-1',
      gate: {
        shouldStop: undefined,
        shouldRequestContext: undefined,
        summary: 'approval gate',
      },
      approvalRequest,
    });
  });
});
