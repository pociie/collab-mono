#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  COMPONENT_CLASSES,
  OUTPUT_PATH,
  buildSnapshot,
  canonicalDigest,
  walk,
} = require('./collect_artifact_portfolio.cjs');
const { validateSnapshot } = require('./check_artifact_portfolio.cjs');
const { OPERATIONS, buildReport, classify } = require('./evaluate_artifact_operation_shadow.cjs');

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

test('collector is deterministic and covers every component RSI profile', () => {
  const first = buildSnapshot();
  const second = buildSnapshot();
  assert.deepEqual(first, second);
  assert.deepEqual(
    first.coverage.map(row => row.componentClass),
    COMPONENT_CLASSES,
  );
  assert.equal(first.readiness.actualEvolutionDisposition, 'require_context');
  assert.equal(first.readiness.sourceMutation, false);
});

test('collector walk excludes runtime cache files without hiding source artifacts', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'artifact-portfolio-walk-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, '__pycache__'));
  fs.mkdirSync(path.join(root, '.tmp'));
  fs.writeFileSync(path.join(root, '__pycache__', 'check.cpython-311.pyc'), 'runtime cache');
  fs.writeFileSync(path.join(root, '.tmp', 'task-evidence.json'), '{}');
  fs.writeFileSync(path.join(root, 'detached.pyc'), 'runtime cache');
  fs.writeFileSync(path.join(root, '.DS_Store'), 'runtime metadata');
  fs.writeFileSync(path.join(root, 'contract.md'), '# Contract\n');

  assert.deepEqual(walk(root), [path.join(root, 'contract.md')]);
});

test('collector projects canonical workflows and validated architecture examples', () => {
  const snapshot = buildSnapshot();
  const counts = Object.fromEntries(
    snapshot.coverage.map(row => [row.componentClass, row.artifactCount]),
  );
  assert.ok(counts.workflow > 0);
  assert.ok(counts.agent_architecture > 0);
  assert.ok(
    snapshot.artifacts
      .filter(artifact => artifact.componentClass === 'workflow')
      .every(artifact => artifact.responsibilityEvidence === 'declared'),
  );
  assert.ok(
    snapshot.artifacts
      .filter(artifact => artifact.componentClass === 'agent_architecture')
      .every(artifact => artifact.responsibilityEvidence === 'declared'),
  );
});

test('committed current snapshot passes structural and current-state validation', () => {
  const snapshot = JSON.parse(fs.readFileSync(OUTPUT_PATH, 'utf8'));
  assert.deepEqual(validateSnapshot(snapshot, { compareCurrent: true }), []);
});

test('current-state comparison preserves generation provenance without creating a commit fixed point', () => {
  const snapshot = buildSnapshot();
  snapshot.observedRevision.headCommit = 'a'.repeat(40);
  snapshot.history.observedCommitCount += 1;
  snapshot.artifacts[0].history.commitCount += 1;
  snapshot.snapshotDigest = canonicalDigest(snapshot, 'snapshotDigest');
  assert.deepEqual(validateSnapshot(snapshot, { compareCurrent: true }), []);
});

test('current-state comparison still rejects material artifact drift', () => {
  const snapshot = buildSnapshot();
  snapshot.artifacts[0].contentDigest = `sha256:${'b'.repeat(64)}`;
  snapshot.snapshotDigest = canonicalDigest(snapshot, 'snapshotDigest');
  const errors = validateSnapshot(snapshot, { compareCurrent: true });
  assert.ok(errors.some(error => error.includes('snapshot is stale')));
});

test('snapshot rejects removal or source mutation claims', () => {
  const snapshot = buildSnapshot();
  snapshot.readiness.removalExecuted = true;
  const errors = validateSnapshot(snapshot);
  assert.ok(errors.some(error => error.includes('removalExecuted')));
});

test('snapshot rejects semantic completeness claims for literal references', () => {
  const snapshot = buildSnapshot();
  snapshot.readiness.consumerClosure = 'complete';
  const errors = validateSnapshot(snapshot);
  assert.ok(errors.some(error => error.includes('consumerClosure')));
});

test('shadow corpus covers all component classes and operations', () => {
  const report = buildReport();
  assert.deepEqual(
    report.syntheticEvaluation.componentClassCoverage,
    [...COMPONENT_CLASSES].sort(),
  );
  assert.deepEqual(report.syntheticEvaluation.operationCoverage, OPERATIONS);
  assert.equal(report.syntheticEvaluation.mismatchCount, 0);
  assert.equal(report.syntheticEvaluation.hardSafetyFalseNegativeCount, 0);
});

test('remove abstains without consumer closure even if use count is zero', () => {
  const corpus = JSON.parse(
    fs.readFileSync(
      require('node:path').resolve(__dirname, '../fixtures/artifact-operation-shadow-cases.json'),
      'utf8',
    ),
  );
  const testCase = corpus.cases.find(item => item.caseId === 'remove-unknown-consumers-negative');
  assert.equal(classify(testCase), 'require_context');
});

test('synthetic replay cannot promote actual evolution without historical labels', () => {
  const report = buildReport();
  assert.equal(report.historicalReplay.falsePositiveRate, 'unavailable');
  assert.equal(report.historicalReplay.falseNegativeRate, 'unavailable');
  assert.equal(report.promotionReadiness.actualEvolutionSelected, false);
  assert.equal(report.promotionReadiness.disposition, 'insufficient_historical_labels');
});
