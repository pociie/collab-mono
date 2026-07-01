import { describe, expect, it, vi } from 'vitest';
import {
  WorkspaceApprovalResolutionWorkflowService,
} from '../resolution/workspace-approval-resolution-workflow.service.js';

describe('WorkspaceApprovalResolutionWorkflowService', () => {
  it('does nothing for missing approvals', async () => {
    const workspaceApprovals = approvalWorkflow();
    const service = new WorkspaceApprovalResolutionWorkflowService(workspaceApprovals as never);

    await service.apply(client, { outcome: 'missing' }, runs);

    expect(workspaceApprovals.accept).not.toHaveBeenCalled();
    expect(workspaceApprovals.reject).not.toHaveBeenCalled();
  });

  it('applies accepted approval through workspace approval workflow', async () => {
    const workspaceApprovals = approvalWorkflow();
    const service = new WorkspaceApprovalResolutionWorkflowService(workspaceApprovals as never);
    const resolution = {
      outcome: 'accepted' as const,
      approval,
      pending,
    };

    await service.apply(client, resolution, runs);

    expect(workspaceApprovals.accept).toHaveBeenCalledWith(client, pending, runs);
    expect(workspaceApprovals.reject).not.toHaveBeenCalled();
  });

  it('applies rejected approval through workspace approval workflow', async () => {
    const workspaceApprovals = approvalWorkflow();
    const service = new WorkspaceApprovalResolutionWorkflowService(workspaceApprovals as never);
    const resolution = {
      outcome: 'rejected' as const,
      approval,
      pending,
    };

    await service.apply(client, resolution, runs);

    expect(workspaceApprovals.reject).toHaveBeenCalledWith(client, approval, pending, runs);
    expect(workspaceApprovals.accept).not.toHaveBeenCalled();
  });
});

const client = {
  emit: vi.fn(),
};

const runs = {
  getSubAgentRun: vi.fn(),
  getOrchestratorRun: vi.fn(),
  isCancelled: vi.fn(),
  cancellationStep: vi.fn(() => ({ kind: 'continue_execution' as const })),
  updateSubAgentRun: vi.fn(),
  updateOrchestratorRun: vi.fn(),
  emitRunTrace: vi.fn(),
  emitConsensusTrace: vi.fn(),
};

const approval = {
  id: 'approval-1',
  orchestratorRunId: 'orch-1',
  subAgentRunId: 'sub-1',
  requestRefId: 'request-1',
  title: 'Workspace edit',
  summary: 'Edit files',
  reason: 'Need approval',
  action: 'workspace_edit' as const,
  status: 'approved' as const,
  requestedAt: 1000,
};

const pending = {
  approval,
  socketId: 'socket-1',
  workspacePath: '/workspace',
  plan: {
    summary: 'Edit files',
    files: [],
  },
  requestRef: {
    id: 'request-1',
    label: 'Request',
    excerpt: 'Edit files',
  },
};

function approvalWorkflow() {
  return {
    accept: vi.fn(async () => undefined),
    reject: vi.fn(),
  };
}
