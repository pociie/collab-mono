'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  buildIndexes,
  computedDigest,
  reportFromRecord,
  reportFromText,
} = require('./check_architecture_domain_semantic_ir.cjs');

const EXAMPLE = path.resolve(
  __dirname,
  '../examples/artifact-architecture-domain-semantic-ir.example.json',
);

function load() {
  return JSON.parse(fs.readFileSync(EXAMPLE, 'utf8'));
}

function clone(value) {
  return structuredClone(value);
}

function seal(record, validation = {}) {
  record.indexes = buildIndexes(record);
  record.validation = {
    structuralValidity: true,
    referentialValidity: true,
    freshness: true,
    qualificationReady: false,
    semanticAcceptance: 'required_external',
    ...validation,
  };
  record.integrity.digest = computedDigest(record);
  return record;
}

function ids(report) {
  return report.findings.map(finding => finding.id);
}

test('synthetic pending-state IR preserves exact populations without false qualification', () => {
  const record = load();
  const report = reportFromRecord(record);
  assert.equal(record.domains.length, 14);
  assert.equal(record.materialRules.length, 112);
  assert.equal(record.contextMapEdges.length, 13);
  assert.equal(report.structuralValidity, true);
  assert.equal(report.referentialValidity, true);
  assert.equal(report.freshness, true);
  assert.equal(report.qualificationReady, false);
  assert.equal(report.semanticAcceptance, 'required_external');
  assert.equal(report.acceptedAsEvidence, true);
  assert.deepEqual(report.findings, []);
});

test('duplicate JSON keys are rejected before schema validation', () => {
  const text = fs
    .readFileSync(EXAMPLE, 'utf8')
    .replace('"schemaVersion": 1,', '"schemaVersion": 1,\n  "schemaVersion": 1,');
  assert(ids(reportFromText(text)).includes('duplicate_json_key'));
});

test('duplicate and orphan identities are deterministic findings', () => {
  const duplicate = clone(load());
  duplicate.domains[1].domainId = duplicate.domains[0].domainId;
  seal(duplicate, { referentialValidity: false });
  const duplicateReport = reportFromRecord(duplicate);
  assert(ids(duplicateReport).includes('duplicate_domain'));
  assert(ids(duplicateReport).includes('domain_population_mismatch'));

  const orphan = clone(load());
  orphan.contextMapEdges[0].ruleRefs.push('material-rule:missing');
  seal(orphan, { referentialValidity: false });
  assert(ids(reportFromRecord(orphan)).includes('orphan_edge_rule'));
});

test('complete multi-domain rules preserve every declared secondary relation', () => {
  const record = clone(load());
  const [primary, secondaryA, secondaryB] = record.domains.map(domain => domain.domainId);
  record.materialRules[0].primaryDomain = { status: 'bound', domainId: primary };
  record.materialRules[0].secondaryDomainDisposition = {
    status: 'complete',
    expectedDomainIds: [secondaryA, secondaryB],
  };
  record.materialRules[0].secondaryDomainRelations = [secondaryA, secondaryB].map(domainId => ({
    domainId,
    relationshipKind: 'reinforcement',
    limitations: ['limitation:synthetic-not-qualified'],
  }));
  seal(record);
  assert.deepEqual(reportFromRecord(record).findings, []);

  record.materialRules[0].secondaryDomainRelations.pop();
  seal(record, { referentialValidity: false });
  assert(ids(reportFromRecord(record)).includes('hidden_secondary_domain'));
});

test('contract direction and translation ownership are checked independently', () => {
  const record = clone(load());
  const edge = record.contextMapEdges[0];
  record.contracts = [
    {
      contractRef: 'contract:provided-test',
      disposition: 'accepted',
      providerDomainIds: [edge.targetDomainId],
      consumerDomainIds: [],
      consumerRefs: [],
      limitations: ['limitation:synthetic-not-qualified'],
    },
    {
      contractRef: 'contract:consumed-test',
      disposition: 'accepted',
      providerDomainIds: [],
      consumerDomainIds: [edge.targetDomainId],
      consumerRefs: [],
      limitations: ['limitation:synthetic-not-qualified'],
    },
  ];
  edge.providedContract = { status: 'bound', contractRef: 'contract:provided-test' };
  edge.consumedContract = { status: 'bound', contractRef: 'contract:consumed-test' };
  seal(record, { referentialValidity: false });
  assert(ids(reportFromRecord(record)).includes('contract_direction_mismatch'));

  const translation = clone(load());
  translation.contextMapEdges[0].translationBoundary = {
    kind: 'none',
    ownerDisposition: { status: 'owner_pending' },
  };
  seal(translation, { referentialValidity: false });
  assert(ids(reportFromRecord(translation)).includes('translation_owner_invalid'));
});

test('an explicitly justified not_applicable translation boundary is valid', () => {
  const record = clone(load());
  record.contextMapEdges[0].translationBoundary = {
    kind: 'none',
    ownerDisposition: { status: 'not_applicable' },
  };
  seal(record);
  assert.deepEqual(reportFromRecord(record).findings, []);
});

test('implementation roles and catalog assertions cannot become semantic owners', () => {
  const record = clone(load());
  record.domains[0].semanticOwner = { status: 'bound', ownerRef: 'directory:core' };
  seal(record, { referentialValidity: false });
  assert(ids(reportFromRecord(record)).includes('forbidden_semantic_owner'));

  const assertion = clone(load());
  assertion.domains[0].semanticOwner = {
    status: 'bound',
    ownerRef: `responsibility-owner:architecture-domain:${assertion.domains[0].domainId}`,
  };
  seal(assertion, { referentialValidity: false });
  assert(ids(reportFromRecord(assertion)).includes('forbidden_semantic_owner'));
});

test('stale digests are freshness failures, not semantic decisions', () => {
  const record = clone(load());
  record.sourceSnapshot.artifactBindings.find(binding => binding.bindingId === 'registry').digest =
    `sha256:${'0'.repeat(64)}`;
  seal(record, { freshness: false });
  const report = reportFromRecord(record);
  assert(ids(report).includes('stale_digest'));
  assert.equal(report.freshness, false);
  assert.equal(report.semanticAcceptance, 'required_external');
});

test('privacy content and false semantic acceptance never pass', () => {
  const privateRecord = clone(load());
  privateRecord.limitations.push('/Users/example/private/transcript.json');
  seal(privateRecord, { referentialValidity: false });
  assert(ids(reportFromRecord(privateRecord)).includes('privacy_absolute_path'));

  const falseAcceptance = clone(load());
  falseAcceptance.validation.qualificationReady = true;
  falseAcceptance.integrity.digest = computedDigest(falseAcceptance);
  const report = reportFromRecord(falseAcceptance);
  assert(ids(report).includes('validation_claim_mismatch'));
  assert.equal(report.acceptedAsEvidence, false);

  const semanticAcceptance = clone(load());
  semanticAcceptance.validation.semanticAcceptance = 'accepted';
  semanticAcceptance.integrity.digest = computedDigest(semanticAcceptance);
  const semanticReport = reportFromRecord(semanticAcceptance);
  assert(ids(semanticReport).includes('schema'));
  assert.equal(semanticReport.semanticAcceptance, 'required_external');
});

test('copied forward or reverse indexes cannot drift', () => {
  const record = clone(load());
  record.indexes.contextMapForward[0].refs.push('edge-candidate:extra');
  record.integrity.digest = computedDigest(record);
  assert(ids(reportFromRecord(record)).includes('index_drift'));
});

test('change-scoped closure and finding order equal the full result for that slice', () => {
  const record = clone(load());
  const sourceRef = record.materialRules[0].sourceLocations[0].sourceRef;
  record.materialRules[0].secondaryDomainDisposition = {
    status: 'complete',
    expectedDomainIds: [record.domains[1].domainId],
  };
  seal(record, { referentialValidity: false });
  const full = reportFromRecord(record);
  const incremental = reportFromRecord(record, [], { changedIds: [sourceRef] });
  const expected = full.findings.filter(
    finding =>
      finding.relatedIds.length === 0 ||
      finding.relatedIds.some(identifier => incremental.affectedIds.includes(identifier)),
  );
  assert(incremental.affectedIds.includes(record.materialRules[0].ruleId));
  assert.deepEqual(incremental.findings, expected);
  assert.deepEqual(reportFromRecord(record, [], { changedIds: [sourceRef] }), incremental);
});

test('an unknown incremental identity is typed unavailable instead of under-invalidating', () => {
  const report = reportFromRecord(load(), [], { changedIds: ['source:missing'] });
  assert(ids(report).includes('changed_id_unavailable'));
  assert.equal(report.referentialValidity, false);
  assert.equal(report.acceptedAsEvidence, false);
});
