import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunFailureResolution,
} from './prompt-run-failure-resolution.js';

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

describe('PromptRunFailureResolution', () => {
  it('resolves failed prompt runs into failed run state and error traces', () => {
    const client = { emit: vi.fn() };
    const failedSubAgentRun = {
      ...subAgentRun,
      status: 'failed' as const,
    };
    const failedOrchestratorRun = {
      ...orchestratorRun,
      status: 'failed' as const,
    };
    const runs = {
      updateSubAgentRun: vi.fn(() => failedSubAgentRun),
      updateOrchestratorRun: vi.fn(() => failedOrchestratorRun),
      emitRunTrace: vi.fn(),
    };

    const result = PromptRunFailureResolution.from({
      client,
      runs,
    }).resolve({
      message: 'boom',
      subAgentRun,
      orchestratorRun,
      completedAt: 123,
    });

    expect(result).toEqual({
      subAgentRun: failedSubAgentRun,
      orchestratorRun: failedOrchestratorRun,
    });
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, {
      status: 'failed',
      completedAt: 123,
      output: {
        kind: 'error',
        summary: 'boom',
      },
    });
    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(client, orchestratorRun, {
      status: 'failed',
      completedAt: 123,
      finalAnswer: 'boom',
    });
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, {
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'error',
      status: 'failed',
      summary: 'boom',
    });
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, {
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'error',
      status: 'failed',
      summary: 'boom',
    });
  });
});
