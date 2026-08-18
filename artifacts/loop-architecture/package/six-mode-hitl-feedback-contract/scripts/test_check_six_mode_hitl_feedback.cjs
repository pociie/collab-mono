#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { checkFeedback, computedDigest } = require('./check_six_mode_hitl_feedback.cjs');

const EXAMPLE = path.resolve(__dirname, '../examples/six-mode-hitl-feedback.example.json');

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
  return checkFeedback(record).map(item => item.id);
}

test('valid sanitized HITL feedback candidate is accepted', () => {
  assert.deepEqual(checkFeedback(loadExample()), []);
});

test('feedback predecessor is the completed engineering rubric plan', () => {
  const record = loadExample();
  assert.equal(record.predecessor.planRef, 'plan:engineering-decision-rubric-governance');
  assert.equal(
    record.predecessor.phaseRef,
    'phase:50-independent-validation-and-report-only-adoption',
  );
  assert.equal(record.predecessor.state, 'completed_and_settled');
});

test('authority or runtime promotion is rejected by schema', () => {
  const record = clone(loadExample());
  record.authorityEffect = 'grant';
  record.decisionBoundary.runtimeIntegrationAuthorized = true;
  redigest(record);
  assert.ok(ids(record).includes('schema'));
});

test('tracked absolute local locators are rejected', () => {
  const record = clone(loadExample());
  record.request.impactStatementRef = '/Users/example/private-answer';
  redigest(record);
  assert.ok(ids(record).includes('absolute_local_path'));
});

test('duplicate semantic questions are rejected', () => {
  const record = clone(loadExample());
  const copy = clone(record.request.questions[0]);
  copy.questionId = 'question:duplicate-intent';
  copy.questionRef = 'private-question:duplicate-intent';
  record.request.questions.push(copy);
  record.request.maxQuestions = 4;
  redigest(record);
  assert.ok(ids(record).includes('duplicate_question_fingerprint'));
});

test('semantic question fingerprints are invariant to target and gap ref order', () => {
  const record = clone(loadExample());
  record.request.questions[0].targetRefs.push('case:second-equivalent-target');
  record.request.questions[0].sourceGapRefs.push('gap:second-equivalent-source');
  const copy = clone(record.request.questions[0]);
  copy.questionId = 'question:duplicate-reordered-intent';
  copy.questionRef = 'private-question:duplicate-reordered-intent';
  copy.targetRefs.reverse();
  copy.sourceGapRefs.reverse();
  record.request.questions.push(copy);
  record.request.maxQuestions = 4;
  redigest(record);
  assert.ok(ids(record).includes('duplicate_question_fingerprint'));
});

test('answered response requires exact question selection coverage', () => {
  const record = clone(loadExample());
  record.response.answeredQuestionIds.pop();
  redigest(record);
  assert.ok(ids(record).includes('answered_selection_mismatch'));
});

test('selection cannot invent an answer outside the question contract', () => {
  const record = clone(loadExample());
  record.response.selections[0].answerIds = ['answer:invented'];
  redigest(record);
  assert.ok(ids(record).includes('answer_not_allowed'));
});

test('declined response cannot retain selections', () => {
  const record = clone(loadExample());
  record.response.state = 'declined';
  redigest(record);
  assert.ok(ids(record).includes('inactive_response_has_answers'));
});

test('material questions require a separate HITL decision packet', () => {
  const record = clone(loadExample());
  record.request.questions[0].decisionScope = 'policy_values';
  redigest(record);
  assert.ok(ids(record).includes('material_decision_packet_not_required'));

  record.application.decisionPacketRequired = true;
  redigest(record);
  assert.ok(ids(record).includes('material_decision_packet_missing'));
});

test('feedback must create a new immutable case-set revision', () => {
  const record = clone(loadExample());
  record.application.proposedCaseSetRevision = record.target.caseSetRevision;
  redigest(record);
  assert.ok(ids(record).includes('baseline_mutation_attempt'));
});

test('partial accepted-outcome joins suppress metrics', () => {
  const record = clone(loadExample());
  record.calibration.metricIds = ['quality.routing.accepted-outcome'];
  redigest(record);
  assert.ok(ids(record).includes('metric_without_exact_join'));
});

test('eligible calibration population requires an exact complete join', () => {
  const record = clone(loadExample());
  record.calibration.populationStatus = 'eligible';
  redigest(record);
  assert.ok(ids(record).includes('eligible_population_without_exact_join'));
});

test('declined consent cannot retain data or propose a candidate', () => {
  const record = clone(loadExample());
  record.privacy.collectionConsent = 'declined';
  redigest(record);
  const findings = ids(record);
  assert.ok(findings.includes('consent_boundary_violation'));
  assert.ok(findings.includes('consent_application_violation'));
});

test('predecessor completion and settlement are mandatory', () => {
  const record = clone(loadExample());
  record.predecessor.state = 'completed';
  redigest(record);
  assert.ok(ids(record).includes('schema'));
});

test('feedback requires a separately selected eligible follow-up loop', () => {
  const record = clone(loadExample());
  delete record.loopSelection.planSelectionDecisionRef;
  redigest(record);
  assert.ok(ids(record).includes('schema'));
});

test('primary goal must be represented by impacted goals', () => {
  const record = clone(loadExample());
  record.loopSelection.impactedGoalIds = ['mode_routing_quality'];
  redigest(record);
  assert.ok(ids(record).includes('primary_goal_not_impacted'));
});

test('feedback classifications remain inside selected goal surfaces', () => {
  const record = clone(loadExample());
  record.loopSelection.primaryGoalId = 'accepted_outcome_calibration';
  record.loopSelection.impactedGoalIds = ['accepted_outcome_calibration'];
  redigest(record);
  assert.ok(ids(record).includes('classification_outside_selected_goal'));
});

test('questions remain inside selected primary or impacted goals', () => {
  const record = clone(loadExample());
  record.request.questions[0].goalId = 'loop_contract_improvement';
  redigest(record);
  assert.ok(ids(record).includes('question_outside_selected_goal'));
});

test('candidate changes only the selected primary goal surface', () => {
  const record = clone(loadExample());
  record.application.candidateGoalId = 'mode_routing_quality';
  redigest(record);
  assert.ok(ids(record).includes('candidate_goal_mismatch'));
});

test('feedback cannot claim direct successor activation', () => {
  const record = clone(loadExample());
  record.loopSelection.successorActivation = 'phase-10';
  redigest(record);
  assert.ok(ids(record).includes('schema'));
});

test('canonical integrity detects tampering', () => {
  const record = clone(loadExample());
  record.feedback.classifications[0].disposition = 'confirm';
  assert.ok(ids(record).includes('integrity_digest_mismatch'));
});
