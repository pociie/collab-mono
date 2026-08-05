import { describe, expect, it, vi } from 'vitest';
import type { WorkspaceEditApprovalRequest } from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  OrchestratorRunPatch,
  SubAgentRunPatch,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import { RunCancellationWorkflowService } from './run-cancellation-workflow.service.js';

type Client = {
  events: Array<{ event: string; payload: unknown }>;
  emit(event: string, payload: unknown): void;
};

function client(): Client {
  return {
    events: [],
    emit(event, payload) {
      this.events.push({ event, payload });
    },
  };
}

function orchestrator(overrides: Partial<OrchestratorRun> = {}): OrchestratorRun {
  return {
    id: 'orch-1',
    requestRefId: 'req-1',
    userInstruction: 'docs 작성',
    status: 'running',
    contextRefs: [],
    subAgentRunIds: ['sub-1'],
    createdAt: 1000,
    ...overrides,
  };
}

function subAgent(overrides: Partial<SubAgentRun> = {}): SubAgentRun {
  return {
    id: 'sub-1',
    orchestratorRunId: 'orch-1',
    label: 'Workspace Editor',
    purpose: '문서 작성',
    instruction: 'docs/README.md 작성',
    status: 'running',
    contextRefs: [],
    createdAt: 1000,
    ...overrides,
  };
}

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
    status: 'cancelled',
    requestedAt: 1000,
    resolvedAt: 2000,
  };
}

function workflow(input?: {
  readonly orchestratorRun?: OrchestratorRun;
  readonly subAgentRun?: SubAgentRun;
  readonly approvals?: WorkspaceEditApprovalRequest[];
  readonly cancellationCleanupError?: Error;
}) {
  const runs = {
    getOrchestratorRun: vi.fn((id: string) =>
      id === input?.orchestratorRun?.id ? input.orchestratorRun : undefined,
    ),
    getSubAgentRun: vi.fn((id: string) =>
      id === input?.subAgentRun?.id ? input.subAgentRun : undefined,
    ),
    markCancelled: vi.fn(),
    updateOrchestratorRun: vi.fn(
      (_client: Client, run: OrchestratorRun, patch: OrchestratorRunPatch) => ({
        ...run,
        ...patch,
      }),
    ),
    updateSubAgentRun: vi.fn((_client: Client, run: SubAgentRun, patch: SubAgentRunPatch) => ({
      ...run,
      ...patch,
    })),
  };
  const approvals = {
    cancelWorkspaceApprovalsForRun: vi.fn(() => input?.approvals ?? []),
  };
  const chatPrompts = {
    requestRefById: vi.fn((id: string) => ({ id, messageId: 'message-1' })),
    taskRefByRequestId: vi.fn(() => ({ id: 'task-1', status: 'running' })),
  };
  const clientPublisher = {
    approvalUpdated: vi.fn((client: Client, item: WorkspaceEditApprovalRequest) => {
      client.emit('approval_updated', { approval: item });
    }),
    replyError: vi.fn(
      (
        client: Client,
        input: {
          readonly message: string;
          readonly requestRef: unknown;
          readonly taskRef?: { readonly status?: string };
        },
      ) => {
        client.emit('chat_reply_error', {
          message: input.message,
          requestRef: input.requestRef,
          taskRef: input.taskRef ? { ...input.taskRef, status: 'failed' } : undefined,
        });
      },
    ),
  };
  const cancellationSessions = {
    cancel: vi.fn(() => {
      if (input?.cancellationCleanupError) throw input.cancellationCleanupError;
    }),
  };

  return {
    runs,
    approvals,
    chatPrompts,
    clientPublisher,
    cancellationSessions,
    service: new RunCancellationWorkflowService(
      runs as never,
      approvals as never,
      chatPrompts as never,
      clientPublisher as never,
      cancellationSessions as never,
    ),
  };
}

describe('RunCancellationWorkflowService', () => {
  it('cancels orchestrator runs, child subagent runs, approvals, and emits reply errors', () => {
    const c = client();
    const setup = workflow({
      orchestratorRun: orchestrator(),
      subAgentRun: subAgent(),
      approvals: [approval()],
    });

    setup.service.cancel(c, { runId: 'orch-1' });

    expect(setup.runs.markCancelled).toHaveBeenCalledWith('orch-1');
    expect(setup.runs.markCancelled).toHaveBeenCalledWith('sub-1');
    expect(setup.runs.updateOrchestratorRun).toHaveBeenCalledWith(
      c,
      expect.objectContaining({
        id: 'orch-1',
      }),
      expect.objectContaining({
        status: 'cancelled',
        finalAnswer: '사용자가 작업을 중단했습니다.',
      }),
    );
    expect(setup.runs.updateSubAgentRun).toHaveBeenCalledWith(
      c,
      expect.objectContaining({
        id: 'sub-1',
      }),
      expect.objectContaining({
        status: 'cancelled',
        output: {
          kind: 'error',
          summary: '사용자가 작업을 중단했습니다.',
        },
      }),
    );
    expect(setup.approvals.cancelWorkspaceApprovalsForRun).toHaveBeenCalledWith(
      expect.objectContaining({
        runId: 'orch-1',
      }),
    );
    expect(setup.cancellationSessions.cancel).toHaveBeenCalledWith('orch-1');
    expect(setup.runs.updateOrchestratorRun.mock.invocationCallOrder[0]).toBeLessThan(
      setup.cancellationSessions.cancel.mock.invocationCallOrder[0]!,
    );
    expect(setup.cancellationSessions.cancel.mock.invocationCallOrder[0]).toBeLessThan(
      setup.clientPublisher.replyError.mock.invocationCallOrder[0]!,
    );
    expect(c.events).toContainEqual({
      event: 'approval_updated',
      payload: { approval: approval() },
    });
    expect(c.events).toContainEqual({
      event: 'chat_reply_error',
      payload: {
        message: '사용자가 작업을 중단했습니다.',
        requestRef: { id: 'req-1', messageId: 'message-1' },
        taskRef: { id: 'task-1', status: 'failed' },
      },
    });
  });

  it('ignores unknown run ids', () => {
    const c = client();
    const setup = workflow();

    setup.service.cancel(c, { runId: 'missing' });

    expect(setup.runs.markCancelled).not.toHaveBeenCalled();
    expect(setup.cancellationSessions.cancel).not.toHaveBeenCalled();
    expect(c.events).toEqual([]);
  });

  it('settles the parent orchestrator execution when cancellation targets a sub-agent', () => {
    const c = client();
    const setup = workflow({
      orchestratorRun: orchestrator(),
      subAgentRun: subAgent(),
    });

    setup.service.cancel(c, { runId: 'sub-1' });

    expect(setup.cancellationSessions.cancel).toHaveBeenCalledTimes(1);
    expect(setup.cancellationSessions.cancel).toHaveBeenCalledWith('orch-1');
  });

  it('publishes the cancellation reply even when session cleanup fails', () => {
    const c = client();
    const setup = workflow({
      orchestratorRun: orchestrator(),
      subAgentRun: subAgent(),
      cancellationCleanupError: new Error('close failed'),
    });

    expect(() => setup.service.cancel(c, { runId: 'orch-1' })).not.toThrow();
    expect(setup.clientPublisher.replyError).toHaveBeenCalledTimes(1);
    expect(c.events).toContainEqual(expect.objectContaining({ event: 'chat_reply_error' }));
  });
});
