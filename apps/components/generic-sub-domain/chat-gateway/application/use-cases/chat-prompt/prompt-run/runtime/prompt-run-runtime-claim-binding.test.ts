import { describe, expect, it, vi } from 'vitest';
import type { OrchestratorRun } from '../../../../../domain/prompt-run/index.js';
import { PromptRunRuntimeClaimBinding } from './prompt-run-runtime-claim-binding.js';

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Write docs',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: [],
  createdAt: 1,
};

describe('PromptRunRuntimeClaimBinding', () => {
  it('binds runtime claim flows to the orchestrator run and publishes reasoning trace', () => {
    const client = { emit: vi.fn() };
    const updatedRun = {
      ...orchestratorRun,
      boundFlowIds: ['flow-1'],
    };
    const runs = {
      updateOrchestratorRun: vi.fn(() => updatedRun),
      appendOrchestratorReasoning: vi.fn(),
      emitRunTrace: vi.fn(),
    };
    const readiness = {
      runtimeRoute: 'model_response',
      runtimeClaim: {
        reason: 'model reply',
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        workAreaIds: ['general'],
      },
      primaryFlowId: 'flow-1',
      boundFlowIds: ['flow-1'],
      execution: {
        progressMessages: ['First step.', 'Second step.'],
        trace: {
          runId: 'orch-1',
          runKind: 'orchestrator',
          type: 'routing_decision',
          summary: 'runtime claim',
        },
      },
    };

    const result = PromptRunRuntimeClaimBinding.from({
      client,
      runs,
    }).bind({
      orchestratorRun,
      readiness: readiness as never,
    });

    expect(result).toEqual({
      orchestratorRun: updatedRun,
      readiness,
    });
    expect(result.orchestratorRun).toBe(updatedRun);
    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(client, orchestratorRun, {
      boundFlowIds: ['flow-1'],
    });
    expect(runs.appendOrchestratorReasoning).not.toHaveBeenCalled();
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, readiness.execution.trace);
  });
});
