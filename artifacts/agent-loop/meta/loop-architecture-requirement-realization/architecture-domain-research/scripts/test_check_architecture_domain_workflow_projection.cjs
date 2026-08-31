'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  computedCandidateDigest,
  computedDigest,
  projectionFindings,
} = require('./check_architecture_domain_workflow_projection.cjs');

const EXAMPLE = path.resolve(
  __dirname,
  '../examples/artifact-domain-workflow-projection.example.json',
);
const PACKET = path.resolve(
  __dirname,
  '../examples/artifact-architecture-research-packet.example.json',
);

function load(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function redigest(record) {
  record.integrity.digest = computedDigest(record);
  return record;
}

function redigestCandidate(record) {
  record.workflowCandidate.candidateDigest = computedCandidateDigest(record.workflowCandidate);
  return record;
}

function ids(record, packet = load(PACKET)) {
  return projectionFindings(record, packet).map(finding => finding.id);
}

test('blocked research workflow projection is accepted as report-only evidence', () => {
  assert.deepEqual(projectionFindings(load(EXAMPLE), load(PACKET)), []);
});

test('stale packet digest is rejected', () => {
  const record = load(EXAMPLE);
  record.researchBinding.packetDigest = `sha256:${'a'.repeat(64)}`;
  redigest(record);
  assert(ids(record).includes('packet_digest_mismatch'));
});

test('application digest mismatch is rejected', () => {
  const record = load(EXAMPLE);
  record.researchBinding.applicationDigest = `sha256:${'a'.repeat(64)}`;
  redigest(record);
  assert(ids(record).includes('application_digest_mismatch'));
});

test('accepted claim loss is rejected', () => {
  const record = load(EXAMPLE);
  record.researchBinding.acceptedClaimRefs.pop();
  redigest(record);
  assert(ids(record).includes('accepted_claim_projection_mismatch'));
});

test('unresolved research context loss is rejected', () => {
  const record = load(EXAMPLE);
  record.researchBinding.unresolvedRefs = [];
  record.adoption.blockingReasonCodes = record.adoption.blockingReasonCodes.filter(
    code => code !== 'open_research_context',
  );
  redigest(record);
  assert(ids(record).includes('unresolved_projection_mismatch'));
});

test('route binding mismatch is rejected', () => {
  const record = load(EXAMPLE);
  record.routeBinding.status = 'unavailable';
  redigest(record);
  assert(ids(record).includes('route_binding_mismatch'));
});

test('workflow pattern mismatch is rejected', () => {
  const record = load(EXAMPLE);
  record.workflowCandidate.primaryPattern = 'pipeline';
  redigestCandidate(record);
  redigest(record);
  assert(ids(record).includes('workflow_pattern_mismatch'));
});

test('stale workflow candidate digest is rejected', () => {
  const record = load(EXAMPLE);
  record.workflowCandidate.completionEvidenceRefs.push('criteria:mutated');
  redigest(record);
  assert(ids(record).includes('workflow_candidate_digest_mismatch'));
});

test('unknown capability is rejected', () => {
  const record = load(EXAMPLE);
  record.runtimeRequirements.requiredCapabilityIds.push('unknown_capability');
  redigest(record);
  assert(ids(record).includes('unknown_runtime_capability'));
});

test('incomplete gate projection is rejected', () => {
  const record = load(EXAMPLE);
  record.runtimeRequirements.gateIds.pop();
  redigest(record);
  assert(ids(record).includes('gate_projection_mismatch'));
});

test('derived blockers cannot be hidden', () => {
  const record = load(EXAMPLE);
  record.adoption.blockingReasonCodes.pop();
  redigest(record);
  assert(ids(record).includes('adoption_blocker_mismatch'));
});

test('blocked projection cannot be workflow eligible', () => {
  const record = load(EXAMPLE);
  record.adoption.eligibleForWorkflowInput = true;
  redigest(record);
  assert(ids(record).includes('blocked_projection_marked_eligible'));
});

test('unsealed projection mutation is rejected', () => {
  const record = load(EXAMPLE);
  record.adoption.limitations.push('unsealed mutation');
  assert(ids(record).includes('projection_integrity_digest_mismatch'));
});
