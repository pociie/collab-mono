#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const Ajv2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');

const packageRoot = path.resolve(__dirname, '..');
const read = name => JSON.parse(fs.readFileSync(path.join(packageRoot, 'schemas', name), 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateCapsule = ajv.compile(read('session-handoff-capsule.schema.json'));
const validateAcceptance = ajv.compile(read('session-handoff-acceptance.schema.json'));
const validatePlan = ajv.compile(read('session-resume-plan.schema.json'));
const digestA = `sha256:${'a'.repeat(64)}`;
const digestB = `sha256:${'b'.repeat(64)}`;

const capsule = {
  schemaVersion: 1,
  handoffId: 'handoff-1',
  handoffMode: 'full_ownership_transfer',
  state: 'offered',
  purpose: 'Continue in a new session',
  source: {
    sessionRef: 'source-session',
    runRef: 'source-run',
    recoveryEpoch: 1,
    coordinatorRef: 'source-coordinator',
    workspaceRef: 'workspace-1',
    sourceRevision: 'revision-1',
  },
  targetIntent: {
    requiresDistinctSession: true,
    providerIndependent: true,
    workspaceRef: 'workspace-1',
  },
  checkpoint: {
    checkpointRef: 'checkpoint-1',
    canonicalEventOffset: 10,
    sessionRevision: 2,
    projectionRevision: 2,
    stateDigest: digestA,
    continuationRef: 'continuation-1',
  },
  work: {
    settledTaskRefs: [],
    settledOutputRefs: [],
    validationRefs: [],
    pendingAttempts: [],
    blockerRefs: [],
    nextActions: ['Continue'],
    stopConditions: ['Stop on drift'],
  },
  ownershipClaims: [],
  contentEvidenceRefs: [
    {
      kind: 'provider_exposed_chain_of_thought',
      availability: 'not_exposed',
      classification: 'restricted',
      accessPolicyRef: 'access-1',
      retentionPolicyRef: 'retention-1',
    },
  ],
  externalControlPlaneRefs: [{ system: 'orca', kind: 'run', ref: 'run-1', authoritative: false }],
  humanGateRefs: [],
  freshness: {
    sealedAt: '2026-08-10T06:00:00Z',
    expiresAt: '2026-08-10T07:00:00Z',
    preconditionDigest: digestB,
  },
};

const acceptance = {
  schemaVersion: 1,
  handoffId: 'handoff-1',
  capsuleDigest: digestA,
  state: 'accepted',
  target: {
    sessionRef: 'target-session',
    runRef: 'target-run',
    recoveryEpoch: 2,
    coordinatorRef: 'target-coordinator',
    workspaceRef: 'workspace-1',
  },
  observed: {
    checkpointRef: 'checkpoint-1',
    canonicalEventOffset: 10,
    sessionRevision: 2,
    projectionRevision: 2,
    stateDigest: digestA,
    sourceRevision: 'revision-1',
    preconditionDigest: digestB,
  },
  acceptedClaimRefs: [],
  resolvedHumanGateRefs: [],
  rejectionCodes: [],
  recordedAt: '2026-08-10T06:10:00Z',
};

const plan = {
  schemaVersion: 1,
  planId: 'plan-1',
  handoffId: 'handoff-1',
  capsuleDigest: digestA,
  state: 'blocked',
  targetSessionRef: 'target-session',
  targetRunRef: 'target-run',
  targetRecoveryEpoch: 2,
  readinessChecks: [],
  operations: [],
  retryAttempts: [],
  unresolvedHumanGateRefs: [],
  expiresAt: '2026-08-10T06:55:00Z',
};

for (const [name, validate, value] of [
  ['capsule', validateCapsule, capsule],
  ['acceptance', validateAcceptance, acceptance],
  ['plan', validatePlan, plan],
]) {
  if (!validate(value)) {
    throw new Error(`${name} fixture rejected: ${JSON.stringify(validate.errors)}`);
  }
}

const fabricatedHiddenReasoning = JSON.parse(JSON.stringify(capsule));
fabricatedHiddenReasoning.contentEvidenceRefs[0].contentRef = 'fabricated-content';
fabricatedHiddenReasoning.contentEvidenceRefs[0].contentDigest = digestA;
if (validateCapsule(fabricatedHiddenReasoning)) {
  throw new Error('non-captured provider reasoning accepted a fabricated content ref');
}

const capturedWithoutContent = JSON.parse(JSON.stringify(capsule));
capturedWithoutContent.contentEvidenceRefs[0].availability = 'captured';
if (validateCapsule(capturedWithoutContent)) {
  throw new Error('captured content accepted without immutable ref and digest');
}

const authoritativeExternalRef = JSON.parse(JSON.stringify(capsule));
authoritativeExternalRef.externalControlPlaneRefs[0].authoritative = true;
if (validateCapsule(authoritativeExternalRef)) {
  throw new Error('external control-plane ref incorrectly granted authority');
}

const contradictoryAcceptance = JSON.parse(JSON.stringify(acceptance));
contradictoryAcceptance.rejectionCodes = ['expired'];
if (validateAcceptance(contradictoryAcceptance)) {
  throw new Error('accepted record allowed rejection codes');
}

console.log('session handoff schemas: ok');
