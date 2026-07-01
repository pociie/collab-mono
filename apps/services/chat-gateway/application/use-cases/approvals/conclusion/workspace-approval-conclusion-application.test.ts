import { describe, expect, it, vi } from 'vitest';
import {
  WorkspaceEditApprovalDecision,
} from '../../../../domain/prompt-run/index.js';
import {
  applyWorkspaceApprovalConclusion,
} from './workspace-approval-conclusion-application.js';
import type {
  PendingWorkspaceEditApproval,
} from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Workspace edit',
  purpose: 'edit files',
  instruction: 'edit files',
  status: 'waiting_approval',
  contextRefs: [],
  createdAt: 1,
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'edit files',
  status: 'waiting_approval',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

const pending: PendingWorkspaceEditApproval = {
  approval: {
    id: 'approval-1',
    orchestratorRunId: 'orch-1',
    subAgentRunId: 'sub-1',
    requestRefId: 'req-1',
    title: 'Workspace edit',
    summary: 'Edit files',
    reason: 'approval required',
    action: 'workspace_edit',
    status: 'approved',
    requestedAt: 1,
    files: [],
  },
  socketId: 'socket-1',
  workspacePath: '/workspace',
  plan: {
    summary: 'README 작성 완료',
    files: [],
    verification: ['npm test'],
  },
  requestRef: {
    id: 'req-1',
    label: 'Request',
    excerpt: 'edit files',
  },
  taskRef: {
    id: 'task-1',
    label: 'Task',
    status: 'running',
  },
};

describe('applyWorkspaceApprovalConclusion', () => {
  it('projects a completed workspace approval conclusion to runs, traces, and client reply', () => {
    const client = { id: 'socket-1', emit: vi.fn() };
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
    const clientPublisher = {
      traceEvent: vi.fn(),
      replyError: vi.fn(),
      replyDelta: vi.fn(),
      replyCompleted: vi.fn(),
      replyStarted: vi.fn(),
      reasoningDelta: vi.fn(),
      streamEvent: vi.fn(),
      approvalRequested: vi.fn(),
      approvalUpdated: vi.fn(),
      negotiationSessionStarted: vi.fn(),
      negotiationSessionUpdated: vi.fn(),
      coordinationRequested: vi.fn(),
      coordinationUpdated: vi.fn(),
      coordinationResolved: vi.fn(),
      runStatusSnapshot: vi.fn(),
    };
    const conclusion = WorkspaceEditApprovalDecision
      .forRequest({ requestRef: pending.requestRef })
      .completeAppliedEdit({
        plan: pending.plan,
        relativePaths: ['README.md'],
        diff: {
          summary: '1 file changed',
          files: [{ path: 'README.md' }],
        },
      });

    applyWorkspaceApprovalConclusion(client, conclusion, {
      pending,
      runs,
      clientPublisher,
      subAgentRun,
      orchestratorRun,
      publishReplyDeltas: true,
      clock: { now: () => 456789 },
    });

    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, expect.objectContaining({
      status: 'completed',
      completedAt: 456789,
      output: expect.objectContaining({
        kind: 'workspace_edit',
      }),
    }));
    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(client, orchestratorRun, expect.objectContaining({
      status: 'completed',
      completedAt: 456789,
      finalAnswer: expect.stringContaining('README 작성 완료'),
    }));
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, expect.objectContaining({
      runId: 'sub-1',
      type: 'verification',
      summary: 'git diff: 1 file changed',
    }));
    expect(clientPublisher.traceEvent).toHaveBeenCalledWith(client, expect.objectContaining({
      requestRef: pending.requestRef,
      taskRef: pending.taskRef,
    }));
    expect(clientPublisher.replyDelta).toHaveBeenCalled();
    expect(runs.emitConsensusTrace).toHaveBeenCalledWith(client, orchestratorRun);
    expect(clientPublisher.replyCompleted).toHaveBeenCalledWith(client, expect.objectContaining({
      completedAt: 456789,
      content: expect.stringContaining('README 작성 완료'),
      requestRef: pending.requestRef,
      taskRef: pending.taskRef,
    }));
  });

  it('projects a rejected workspace approval conclusion as an error reply', () => {
    const client = { id: 'socket-1', emit: vi.fn() };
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
    const clientPublisher = {
      traceEvent: vi.fn(),
      replyError: vi.fn(),
      replyDelta: vi.fn(),
      replyCompleted: vi.fn(),
      replyStarted: vi.fn(),
      reasoningDelta: vi.fn(),
      streamEvent: vi.fn(),
      approvalRequested: vi.fn(),
      approvalUpdated: vi.fn(),
      negotiationSessionStarted: vi.fn(),
      negotiationSessionUpdated: vi.fn(),
      coordinationRequested: vi.fn(),
      coordinationUpdated: vi.fn(),
      coordinationResolved: vi.fn(),
      runStatusSnapshot: vi.fn(),
    };
    const conclusion = WorkspaceEditApprovalDecision
      .forRequest({ requestRef: pending.requestRef })
      .denyExecution();

    applyWorkspaceApprovalConclusion(client, conclusion, {
      pending,
      runs,
      clientPublisher,
      subAgentRun,
      orchestratorRun,
      publishReplyDeltas: false,
      clock: { now: () => 456789 },
    });

    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, expect.objectContaining({
      status: 'cancelled',
      completedAt: 456789,
      output: expect.objectContaining({
        kind: 'error',
      }),
    }));
    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(client, orchestratorRun, expect.objectContaining({
      status: 'cancelled',
      completedAt: 456789,
    }));
    expect(clientPublisher.replyError).toHaveBeenCalledWith(client, expect.objectContaining({
      message: '사용자가 권한 확인을 거부해 작업을 중단했습니다.',
      requestRef: pending.requestRef,
    }));
    expect(clientPublisher.replyCompleted).not.toHaveBeenCalled();
  });
});
