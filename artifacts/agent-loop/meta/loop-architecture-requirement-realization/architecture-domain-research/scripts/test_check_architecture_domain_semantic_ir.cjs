'use strict';

const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  buildIndexProjection,
  buildIndexes,
  candidateByteBinding,
  candidateFromInventory,
  computedDigest,
  derivedOwnerPendingItems,
  generateCandidateText,
  impactClosure,
  populationDigests,
  reportFromRecord,
  reportFromText,
  repositoryFormatJsonText,
  resolvedDeferments,
} = require('./check_architecture_domain_semantic_ir.cjs');

const EXAMPLE = path.resolve(
  __dirname,
  '../examples/artifact-architecture-domain-semantic-ir.example.json',
);
const CANDIDATE = path.resolve(
  __dirname,
  '../examples/artifact-architecture-domain-semantic-ir.candidate.json',
);
const EXPECTED_POPULATION_DIGESTS = {
  domainPopulation: 'sha256:4cef44079324741ef0fdda3380f195e4133f38a181a886205fe0439199048cd9',
  materialRulePopulation: 'sha256:ff9fd11538055d6f09d9a671600bc8adfbdbb87ace9227d1e5fb6da5bf7024ab',
  contextMapEdgePopulation:
    'sha256:258d22eb01ff7d38ceb7bacec81ceefe0eba1a5e731a4dbe1036948c0baddb63',
  domainDispositions: 'sha256:149643916f74b7ce4f723bd0533867462739d931ed7d9584cbf1dcaf403ad5a0',
  materialRuleDispositions:
    'sha256:4cced39179167e6ff2f09556d0eef72eb96813278364e828feacdf5af135683e',
  contextMapEdgeDispositions:
    'sha256:6f2b7bb54d08e2cfb0b1e43d25e407a6f1ad9f698e95f17024c3852789df8655',
  deferments: 'sha256:58ce83777a8df0dcddd60ba897d6f5d0b648be6233e8d30d58f71da42b4dd3ec',
};
const EXPECTED_INDEX_PROJECTION_DIGEST =
  'sha256:72142aa130d7823cfa212345bb176359e29fa4897c9801f0923cd4fb460c175d';
const EXPECTED_REVISION_4_TRANSITION_DIGEST =
  'sha256:646c0aad81af634d1a06cf6f5c0b0b151e41f3b659d1ec1f62d1b2b513db4f53';
const EXPECTED_RAW_DIGEST =
  'sha256:97305d8244bb8148a8722bbd8567cb280f03ef7aa7e0b8a4ee4587e45f82bbbf';
const EXPECTED_INTERNAL_DIGEST =
  'sha256:33dc4e18e10545bf74dae5ed40bf664e1d1b7368de21120cebc66719317756b1';
const ACCEPTED_PHASE_05_COMMIT = '2fcf9c55723ca5bbc1e00756ed88c7ff749326c9';
const ACCEPTED_CHECKER_REF =
  'artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_architecture_domain_semantic_ir.cjs';
const ACCEPTED_SCHEMA_REF =
  'artifacts/loop-architecture/package/architecture-domain-research-contract/schemas/architecture-domain-semantic-ir.schema.json';
const CHECKER_REF =
  'artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/check_architecture_domain_semantic_ir.cjs';
const SCHEMA_REF =
  'artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/schemas/architecture-domain-semantic-ir.schema.json';
const REPOSITORY_ROOT = path.resolve(__dirname, '../../../../../..');

function load() {
  return JSON.parse(fs.readFileSync(EXAMPLE, 'utf8'));
}

function loadCandidate() {
  return JSON.parse(fs.readFileSync(CANDIDATE, 'utf8'));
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

function textMeasurements(text) {
  return {
    bytes: Buffer.byteLength(text),
    lines: text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length,
  };
}

function qualifyEverythingExceptRequiredCandidates(record) {
  record.coverageDimensions = Object.fromEntries(
    Object.entries(record.coverageDimensions).map(([key, value]) => [
      key,
      { ...value, status: 'available' },
    ]),
  );
  record.conflicts = [];
  record.ownerPendingItems = [];
  for (const [index, domain] of record.domains.entries()) {
    domain.disposition = 'accepted';
    domain.semanticOwner = { status: 'bound', ownerRef: `owner:domain-${index}` };
    domain.validationOwner = { status: 'bound', ownerRef: `owner:validation-${index}` };
  }
  for (const [index, rule] of record.materialRules.entries()) {
    rule.primaryDomain = {
      status: 'bound',
      domainId: record.domains[index % record.domains.length].domainId,
    };
    rule.ownerDisposition = { status: 'bound', ownerRef: `owner:rule-${index}` };
  }
  for (const edge of record.contextMapEdges) {
    edge.providedContract = { status: 'not_applicable' };
    edge.consumedContract = { status: 'not_applicable' };
    edge.translationBoundary = {
      kind: 'none',
      ownerDisposition: { status: 'not_applicable' },
    };
  }
  return record;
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

test('proposed candidate preserves exact populations, per-target deferments, and no authority', () => {
  const trackedText = fs.readFileSync(CANDIDATE, 'utf8');
  const record = loadCandidate();
  const report = reportFromRecord(record);
  const trackedReport = reportFromText(trackedText);
  assert.equal(record.domains.length, 14);
  assert.equal(record.materialRules.length, 112);
  assert.equal(record.contextMapEdges.length, 13);
  assert.equal(record.deferments.length, 139);
  assert.equal(record.defermentPolicyDefinitions.length, 4);
  assert.equal(record.indexes, undefined);
  assert.equal(record.ownerPendingItems, undefined);
  assert.equal(record.phase10Consumption.unresolvedDefermentRefs, undefined);
  assert.equal(record.phase10Consumption.unresolvedDefermentCount, 139);
  assert.equal(derivedOwnerPendingItems(record).length, 139);
  assert.equal(resolvedDeferments(record).length, 139);
  assert.equal(
    record.materialRules.filter(rule => rule.primaryDomain.status === 'bound').length,
    110,
  );
  assert.equal(
    record.materialRules.filter(rule => rule.primaryDomain.status === 'domain_pending').length,
    2,
  );
  assert.deepEqual(record.populationDigests, populationDigests(record));
  assert.deepEqual(record.populationDigests, EXPECTED_POPULATION_DIGESTS);
  assert.equal(record.indexProjection.digest, EXPECTED_INDEX_PROJECTION_DIGEST);
  assert.equal(record.irRevision, 2);
  assert.equal(record.phaseBinding.phaseRevision, 2);
  assert.equal(record.phase10Consumption.domainModelRevision, 2);
  assert.equal(record.phase10Consumption.contextMapRevision, 2);
  assert.equal(
    record.externalEvidenceEnvelope.bindings.find(
      binding => binding.evidenceRef === 'external-evidence:phase05-executing-transition',
    ).digest,
    EXPECTED_REVISION_4_TRANSITION_DIGEST,
  );
  assert.deepEqual(report, trackedReport);
  assert.deepEqual(report.candidateByteBinding, candidateByteBinding(record, trackedText));
  assert.equal(report.acceptedAsEvidence, true);
  assert.equal(report.qualificationReady, false);
  assert.equal(report.semanticAcceptance, 'required_external');
  assert.equal(report.externalEvidenceReadback, 'not_requested');
  assert.deepEqual(report.findings, []);
  assert.equal(record.phase10Consumption.successorActivation, 'none');
  assert.deepEqual(
    record.requirementDispositions.map(item => item.requirementId),
    ['P-EWO-011', 'P-EWO-012'],
  );
});

test('candidate generation is deterministic from semantic identities, not source paths', () => {
  const expected = loadCandidate();
  const inventory = {
    materialRuleCandidates: expected.materialRules.map(rule => ({
      candidateId: rule.ruleId,
      ruleKind: rule.sourceSemanticIdentity.kind,
      declaredId: rule.sourceSemanticIdentity.value,
      sourceRef: rule.sourceLocations[0].sourceRef,
    })),
  };
  const generated = candidateFromInventory(load(), inventory);
  assert.deepEqual(populationDigests(generated), populationDigests(expected));
  assert.notDeepEqual(
    generated.optimizationMeasurements.maintenance.checker,
    expected.optimizationMeasurements.maintenance.checker,
  );
  const relocatedInventory = clone(inventory);
  for (const item of relocatedInventory.materialRuleCandidates)
    item.sourceRef = 'artifacts/relocated/semantic-evidence.json';
  const relocated = candidateFromInventory(load(), relocatedInventory);
  assert.deepEqual(
    relocated.materialRules.map(rule => rule.primaryDomain),
    generated.materialRules.map(rule => rule.primaryDomain),
  );
});

test('accepted snapshot validation and new-candidate maintenance measurement remain distinct', () => {
  const expectedText = fs.readFileSync(CANDIDATE, 'utf8');
  const expected = JSON.parse(expectedText);
  const inventory = {
    materialRuleCandidates: expected.materialRules.map(rule => ({
      candidateId: rule.ruleId,
      ruleKind: rule.sourceSemanticIdentity.kind,
      declaredId: rule.sourceSemanticIdentity.value,
      sourceRef: rule.sourceLocations[0].sourceRef,
    })),
  };
  const generated = generateCandidateText(load(), inventory);
  const acceptedChecker = childProcess.execFileSync(
    'git',
    ['show', `${ACCEPTED_PHASE_05_COMMIT}:${ACCEPTED_CHECKER_REF}`],
    { cwd: REPOSITORY_ROOT, encoding: 'utf8' },
  );
  const acceptedSchema = childProcess.execFileSync(
    'git',
    ['show', `${ACCEPTED_PHASE_05_COMMIT}:${ACCEPTED_SCHEMA_REF}`],
    { cwd: REPOSITORY_ROOT, encoding: 'utf8' },
  );
  const currentChecker = fs.readFileSync(path.join(__dirname, path.basename(CHECKER_REF)), 'utf8');
  const currentSchema = fs.readFileSync(path.resolve(REPOSITORY_ROOT, SCHEMA_REF), 'utf8');
  const trackedBinding = candidateByteBinding(expected, expectedText);
  assert.deepEqual(reportFromText(expectedText).findings, []);
  assert.deepEqual(expected.optimizationMeasurements.maintenance.checker, {
    baselineLines: 1111,
    candidateLines: textMeasurements(acceptedChecker).lines,
    deltaLines: textMeasurements(acceptedChecker).lines - 1111,
    baselineBytes: 38902,
    candidateBytes: textMeasurements(acceptedChecker).bytes,
    deltaBytes: textMeasurements(acceptedChecker).bytes - 38902,
  });
  assert.equal(
    expected.optimizationMeasurements.maintenance.schema.candidateBytes,
    textMeasurements(acceptedSchema).bytes,
  );
  assert.equal(
    generated.record.optimizationMeasurements.maintenance.checker.candidateBytes,
    textMeasurements(currentChecker).bytes,
  );
  assert.equal(
    generated.record.optimizationMeasurements.maintenance.schema.candidateBytes,
    textMeasurements(currentSchema).bytes,
  );
  assert.notEqual(generated.text, expectedText);
  assert.deepEqual(generated.binding.populationDigests, EXPECTED_POPULATION_DIGESTS);
  assert.equal(generated.binding.compactIndexProjectionDigest, EXPECTED_INDEX_PROJECTION_DIGEST);
  assert.equal(trackedBinding.rawDigest, EXPECTED_RAW_DIGEST);
  assert.equal(trackedBinding.internalDigest, EXPECTED_INTERNAL_DIGEST);
  assert.equal(trackedBinding.trackedBytes, 291782);
  assert.equal(trackedBinding.physicalLines, 8217);
  assert.equal(trackedBinding.baselineDeltaBytes, 87145);
  assert.equal(trackedBinding.baselineDeltaLines, 1826);
});

test('tracked candidate is unchanged by a second repository-format pass', () => {
  const tracked = fs.readFileSync(CANDIDATE, 'utf8');
  assert.equal(repositoryFormatJsonText(tracked), tracked);
});

test('candidate rejects incomplete target deferments and external digest drift', () => {
  const incomplete = clone(loadCandidate());
  incomplete.deferments[0].aspects.pop();
  incomplete.populationDigests = populationDigests(incomplete);
  incomplete.integrity.digest = computedDigest(incomplete);
  assert(ids(reportFromRecord(incomplete)).includes('target_deferment_incomplete'));

  const drift = clone(loadCandidate());
  const externalEvidence = new Map([
    ['external-evidence:phase00-final-inventory', { bytes: Buffer.from('{}') }],
  ]);
  assert(
    ids(reportFromRecord(drift, [], { externalEvidence })).includes(
      'external_evidence_digest_mismatch',
    ),
  );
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

test('both bound contracts verify both directional endpoint roles', () => {
  const base = clone(load());
  const edge = base.contextMapEdges[0];
  const providerDomainId = edge.sourceDomainId;
  const consumerDomainId = edge.targetDomainId;
  const contract = (contractRef, provider, consumer) => ({
    contractRef,
    disposition: 'accepted',
    providerDomainIds: [provider],
    consumerDomainIds: [consumer],
    consumerRefs: [],
    limitations: ['limitation:synthetic-not-qualified'],
  });

  const correct = clone(base);
  correct.contracts = [
    contract('contract:provided-correct', providerDomainId, consumerDomainId),
    contract('contract:consumed-correct', providerDomainId, consumerDomainId),
  ];
  correct.contextMapEdges[0].providedContract = {
    status: 'bound',
    contractRef: 'contract:provided-correct',
  };
  correct.contextMapEdges[0].consumedContract = {
    status: 'bound',
    contractRef: 'contract:consumed-correct',
  };
  seal(correct);
  assert(!ids(reportFromRecord(correct)).includes('contract_direction_mismatch'));

  const wrongConsumedProvider = clone(correct);
  wrongConsumedProvider.contracts[1].providerDomainIds = [consumerDomainId];
  seal(wrongConsumedProvider, { referentialValidity: false });
  assert(ids(reportFromRecord(wrongConsumedProvider)).includes('contract_direction_mismatch'));

  const wrongProvidedConsumer = clone(correct);
  wrongProvidedConsumer.contracts[0].consumerDomainIds = [providerDomainId];
  seal(wrongProvidedConsumer, { referentialValidity: false });
  assert(ids(reportFromRecord(wrongProvidedConsumer)).includes('contract_direction_mismatch'));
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
  assert(ids(reportFromRecord(record)).includes('schema'));

  const arbitraryClaim = clone(load());
  arbitraryClaim.materialRules[0].ownerDisposition = {
    status: 'bound',
    ownerRef: 'claim:arbitrary-owner',
  };
  seal(arbitraryClaim, { referentialValidity: false });
  assert(ids(reportFromRecord(arbitraryClaim)).includes('schema'));

  const assertion = clone(load());
  assertion.domains[0].semanticOwner = {
    status: 'bound',
    ownerRef: `responsibility-owner:architecture-domain:${assertion.domains[0].domainId}`,
  };
  seal(assertion, { referentialValidity: false });
  assert(ids(reportFromRecord(assertion)).includes('schema'));

  const accepted = clone(load());
  accepted.domains[0].semanticOwner = { status: 'bound', ownerRef: 'owner:domain-steward' };
  seal(accepted);
  assert(!ids(reportFromRecord(accepted)).includes('schema'));
});

test('required unavailable or unqualified candidate sources fence qualification claims', () => {
  const record = qualifyEverythingExceptRequiredCandidates(clone(load()));
  seal(record, { qualificationReady: true });
  const report = reportFromRecord(record);
  assert.equal(record.sourceSnapshot.materialRuleCandidateBinding.disposition, 'unavailable');
  assert.equal(record.sourceSnapshot.edgeCandidateBinding.disposition, 'unqualified');
  assert.equal(report.qualificationReady, false);
  assert.equal(report.acceptedAsEvidence, false);
  assert(ids(report).includes('validation_claim_mismatch'));
});

test('digest mismatch at the versioned source snapshot is a freshness failure', () => {
  const record = clone(load());
  record.sourceSnapshot.artifactBindings.find(binding => binding.bindingId === 'registry').digest =
    `sha256:${'0'.repeat(64)}`;
  seal(record, { freshness: false });
  const report = reportFromRecord(record);
  assert(ids(report).includes('stale_digest'));
  assert.equal(report.freshness, false);
  assert.equal(report.semanticAcceptance, 'required_external');
});

test('missing or unreadable source snapshot commit fails closed', () => {
  const record = clone(load());
  record.sourceSnapshot.repositoryCommit = '0'.repeat(40);
  seal(record, { freshness: false });
  const report = reportFromRecord(record);
  assert(ids(report).includes('binding_snapshot_commit_unavailable'));
  assert.equal(report.freshness, false);
});

test('missing or unreadable path at the source snapshot commit fails closed', () => {
  const record = clone(load());
  record.sourceSnapshot.artifactBindings.find(
    binding => binding.bindingId === 'registry',
  ).sourceRef = 'artifacts/loop-architecture/registry/missing-at-source-snapshot.md';
  seal(record, { freshness: false });
  const report = reportFromRecord(record);
  assert(ids(report).includes('binding_snapshot_path_unavailable'));
  assert.equal(report.freshness, false);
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

test('the compact index projection cannot drift from the on-demand indexes', () => {
  const record = clone(loadCandidate());
  assert.deepEqual(record.indexProjection, buildIndexProjection(record));
  record.indexProjection.digest = `sha256:${'0'.repeat(64)}`;
  record.integrity.digest = computedDigest(record);
  assert(ids(reportFromRecord(record)).includes('compact_index_projection_drift'));
});

test('optimization measurements reject invented candidate accounting', () => {
  const record = clone(loadCandidate());
  record.optimizationMeasurements.candidate.bytes += 1;
  record.integrity.digest = computedDigest(record);
  assert(ids(reportFromRecord(record)).includes('optimization_measurement_drift'));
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

test('source propagation reaches only direct rules and their proposed domains', () => {
  const record = loadCandidate();
  const rulesBySource = new Map();
  for (const rule of record.materialRules)
    for (const location of rule.sourceLocations) {
      if (!rulesBySource.has(location.sourceRef)) rulesBySource.set(location.sourceRef, []);
      rulesBySource.get(location.sourceRef).push(rule);
    }
  const [sourceRef, directRules] = [...rulesBySource].find(([, rules]) => rules.length > 1);
  const closure = impactClosure(record, [sourceRef]);
  const affectedRules = closure.filter(identifier => identifier.startsWith('material-rule:'));
  assert.deepEqual(affectedRules, directRules.map(rule => rule.ruleId).sort());
  const directDomains = new Set(
    directRules
      .flatMap(rule => [
        ...(rule.primaryDomain.status === 'bound' ? [rule.primaryDomain.domainId] : []),
        ...rule.secondaryDomainRelations.map(relation => relation.domainId),
      ])
      .sort(),
  );
  assert.deepEqual(
    closure.filter(identifier => record.domains.some(domain => domain.domainId === identifier)),
    [...directDomains],
  );
});

test('proposed-deferred edges never bridge a domain change to another domain', () => {
  const record = loadCandidate();
  const domainIds = new Set(record.domains.map(domain => domain.domainId));
  for (const domain of record.domains) {
    const affectedDomains = impactClosure(record, [domain.domainId]).filter(identifier =>
      domainIds.has(identifier),
    );
    assert.deepEqual(affectedDomains, [domain.domainId]);
  }
});

test('direct domain, contract, and edge changes retain only their declared dependents', () => {
  const record = clone(load());
  const edge = record.contextMapEdges[0];
  const rule = record.materialRules[0];
  const contractRef = 'contract:bounded-impact';
  const consumerRef = 'consumer:bounded-impact';
  record.contracts = [
    {
      contractRef,
      disposition: 'accepted',
      providerDomainIds: [edge.sourceDomainId],
      consumerDomainIds: [edge.targetDomainId],
      consumerRefs: [consumerRef],
      limitations: ['limitation:synthetic-not-qualified'],
    },
  ];
  record.domains.find(domain => domain.domainId === edge.sourceDomainId).providedContractRefs = [
    contractRef,
  ];
  record.domains.find(domain => domain.domainId === edge.targetDomainId).consumedContractRefs = [
    contractRef,
  ];
  edge.providedContract = { status: 'bound', contractRef };
  edge.ruleRefs = [rule.ruleId];
  rule.contextMapEdgeRefs = [edge.edgeRef];

  const domainClosure = impactClosure(record, [edge.sourceDomainId]);
  assert(domainClosure.includes(contractRef));
  assert(domainClosure.includes(edge.edgeRef));
  assert(!domainClosure.includes(edge.targetDomainId));

  const contractClosure = impactClosure(record, [contractRef]);
  assert(contractClosure.includes(edge.sourceDomainId));
  assert(contractClosure.includes(edge.targetDomainId));
  assert(contractClosure.includes(edge.edgeRef));
  assert(contractClosure.includes(consumerRef));

  const edgeClosure = impactClosure(record, [edge.edgeRef]);
  assert(edgeClosure.includes(edge.sourceDomainId));
  assert(edgeClosure.includes(edge.targetDomainId));
  assert(edgeClosure.includes(contractRef));
  assert(edgeClosure.includes(rule.ruleId));
});

test('change-scoped findings are exhaustive and equivalent for every known identity', () => {
  const record = loadCandidate();
  const knownIds = [
    ...new Set([
      ...record.materialRules.flatMap(rule =>
        rule.sourceLocations.map(location => location.sourceRef),
      ),
      ...record.materialRules.map(rule => rule.ruleId),
      ...record.domains.map(domain => domain.domainId),
      ...record.contextMapEdges.map(edge => edge.edgeRef),
      ...record.contextMapEdges.flatMap(edge => edge.invalidationTriggerRefs),
    ]),
  ].sort();
  assert.equal(knownIds.length, 174);
  const injected = knownIds.map((identifier, index) => ({
    severity: 'issue',
    id: `exhaustive_${String(index).padStart(3, '0')}`,
    pointer: '$.exhaustive',
    reason: identifier,
    category: 'referential',
    relatedIds: [identifier],
  }));
  const full = reportFromRecord(record, injected);
  for (const identifier of knownIds) {
    const scoped = reportFromRecord(record, injected, { changedIds: [identifier] });
    const expected = full.findings.filter(
      finding =>
        finding.relatedIds.length === 0 ||
        finding.relatedIds.some(relatedId => scoped.affectedIds.includes(relatedId)),
    );
    assert.deepEqual(scoped.findings, expected, identifier);
    assert.deepEqual(
      reportFromRecord(record, injected, { changedIds: [identifier] }),
      scoped,
      identifier,
    );
  }
});

test('the catalog edge trigger reaches all candidates with one adjacency construction', () => {
  const record = loadCandidate();
  let reportConstructions = 0;
  const report = reportFromRecord(record, [], {
    changedIds: ['change-trigger:catalog-edge-candidate'],
    onSemanticAdjacencyConstructed: () => {
      reportConstructions += 1;
    },
  });
  assert.equal(reportConstructions, 1);
  assert(!ids(report).includes('changed_id_unavailable'));
  assert.deepEqual(
    record.contextMapEdges.map(edge => edge.edgeRef).sort(),
    report.affectedIds.filter(identifier => identifier.startsWith('edge-candidate:')).sort(),
  );
  assert.deepEqual(
    report.affectedIds,
    [
      'change-trigger:catalog-edge-candidate',
      ...record.contextMapEdges.map(edge => edge.edgeRef),
    ].sort(),
  );

  let indexConstructions = 0;
  buildIndexes(record, {
    onSemanticAdjacencyConstructed: () => {
      indexConstructions += 1;
    },
  });
  assert.equal(indexConstructions, 1);

  const missingTrigger = clone(record);
  missingTrigger.contextMapEdges[0].invalidationTriggerRefs = ['change-trigger:other'];
  missingTrigger.indexProjection = buildIndexProjection(missingTrigger);
  missingTrigger.populationDigests = populationDigests(missingTrigger);
  missingTrigger.integrity.digest = computedDigest(missingTrigger);
  assert(ids(reportFromRecord(missingTrigger)).includes('catalog_edge_trigger_coverage_mismatch'));
});

test('an unknown incremental identity is typed unavailable instead of under-invalidating', () => {
  const report = reportFromRecord(load(), [], { changedIds: ['source:missing'] });
  assert(ids(report).includes('changed_id_unavailable'));
  assert.equal(report.referentialValidity, false);
  assert.equal(report.acceptedAsEvidence, false);
});
