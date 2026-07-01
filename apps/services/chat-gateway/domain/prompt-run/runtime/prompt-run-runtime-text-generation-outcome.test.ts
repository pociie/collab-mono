import { describe, expect, it } from 'vitest';
import {
  PromptRunRuntimeTextGenerationOutcome,
} from './prompt-run-runtime-text-generation-outcome.js';

describe('PromptRunRuntimeTextGenerationOutcome', () => {
  it('exposes completed runtime text generation', () => {
    const generation = {
      ok: true as const,
      reply: 'done',
      subAgentRun: { id: 'sub-1' },
    };

    const outcome = PromptRunRuntimeTextGenerationOutcome.from(generation);

    expect(outcome.completedGeneration()).toBe(generation);
    expect(outcome.fallbackGeneration()).toBeUndefined();
    expect(outcome.step()).toEqual({
      kind: 'completed',
      generation,
    });
  });

  it('exposes fallback-required runtime text generation', () => {
    const generation = {
      ok: false as const,
      reason: 'driver unavailable',
      detail: { provider: 'local' },
    };

    const outcome = PromptRunRuntimeTextGenerationOutcome.from(generation);

    expect(outcome.completedGeneration()).toBeUndefined();
    expect(outcome.fallbackGeneration()).toBe(generation);
    expect(outcome.step()).toEqual({
      kind: 'fallback_required',
      generation,
    });
  });
});
