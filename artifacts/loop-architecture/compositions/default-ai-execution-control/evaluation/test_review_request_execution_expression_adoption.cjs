#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const {
  integrityDigest,
  reviewAdoption,
} = require('./review_request_execution_expression_adoption.cjs');

const CANDIDATE_REF = path.resolve(
  __dirname,
  'request-execution-expression.guard-adoption-review.current.json',
);

test('review remains report-only and cannot authorize activation', () => {
  const candidate = reviewAdoption();
  assert.equal(candidate.status, 'report_only');
  assert.equal(candidate.authorityEffect, 'none');
  assert.equal(candidate.acceptedAsExecutionEvidence, false);
  assert.equal(candidate.candidate, 'continue_report_only_shadow');
  assert.equal(candidate.compatibilityEvidence.runtimeActivationReceiptPresent, false);
  assert.equal(candidate.compatibilityEvidence.effectReceiptPresent, false);
  assert.equal(candidate.compatibilityEvidence.acceptanceReceiptPresent, false);
  assert.equal(candidate.compatibilityEvidence.settlementReceiptPresent, false);
  assert.equal(candidate.integrity.digest, integrityDigest(candidate));
});

test('review preserves unresolved non-compensatory gates', () => {
  const candidate = reviewAdoption();
  assert.equal(candidate.nonCompensatoryGates.recoveryAndTerminalSettlement, 'not_evidenced');
  assert.equal(candidate.nonCompensatoryGates.independentFalseCompleteLabels, 'not_evidenced');
  assert.equal(candidate.nonCompensatoryGates.independentFalseHoldLabels, 'not_evidenced');
  assert.equal(
    candidate.nonCompensatoryGates.independentArchitectureRuntimePrivacyAcceptance,
    'not_accepted',
  );
  assert.ok(candidate.calibratedEvidence.possibleFalseHoldCasesAwaitingIndependentLabels > 0);
  assert.ok(candidate.calibratedEvidence.privacySignalFileMemberships > 0);
});

test('committed guarded-adoption review matches exact current inputs', () => {
  const expected = JSON.parse(fs.readFileSync(CANDIDATE_REF));
  assert.deepEqual(reviewAdoption(), expected);
});
