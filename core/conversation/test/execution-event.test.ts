import { describe, expect, it } from 'vitest';
import {
  ExecutionEventRecord,
  isInstructionWithdrawn,
} from '../domain/execution/execution-event.js';

describe('ExecutionEventRecord', () => {
  it('dispatches execution events through domain handlers', () => {
    const handled: string[] = [];

    ExecutionEventRecord.from({
      kind: 'instruction_withdrawn',
      executionId: 'exec-1',
    }).handle({
      instructionWithdrawn: event => handled.push(event.executionId),
      executionFailed: event => handled.push(event.reason),
    });

    expect(handled).toEqual(['exec-1']);
  });

  it('keeps legacy type guards available for compatibility', () => {
    expect(isInstructionWithdrawn({
      kind: 'instruction_withdrawn',
      executionId: 'exec-1',
    })).toBe(true);
  });
});
