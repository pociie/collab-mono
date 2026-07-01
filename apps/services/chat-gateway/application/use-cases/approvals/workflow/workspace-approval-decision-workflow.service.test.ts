import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import { WorkspaceApprovalDecisionWorkflowService } from './workspace-approval-decision-workflow.service.js';

type Client = {
  emit(event: string, payload: unknown): void;
};

function client(): Client {
  return {
    emit() {},
  };
}

function workflow() {
  const clock = {
    now: vi.fn(() => 123456),
  };
  const resolution = { outcome: 'missing' };
  const resolutionRequester = {
    resolve: vi.fn(async () => resolution),
  };
  const resolutionWorkflow = {
    apply: vi.fn(async () => undefined),
  };
  const subAgentRun = {
    id: 'sub-1',
    orchestratorRunId: 'orch-1',
    label: 'Workspace Editor',
    purpose: '문서 작성',
    instruction: 'docs 작성',
    status: 'running',
    contextRefs: [],
    createdAt: 1000,
  } satisfies SubAgentRun;
  const orchestratorRun = {
    id: 'orch-1',
    requestRefId: 'req-1',
    userInstruction: '문서 작성',
    status: 'running',
    contextRefs: [],
    subAgentRunIds: ['sub-1'],
    createdAt: 1000,
  } satisfies OrchestratorRun;
  const runs = {
    getSubAgentRun: vi.fn(() => subAgentRun),
    getOrchestratorRun: vi.fn(() => orchestratorRun),
    isCancelled: vi.fn(() => false),
    cancellationStep: vi.fn(() => ({ kind: 'continue_execution' as const })),
    updateSubAgentRun: vi.fn(),
    updateOrchestratorRun: vi.fn(),
    emitRunTrace: vi.fn(),
    emitConsensusTrace: vi.fn(),
  };

  return {
    resolutionRequester,
    resolutionWorkflow,
    runs,
    service: new WorkspaceApprovalDecisionWorkflowService(
      resolutionRequester as never,
      resolutionWorkflow as never,
      runs as never,
      clock,
    ),
    clock,
  };
}

describe('WorkspaceApprovalDecisionWorkflowService', () => {
  it('resolves approval decisions through the resolution requester and applies the resolution workflow', async () => {
    const c = client();
    const setup = workflow();

    await setup.service.resolve(c, {
      approvalId: 'approval-1',
      approved: true,
    });

    expect(setup.resolutionRequester.resolve).toHaveBeenCalledWith(expect.objectContaining({
      approvalId: 'approval-1',
      approved: true,
      resolvedAt: 123456,
    }));
    expect(setup.clock.now).toHaveBeenCalledOnce();

    expect(setup.resolutionWorkflow.apply).toHaveBeenCalledWith(
      c,
      { outcome: 'missing' },
      expect.objectContaining({
        getSubAgentRun: expect.any(Function),
        getOrchestratorRun: expect.any(Function),
      }),
    );

    const applyCalls = setup.resolutionWorkflow.apply.mock.calls as unknown as [[Client, unknown, {
      getSubAgentRun(id: string): SubAgentRun | undefined;
      getOrchestratorRun(id: string): OrchestratorRun | undefined;
    }]];
    const runPort = applyCalls[0][2];
    expect(runPort.getSubAgentRun('sub-1')).toMatchObject({ id: 'sub-1' });
    expect(runPort.getOrchestratorRun('orch-1')).toMatchObject({ id: 'orch-1' });
  });
});
