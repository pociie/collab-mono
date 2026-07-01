import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditPreExecutionInterruptionResponse,
} from './workspace-edit-pre-execution-interruption-response.js';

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

describe('WorkspaceEditPreExecutionInterruptionResponse', () => {
  it('publishes workspace edit pre-execution interruption through the shared resolution', () => {
    const client = { emit: vi.fn() };
    const runNegotiationSession = { conduct: vi.fn() };
    const negotiations = { open: vi.fn() };
    const runs = {
      emitRunTrace: vi.fn(),
      updateSubAgentRun: vi.fn(),
      updateOrchestratorRun: vi.fn(),
    };
    const clientPublisher = {
      negotiationSessionStarted: vi.fn(),
      coordinationRequested: vi.fn(),
      replyDelta: vi.fn(),
      replyCompleted: vi.fn(),
    };
    const resolveInterruption = vi.fn();
    const interruption = {
      kind: 'stop' as const,
      summary: 'policy stopped execution',
      response: '정책에 따라 실행을 중단했습니다.',
      detail: { reason: 'blocked' },
    };

    WorkspaceEditPreExecutionInterruptionResponse.from({
      client,
      runNegotiationSession: runNegotiationSession as never,
      negotiations,
      runs,
      clientPublisher,
      resolveInterruption,
    }).publish({
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      subAgentRun,
      interruption,
    });

    expect(resolveInterruption).toHaveBeenCalledWith({
      runNegotiationSession,
      negotiations,
      runs,
      clientPublisher,
      client,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      subAgentRun,
      interruption,
    });
  });
});
