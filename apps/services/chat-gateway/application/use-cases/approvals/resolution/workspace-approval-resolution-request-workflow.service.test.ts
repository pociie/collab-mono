import { describe, expect, it, vi } from 'vitest';
import type {
  WorkspaceEditApprovalRequest,
  PendingWorkspaceEditApproval,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceApprovalResolutionRequestWorkflowService,
} from './workspace-approval-resolution-request-workflow.service.js';

describe('WorkspaceApprovalResolutionRequestWorkflowService', () => {
  it('resolves missing approvals without coordination settlement or events', () => {
    const setup = workflow({ pending: undefined, resolution: { outcome: 'missing' } });

    const resolution = setup.service.resolve({
      approvalId: 'approval-1',
      approved: true,
      resolvedAt: 1000,
    });

    expect(resolution).toEqual({ outcome: 'missing' });
    expect(setup.coordinationSettlements.settle).not.toHaveBeenCalled();
    expect(setup.events.accepted).not.toHaveBeenCalled();
    expect(setup.events.rejected).not.toHaveBeenCalled();
  });

  it('publishes accepted approval events when coordination is resolved', () => {
    const pending = pendingApproval();
    const approval = { ...pending.approval, status: 'approved' as const };
    const decision = {
      kind: 'coordination_resolved' as const,
      approvalId: 'approval-1',
      executionId: 'sub-1',
      approved: true,
      settledAt: new Date(1000),
    };
    const setup = workflow({
      pending,
      decision,
      resolution: { outcome: 'accepted', approval, pending },
    });

    setup.service.resolve({
      approvalId: 'approval-1',
      approved: true,
      resolvedAt: 1000,
    });

    expect(setup.coordinationSettlements.settle).toHaveBeenCalledWith({
      approvalId: 'approval-1',
      executionId: 'sub-1',
      approved: true,
      settledAt: new Date(1000),
    });
    expect(setup.events.accepted).toHaveBeenCalledWith({
      approval,
      pending,
      decision,
    });
  });

  it('publishes rejected approval events when coordination is rejected', () => {
    const pending = pendingApproval();
    const approval = { ...pending.approval, status: 'rejected' as const };
    const decision = {
      kind: 'coordination_rejected' as const,
      approvalId: 'approval-1',
      executionId: 'sub-1',
      approved: false,
      settledAt: new Date(1000),
    };
    const setup = workflow({
      pending,
      decision,
      resolution: { outcome: 'rejected', approval, pending },
    });

    setup.service.resolve({
      approvalId: 'approval-1',
      approved: false,
      resolvedAt: 1000,
    });

    expect(setup.events.rejected).toHaveBeenCalledWith({
      approval,
      pending,
      decision,
    });
  });
});

function workflow(input: {
  readonly pending?: PendingWorkspaceEditApproval;
  readonly decision?: unknown;
  readonly resolution: unknown;
}) {
  const approvals = {
    getPendingWorkspaceEditApproval: vi.fn(() => input.pending),
    resolveWorkspaceApproval: vi.fn(() => input.resolution),
  };
  const coordinationSettlements = {
    settle: vi.fn(() => input.decision),
  };
  const events = {
    accepted: vi.fn(),
    rejected: vi.fn(),
  };

  return {
    approvals,
    coordinationSettlements,
    events,
    service: new WorkspaceApprovalResolutionRequestWorkflowService(
      approvals as never,
      coordinationSettlements as never,
      events as never,
    ),
  };
}

function pendingApproval(): PendingWorkspaceEditApproval {
  const approval: WorkspaceEditApprovalRequest = {
    id: 'approval-1',
    orchestratorRunId: 'orch-1',
    subAgentRunId: 'sub-1',
    requestRefId: 'req-1',
    title: 'Workspace edit',
    summary: 'Edit files',
    reason: 'Needs approval',
    action: 'workspace_edit',
    status: 'pending',
    requestedAt: 1000,
  };

  return {
    approval,
    socketId: 'socket-1',
    workspacePath: '/workspace',
    plan: {
      summary: 'Edit files',
      files: [],
    },
    requestRef: {
      id: 'req-1',
      label: 'Request',
      excerpt: 'Edit files',
    },
  };
}
