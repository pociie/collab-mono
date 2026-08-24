#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const {
  PATHS,
  checkAssessment,
  computedDigest,
} = require('./check_knowledge_lifecycle_rubric.cjs');

function fixture() {
  return JSON.parse(fs.readFileSync(PATHS.example, 'utf8'));
}

function seal(value) {
  value.integrity.digest = computedDigest(value);
  return value;
}

function codes(value) {
  return new Set(checkAssessment(seal(value)).map(item => item.id));
}

test('accepts the exact report-only pre-publication fixture', () => {
  assert.deepEqual(checkAssessment(fixture()), []);
});

test('detects stale target, profile, and metric bindings', () => {
  const value = fixture();
  value.target.targetDigest = `sha256:${'0'.repeat(64)}`;
  value.rubricResolution.profileDigest = `sha256:${'1'.repeat(64)}`;
  value.rubricResolution.metricCatalogDigest = `sha256:${'2'.repeat(64)}`;
  const result = codes(value);
  assert(result.has('target_digest_stale'));
  assert(result.has('profile_binding_stale'));
  assert(result.has('metric_catalog_binding_stale'));
});

test('does not permit a stage criterion or protected union to be weakened', () => {
  const value = fixture();
  value.rubricResolution.activeCriterionIds.pop();
  value.rubricResolution.protectedUnionCriterionIds.pop();
  const result = codes(value);
  assert(result.has('active_criterion_set_invalid'));
  assert(result.has('protected_union_weakened'));
});

test('requires task criteria to use bound bases and bounded expiry', () => {
  const value = fixture();
  value.rubricResolution.taskCriteria[0].basisRefs = ['unknown:basis'];
  value.rubricResolution.taskCriteria[0].expiresAt = '2027-01-01T00:00:00Z';
  const result = codes(value);
  assert(result.has('task_criterion_basis_invalid'));
  assert(result.has('task_criterion_expiry_invalid'));
});

test('derives blocked and requires the quarantine route for mandatory failure', () => {
  const value = fixture();
  value.criterionResults[0].anchor = 'fails_mandatory';
  value.decision.disposition = 'blocked';
  const result = codes(value);
  assert(result.has('blocked_route_invalid'));
});

test('rejects complete semantic anchors below their evidence floor', () => {
  const value = fixture();
  const independent = value.criterionResults.find(
    item => item.criterionId === 'knowledge.independent_review',
  );
  independent.anchor = 'supported';
  independent.evidenceLevel = 'E1';
  independent.evidenceRefs = ['evidence:weak-review'];
  value.decision.disposition = 'eligible_report_only';
  value.decision.recommendation = 'publication_candidate';
  const result = codes(value);
  assert(result.has('criterion_evidence_below_floor'));
  assert(result.has('decision_disposition_invalid'));
});

test('rejects stage-incompatible recommendations', () => {
  const value = fixture();
  value.decision.recommendation = 'knowledge_change_candidate';
  assert(codes(value).has('stage_route_invalid'));
});

test('does not let an eligible result retain a request-context route', () => {
  const value = fixture();
  const independent = value.criterionResults.find(
    item => item.criterionId === 'knowledge.independent_review',
  );
  independent.anchor = 'independently_verified';
  independent.evidenceLevel = 'E2';
  independent.evidenceRefs = ['evidence:independent-review'];
  value.decision.disposition = 'eligible_report_only';
  assert(codes(value).has('eligible_route_invalid'));
});

test('rejects aggregate scoring and sensitive fields even before semantic use', () => {
  const value = fixture();
  value.totalScore = 99;
  value.privateReasoning = 'do not retain';
  const result = codes(value);
  assert(result.has('aggregate_score_prohibited'));
  assert(result.has('sensitive_field_prohibited'));
});

test('requires typed unavailable observations and valid observed ratios', () => {
  const value = fixture();
  value.observations[0].value = 0;
  value.observations.push({
    metricId: 'knowledge.context.facet_coverage',
    status: 'observed',
    value: 1,
    numerator: 1,
    denominator: 0,
    unit: 'ratio',
    populationRef: 'population:one',
    windowRef: 'window:one',
    evidenceRefs: ['evidence:one'],
    limitationRefs: [],
  });
  const result = codes(value);
  assert(result.has('unavailable_observation_invalid'));
  assert(result.has('ratio_observation_invalid'));
});

test('requires role separation for high-risk assessment', () => {
  const value = fixture();
  value.roles.effectOwnerRef = value.roles.publicationOwnerRef;
  assert(codes(value).has('material_role_separation_invalid'));
});

test('schema prevents automatic publication and context-use effects', () => {
  const value = fixture();
  value.decision.automaticPublication = true;
  value.decision.automaticContextUse = true;
  assert(codes(value).has('assessment_schema'));
});
