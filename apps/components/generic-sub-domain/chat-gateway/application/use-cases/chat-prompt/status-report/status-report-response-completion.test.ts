import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  PromptRunConsensusTraceEmission,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  PromptRunConsensusTraceEmission as ConsensusTraceEmission,
} from '../../../../domain/prompt-run/index.js';
import {
  StatusReportResponseCompletion,
} from './status-report-response-completion.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Status',
  excerpt: 'status',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'status',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: '작업 상태 보고',
  purpose: 'report',
  instruction: 'status',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

describe('StatusReportResponseCompletion', () => {
  it('completes a legacy status report into sub-agent output, consensus, and client completion', () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const completedSubAgent = {
      ...subAgentRun,
      status: 'completed' as const,
      output: {
        kind: 'text' as const,
        summary: '작업 상태 보고를 완료했습니다.',
        content: '현재 실행 중인 작업은 없습니다.',
      },
    };
    const consensusTrace = {
      id: 'trace-1',
      runId: 'orch-1',
      type: 'consensus_report',
      status: 'success',
      summary: 'consensus',
      detail: { confidence: 'high' },
      ts: 123,
    };
    const runs = {
      updateSubAgentRun: vi.fn(() => completedSubAgent),
      emitRunTrace: vi.fn(),
      emitConsensusTrace: vi.fn((): PromptRunConsensusTraceEmission =>
        ConsensusTraceEmission.emitted(consensusTrace as never)),
      updateOrchestratorRun: vi.fn(),
    };
    const clientPublisher = {
      replyCompleted: vi.fn(),
    };
    const mergeDecision = {
      shouldStop: false,
      shouldRequestContext: false,
      summary: 'proceed',
    };
    const mergeDynamicWorkflowConsensus = {
      conduct: vi.fn(() => mergeDecision),
    };

    const result = StatusReportResponseCompletion.from({
      client,
      runs: runs as never,
      clientPublisher,
      mergeDynamicWorkflowConsensus: mergeDynamicWorkflowConsensus as never,
      now: () => 456,
    }).completeLegacy({
      orchestratorRun,
      subAgentRun,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      reply: '현재 실행 중인 작업은 없습니다.',
    });

    expect(result).toBe(completedSubAgent);
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, expect.objectContaining({
      status: 'completed',
      completedAt: 456,
      output: expect.objectContaining({
        content: '현재 실행 중인 작업은 없습니다.',
      }),
    }));
    expect(mergeDynamicWorkflowConsensus.conduct).toHaveBeenCalledWith(expect.objectContaining({
      route: 'model_response',
      baseAnswer: '현재 실행 중인 작업은 없습니다.',
    }));
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, expect.objectContaining({
      runId: 'orch-1',
      type: 'guardrail',
    }));
    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(client, orchestratorRun, expect.objectContaining({
      status: 'completed',
      completedAt: 456,
      finalAnswer: '현재 실행 중인 작업은 없습니다.',
    }));
    expect(clientPublisher.replyCompleted).toHaveBeenCalledWith(client, expect.objectContaining({
      content: '현재 실행 중인 작업은 없습니다.',
      completedAt: 456,
      requestRef,
    }));
  });

  it('completes a unified status report without re-completing the sub-agent run', () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const runs = {
      updateSubAgentRun: vi.fn(),
      emitRunTrace: vi.fn(),
      emitConsensusTrace: vi.fn(),
      updateOrchestratorRun: vi.fn(),
    };
    const clientPublisher = {
      replyCompleted: vi.fn(),
    };

    StatusReportResponseCompletion.from({
      client,
      runs: runs as never,
      clientPublisher,
      mergeDynamicWorkflowConsensus: { conduct: vi.fn() } as never,
      now: () => 789,
    }).completeUnified({
      orchestratorRun,
      requestRef,
      reply: '작업 상태 보고를 완료했습니다.',
    });

    expect(runs.updateSubAgentRun).not.toHaveBeenCalled();
    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(client, orchestratorRun, expect.objectContaining({
      completedAt: 789,
      finalAnswer: '작업 상태 보고를 완료했습니다.',
    }));
    expect(clientPublisher.replyCompleted).toHaveBeenCalledWith(client, expect.objectContaining({
      content: '작업 상태 보고를 완료했습니다.',
      completedAt: 789,
      requestRef,
    }));
  });
});
