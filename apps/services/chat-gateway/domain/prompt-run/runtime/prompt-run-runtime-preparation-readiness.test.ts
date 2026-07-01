import { describe, expect, it } from 'vitest';
import {
  PromptRunRuntimePreparationReadiness,
} from './prompt-run-runtime-preparation-readiness.js';

describe('PromptRunRuntimePreparationReadiness', () => {
  it('stops execution when runtime preparation produced a pre-execution interruption', () => {
    const subAgentRun = { id: 'sub-1' };
    const interruption = { summary: 'context review required' };
    const prepared = {
      manifest: { id: 'manifest-1' },
      assemblyPlan: {},
      preExecutionBlock: interruption,
    };

    expect(PromptRunRuntimePreparationReadiness.from({
      subAgentRun,
      prepared,
    }).step()).toEqual({
      kind: 'pre_execution_interruption',
      subAgentRun,
      interruption,
    });
    expect(PromptRunRuntimePreparationReadiness.from({
      subAgentRun,
      prepared,
    }).preExecutionInterruption()).toEqual({
      subAgentRun,
      interruption,
    });
    expect(PromptRunRuntimePreparationReadiness.from({
      subAgentRun,
      prepared,
    }).preparedExecution()).toBeUndefined();
  });

  it('keeps the prepared runtime material when execution can continue', () => {
    const subAgentRun = { id: 'sub-1' };
    const prepared = {
      manifest: { id: 'manifest-1' },
      assemblyPlan: { agentClaim: { agentId: 'writer' } },
    };

    expect(PromptRunRuntimePreparationReadiness.from({
      subAgentRun,
      prepared,
    }).step()).toEqual({
      kind: 'ready_for_execution',
      subAgentRun,
      prepared,
    });
    expect(PromptRunRuntimePreparationReadiness.from({
      subAgentRun,
      prepared,
    }).preparedExecution()).toEqual({
      subAgentRun,
      prepared,
    });
    expect(PromptRunRuntimePreparationReadiness.from({
      subAgentRun,
      prepared,
    }).preExecutionInterruption()).toBeUndefined();
  });
});
