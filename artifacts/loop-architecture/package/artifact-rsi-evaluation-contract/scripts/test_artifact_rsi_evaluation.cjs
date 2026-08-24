#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const {
  PATHS,
  catalogFindings,
  computedDigest,
  derivedDecision,
  evaluationFindings,
} = require('./check_artifact_rsi_evaluation.cjs');

function load(filePath = PATHS.example) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function clone(value = load()) {
  return structuredClone(value);
}

function reseal(record) {
  record.integrity.digest = computedDigest(record);
  return record;
}

function ids(record) {
  return evaluationFindings(record).map(finding => finding.id);
}

function metric(record, id) {
  return record.metricEvaluations.find(item => item.componentMetricId === id);
}

function observe(item, baseline, candidate, denominator = 10, evidenceLevel = 'E3') {
  item.baseline = {
    status: 'observed',
    value: baseline,
    numerator: baseline * denominator,
    denominator,
    windowRef: 'window:baseline',
    evidenceRefs: ['evidence:baseline'],
  };
  item.candidate = {
    status: 'observed',
    value: candidate,
    numerator: candidate * denominator,
    denominator,
    windowRef: 'window:candidate',
    evidenceRefs: ['evidence:candidate'],
  };
  const absolute = candidate - baseline;
  item.delta = {
    status: 'computed',
    absolute,
    relative: baseline === 0 ? null : absolute / baseline,
    interval: null,
  };
  item.evidenceLevel = evidenceLevel;
  item.outcomeState =
    evidenceLevel === 'E3'
      ? item.direction === 'increase'
        ? absolute > 0
          ? 'improved'
          : absolute < 0
            ? 'regressed'
            : 'unchanged'
        : item.direction === 'decrease'
          ? absolute < 0
            ? 'improved'
            : absolute > 0
              ? 'regressed'
              : 'unchanged'
          : 'observed_only'
      : 'observed_only';
  item.acceptedOutcomeJoin = 'complete';
  item.evidenceRefs = ['evidence:paired-workload'];
  item.limitations = [];
  return item;
}

function configureComparativePlan(record) {
  record.measurementPlan.designId = 'shadow_replay';
  record.measurementPlan.claimCeiling = 'comparative';
  record.measurementPlan.baselineWindowRef = 'window:baseline';
  record.measurementPlan.candidateWindowRef = 'window:candidate';
  record.measurementPlan.workloadIdentityRef = 'workload:frozen-holdout';
  record.measurementPlan.baselineSampleSize = 10;
  record.measurementPlan.candidateSampleSize = 10;
  return record;
}

test('current record is structurally valid and honestly requires context', () => {
  const record = load();
  assert.deepEqual(evaluationFindings(record), []);
  assert.equal(record.decision.disposition, 'require_context');
  assert.equal(record.authorityEffect, 'none');
});

test('catalog covers every one of the 40 current profile metrics', () => {
  const catalog = load(PATHS.catalog);
  assert.deepEqual(catalogFindings(catalog), []);
  assert.equal(catalog.componentMetricSemantics.length, 40);
});

test('closed schema rejects an unknown property', () => {
  const record = clone();
  record.unexpected = true;
  assert(ids(record).includes('schema'));
});

test('aggregate score fields are explicitly prohibited', () => {
  const record = clone();
  record.totalScore = 1;
  assert(ids(record).includes('aggregate_score_prohibited'));
});

test('stale catalog and subject digests are rejected', () => {
  const record = clone();
  record.bindings.evaluationCatalog.digest = `sha256:${'a'.repeat(64)}`;
  record.subject.artifactDigest = `sha256:${'b'.repeat(64)}`;
  reseal(record);
  const result = ids(record);
  assert(result.includes('binding_digest_mismatch'));
  assert(result.includes('subject_digest_mismatch'));
});

test('a missing profile metric cannot be hidden by the remaining metrics', () => {
  const record = clone();
  record.metricEvaluations.pop();
  record.decision = derivedDecision(record);
  reseal(record);
  assert(ids(record).includes('profile_metric_coverage_mismatch'));
});

test('metric role, direction, unit and countermetrics are catalog-bound', () => {
  const record = clone();
  const target = metric(record, 'false_positive');
  target.role = 'primary_outcome';
  target.direction = 'increase';
  target.unit = 'count';
  target.countermetricRefs = ['migration_breakage'];
  record.decision = derivedDecision(record);
  reseal(record);
  const result = ids(record);
  assert(result.includes('metric_semantics_mismatch'));
  assert(result.includes('countermetric_mismatch'));
});

test('zero denominator cannot be represented as zero performance', () => {
  const record = clone();
  const target = metric(record, 'false_positive');
  observe(target, 0.1, 0, 10);
  target.candidate.denominator = 0;
  target.candidate.numerator = 0;
  target.candidate.value = 0;
  record.decision = derivedDecision(record);
  reseal(record);
  assert(ids(record).includes('zero_or_missing_denominator'));
});

test('delta arithmetic is recomputed instead of trusted', () => {
  const record = clone();
  const target = metric(record, 'false_positive');
  observe(target, 0.2, 0.1);
  target.delta.absolute = -0.5;
  record.decision = derivedDecision(record);
  reseal(record);
  assert(ids(record).includes('delta_arithmetic_mismatch'));
});

test('descriptive evidence cannot claim comparative improvement', () => {
  const record = clone();
  const target = metric(record, 'false_positive');
  observe(target, 0.2, 0.1, 10, 'E2');
  target.outcomeState = 'improved';
  record.decision = derivedDecision(record);
  reseal(record);
  const result = ids(record);
  assert(result.includes('metric_outcome_mismatch'));
  assert(result.includes('evidence_below_metric_minimum'));
});

test('perspective state is derived from every mandatory criterion', () => {
  const record = clone();
  record.perspectiveEvaluations.find(item => item.perspectiveId === 'operation').state =
    'supported';
  reseal(record);
  assert(ids(record).includes('perspective_state_mismatch'));
});

test('one guardrail regression blocks a favorable primary outcome', () => {
  const record = configureComparativePlan(clone());
  observe(metric(record, 'deterministic_replay'), 0.8, 0.9);
  observe(metric(record, 'false_positive'), 0.1, 0.2);
  record.decision = derivedDecision(record);
  reseal(record);
  assert.equal(record.decision.primaryOutcomeState, 'improved');
  assert.equal(record.decision.protectedGuardrailState, 'regressed');
  assert.equal(record.decision.disposition, 'blocked');
  assert.deepEqual(evaluationFindings(record), []);
});

test('a static design cannot emit a comparative metric claim', () => {
  const record = clone();
  observe(metric(record, 'false_positive'), 0.2, 0.1);
  record.decision = derivedDecision(record);
  reseal(record);
  assert(ids(record).includes('metric_claim_exceeds_plan'));
});

test('decision fields cannot be manually promoted', () => {
  const record = clone();
  record.decision.disposition = 'eligible_report_only';
  record.decision.reasonCodes = ['bounded_improvement_evidence_complete'];
  reseal(record);
  assert(ids(record).includes('decision_mismatch'));
});

test('material evaluation roles cannot collapse onto one owner', () => {
  const record = clone();
  record.roleBindings.effectOwnerRef = record.roleBindings.evaluatorRef;
  reseal(record);
  assert(ids(record).includes('role_separation_violation'));
});

test('canonical integrity detects an unsealed mutation', () => {
  const record = clone();
  record.limitations.push('unsealed mutation');
  assert(ids(record).includes('integrity_digest_mismatch'));
});
