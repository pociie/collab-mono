import { describe, expect, it, vi } from 'vitest';
import type {
  WorkspaceEditApprovalRequest,
  PendingWorkspaceEditApproval,
} from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunCancellationExecutionStep,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceApprovalWorkflowService,
} from './workspace-approval-workflow.service.js';

type Client = {
  emit(event: string, payload: unknown): void;
};

function approval(): WorkspaceEditApprovalRequest {
  return {
    id: 'approval-1',
    orchestratorRunId: 'orch-1',
    subAgentRunId: 'sub-1',
    requestRefId: 'req-1',
    title: '문서 작성 승인',
    summary: 'docs/README.md 파일 업데이트',
    reason: 'workspace edit',
    action: 'workspace_edit',
    status: 'approved',
    requestedAt: 1000,
  };
}

function pending(): PendingWorkspaceEditApproval {
  return {
    approval: approval(),
    socketId: 'socket-1',
    workspacePath: '/workspace',
    plan: {
      summary: 'docs 작성',
      files: [],
    } as never,
    requestRef: {
      id: 'req-1',
      label: '요청',
      excerpt: '문서 작성',
    },
    taskRef: {
      id: 'task-1',
      label: '작업',
      status: 'running',
    },
  };
}

function workflow() {
  const mcpDescriptorApprovalCache = {
    read: vi.fn(async () => []),
    write: vi.fn(async () => undefined),
  };
  const clientPublisher = {
    replyStarted: vi.fn(),
    replyError: vi.fn(),
    replyDelta: vi.fn(),
    reasoningDelta: vi.fn(),
    traceEvent: vi.fn(),
    streamEvent: vi.fn(),
    approvalRequested: vi.fn(),
    approvalUpdated: vi.fn(),
    negotiationSessionStarted: vi.fn(),
    negotiationSessionUpdated: vi.fn(),
    coordinationRequested: vi.fn(),
    coordinationUpdated: vi.fn(),
    coordinationResolved: vi.fn(),
    runStatusSnapshot: vi.fn(),
    replyCompleted: vi.fn(),
  };
  const workspaceEditApplier = {
    applyPlan: vi.fn(),
    summarizeDiff: vi.fn(),
  };
  const runs = {
    getSubAgentRun: vi.fn<() => SubAgentRun | undefined>(() => undefined),
    getOrchestratorRun: vi.fn<() => OrchestratorRun | undefined>(() => undefined),
    isCancelled: vi.fn(() => false),
    cancellationStep: vi.fn<() => PromptRunCancellationExecutionStep>(() => ({ kind: 'continue_execution' })),
    updateSubAgentRun: vi.fn(),
    updateOrchestratorRun: vi.fn(),
    emitRunTrace: vi.fn(),
    emitConsensusTrace: vi.fn(),
  };

  return {
    clientPublisher,
    mcpDescriptorApprovalCache,
    workspaceEditApplier,
    runs,
    service: new WorkspaceApprovalWorkflowService(
      mcpDescriptorApprovalCache,
      clientPublisher,
      workspaceEditApplier,
    ),
  };
}

describe('WorkspaceApprovalWorkflowService', () => {
  it('reports approved workspace edits that cannot be resumed without applying the plan', async () => {
    const client: Client = { emit: vi.fn() };
    const setup = workflow();

    await setup.service.accept(client, pending(), setup.runs);

    expect(setup.clientPublisher.replyError).toHaveBeenCalledWith(client, expect.objectContaining({
      message: '승인된 작업을 찾을 수 없습니다.',
      requestRef: { id: 'req-1', label: '요청', excerpt: '문서 작성' },
      taskRef: { id: 'task-1', label: '작업', status: 'running' },
    }));
    expect(setup.workspaceEditApplier.applyPlan).not.toHaveBeenCalled();
    expect(setup.runs.isCancelled).not.toHaveBeenCalled();
  });

  it('stops approved workspace edit application when the execution target is already cancelled', async () => {
    const client: Client = { emit: vi.fn() };
    const setup = workflow();
    setup.runs.getSubAgentRun.mockReturnValue({
      id: 'sub-1',
      orchestratorRunId: 'orch-1',
      label: 'Workspace Editor',
      purpose: '문서 작성',
      instruction: 'docs 작성',
      status: 'cancelled',
      contextRefs: [],
      createdAt: 1000,
    });
    setup.runs.getOrchestratorRun.mockReturnValue({
      id: 'orch-1',
      requestRefId: 'req-1',
      userInstruction: '문서 작성',
      status: 'cancelled',
      contextRefs: [],
      subAgentRunIds: ['sub-1'],
      createdAt: 1000,
    });
    setup.runs.isCancelled.mockReturnValue(true);

    await setup.service.accept(client, pending(), setup.runs);

    expect(setup.runs.isCancelled).toHaveBeenCalled();
    expect(setup.workspaceEditApplier.applyPlan).not.toHaveBeenCalled();
    expect(setup.runs.updateSubAgentRun).not.toHaveBeenCalled();
    expect(setup.runs.updateOrchestratorRun).not.toHaveBeenCalled();
  });
});
