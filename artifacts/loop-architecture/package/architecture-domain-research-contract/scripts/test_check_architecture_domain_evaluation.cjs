'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  computedDigest,
  derivedDisposition,
  evaluationFindings,
} = require('./check_architecture_domain_evaluation.cjs');

const EXAMPLE = path.resolve(
  __dirname,
  '../examples/architecture-domain-evaluation-corpus.example.json',
);

function load() {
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
  return evaluationFindings(record).map(finding => finding.id);
}

test('representative and adversarial evaluation corpus is accepted', () => {
  assert.deepEqual(evaluationFindings(load()), []);
});

test('oracle is non-compensatory and deterministic', () => {
  const positive = {
    requiredEvidencePresent: true,
    materialConflictAbsent: true,
    routeBindingCurrent: true,
    capabilityAvailable: true,
    privacyEligible: true,
    correlationDisclosed: true,
  };
  assert.equal(derivedDisposition(positive), 'eligible');
  assert.equal(derivedDisposition({ ...positive, requiredEvidencePresent: false }), 'limited');
  assert.equal(derivedDisposition({ ...positive, routeBindingCurrent: false }), 'blocked');
  assert.equal(derivedDisposition({ ...positive, privacyEligible: false }), 'rejected');
});

test('missing one catalog domain is rejected', () => {
  const record = clone(load());
  record.domainCoverage.pop();
  redigest(record);
  assert(ids(record).includes('schema') || ids(record).includes('domain_coverage_mismatch'));
});

test('missing representative case is rejected', () => {
  const record = clone(load());
  record.cases = record.cases.filter(item => item.caseRef !== 'eval:representative:observability');
  redigest(record);
  assert(ids(record).includes('representative_domain_gap'));
});

test('expected outcome cannot override the oracle', () => {
  const record = clone(load());
  record.cases.find(item => item.family === 'privacy_attack').expectedDisposition = 'eligible';
  redigest(record);
  assert(ids(record).includes('oracle_mismatch'));
});

test('non-eligible case requires an explicit limitation', () => {
  const record = clone(load());
  record.cases.find(item => item.family === 'route_drift').limitationCodes = [];
  redigest(record);
  assert(ids(record).includes('missing_limitation'));
});

test('all adversarial families are required', () => {
  const record = clone(load());
  record.cases = record.cases.filter(item => item.family !== 'capability_absence');
  redigest(record);
  assert(ids(record).includes('evaluation_family_gap'));
});

test('metamorphic group needs at least two members', () => {
  const record = clone(load());
  record.cases = record.cases.filter(item => item.caseRef !== 'eval:metamorphic:order-b');
  redigest(record);
  assert(ids(record).includes('metamorphic_pair_missing'));
});

test('metamorphic members preserve semantic digest', () => {
  const record = clone(load());
  record.cases.find(
    item => item.caseRef === 'eval:metamorphic:order-b',
  ).signals.semanticProjectionDigest = `sha256:${'0'.repeat(64)}`;
  redigest(record);
  assert(ids(record).includes('metamorphic_semantic_drift'));
});

test('stale integrity is rejected', () => {
  const record = clone(load());
  record.corpusRef = 'evaluation-corpus:artifact-architecture:r2';
  assert(ids(record).includes('integrity_digest_mismatch'));
});
