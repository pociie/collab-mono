import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  StatusReportRunOpening,
  statusReportInstruction,
} from './status-report-run-opening.js';

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'status',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: [],
  createdAt: 1,
};

const openedRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: '작업 상태 보고',
  purpose: '현재 Orchestrator/Sub-agent run registry를 확인해 사용자에게 설명합니다.',
  instruction: statusReportInstruction(),
  status: 'running',
  contextRefs: [],
  createdAt: 2,
};

describe('StatusReportRunOpening', () => {
  it('opens a status report run with registry-focused instruction', () => {
    const client = { emit: vi.fn() };
    const runs = {
      createSubAgentRun: vi.fn(() => openedRun),
    };

    const result = StatusReportRunOpening.from({
      client,
      runs,
    }).open({
      orchestratorRun,
      contextRefs: [{
        kind: 'orchestrator_run',
        runId: 'orch-1',
        label: 'Current run',
      }],
      providerId: 'openai',
      model: 'gpt-test',
      flowId: 'flow-1',
    });

    expect(result).toBe(openedRun);
    expect(runs.createSubAgentRun).toHaveBeenCalledWith(client, orchestratorRun, {
      label: '작업 상태 보고',
      purpose: '현재 Orchestrator/Sub-agent run registry를 확인해 사용자에게 설명합니다.',
      instruction: statusReportInstruction(),
      contextRefs: [expect.objectContaining({ kind: 'orchestrator_run', runId: 'orch-1' })],
      providerId: 'openai',
      model: 'gpt-test',
      flowId: 'flow-1',
    });
  });
});
