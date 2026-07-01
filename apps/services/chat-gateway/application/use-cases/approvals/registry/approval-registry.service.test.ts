import { describe, expect, it } from 'vitest';
import type {
  WorkspaceEditApprovalRequest,
  PendingWorkspaceEditApproval,
} from '../../../../domain/prompt-run/index.js';
import { ApprovalRegistryService } from './approval-registry.service.js';

const approval = (patch: Partial<WorkspaceEditApprovalRequest> = {}): WorkspaceEditApprovalRequest => ({
  id: 'approval-1',
  orchestratorRunId: 'orch-1',
  subAgentRunId: 'sub-1',
  requestRefId: 'req-1',
  title: '워크스페이스 파일 작성 승인',
  summary: 'README를 수정합니다.',
  reason: 'workspace edit requires approval',
  action: 'workspace_edit',
  status: 'pending',
  requestedAt: 1000,
  ...patch,
});

const pending = (request: WorkspaceEditApprovalRequest = approval()): PendingWorkspaceEditApproval => ({
  approval: request,
  socketId: 'socket-1',
  workspacePath: '/workspace',
  plan: {
    summary: 'README를 수정합니다.',
    files: [],
  },
  requestRef: {
    id: request.requestRefId,
    label: 'README 수정',
    excerpt: 'README를 수정합니다.',
  },
});

describe('ApprovalRegistryService', () => {
  it('stores an accepted workspace approval and removes the pending entry', () => {
    const registry = new ApprovalRegistryService();
    registry.requestWorkspaceApproval(pending());

    const resolution = registry.resolveWorkspaceApproval({
      approvalId: 'approval-1',
      approved: true,
      resolvedAt: 2000,
    });

    expect(resolution).toEqual(expect.objectContaining({
      outcome: 'accepted',
      approval: expect.objectContaining({
        status: 'approved',
        resolvedAt: 2000,
      }),
    }));
    expect(registry.getApproval('approval-1')).toEqual(expect.objectContaining({
      status: 'approved',
      resolvedAt: 2000,
    }));
    expect(registry.getPendingWorkspaceEditApproval('approval-1')).toBeUndefined();
  });

  it('does not resolve a workspace approval that is not pending', () => {
    const registry = new ApprovalRegistryService();
    registry.requestWorkspaceApproval(pending(approval({ status: 'cancelled', resolvedAt: 1500 })));

    expect(registry.resolveWorkspaceApproval({
      approvalId: 'approval-1',
      approved: true,
      resolvedAt: 2000,
    })).toEqual({ outcome: 'missing' });
  });

  it('cancels only workspace approvals associated with the run', () => {
    const registry = new ApprovalRegistryService();
    registry.requestWorkspaceApproval(pending(approval({
      id: 'approval-1',
      orchestratorRunId: 'orch-1',
      subAgentRunId: 'sub-1',
    })));
    registry.requestWorkspaceApproval(pending(approval({
      id: 'approval-2',
      orchestratorRunId: 'orch-2',
      subAgentRunId: 'sub-2',
      requestRefId: 'req-2',
    })));

    expect(registry.cancelWorkspaceApprovalsForRun({
      runId: 'sub-1',
      resolvedAt: 3000,
    })).toEqual([
      expect.objectContaining({
        id: 'approval-1',
        status: 'cancelled',
        resolvedAt: 3000,
      }),
    ]);
    expect(registry.getPendingWorkspaceEditApproval('approval-1')).toBeUndefined();
    expect(registry.getPendingWorkspaceEditApproval('approval-2')).toEqual(expect.objectContaining({
      approval: expect.objectContaining({ status: 'pending' }),
    }));
  });
});
