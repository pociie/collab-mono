import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  StatusReportPreExecutionInterruptionResponse,
} from './status-report-pre-execution-interruption-response.js';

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
  purpose: 'report status',
  instruction: 'Report status',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

describe('StatusReportPreExecutionInterruptionResponse', () => {
  it('publishes status report pre-execution interruption through the shared resolution', () => {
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

    StatusReportPreExecutionInterruptionResponse.from({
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
