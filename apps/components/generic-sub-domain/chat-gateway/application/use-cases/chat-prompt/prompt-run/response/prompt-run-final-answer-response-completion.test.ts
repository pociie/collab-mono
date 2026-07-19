import type {
  PromptRunRequestRef,
} from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
} from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunFinalAnswerResponseCompletion,
} from './prompt-run-final-answer-response-completion.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Answer me',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Answer me',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

describe('PromptRunFinalAnswerResponseCompletion', () => {
  it('completes final answer into orchestrator completion and client reply completion', () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const runs = {
      updateOrchestratorRun: vi.fn(),
    };
    const clientPublisher = {
      replyCompleted: vi.fn(),
    };

    PromptRunFinalAnswerResponseCompletion.from({
      client,
      runs: runs as never,
      clientPublisher,
      now: () => 1234,
    }).complete({
      orchestratorRun,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      reply: 'hello',
    });

    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(client, orchestratorRun, {
      status: 'completed',
      completedAt: 1234,
      finalAnswer: 'hello',
    });
    expect(clientPublisher.replyCompleted).toHaveBeenCalledWith(client, {
      content: 'hello',
      completedAt: 1234,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
    });
  });

  it('uses consensus decision when it supplies a final answer', () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const runs = {
      updateOrchestratorRun: vi.fn(),
    };
    const clientPublisher = {
      replyCompleted: vi.fn(),
    };

    PromptRunFinalAnswerResponseCompletion.from({
      client,
      runs: runs as never,
      clientPublisher,
      now: () => 1234,
    }).complete({
      orchestratorRun,
      requestRef,
      reply: 'draft answer',
      decision: {
        shouldStop: true,
        finalAnswer: 'consensus answer',
      },
      completedAt: 5678,
    });

    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(client, orchestratorRun, {
      status: 'failed',
      completedAt: 5678,
      finalAnswer: 'consensus answer',
    });
    expect(clientPublisher.replyCompleted).toHaveBeenCalledWith(client, expect.objectContaining({
      content: 'consensus answer',
      completedAt: 5678,
      requestRef,
    }));
  });
});
