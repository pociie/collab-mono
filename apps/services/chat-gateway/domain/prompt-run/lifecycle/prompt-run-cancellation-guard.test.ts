import { describe, expect, it } from 'vitest';
import {
  PromptRunCancellationGuard,
} from './prompt-run-cancellation-guard.js';

describe('PromptRunCancellationGuard', () => {
  it('stops execution when any participating run is cancelled', () => {
    expect(PromptRunCancellationGuard.fromStatuses([false, true]).executionStep()).toEqual({
      kind: 'stop_execution',
    });
    expect(PromptRunCancellationGuard.fromStatuses([false, false]).executionStep()).toEqual({
      kind: 'continue_execution',
    });
  });
});
