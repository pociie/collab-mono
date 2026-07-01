import { describe, expect, it } from 'vitest';
import {
  PromptRunCancellationReadiness,
} from './prompt-run-cancellation-readiness.js';

describe('PromptRunCancellationReadiness', () => {
  it('stops execution when any participating run is cancelled', () => {
    const readiness = PromptRunCancellationReadiness.fromCancellationStates([false, true]);

    expect(readiness.isCancelled()).toBe(true);
    expect(readiness.cancellationStep()).toEqual({ kind: 'stop_execution' });
  });

  it('continues execution when no participating run is cancelled', () => {
    const readiness = PromptRunCancellationReadiness.fromCancellationStates([false, false]);

    expect(readiness.isCancelled()).toBe(false);
    expect(readiness.cancellationStep()).toEqual({ kind: 'continue_execution' });
  });
});
