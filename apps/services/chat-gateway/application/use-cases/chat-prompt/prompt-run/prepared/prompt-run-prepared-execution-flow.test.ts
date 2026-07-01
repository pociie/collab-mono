import { describe, expect, it, vi } from 'vitest';
import {
  PromptRunPreparedExecutionOutcome,
} from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunPreparedExecutionFlow,
} from './prompt-run-prepared-execution-flow.js';

describe('PromptRunPreparedExecutionFlow', () => {
  it('opens a run, prepares runtime material, and executes prepared work when ready', async () => {
    const subAgentRun = { id: 'sub-1' };
    const prepared = { manifest: {}, assemblyPlan: {} };
    const execution = {
      runOpeningInput: vi.fn(() => ({ label: 'answer' })),
      runtimePreparationInput: vi.fn((run: typeof subAgentRun) => ({ run })),
      preExecutionInterruptionInput: vi.fn(),
      preparedExecutionInput: vi.fn((run: typeof subAgentRun, runtime: typeof prepared) => ({ run, runtime })),
    };
    const runOpening = { open: vi.fn(() => subAgentRun) };
    const afterRunOpening = vi.fn();
    const runtimePreparation = { prepare: vi.fn(() => prepared) };
    const preExecutionInterruptionResponse = { publish: vi.fn() };
    const preparedExecution = { execute: vi.fn(() => 'done') };

    const result = await PromptRunPreparedExecutionFlow.from({
      runOpening,
      runtimePreparation,
      preExecutionInterruptionResponse,
      preparedExecution,
      afterRunOpening,
    }).execute(execution);

    expect(runOpening.open).toHaveBeenCalledWith({ label: 'answer' });
    expect(afterRunOpening).toHaveBeenCalledWith(subAgentRun);
    expect(runtimePreparation.prepare).toHaveBeenCalledWith({ run: subAgentRun });
    expect(preExecutionInterruptionResponse.publish).not.toHaveBeenCalled();
    expect(preparedExecution.execute).toHaveBeenCalledWith({
      run: subAgentRun,
      runtime: prepared,
    });
    expect(result).toEqual({
      kind: 'ready_for_execution',
      subAgentRun,
      prepared,
      output: 'done',
    });
    expect(PromptRunPreparedExecutionOutcome
      .from(result)
      .readyExecution())
      .toEqual(result);
    expect(PromptRunPreparedExecutionOutcome
      .from(result)
      .preExecutionInterruption())
      .toBeUndefined();
  });

  it('publishes pre-execution interruption instead of executing prepared work', async () => {
    const subAgentRun = { id: 'sub-1' };
    const interruption = { kind: 'handoff_review' };
    const prepared = {
      manifest: {},
      assemblyPlan: {},
      preExecutionBlock: interruption,
    };
    const execution = {
      runOpeningInput: vi.fn(() => ({ label: 'answer' })),
      runtimePreparationInput: vi.fn((run: typeof subAgentRun) => ({ run })),
      preExecutionInterruptionInput: vi.fn((run: typeof subAgentRun, block: typeof interruption) => ({ run, block })),
      preparedExecutionInput: vi.fn(),
    };
    const preExecutionInterruptionResponse = { publish: vi.fn(() => 'interrupted') };
    const preparedExecution = { execute: vi.fn() };

    const result = await PromptRunPreparedExecutionFlow.from({
      runOpening: { open: vi.fn(() => subAgentRun) },
      runtimePreparation: { prepare: vi.fn(() => prepared) },
      preExecutionInterruptionResponse,
      preparedExecution,
    }).execute(execution);

    expect(preExecutionInterruptionResponse.publish).toHaveBeenCalledWith({
      run: subAgentRun,
      block: interruption,
    });
    expect(preparedExecution.execute).not.toHaveBeenCalled();
    expect(result).toEqual({
      kind: 'pre_execution_interruption',
      subAgentRun,
      interruption,
      output: 'interrupted',
    });
    expect(PromptRunPreparedExecutionOutcome
      .from(result)
      .preExecutionInterruption())
      .toEqual(result);
    expect(PromptRunPreparedExecutionOutcome
      .from(result)
      .readyExecution())
      .toBeUndefined();
  });
});
