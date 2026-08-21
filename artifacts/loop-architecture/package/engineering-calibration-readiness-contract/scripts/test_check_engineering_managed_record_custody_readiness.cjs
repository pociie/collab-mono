#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validate } = require('./check_engineering_managed_record_custody_readiness.cjs');

const ROOT = path.resolve(__dirname, '../../../../..');
const PACKAGE = path.resolve(__dirname, '..');
const files = {
  input: path.join(PACKAGE, 'examples/engineering-managed-record-custody-readiness.example.json'),
  plan: path.join(PACKAGE, 'examples/engineering-representative-calibration-plan.example.json'),
  run: path.join(PACKAGE, 'examples/engineering-representative-calibration-run.example.json'),
  operation: path.join(
    PACKAGE,
    'examples/engineering-single-user-self-pilot-operation.example.json',
  ),
};
const contents = Object.fromEntries(
  Object.entries(files).map(([key, target]) => [key, fs.readFileSync(target)]),
);
const parsed = Object.fromEntries(
  Object.entries(contents).map(([key, content]) => [key, JSON.parse(content)]),
);
const clone = value => JSON.parse(JSON.stringify(value));
const valid = record =>
  validate(
    record,
    parsed.plan,
    parsed.run,
    parsed.operation,
    ROOT,
    contents.plan,
    contents.run,
    contents.operation,
  ).valid;

assert.equal(valid(parsed.input), true, 'the awaiting-provisioning example must pass');

const staleOperation = clone(parsed.input);
staleOperation.bindings.operationDigest = `sha256:${'0'.repeat(64)}`;
assert.equal(valid(staleOperation), false, 'stale operation bytes must fail');

const staleRun = clone(parsed.input);
staleRun.bindings.runDigest = `sha256:${'1'.repeat(64)}`;
assert.equal(valid(staleRun), false, 'stale run bytes must fail');

const partialReceipt = clone(parsed.input);
partialReceipt.environment.controlReceiptRef = 'receipt:partial';
assert.equal(valid(partialReceipt), false, 'partial control receipt binding must fail');

const prematureProvisioning = clone(parsed.input);
prematureProvisioning.environment.configurationStatus = 'provisioned_unverified';
assert.equal(
  valid(prematureProvisioning),
  false,
  'provisioning without a control receipt must fail',
);

const fakeReady = clone(parsed.input);
fakeReady.status = 'ready_for_owner_decision';
fakeReady.disposition.result = 'ready_for_owner_decision';
fakeReady.disposition.nextWakeCondition = 'wake:collection-owner-digest-bound-decision';
assert.equal(valid(fakeReady), false, 'an unprovisioned environment cannot be owner-ready');

const missingCheck = clone(parsed.input);
missingCheck.checks.pop();
assert.equal(valid(missingCheck), false, 'all nine hard checks are required');

const duplicatedCheck = clone(parsed.input);
duplicatedCheck.checks[8].id = duplicatedCheck.checks[7].id;
assert.equal(valid(duplicatedCheck), false, 'hard check identities cannot repeat');

const selfVerifier = clone(parsed.input);
selfVerifier.verifier.decision = 'assigned';
selfVerifier.verifier.verifierRef = selfVerifier.environment.assertionOwnerRef;
selfVerifier.verifier.assignmentEvidenceRef = 'assignment:self';
selfVerifier.verifier.relationshipEvidenceRef = 'relationship:self';
selfVerifier.verifier.conflictEvidenceRef = 'conflict:self';
assert.equal(valid(selfVerifier), false, 'the custody assertion owner cannot verify itself');

const fabricatedUnassignedEvidence = clone(parsed.input);
fabricatedUnassignedEvidence.verifier.verificationEvidenceRef = 'evidence:false-verdict';
fabricatedUnassignedEvidence.verifier.verificationEvidenceDigest = `sha256:${'2'.repeat(64)}`;
assert.equal(
  valid(fabricatedUnassignedEvidence),
  false,
  'an unassigned verifier cannot issue evidence',
);

const leakedLocator = clone(parsed.input);
leakedLocator.environment.privateLocatorPublished = true;
assert.equal(valid(leakedLocator), false, 'a private locator cannot be published');

const payloadAccess = clone(parsed.input);
payloadAccess.boundaries.payloadAccessed = true;
assert.equal(valid(payloadAccess), false, 'the finding cannot access payload');

const authorityEffect = clone(parsed.input);
authorityEffect.disposition.authorityEffect = 'granted';
assert.equal(valid(authorityEffect), false, 'the finding cannot grant authority');

process.stdout.write('engineering-managed-record-custody-readiness contract tests: 13 passed\n');
