#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validate: validateContract } = require('./check_human_decision_loop.cjs');
const validate = record => validateContract(record, { observedAt: '2026-08-19T11:00:00Z' });

const examplePath = path.resolve(__dirname, '../examples/human-decision-loop.example.json');
const base = JSON.parse(fs.readFileSync(examplePath, 'utf8'));
const profile = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../profiles/material-human-decision.profile.json'),
    'utf8',
  ),
);
const compatibility = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../fixtures/compatibility-fixtures.json'), 'utf8'),
);
const copy = () => JSON.parse(JSON.stringify(base));
const setNoDecisionOutcome = record => {
  record.resume.outcomeJoin.status = 'not_applicable';
  record.resume.outcomeJoin.receipt = null;
  record.resume.outcomeJoin.decisionRef = null;
  record.resume.outcomeJoin.understandingAssessment.disposition = 'ready';
  record.resume.outcomeJoin.understandingAssessment.requiredUnknownRefs = [];
  record.resume.outcomeJoin.understandingAssessment.evidenceRefs = [
    'evidence:terminal-no-decision-observed',
  ];
};

assert.equal(validate(copy()).valid, true, 'canonical example must pass');
assert.deepEqual(
  profile.purposeProfiles.map(item => item.purpose).sort(),
  ['acceptance', 'acknowledgement', 'approval', 'consent', 'exception', 'review', 'selection'],
  'material profile must keep every decision purpose distinct',
);

const incompatible = copy();
incompatible.decision.result = 'acknowledged';
assert.equal(validate(incompatible).valid, false, 'purpose/result mismatch must fail');

const authority = copy();
authority.decision.result = 'approved';
authority.decision.authorityReceipt = null;
assert.equal(validate(authority).valid, false, 'affirmative result without authority must fail');

const stale = copy();
stale.decision.subjectDigest = `sha256:${'9'.repeat(64)}`;
assert.equal(validate(stale).valid, false, 'changed subject binding must fail');

const activation = copy();
activation.resume.activationPerformed = true;
assert.equal(validate(activation).valid, false, 'HITL receipt cannot activate a successor');

const sensitive = copy();
sensitive.request.transcript = 'private response';
assert.equal(validate(sensitive).valid, false, 'raw interaction field must fail');

const silence = copy();
silence.request.state = 'timed_out';
assert.equal(validate(silence).valid, false, 'timeout cannot retain an affirmative decision');

const mandatory = copy();
mandatory.request.rubricDisposition.eligible = false;
mandatory.request.rubricDisposition.mandatoryFailureRefs = ['criterion:safety'];
assert.equal(
  validate(mandatory).valid,
  false,
  'human preference cannot compensate for a mandatory failure',
);

const misleading = copy();
misleading.request.decisionUsability.verification = 'fail';
assert.equal(
  validate(misleading).valid,
  false,
  'unverifiable recommendation cannot support affirmation',
);

const fatigue = copy();
fatigue.request.decisionUsability.workload = 'unknown';
assert.equal(
  validate(fatigue).valid,
  false,
  'reviewer fatigue or unknown workload must keep material decision held',
);

const inaccessible = copy();
inaccessible.request.decisionUsability.accessibility = 'fail';
assert.equal(
  validate(inaccessible).valid,
  false,
  'inaccessible interaction cannot support affirmation',
);

const conflict = copy();
conflict.request.decisionUsability.reviewerConflict = 'unresolved';
assert.equal(
  validate(conflict).valid,
  false,
  'conflicting reviewer evidence cannot be collapsed to affirmation',
);

const correction = copy();
correction.status = 'corrected';
assert.equal(validate(correction).valid, false, 'correction needs explicit lineage');

const consumer = copy();
consumer.compatibilityConsumers.pop();
assert.equal(validate(consumer).valid, false, 'three distinct consumer mappings are required');

const rejected = copy();
rejected.decision.result = 'denied';
rejected.decision.authorityReceipt = null;
assert.equal(validate(rejected).valid, true, 'typed denial must remain a valid terminal decision');

const noAnswer = copy();
noAnswer.request.state = 'timed_out';
noAnswer.decision = null;
noAnswer.resume.decisionRef = null;
noAnswer.resume.state = 'held';
setNoDecisionOutcome(noAnswer);
assert.equal(
  validate(noAnswer).valid,
  true,
  'timeout must remain a valid non-affirmative held result',
);

const unavailable = copy();
unavailable.request.purpose = 'review';
unavailable.decision.purpose = 'review';
unavailable.decision.result = 'unable_to_review';
unavailable.decision.authorityReceipt = null;
assert.equal(validate(unavailable).valid, true, 'review unavailability must remain typed');

const corrected = copy();
corrected.status = 'corrected';
corrected.decision.correctionOf = 'human-decision:release-risk-r3';
assert.equal(validate(corrected).valid, true, 'correction with exact lineage must pass');

const badLatestSafeTime = copy();
badLatestSafeTime.request.activation.latestSafeDecisionAt = '2026-08-19T08:59:00Z';
assert.equal(validate(badLatestSafeTime).valid, false, 'last responsible point must be in-window');

const duplicateConsumer = copy();
duplicateConsumer.compatibilityConsumers.push({
  ...duplicateConsumer.compatibilityConsumers[0],
  mappingRef: 'mapping:duplicate-six-mode/v1',
});
assert.equal(validate(duplicateConsumer).valid, false, 'consumer ownership mapping must be unique');

const missingLimit = copy();
missingLimit.decision.limitations = [];
assert.equal(validate(missingLimit).valid, false, 'narrowed result needs explicit limitations');

const rawLimitation = copy();
rawLimitation.decision.limitations = ['raw medical condition: example'];
assert.equal(validate(rawLimitation).valid, false, 'limitations must be opaque managed references');

const plainSensitiveLimitation = copy();
plainSensitiveLimitation.decision.limitations = ['limitation:credential'];
assert.equal(
  validate(plainSensitiveLimitation).valid,
  false,
  'opaque syntax must not hide plain sensitive meaning',
);

const encodedSensitiveLimitation = copy();
encodedSensitiveLimitation.decision.limitations = ['limitation:Y3JlZGVudGlhbA'];
assert.equal(
  validate(encodedSensitiveLimitation).valid,
  false,
  'opaque syntax must not hide base64-encoded sensitive meaning',
);

const staleObservation = copy();
assert.equal(
  validateContract(staleObservation, { observedAt: '2026-08-21T11:00:00Z' }).valid,
  false,
  'an affirmative receipt cannot be reused after its validity window',
);

const unboundAuthority = copy();
unboundAuthority.decision.authorityReceipt.subjectDigest = `sha256:${'0'.repeat(64)}`;
assert.equal(validate(unboundAuthority).valid, false, 'authority must bind the exact subject');

assert.equal(
  validateContract(copy()).valid,
  false,
  'freshness validation requires an explicit observation time',
);

const wrongNoAnswer = copy();
wrongNoAnswer.request.state = 'timed_out';
wrongNoAnswer.request.noAnswerDisposition = 'cancel';
wrongNoAnswer.decision = null;
wrongNoAnswer.resume.decisionRef = null;
wrongNoAnswer.resume.state = 'held';
setNoDecisionOutcome(wrongNoAnswer);
assert.equal(validate(wrongNoAnswer).valid, false, 'no-answer resume must follow declared policy');

const appealed = copy();
appealed.status = 'appealed';
appealed.decision.appealRef = 'appeal:release-risk-r4';
appealed.resume.state = 'held';
assert.equal(validate(appealed).valid, true, 'appeal with exact lineage must remain held');

const unheldAppeal = copy();
unheldAppeal.status = 'appealed';
unheldAppeal.decision.appealRef = 'appeal:release-risk-r4';
assert.equal(validate(unheldAppeal).valid, false, 'appeal cannot retain successor re-evaluation');

const revoked = copy();
revoked.status = 'revoked';
revoked.resume.state = 'invalidated';
assert.equal(
  validate(revoked).valid,
  true,
  'revocation must preserve history and invalidate reuse',
);

const expiredRecord = copy();
expiredRecord.status = 'expired';
expiredRecord.request.state = 'expired';
expiredRecord.request.noAnswerDisposition = 'expire';
expiredRecord.decision = null;
expiredRecord.resume.decisionRef = null;
expiredRecord.resume.state = 'invalidated';
setNoDecisionOutcome(expiredRecord);
assert.equal(
  validate(expiredRecord).valid,
  true,
  'expiry must remain non-decisional and invalidated',
);

assert.equal(
  compatibility.schemaVersion,
  'human-decision-compatibility-fixtures/v1',
  'compatibility corpus must remain versioned',
);
assert.deepEqual(
  [...new Set(compatibility.cases.map(item => item.consumer))].sort(),
  ['engineering_gate', 'loop_architecture_hold_resolution', 'six_mode_hitl_feedback'],
  'six-mode, engineering-gate, and Loop Architecture hold fixtures are required',
);
assert.equal(
  compatibility.cases.every(
    item =>
      ['no_answer', 'terminal_decision'].includes(item.caseKind) &&
      item.preservesOriginalOwner &&
      item.authorityEffect === 'none' &&
      item.activationPerformed === false,
  ),
  true,
  'compatibility mappings must retain the source owner without activation authority',
);
assert.equal(
  compatibility.cases
    .filter(item => item.caseKind === 'no_answer')
    .every(item => item.normalizedResult === null && item.resumeDisposition === 'held'),
  true,
  'silence and timeout fixtures must remain non-affirmative and held',
);

const wrongHumanConsumer = copy();
wrongHumanConsumer.request.humanAgent.subjectRef = 'human-agent:other-owner';
assert.equal(validate(wrongHumanConsumer).valid, false, 'human agent must match support consumer');

const staleUserSupport = copy();
staleUserSupport.request.userSupportDelivery.expiresAt = '2026-08-19T10:30:00Z';
assert.equal(validate(staleUserSupport).valid, false, 'stale user support cannot back a decision');

const requestMeaningMismatch = copy();
requestMeaningMismatch.request.requestSemanticHandoff.acknowledgedContextDigest = `sha256:${'0'.repeat(64)}`;
assert.equal(
  validate(requestMeaningMismatch).valid,
  false,
  'request acknowledgement must bind exact meaning',
);

const teamContextConflict = copy();
teamContextConflict.decision.understandingFeedback.teamContextConflictRefs = [
  'conflict:individual-team-release-intent',
];
assert.equal(
  validate(teamContextConflict).valid,
  false,
  'team context conflict blocks affirmation',
);

const missingOutcomeJoin = copy();
missingOutcomeJoin.resume.outcomeJoin.decisionRef = 'human-decision:other';
assert.equal(validate(missingOutcomeJoin).valid, false, 'outcome join must bind exact decision');

process.stdout.write('human-decision-loop contract tests: 42 passed\n');
