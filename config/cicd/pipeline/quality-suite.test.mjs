import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cicdStepResultSchema,
  createCicdQualityWorkflow,
  collectCicdUnitTestPaths,
  defineCicdStep,
  defineCicdWorkflow,
  evaluateCicdStepResult,
  isCicdUnitTestPath,
  isFailedCicdCheck,
  selectFormatCandidatePaths,
} from './quality-suite.mjs';

test('discovers all CI/CD unit tests in deterministic order', () => {
  const testPaths = collectCicdUnitTestPaths();

  assert.deepEqual(
    testPaths,
    [...testPaths].sort((left, right) => left.localeCompare(right)),
  );
  assert.ok(testPaths.includes('config/cicd/pipeline/contracts.test.mjs'));
  assert.ok(testPaths.includes('config/cicd/scripts/core/run-turbo-task.test.mjs'));
  assert.ok(testPaths.includes('config/cicd/scripts/local-smoke/local-service-common.test.mjs'));
});

test('uses the repository test naming convention as the inclusion boundary', () => {
  assert.equal(isCicdUnitTestPath('config/cicd/pipeline/example.test.mjs'), true);
  assert.equal(isCicdUnitTestPath('config/cicd/pipeline/example.integration.mjs'), false);
  assert.equal(isCicdUnitTestPath('apps/example.test.mjs'), false);
});

test('composes one aggregated test step instead of a maintained file list', () => {
  const testPaths = collectCicdUnitTestPaths();
  const testStep = createCicdQualityWorkflow().steps.find(step => step.id === 'cicd-unit-tests');

  assert.deepEqual(testStep?.command, ['node', '--test', ...testPaths]);
  assert.equal(
    createCicdQualityWorkflow().steps.some(step => step.id.startsWith('woodpecker-')),
    false,
  );
});

test('rejects malformed steps and duplicate workflow step identities', () => {
  assert.throws(() => defineCicdStep({ id: 'empty-command', command: [] }), /Too small/);

  const duplicate = defineCicdStep({ id: 'duplicate', command: ['node', '--version'] });
  assert.throws(
    () =>
      defineCicdWorkflow({
        schemaVersion: 'collab-ci-command-workflow/v1',
        id: 'invalid-workflow',
        steps: [duplicate, duplicate],
      }),
    /duplicate step IDs/,
  );
});

test('normalizes execution outcomes as a discriminated result contract', () => {
  assert.equal(cicdStepResultSchema.safeParse({ kind: 'completed', exitCode: 0 }).success, true);
  assert.equal(
    cicdStepResultSchema.safeParse({ kind: 'failed-to-start', error: 'ENOENT' }).success,
    true,
  );
  assert.equal(cicdStepResultSchema.safeParse({ kind: 'completed', error: null }).success, false);
});

test('evaluates execution values with a pure discriminated result function', () => {
  const passed = evaluateCicdStepResult('typecheck', { kind: 'completed', exitCode: 0 });
  const failed = evaluateCicdStepResult('test', { kind: 'completed', exitCode: 1 });
  const malformed = evaluateCicdStepResult('coverage', { exitCode: 0 });

  assert.deepEqual(passed, { kind: 'passed', id: 'typecheck' });
  assert.deepEqual(failed, {
    kind: 'failed',
    id: 'test',
    reason: 'exited with code 1',
  });
  assert.equal(isFailedCicdCheck(passed), false);
  assert.equal(isFailedCicdCheck(failed), true);
  assert.equal(isFailedCicdCheck(malformed), true);
  assert.equal(Object.isFrozen(failed), true);
});

test('keeps formatting bound to the exact changed subject during full-impact verification', () => {
  const changedFiles = ['config/cicd/pipeline/quality-suite.mjs', 'artifacts/example.json'];
  const globallyExpandedContext = {
    mode: 'full',
    base: null,
    head: 'head-sha',
    filter: null,
    reason: 'global-impact change requires full verification',
    changedFiles,
    impact: { classification: 'global', reasons: ['config/cicd/'] },
  };

  assert.deepEqual(
    selectFormatCandidatePaths({ affected: true, affectedContext: globallyExpandedContext }),
    changedFiles,
  );
  assert.equal(
    selectFormatCandidatePaths({
      affected: true,
      affectedContext: { ...globallyExpandedContext, changedFiles: [] },
    }),
    null,
  );
  assert.equal(
    selectFormatCandidatePaths({ affected: false, affectedContext: globallyExpandedContext }),
    null,
  );
});
