import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditApprovalGateResponse,
} from './workspace-edit-approval-gate-response.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Edit files',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Workspace edit',
  purpose: 'plan edit',
  instruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

describe('WorkspaceEditApprovalGateResponse', () => {
  it('publishes a closed workspace edit approval gate as run patches and final reply', () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const closedSubAgent = {
      ...subAgentRun,
      status: 'failed' as const,
      completedAt: 1234,
      output: {
        kind: 'error' as const,
        summary: '위험이 해결되지 않았습니다.',
        content: '동적 워크플로 검토 결과에 따라 워크스페이스 파일 작성 승인을 생성하지 않았습니다.',
      },
    };
    const runs = {
      updateSubAgentRun: vi.fn(() => closedSubAgent),
      updateOrchestratorRun: vi.fn(),
    };
    const clientPublisher = {
      replyDelta: vi.fn(),
      replyCompleted: vi.fn(),
    };

    const result = WorkspaceEditApprovalGateResponse.from({
      client,
      runs: runs as never,
      clientPublisher,
      now: () => 1234,
    }).publishClosed({
      subAgentRun,
      orchestratorRun,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      context: {
        policyMode: 'proposalOnly',
        plan: { summary: 'README 수정' },
        routeExecutionAuthority: { authority: 'approval_before_write' },
        consensus: { decision: 'stop' },
        gate: {
          shouldStop: true,
          summary: '위험이 해결되지 않았습니다.',
        },
        negotiationSessionId: 'nego-1',
      },
    });

    expect(result).toBe(closedSubAgent);
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, expect.objectContaining({
      status: 'failed',
      completedAt: 1234,
      output: expect.objectContaining({
        kind: 'error',
        summary: '위험이 해결되지 않았습니다.',
      }),
    }));
    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(client, orchestratorRun, expect.objectContaining({
      status: 'failed',
      completedAt: 1234,
    }));
    expect(clientPublisher.replyDelta).toHaveBeenCalledWith(client, expect.objectContaining({
      delta: expect.stringContaining('워크스페이스 파일 작성 승인을 생성하지 않았습니다'),
      requestRef,
    }));
    expect(clientPublisher.replyCompleted).toHaveBeenCalledWith(client, expect.objectContaining({
      content: expect.stringContaining('워크스페이스 파일 작성 승인을 생성하지 않았습니다'),
      completedAt: 1234,
      requestRef,
    }));
  });
});
