import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditAccessBoundaryResponse,
} from './workspace-edit-access-boundary-response.js';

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
  label: 'Workspace permission',
  purpose: 'verify permissions',
  instruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

describe('WorkspaceEditAccessBoundaryResponse', () => {
  it('publishes disabled workspace edit as run patches and final reply', () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const completedSubAgent = {
      ...subAgentRun,
      status: 'completed' as const,
      completedAt: 1234,
      output: {
        kind: 'text' as const,
        summary: '워크스페이스 수정 권한이 비활성화되어 작업을 중단했습니다.',
        content: 'blocked',
      },
    };
    const runs = {
      emitRunTrace: vi.fn(),
      updateSubAgentRun: vi.fn(() => completedSubAgent),
      updateOrchestratorRun: vi.fn(),
    };
    const clientPublisher = {
      replyDelta: vi.fn(),
      replyCompleted: vi.fn(),
    };

    const result = WorkspaceEditAccessBoundaryResponse.from({
      client,
      runs: runs as never,
      clientPublisher,
      now: () => 1234,
    }).publishBlockedByExecutionAuthority({
      subAgentRun,
      orchestratorRun,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      routeExecutionAuthority: {
        reasons: ['workspace edit disabled'],
      },
    });

    expect(result).toBe(completedSubAgent);
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, expect.objectContaining({
      runId: 'sub-1',
      type: 'guardrail',
      summary: 'workspace edit disabled',
    }));
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, expect.objectContaining({
      status: 'completed',
      completedAt: 1234,
    }));
    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(client, orchestratorRun, expect.objectContaining({
      status: 'completed',
      completedAt: 1234,
    }));
    expect(clientPublisher.replyDelta).toHaveBeenCalledWith(client, expect.objectContaining({
      delta: expect.stringContaining('워크스페이스 수정'),
      requestRef,
    }));
    expect(clientPublisher.replyCompleted).toHaveBeenCalledWith(client, expect.objectContaining({
      content: expect.stringContaining('워크스페이스 수정'),
      completedAt: 1234,
      requestRef,
    }));
  });
});
