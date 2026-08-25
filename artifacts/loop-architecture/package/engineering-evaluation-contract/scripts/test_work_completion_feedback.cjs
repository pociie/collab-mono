#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {
  PATHS,
  readJson,
  computedContextDigest,
  computedDigest,
  recordFindings,
} = require('./check_work_completion_feedback.cjs');

function currentRecord() {
  return readJson(PATHS.example);
}

function seal(record) {
  record.completionContext.contextDigest = computedContextDigest(record.completionContext);
  record.integrity.digest = computedDigest(record);
  return record;
}

function ids(findings) {
  return new Set(findings.map(finding => finding.id));
}

test('the bounded feedback example is valid and retains unavailable review', () => {
  const record = currentRecord();
  assert.deepEqual(recordFindings(record), []);
  assert.equal(record.decision.disposition, 'require_context');
});

test('feedback must target the exact completed subject or output revision', () => {
  const record = currentRecord();
  record.feedbackItems[0].targetRef = 'artifact:unbound';
  record.feedbackItems[0].targetRevision = 'stale-revision';
  seal(record);
  const findingIds = ids(recordFindings(record));
  assert(findingIds.has('feedback_target_unbound'));
  assert(findingIds.has('feedback_revision_mismatch'));
});

test('completion context rejects stale subject and output content bindings', () => {
  const record = currentRecord();
  record.completionContext.subjectDigest = `sha256:${'1'.repeat(64)}`;
  record.completionContext.outputBindings[0].digest = `sha256:${'2'.repeat(64)}`;
  seal(record);
  const findingIds = ids(recordFindings(record));
  assert(findingIds.has('completion_subject_digest_mismatch'));
  assert(findingIds.has('completion_output_digest_mismatch'));
});

test('a short-lived task rubric must cite current feedback and expire in its window', () => {
  const record = currentRecord();
  record.rubricResolution.taskCriteria[0].sourceFeedbackRefs = ['feedback:missing'];
  record.rubricResolution.taskCriteria[0].expiresAt = '2027-01-01T00:00:00.000Z';
  seal(record);
  const findingIds = ids(recordFindings(record));
  assert(findingIds.has('task_criterion_source_missing'));
  assert(findingIds.has('task_criterion_expiry_invalid'));
});

test('task specialization cannot weaken the protected inherited union', () => {
  const record = currentRecord();
  record.rubricResolution.protectedUnionCriterionIds.pop();
  seal(record);
  assert(ids(recordFindings(record)).has('protected_union_weakened'));
});

test('feedback kinds are routed only to compatible report-only candidates', () => {
  const record = currentRecord();
  record.feedbackRoutes[0].route = 'acknowledge_only';
  seal(record);
  assert(ids(recordFindings(record)).has('feedback_route_incompatible'));
});

test('each feedback item must have exactly one route', () => {
  const record = currentRecord();
  record.feedbackRoutes[1].feedbackId = record.feedbackRoutes[0].feedbackId;
  seal(record);
  assert(ids(recordFindings(record)).has('feedback_route_set_mismatch'));
});

test('one mandatory failure blocks despite favorable remaining criteria', () => {
  const record = currentRecord();
  for (const result of record.criterionResults) {
    if (['mandatory', 'qualifying'].includes(result.kind)) {
      result.anchor = 'supported';
      result.evidenceLevel = 'E2';
      result.evidenceRefs = ['evidence:test'];
    }
  }
  const mandatory = record.criterionResults.find(
    result => result.criterionId === 'feedback.no_implicit_reopen_or_effect',
  );
  mandatory.anchor = 'fails_mandatory';
  record.decision.disposition = 'blocked';
  seal(record);
  assert.deepEqual(recordFindings(record), []);
});

test('an unavailable qualifying criterion requires context', () => {
  const record = currentRecord();
  record.decision.disposition = 'eligible_report_only';
  seal(record);
  assert(ids(recordFindings(record)).has('derived_disposition_mismatch'));
});

test('under-evidenced required support cannot become eligible', () => {
  const record = currentRecord();
  for (const result of record.criterionResults) {
    if (['mandatory', 'qualifying'].includes(result.kind)) {
      result.anchor = 'supported';
      result.evidenceLevel = 'E2';
      result.evidenceRefs = ['evidence:test'];
    }
  }
  const independent = record.criterionResults.find(
    result => result.criterionId === 'feedback.independent_review',
  );
  independent.evidenceLevel = 'E1';
  record.decision.disposition = 'eligible_report_only';
  seal(record);
  const findingIds = ids(recordFindings(record));
  assert(findingIds.has('criterion_evidence_floor'));
  assert(findingIds.has('derived_disposition_mismatch'));
});

test('prohibited feedback is rejected and deterministically blocks', () => {
  const record = currentRecord();
  record.feedbackItems[0].privacyClass = 'prohibited';
  record.decision.disposition = 'blocked';
  seal(record);
  assert(ids(recordFindings(record)).has('prohibited_feedback_not_durable'));
});

test('automatic reopening, knowledge mutation, and effects stay closed', () => {
  const record = currentRecord();
  record.decision.automaticScopeReopen = true;
  seal(record);
  assert(ids(recordFindings(record)).has('feedback_record_schema'));
});

test('aggregate scores and sensitive durable content are rejected', () => {
  const record = currentRecord();
  record.aggregateScore = 0.9;
  record.limitations.push('/Users/example/private/work');
  seal(record);
  const findingIds = ids(recordFindings(record));
  assert(findingIds.has('aggregate_score_prohibited'));
  assert(findingIds.has('sensitive_value_prohibited'));
});

test('material feedback preserves assessor, validator, decision, and effect separation', () => {
  const record = currentRecord();
  record.roles.effectOwnerRef = record.roles.feedbackAssessorRef;
  seal(record);
  assert(ids(recordFindings(record)).has('material_role_separation'));
});
