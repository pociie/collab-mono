import assert from 'node:assert/strict';
import test from 'node:test';
import {
  admissionInputSchema,
  opaEvaluationSchema,
  parseJsonContract,
  taskEvidenceSchema,
  validateContract,
} from './contracts.mjs';

test('task evidence contract rejects structurally valid JSON that lacks execution identity', () => {
  const parsed = parseJsonContract(
    JSON.stringify({ schemaVersion: 'collab-ci-task-evidence/v2', result: { status: 'passed' } }),
    taskEvidenceSchema,
    'task evidence',
  );

  assert.equal(parsed.ok, false);
  assert.match(parsed.error, /subject|producer|contract/);
});

test('OPA output contract requires a deterministic allow flag and denial list', () => {
  const parsed = parseJsonContract(
    JSON.stringify({ result: [{ expressions: [{ value: { allow: true } }] }] }),
    opaEvaluationSchema,
    'OPA output',
  );

  assert.equal(parsed.ok, false);
  assert.match(parsed.error, /denials/);
});

test('contract parser reports malformed JSON without throwing', () => {
  const parsed = parseJsonContract('{', taskEvidenceSchema, 'task evidence');

  assert.deepEqual(parsed.ok, false);
  assert.match(parsed.error, /not valid JSON/);
});

test('OPA output requires at least one evaluated expression', () => {
  const parsed = validateContract(
    { result: [{ expressions: [] }] },
    opaEvaluationSchema,
    'OPA output',
  );

  assert.equal(parsed.ok, false);
  assert.match(parsed.error, /expressions/);
});

test('admission input rejects evidence without an exact subject identity', () => {
  const parsed = admissionInputSchema.safeParse({
    schemaVersion: 'collab-ci-admission-input/v2',
    subject: { gitSha: 'unresolved', repository: null, branch: null },
  });

  assert.equal(parsed.success, false);
});
