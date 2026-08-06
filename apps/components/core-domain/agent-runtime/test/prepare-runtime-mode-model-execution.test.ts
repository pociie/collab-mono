import { describe, expect, it, vi } from 'vitest';
import { PrepareRuntimeModeModelExecutionUseCase } from '../application/prepare-runtime-mode-model-execution.js';
import type {
  PreparedRuntimeModeModelExecution,
  PrepareRuntimeModeModelExecutionInput,
} from '../application/ports/inbound/prepare-runtime-mode-model-execution.js';

describe('prepare runtime mode model execution use case', () => {
  it('delegates once with exact input and output identity', () => {
    const input = Object.freeze({}) as PrepareRuntimeModeModelExecutionInput;
    const result = Object.freeze({
      status: 'unavailable',
      reason: 'input_material_invalid',
      policyVersion: 'runtime-mode-policy-v1',
      catalogVersion: 'runtime-mode-model-catalog-v1',
    }) satisfies PreparedRuntimeModeModelExecution;
    const prepare = vi.fn(() => result);
    const useCase = new PrepareRuntimeModeModelExecutionUseCase(prepare);

    const actual = useCase.conduct(input);

    expect(prepare).toHaveBeenCalledOnce();
    expect(prepare).toHaveBeenCalledWith(input);
    expect(actual).toBe(result);
  });

  it('does not translate a domain failure', () => {
    const input = Object.freeze({}) as PrepareRuntimeModeModelExecutionInput;
    const failure = new Error('domain failure');
    const prepare = vi.fn((): PreparedRuntimeModeModelExecution => {
      throw failure;
    });
    const useCase = new PrepareRuntimeModeModelExecutionUseCase(prepare);

    expect(() => useCase.conduct(input)).toThrow(failure);
    expect(prepare).toHaveBeenCalledOnce();
    expect(prepare).toHaveBeenCalledWith(input);
  });
});
