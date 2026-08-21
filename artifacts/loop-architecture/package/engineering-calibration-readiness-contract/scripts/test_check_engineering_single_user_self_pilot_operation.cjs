#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validate } = require('./check_engineering_single_user_self_pilot_operation.cjs');

const exampleRoot = path.resolve(__dirname, '../examples');
const planContent = fs.readFileSync(
  path.join(exampleRoot, 'engineering-representative-calibration-plan.example.json'),
);
const plan = JSON.parse(planContent.toString('utf8'));
const runContent = fs.readFileSync(
  path.join(exampleRoot, 'engineering-representative-calibration-run.example.json'),
);
const run = JSON.parse(runContent.toString('utf8'));
const operation = JSON.parse(
  fs.readFileSync(
    path.join(exampleRoot, 'engineering-single-user-self-pilot-operation.example.json'),
    'utf8',
  ),
);
const copy = value => JSON.parse(JSON.stringify(value));

function valid(record) {
  return validate(record, plan, planContent, run, runContent).valid;
}

function authorized(record) {
  record.status = 'authorized_not_started';
  record.managedRecordEnvironment.configurationStatus = 'verified';
  record.custodyVerification.decision = 'passed';
  record.custodyVerification.verifierRef = 'verifier:distinct-custody-verifier';
  record.custodyVerification.assignmentEvidenceRef = 'assignment:distinct-verifier';
  record.custodyVerification.relationshipEvidenceRef = 'relationship:no-co-role-or-conflict';
  record.custodyVerification.readinessFindingRef = 'finding:collection-readiness';
  record.custodyVerification.readinessFindingDigest = `sha256:${'4'.repeat(64)}`;
  record.custodyVerification.verificationEvidenceRef = 'evidence:custody-verification';
  record.custodyVerification.verificationEvidenceDigest = `sha256:${'1'.repeat(64)}`;
  record.custodyVerification.verifiedAt = '2026-08-21T00:00:00Z';
  for (const check of record.custodyVerification.checks) {
    check.status = 'pass';
    check.evidenceRefs = [`evidence:custody-${check.id}`];
    check.limitationRefs = [];
  }
  record.collectionAuthorizationCandidate.decision = 'authorized';
  record.collectionAuthorizationCandidate.decisionEvidenceRef =
    'evidence:collection-owner-decision';
  record.collectionAuthorizationCandidate.decisionEvidenceDigest = `sha256:${'2'.repeat(64)}`;
  record.collectionAuthorizationCandidate.decidedAt = '2026-08-21T01:00:00Z';
  record.collectionAuthorizationCandidate.validUntil = '2026-09-18T01:00:00Z';
  return record;
}

assert.equal(valid(operation), true, 'canonical specification-ready operation must pass');

const stalePlan = copy(operation);
stalePlan.bindings.planDigest = `sha256:${'0'.repeat(64)}`;
assert.equal(valid(stalePlan), false, 'stale plan binding must fail');

const detachedRun = copy(operation);
detachedRun.bindings.runRef = 'run:detached';
assert.equal(valid(detachedRun), false, 'detached canonical run must fail');

const staleRun = copy(operation);
staleRun.bindings.runDigest = `sha256:${'0'.repeat(64)}`;
assert.equal(valid(staleRun), false, 'stale canonical run bytes must fail');

const wrongParticipant = copy(operation);
wrongParticipant.bindings.participantRef = 'engineering-user:someone-else';
assert.equal(valid(wrongParticipant), false, 'participant and study mismatch must fail');

const extraCohort = copy(operation);
extraCohort.collectionAuthorizationCandidate.proposedCohortRefs[1] =
  'cohort-definition:provider-resource-contention-and-partial-effect';
assert.equal(valid(extraCohort), false, 'provider cohort in self-pilot scope must fail');

const prohibitedItem = copy(operation);
prohibitedItem.collectionAuthorizationCandidate.proposedDataItemRefs.push(
  'cohort-data-item:prohibited-payload-catalog',
);
assert.equal(valid(prohibitedItem), false, 'prohibited data item must fail');

const duplicateRetention = copy(operation);
duplicateRetention.managedRecordEnvironment.retentionRules[3].recordClassRef =
  duplicateRetention.managedRecordEnvironment.retentionRules[0].recordClassRef;
assert.equal(valid(duplicateRetention), false, 'duplicate and missing retention class must fail');

const staleCustodyPolicy = copy(operation);
staleCustodyPolicy.managedRecordEnvironment.policyDigest = `sha256:${'9'.repeat(64)}`;
assert.equal(valid(staleCustodyPolicy), false, 'stale managed-record policy digest must fail');

const pendingWithVerifier = copy(operation);
pendingWithVerifier.custodyVerification.verifierRef = 'verifier:false';
assert.equal(
  valid(pendingWithVerifier),
  false,
  'pending verification cannot name an unbound verifier',
);

const partialReadinessFinding = copy(operation);
partialReadinessFinding.custodyVerification.readinessFindingRef = 'finding:partial';
assert.equal(valid(partialReadinessFinding), false, 'partial readiness-finding binding must fail');

const wrongEnvironmentState = copy(operation);
wrongEnvironmentState.status = 'awaiting_custody_verification';
assert.equal(
  valid(wrongEnvironmentState),
  false,
  'specified-only environment cannot skip provisioning',
);

const selfVerification = authorized(copy(operation));
selfVerification.custodyVerification.verifierRef =
  selfVerification.managedRecordEnvironment.assertionOwnerRef;
assert.equal(valid(selfVerification), false, 'custody assertion owner cannot verify itself');

const compensatingCustody = authorized(copy(operation));
compensatingCustody.custodyVerification.checks[4].status = 'limited';
assert.equal(
  valid(compensatingCustody),
  false,
  'a limited hard custody check cannot be compensated',
);

const verifiedWithoutVerdict = copy(operation);
verifiedWithoutVerdict.managedRecordEnvironment.configurationStatus = 'verified';
verifiedWithoutVerdict.status = 'awaiting_collection_authorization';
assert.equal(
  valid(verifiedWithoutVerdict),
  false,
  'verified storage needs a passing custody verdict',
);

const earlyAuthorization = copy(operation);
earlyAuthorization.collectionAuthorizationCandidate.decision = 'authorized';
earlyAuthorization.collectionAuthorizationCandidate.decisionEvidenceRef = 'evidence:false';
earlyAuthorization.collectionAuthorizationCandidate.decisionEvidenceDigest = `sha256:${'3'.repeat(64)}`;
earlyAuthorization.collectionAuthorizationCandidate.decidedAt = '2026-08-21T01:00:00Z';
earlyAuthorization.collectionAuthorizationCandidate.validUntil = '2026-09-20T01:00:00Z';
assert.equal(valid(earlyAuthorization), false, 'authorization before verified custody must fail');

const reversedProposedValidity = copy(operation);
reversedProposedValidity.collectionAuthorizationCandidate.proposedValidUntil =
  reversedProposedValidity.collectionAuthorizationCandidate.proposedValidFrom;
assert.equal(valid(reversedProposedValidity), false, 'non-positive proposed validity must fail');

const authorizedRecord = authorized(copy(operation));
assert.equal(valid(authorizedRecord), true, 'fully evidenced authorization may become not started');

const expiredAtDecision = authorized(copy(operation));
expiredAtDecision.collectionAuthorizationCandidate.validUntil = '2026-08-21T00:00:00Z';
assert.equal(valid(expiredAtDecision), false, 'authorization must expire after its decision time');

const unauthorizedSession = copy(operation);
unauthorizedSession.session.status = 'ready';
assert.equal(valid(unauthorizedSession), false, 'session cannot start before authorization');

const falseClosed = authorized(copy(operation));
falseClosed.status = 'collection_closed';
falseClosed.session.status = 'closed';
assert.equal(valid(falseClosed), false, 'closed session requires actual managed response evidence');

const earlyAnalysis = authorized(copy(operation));
earlyAnalysis.status = 'analysis_complete';
earlyAnalysis.analysis.status = 'analyzed';
assert.equal(
  valid(earlyAnalysis),
  false,
  'analysis cannot fabricate a missing participant response',
);

const falseSettlement = authorized(copy(operation));
falseSettlement.status = 'settled';
falseSettlement.settlement.status = 'settled';
assert.equal(
  valid(falseSettlement),
  false,
  'settlement requires completed analysis and rights evidence',
);

const runtimeEffect = copy(operation);
runtimeEffect.externalEffects.runtimeImplementation = 'requested';
assert.equal(valid(runtimeEffect), false, 'runtime work must fail this report-only contract');

process.stdout.write('engineering-single-user-self-pilot-operation contract tests: 23 passed\n');
