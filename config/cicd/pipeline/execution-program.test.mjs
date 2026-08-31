import assert from 'node:assert/strict';
import test from 'node:test';
import { executionProgram, executionStep, runExecutionProgram } from './execution-program.mjs';

test('runs an immutable execution program as one left fold', () => {
  const program = executionProgram('example', [
    executionStep('first', context => context.seed),
    executionStep('second', (_context, previous) => Number(previous[0]) + 1),
  ]);

  assert.deepEqual(runExecutionProgram(program, { seed: 2 }), [2, 3]);
  assert.equal(Object.isFrozen(program), true);
  assert.equal(Object.isFrozen(program.steps), true);
});

test('rejects duplicate execution step identities', () => {
  const duplicate = executionStep('same', () => undefined);
  assert.throws(() => executionProgram('invalid', [duplicate, duplicate]), /duplicate step IDs/);
});
