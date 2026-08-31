import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateCoverageThresholdConfiguration } from './coverage-threshold-policy.mjs';

test('coverage policy requires every metric instead of accepting one strong metric', () => {
  const result = evaluateCoverageThresholdConfiguration(`
    coverage: { thresholds: { lines: 100 } }
  `);

  assert.equal(result.satisfied, false);
  assert.deepEqual(result.missing, ['statements', 'functions', 'branches']);
});

test('coverage policy rejects a configured metric below its floor', () => {
  const result = evaluateCoverageThresholdConfiguration(`
    coverage: {
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 74 }
    }
  `);

  assert.equal(result.satisfied, false);
  assert.deepEqual(result.belowFloor, ['branches']);
});

test('coverage policy accepts a complete threshold block at the repository floors', () => {
  const result = evaluateCoverageThresholdConfiguration(`
    coverage: {
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 75 }
    }
  `);

  assert.equal(result.satisfied, true);
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.belowFloor, []);
});
