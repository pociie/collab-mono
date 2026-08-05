import type {
  PromptRunRequestRef,
} from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunFailureResponse,
} from './prompt-run-failure-response.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Write docs',
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Writer',
  purpose: 'Write docs',
  instruction: 'Write docs',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Write docs',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

describe('PromptRunFailureResponse', () => {
  it('resolves active run failures and publishes a user-facing failure reply', () => {
    const client = { emit: vi.fn() };
    const runs = {
      updateSubAgentRun: vi.fn((_, run, patch) => ({ ...run, ...patch })),
      updateOrchestratorRun: vi.fn((_, run, patch) => ({ ...run, ...patch })),
      emitRunTrace: vi.fn(),
    };
    const clientPublisher = {
      replyError: vi.fn(),
    };

    const response = PromptRunFailureResponse.from({
      runs,
      clientPublisher,
      clock: { now: () => 456 },
    }).publish({
      client,
      error: new Error('boom'),
      requestRef,
      taskRef: { id: 'task-1', label: 'Task' },
      subAgentRun,
      orchestratorRun,
    });

    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, {
      status: 'failed',
      completedAt: 456,
      output: {
        kind: 'error',
        summary: '응답 생성 실패',
      },
    });
    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(client, orchestratorRun, {
      status: 'failed',
      completedAt: 456,
      finalAnswer: '응답 생성 실패',
    });
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, {
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'error',
      status: 'failed',
      summary: '응답 생성 실패',
    });
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, {
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'error',
      status: 'failed',
      summary: '응답 생성 실패',
    });
    expect(clientPublisher.replyError).toHaveBeenCalledWith(client, {
      message: '응답 생성 실패',
      requestRef,
      taskRef: { id: 'task-1', label: 'Task' },
    });
    expect(response).toMatchObject({
      message: '응답 생성 실패',
      subAgentRun: { status: 'failed' },
      orchestratorRun: { status: 'failed' },
    });
  });
});
