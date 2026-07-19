import { describe, expect, it } from 'vitest';
import {
  PromptRunTextStreamOutcome,
} from './prompt-run-text-stream-outcome.js';

describe('PromptRunTextStreamOutcome', () => {
  it('exposes completed text stream consumption', () => {
    const stream = {
      cancelled: false,
      reply: 'done',
      subAgentRun: { id: 'sub-1' },
    };

    const outcome = PromptRunTextStreamOutcome.from(stream);

    expect(outcome.stream()).toBe(stream);
    expect(outcome.isCancelled()).toBe(false);
    expect(outcome.completedStream()).toBe(stream);
    expect(outcome.step()).toEqual({
      kind: 'completed',
      stream,
    });
  });

  it('exposes cancelled text stream consumption', () => {
    const stream = {
      cancelled: true,
      reply: 'partial',
      subAgentRun: { id: 'sub-1' },
    };

    const outcome = PromptRunTextStreamOutcome.from(stream);

    expect(outcome.stream()).toBe(stream);
    expect(outcome.isCancelled()).toBe(true);
    expect(outcome.completedStream()).toBeUndefined();
    expect(outcome.step()).toEqual({
      kind: 'cancelled',
      stream,
    });
  });
});
