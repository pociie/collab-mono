import { describe, expect, it, vi } from 'vitest';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  RuntimeTextResponseCompletion,
} from '../runtime-text/runtime-text-response-completion.js';

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Model response',
  purpose: 'answer user',
  instruction: 'Answer me',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

describe('RuntimeTextResponseCompletion', () => {
  it('completes streamed text into a completed sub-agent run and output trace', () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const completedRun = {
      ...subAgentRun,
      status: 'completed' as const,
      output: {
        kind: 'text' as const,
        summary: '모델 응답 생성을 완료했습니다.',
        content: 'hello world',
      },
    };
    const runs = {
      updateSubAgentRun: vi.fn(() => completedRun),
      emitRunTrace: vi.fn(),
    };

    const result = RuntimeTextResponseCompletion.from({
      client,
      runs: runs as never,
      now: () => 1234,
    }).complete({
      subAgentRun,
      reply: 'hello world',
      outputSummary: '모델 응답 생성을 완료했습니다.',
      traceSummary: '모델 응답을 생성했습니다.',
      completedAt: 1234,
    });

    expect(result).toBe(completedRun);
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, {
      status: 'completed',
      completedAt: 1234,
      output: {
        kind: 'text',
        summary: '모델 응답 생성을 완료했습니다.',
        content: 'hello world',
      },
    });
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, {
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'output_created',
      status: 'success',
      summary: '모델 응답을 생성했습니다.',
    });
  });
});
