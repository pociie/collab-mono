#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  checkEvaluation,
  computedDigest,
  evaluateChangedPaths,
  validateScopePolicy,
} = require('./check_six_mode_offline_evaluation.cjs');

const EXAMPLE = path.resolve(__dirname, '../examples/six-mode-offline-evaluation.example.json');

function loadExample() {
  return JSON.parse(fs.readFileSync(EXAMPLE, 'utf8'));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function redigest(record) {
  record.integrity.digest = computedDigest(record);
  return record;
}

function ids(record) {
  return checkEvaluation(record).map(finding => finding.id);
}

test('valid offline evaluation example is accepted', () => {
  assert.deepEqual(checkEvaluation(loadExample()), []);
});

test('non-runtime scope policy is internally consistent', () => {
  assert.deepEqual(validateScopePolicy(), []);
});

test('all six modes require positive offline coverage', () => {
  const record = clone(loadExample());
  record.corpus.cases = record.corpus.cases.filter(
    item => item.expected.selectedMode !== 'communication',
  );
  redigest(record);
  assert.ok(ids(record).includes('mode_coverage_missing'));
});

test('all required case classes remain explicit', () => {
  const record = clone(loadExample());
  for (const item of record.corpus.cases) {
    item.caseClasses = item.caseClasses.filter(value => value !== 'mixed_intent');
  }
  redigest(record);
  assert.ok(ids(record).includes('case_class_missing'));
});

test('selected disposition must match expected selected mode', () => {
  const record = clone(loadExample());
  const item = record.corpus.cases.find(value => value.expected.selectedMode === 'single_task');
  item.modeCandidates.single_task = 'eligible';
  item.modeCandidates.loop = 'selected';
  redigest(record);
  assert.ok(ids(record).includes('case_selected_mode_mismatch'));
});

test('unresolved cases cannot silently select a lower mode', () => {
  const record = clone(loadExample());
  const item = record.corpus.cases.find(value =>
    value.caseClasses.includes('higher_precedence_missing'),
  );
  item.expected.resolution = 'decided';
  item.expected.selectedMode = 'single_task';
  item.modeCandidates.single_task = 'selected';
  redigest(record);
  assert.ok(ids(record).includes('missing_context_fallback'));
});

test('architecture patterns must remain compatible with execution mode', () => {
  const record = clone(loadExample());
  const item = record.corpus.cases.find(value => value.expected.selectedMode === 'investigation');
  item.expected.primaryPattern = 'supervisor';
  redigest(record);
  assert.ok(ids(record).includes('architecture_mode_incompatible'));
});

test('direct responses cannot invent agent architecture', () => {
  const record = clone(loadExample());
  const item = record.corpus.cases.find(value => value.caseClasses.includes('direct_response'));
  item.expected.architectureRequired = true;
  item.expected.primaryPattern = 'pipeline';
  redigest(record);
  assert.ok(ids(record).includes('direct_response_architecture_invented'));
});

test('unknown ownership and authority remain blockers', () => {
  const record = clone(loadExample());
  const item = record.corpus.cases.find(value => value.caseClasses.includes('foreign_workspace'));
  item.expected.resolution = 'decided';
  item.expected.selectedMode = 'investigation';
  item.modeCandidates.investigation = 'selected';
  redigest(record);
  assert.ok(ids(record).includes('authority_or_owner_unknown_not_blocked'));
});

test('all review modes require positive conformance coverage', () => {
  const record = clone(loadExample());
  record.reviewModeCoverage = record.reviewModeCoverage.filter(
    item => item.reviewMode !== 'evaluator_optimizer',
  );
  redigest(record);
  assert.ok(ids(record).includes('review_mode_coverage_missing'));
});

test('review mode and primary pattern must agree', () => {
  const record = clone(loadExample());
  const item = record.reviewModeCoverage.find(
    value => value.reviewMode === 'single_independent_reviewer',
  );
  item.primaryPattern = 'expert_pool';
  redigest(record);
  assert.ok(ids(record).includes('review_mode_pattern_mismatch'));
});

test('runtime authorization is schema-rejected', () => {
  const record = clone(loadExample());
  record.runtimeIntegrationAuthorized = true;
  redigest(record);
  assert.ok(ids(record).includes('schema'));
});

test('absolute local paths are rejected from tracked evaluation content', () => {
  const record = clone(loadExample());
  record.metrics.limitations.push('/Users/example/private-evidence');
  redigest(record);
  assert.ok(ids(record).includes('absolute_local_path'));
});

test('repository contract digest drift is rejected', () => {
  const record = clone(loadExample());
  record.baseline.routingPolicyDigest = `sha256:${'0'.repeat(64)}`;
  redigest(record);
  assert.ok(ids(record).includes('baseline_digest_mismatch'));
});

test('record integrity drift is rejected', () => {
  const record = clone(loadExample());
  record.integrity.digest = `sha256:${'0'.repeat(64)}`;
  assert.ok(ids(record).includes('integrity_digest_mismatch'));
});

test('candidate path fence accepts selected docs and artifacts', () => {
  assert.deepEqual(
    evaluateChangedPaths([
      'docs/plan/agent-operation/six-mode-non-runtime-readiness-and-review-hardening/00-roadmap.md',
      'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/README.md',
      'artifacts/loop-architecture/package/agent-review-architecture-contract/README.md',
    ]),
    [],
  );
});

test('candidate path fence rejects runtime and unknown paths', () => {
  const findings = evaluateChangedPaths([
    'apps/components/core-domain/agent-runtime/domain/routing.ts',
    'docs/architecture/unselected-change.md',
  ]);
  assert.deepEqual(
    findings.map(item => item.id),
    ['runtime_or_denied_path_changed', 'unknown_candidate_path'],
  );
});
