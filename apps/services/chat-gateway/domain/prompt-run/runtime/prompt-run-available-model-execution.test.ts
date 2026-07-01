import { describe, expect, it, vi } from 'vitest';
import {
  PromptRunModelExecutionAvailability,
  PromptRunAvailableModelExecution,
} from './prompt-run-available-model-execution.js';

describe('PromptRunAvailableModelExecution', () => {
  it('describes unavailable model configuration for user-facing readiness', () => {
    expect(PromptRunAvailableModelExecution.unconfiguredMessage()).toBe(
      'Preset 설정에서 AI 모델을 구성해 주세요.',
    );
  });

  it('describes unavailable model execution without optional resolution', () => {
    const execution = PromptRunAvailableModelExecution.from({
      ok: false,
      message: 'missing API key',
    }).availability();

    expect(execution).toEqual({
      kind: 'unavailable',
      message: 'missing API key',
    });
  });

  it('describes model execution availability without exposing readiness flags to callers', () => {
    expect(PromptRunModelExecutionAvailability.from({
      ok: false,
      message: 'missing API key',
    }).state()).toEqual({
      kind: 'unavailable',
      message: 'missing API key',
    });
    expect(PromptRunModelExecutionAvailability.from({
      ok: false,
      message: 'missing API key',
    }).unavailableMessage()).toBe('missing API key');

    const readiness = {
      ok: true as const,
      modelAuth: [{ providerId: 'openai' }],
      generateAgentReply: { conduct: vi.fn() },
      generateStructuredOutput: { conduct: vi.fn() },
    };

    expect(PromptRunModelExecutionAvailability.from(readiness).state()).toEqual({
      kind: 'available',
      readiness,
    });
    expect(PromptRunModelExecutionAvailability.from(readiness).unavailableMessage()).toBeUndefined();
  });

  it('returns available model execution with required context sufficiency evaluation', () => {
    const evaluateContextSufficiency = { conduct: vi.fn() };
    const readiness = {
      ok: true as const,
      modelAuth: [{ providerId: 'openai' }],
      generateAgentReply: { conduct: vi.fn() },
      generateStructuredOutput: { conduct: vi.fn() },
      evaluateContextSufficiency,
    };

    const execution = PromptRunAvailableModelExecution.from(readiness).availability();

    expect(execution).toEqual({
      kind: 'available',
      execution: readiness,
    });
    expect(PromptRunAvailableModelExecution.from(readiness).execution()).toEqual(readiness);
    expect(execution.kind === 'available' ? execution.execution.evaluateContextSufficiency : undefined)
      .toBe(evaluateContextSufficiency);
  });

  it('rejects available model execution without context sufficiency evaluation', () => {
    expect(() => PromptRunAvailableModelExecution.from({
      ok: true,
      modelAuth: [{ providerId: 'openai' }],
      generateAgentReply: { conduct: vi.fn() },
      generateStructuredOutput: { conduct: vi.fn() },
    }).availability()).toThrow('Context sufficiency evaluation is not configured');
  });
});
