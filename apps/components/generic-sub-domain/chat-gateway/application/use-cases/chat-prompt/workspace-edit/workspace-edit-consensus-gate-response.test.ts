import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  PromptRunConsensusTraceEmission,
  RunTraceEvent,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  PromptRunConsensusTraceEmission as ConsensusTraceEmission,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditPlan,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditConsensusGateResponse,
} from './workspace-edit-consensus-gate-response.js';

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

const plan: WorkspaceEditPlan = {
  summary: 'README 수정',
  files: [{
    path: 'README.md',
    action: 'update',
    content: '# Updated',
  }],
};

const consensusTrace: RunTraceEvent = {
  id: 'trace-1',
  runId: 'orch-1',
  runKind: 'orchestrator',
  ts: 1234,
  type: 'consensus',
  status: 'success',
  summary: 'consensus',
  detail: {
    decision: 'proceed_with_approval',
    agreementScore: 0.92,
    quorumStatus: 'met',
    dissentCount: 0,
    unresolvedRisks: [],
    recommendations: ['승인 후 진행'],
  },
};

describe('WorkspaceEditConsensusGateResponse', () => {
  it('settles companion consensus into a workspace edit gate trace', () => {
    const client = { emit: vi.fn() };
    const workspaceEditGate = {
      action: 'proceed_with_approval' as const,
      summary: '승인 후 진행',
      requiresApproval: true,
      shouldStop: false,
      shouldRequestContext: false,
    };
    const runs = {
      emitConsensusTrace: vi.fn((): PromptRunConsensusTraceEmission =>
        ConsensusTraceEmission.emitted(consensusTrace)),
      emitRunTrace: vi.fn(),
    };
    const mergeDynamicWorkflowConsensus = {
      conduct: vi.fn(() => workspaceEditGate),
    };

    const result = WorkspaceEditConsensusGateResponse.from({
      client,
      runs: runs as never,
      mergeDynamicWorkflowConsensus,
    }).publish({
      orchestratorRun,
      subAgentRun,
      plan,
    });

    expect(result).toEqual({
      consensusTrace,
      consensusReport: {
        decision: 'proceed_with_approval',
        agreementScore: 0.92,
        quorumStatus: 'met',
        dissentCount: 0,
        unresolvedRisks: [],
        recommendations: ['승인 후 진행'],
      },
      workspaceEditGate,
    });
    expect(runs.emitConsensusTrace).toHaveBeenCalledWith(client, orchestratorRun);
    expect(mergeDynamicWorkflowConsensus.conduct).toHaveBeenCalledWith({
      route: 'workspace_edit_plan',
      baseAnswer: 'README 수정',
      consensus: result.consensusReport,
    });
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, expect.objectContaining({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'guardrail',
      status: 'success',
      summary: '워크스페이스 파일 작성 게이트: 승인 후 진행',
      detail: {
        consensus: result.consensusReport,
        decision: workspaceEditGate,
      },
    }));
  });
});
