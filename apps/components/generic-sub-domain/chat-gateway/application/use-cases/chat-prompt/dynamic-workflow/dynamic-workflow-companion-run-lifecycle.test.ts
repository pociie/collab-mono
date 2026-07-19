import { describe, expect, it, vi } from 'vitest';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  DynamicWorkflowCompanionRunLifecycle,
} from './dynamic-workflow-companion-run-lifecycle.js';

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Companion',
  purpose: 'assist',
  instruction: 'Check docs',
  status: 'completed',
  contextRefs: [],
  createdAt: 1,
  completedAt: 2,
  output: {
    kind: 'text',
    summary: 'prepared',
    content: 'prepared',
  },
};

describe('DynamicWorkflowCompanionRunLifecycle', () => {
  it('opens a companion turn as a running model interaction', () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const activeRun = { ...subAgentRun, status: 'running' as const, completedAt: undefined, output: undefined };
    const runs = {
      updateSubAgentRun: vi.fn(() => activeRun),
      emitRunTrace: vi.fn(),
    };

    const result = DynamicWorkflowCompanionRunLifecycle.from({
      client,
      runs: runs as never,
      now: () => 1234,
    }).begin({
      companionRun: subAgentRun,
      traceSummary: 'Companion started',
    });

    expect(result).toBe(activeRun);
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, {
      status: 'running',
      completedAt: undefined,
      output: undefined,
    });
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, {
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'model_started',
      status: 'running',
      summary: 'Companion started',
    });
  });

  it('records a companion failure as failed run output and error trace', () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const failedRun = {
      ...subAgentRun,
      status: 'failed' as const,
      completedAt: 1234,
      output: { kind: 'error' as const, summary: 'boom' },
    };
    const runs = {
      updateSubAgentRun: vi.fn(() => failedRun),
      emitRunTrace: vi.fn(),
    };

    const result = DynamicWorkflowCompanionRunLifecycle.from({
      client,
      runs: runs as never,
      now: () => 1234,
    }).fail({
      activeRun: subAgentRun,
      error: new Error('boom'),
    });

    expect(result).toBe(failedRun);
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, expect.objectContaining({
      status: 'failed',
      completedAt: 1234,
      output: expect.objectContaining({ kind: 'error' }),
    }));
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, expect.objectContaining({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'error',
      status: 'failed',
    }));
  });

  it('completes a companion reply with prepared output data', () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const completedRun = {
      ...subAgentRun,
      status: 'completed' as const,
      completedAt: 1234,
      output: {
        kind: 'text' as const,
        summary: 'Companion completed',
        content: 'done',
        data: { expectation: 'json' },
      },
    };
    const runs = {
      updateSubAgentRun: vi.fn(() => completedRun),
      emitRunTrace: vi.fn(),
    };

    const result = DynamicWorkflowCompanionRunLifecycle.from({
      client,
      runs: runs as never,
      now: () => 1234,
    }).complete({
      activeRun: subAgentRun,
      reply: 'done',
      outputSummary: 'Companion completed',
      outputData: { expectation: 'json' },
    });

    expect(result).toBe(completedRun);
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, expect.objectContaining({
      status: 'completed',
      completedAt: 1234,
      output: expect.objectContaining({
        content: 'done',
        data: { expectation: 'json' },
      }),
    }));
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, expect.objectContaining({
      runId: 'sub-1',
      type: 'output_created',
      summary: 'Companion completed',
    }));
  });
});
