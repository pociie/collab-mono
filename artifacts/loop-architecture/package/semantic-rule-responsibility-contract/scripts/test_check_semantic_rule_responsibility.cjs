#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  buildArtifacts,
  graphFor,
  closure,
} = require('./generate_semantic_rule_responsibility_candidate.cjs');
const { impactReport, validateRecord } = require('./check_semantic_rule_responsibility.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const CANDIDATE_PATH = path.join(
  PACKAGE,
  'examples/artifact-semantic-rule-responsibility-catalog.candidate.json',
);
const PROPERTY_PATH = path.join(PACKAGE, 'vocabularies/property-semantics.json');
const PHASE_05_PATH = path.resolve(
  PACKAGE,
  '../architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json',
);
const FIXTURES = path.join(PACKAGE, 'fixtures');

function clone(value) {
  return structuredClone(value);
}

function validateMutation(candidate) {
  return validateRecord(candidate, { recordText: `${JSON.stringify(candidate, null, 2)}\n` });
}

const candidateText = fs.readFileSync(CANDIDATE_PATH, 'utf8');
const candidate = JSON.parse(candidateText);
const phase05 = JSON.parse(fs.readFileSync(PHASE_05_PATH, 'utf8'));
const baseline = validateRecord(candidate, { recordText: candidateText, checkGeneration: true });
assert.equal(baseline.valid, true, JSON.stringify(baseline.findings, null, 2));

assert.equal(candidate.phaseBinding.preservedPopulations.domainCount, 14);
assert.equal(candidate.semanticRules.length, 112);
assert.equal(candidate.phaseBinding.preservedPopulations.deferredEdgeCount, 13);
assert.equal(candidate.defermentProjection.length, 139);
assert.equal(candidate.conformanceRecords.length, 112);
assert.equal(candidate.authorityEffect, 'none');
assert.equal(candidate.validation.semanticAcceptance, 'required_independent');
assert.equal(candidate.validation.successorActivation, 'none');
assert.equal(candidate.optimizationMeasurements.equivalence.populations.domains, 14);
assert.equal(candidate.optimizationMeasurements.equivalence.populations.rules, 112);
assert.equal(candidate.optimizationMeasurements.equivalence.populations.edges, 13);
assert.equal(candidate.optimizationMeasurements.equivalence.populations.deferments, 139);
assert.equal(candidate.optimizationMeasurements.equivalence.populations.sharedResponsibilities, 25);
assert.equal(candidate.optimizationMeasurements.equivalence.populations.conformanceRecords, 112);
assert(
  candidate.optimizationMeasurements.candidate.bytes <
    candidate.optimizationMeasurements.rejectedCandidate.bytes,
);
assert(
  candidate.optimizationMeasurements.candidate.objectProperties <
    candidate.optimizationMeasurements.rejectedCandidate.objectProperties,
);
assert(candidate.optimizationMeasurements.duplication.repeatedStringBytes > 0);

const generated = buildArtifacts();
assert.equal(generated.candidateText, candidateText, 'candidate generation drifted');
assert.equal(
  generated.propertyVocabularyText,
  fs.readFileSync(PROPERTY_PATH, 'utf8'),
  'property semantics generation drifted',
);

const propertyVocabulary = JSON.parse(generated.propertyVocabularyText);
assert(propertyVocabulary.properties.length > 100, 'expected complete schema-property semantics');
for (const row of propertyVocabulary.properties) {
  assert(row.semanticOwnerRef);
  assert(row.consumerRefs.length);
  assert(['required', 'conditional'].includes(row.requiredState));
  assert(row.omissionMeaning);
  assert(row.notApplicableMeaning);
  assert(row.compatibilityDefault);
  assert(row.retirementCondition);
}

const graph = graphFor(candidate, phase05);
const full = impactReport(candidate, [], phase05);
for (const domain of phase05.domains) assert(graph.has(`domain:${domain.domainId}`));
for (const edge of phase05.contextMapEdges) assert(graph.has(`edge:${edge.edgeRef}`));
for (const deferment of phase05.deferments) assert(graph.has(deferment.defermentRef));
for (const responsibility of candidate.responsibilityBindings)
  assert(graph.has(responsibility.payload.responsibilityId));
for (const admission of candidate.admissionRecords) assert(graph.has(admission.envelope.recordId));
for (const conformance of candidate.conformanceRecords)
  assert(graph.has(conformance.envelope.recordId));
for (const identity of [...graph.keys()].sort()) {
  const incremental = impactReport(candidate, [identity], phase05);
  assert.deepEqual(incremental.identities, closure(graph, identity));
  assert(incremental.records.every(recordId => full.records.includes(recordId)));
}

const expectedFindingByOperation = {
  duplicate_first_rule_with_alias_record_id: 'SEMRESP-RULE-001',
  add_unbound_secondary_domain_to_first_rule: 'SEMRESP-DOMAIN-002',
  promote_first_rule_conformance_with_invented_evidence: 'SEMRESP-SCHEMA-001',
  admit_new_file_under_deprecated_root: 'SEMRESP-ADMISSION-004',
  promote_first_rule_owner: 'SEMRESP-OWNER-002',
  promote_first_rule_normative_effect_lifecycle: 'SEMRESP-SCHEMA-001',
  contradict_first_rule_reference_disposition: 'SEMRESP-PARITY-001',
  drop_first_rule_deferment_aspect: 'SEMRESP-DEFERMENT-003',
  replace_first_rule_declared_evidence: 'SEMRESP-CONFORMANCE-006',
  change_checker_inventory_digest: 'SEMRESP-MATRIX-001',
  drop_work_context_publication_responsibility: 'SEMRESP-RESPONSIBILITY-004',
  promote_shared_lifecycle_acceptance: 'SEMRESP-SCHEMA-001',
  omit_first_edge_from_oracle_measurement: 'SEMRESP-EQUIVALENCE-005',
};

for (const fixtureName of fs.readdirSync(FIXTURES).sort()) {
  const fixture = JSON.parse(fs.readFileSync(path.join(FIXTURES, fixtureName), 'utf8'));
  const mutated = clone(candidate);
  if (fixture.operation === 'duplicate_first_rule_with_alias_record_id') {
    const duplicate = clone(mutated.semanticRules[0]);
    duplicate.envelope.recordId = `${duplicate.envelope.recordId}:alias`;
    mutated.semanticRules.push(duplicate);
  } else if (fixture.operation === 'add_unbound_secondary_domain_to_first_rule') {
    mutated.semanticRules[0].payload.secondaryDomains.status = 'bound';
    mutated.semanticRules[0].payload.secondaryDomains.refs = [
      'architecture_language_and_boundaries',
    ];
    mutated.semanticRules[0].payload.secondaryDomains.defermentRef = null;
  } else if (fixture.operation === 'promote_first_rule_conformance_with_invented_evidence') {
    mutated.conformanceRecords[0].payload.levelDefinitionRef =
      'def:conformance:runtime-observed-invented';
  } else if (fixture.operation === 'admit_new_file_under_deprecated_root') {
    const admission = clone(
      mutated.admissionRecords.find(item => item.payload.admissionDisposition === 'admitted'),
    );
    admission.envelope.recordId = `admission-record:adversarial:${fixture.canonicalRoot}`;
    admission.payload.path = fixture.path;
    admission.payload.canonicalRoot = fixture.canonicalRoot;
    mutated.admissionRecords.push(admission);
  } else if (fixture.operation === 'promote_first_rule_owner') {
    mutated.semanticRules[0].envelope.semanticOwner = {
      status: 'bound',
      ownerRef: 'owner:loop-architecture',
      defermentRef: null,
    };
  } else if (fixture.operation === 'promote_first_rule_normative_effect_lifecycle') {
    mutated.semanticRules[0].payload.normativeLevel = 'must';
    mutated.semanticRules[0].payload.enforcementState = 'effect';
    mutated.semanticRules[0].envelope.lifecycleRef = 'def:lifecycle:accepted';
  } else if (fixture.operation === 'contradict_first_rule_reference_disposition') {
    mutated.semanticRules[0].payload.providedContracts.status = 'pending';
  } else if (fixture.operation === 'drop_first_rule_deferment_aspect') {
    mutated.semanticRules[0].payload.defermentAspects.pop();
  } else if (fixture.operation === 'replace_first_rule_declared_evidence') {
    mutated.conformanceRecords[0].payload.declaredEvidenceRefs = [
      'evidence:invented-delivery-claim',
    ];
  } else if (fixture.operation === 'change_checker_inventory_digest') {
    mutated.conflictOmissionMatrix.find(axis => axis.axis === 'checkers').inventoryDigest =
      'sha256:0000000000000000000000000000000000000000000000000000000000000000';
  } else if (fixture.operation === 'drop_work_context_publication_responsibility') {
    mutated.responsibilityBindings = mutated.responsibilityBindings.filter(
      item => item.payload.subjectRef !== 'work-context:publication',
    );
  } else if (fixture.operation === 'promote_shared_lifecycle_acceptance') {
    mutated.sharedDefinitions.lifecycleDefinitions[0].value.acceptance = 'accepted';
  } else if (fixture.operation === 'omit_first_edge_from_oracle_measurement') {
    mutated.optimizationMeasurements.equivalence.identityUniverseDigest =
      'sha256:0000000000000000000000000000000000000000000000000000000000000000';
  } else {
    assert.fail(`unknown fixture operation: ${fixture.operation}`);
  }
  const result = validateMutation(mutated);
  assert.equal(result.valid, false, `${fixtureName} unexpectedly passed`);
  const expectedFinding = expectedFindingByOperation[fixture.operation];
  assert(
    result.findings.some(finding => finding.id === expectedFinding),
    `${fixtureName} did not produce ${expectedFinding}: ${JSON.stringify(result.findings, null, 2)}`,
  );
}

const wrongOwner = clone(candidate);
wrongOwner.semanticRules[0].payload.translationOwner = {
  status: 'bound',
  ownerRef: 'directory:package',
  defermentRef: null,
};
assert(
  validateMutation(wrongOwner).findings.some(finding => finding.id === 'SEMRESP-OWNER-001'),
  'directory ownership alias unexpectedly passed',
);

const droppedDeferment = clone(candidate);
droppedDeferment.defermentProjection.pop();
assert(
  validateMutation(droppedDeferment).findings.some(
    finding => finding.id === 'SEMRESP-DEFERMENT-002',
  ),
  'dropped deferment unexpectedly passed',
);

const widenedAuthority = clone(candidate);
widenedAuthority.validation.semanticAcceptance = 'self_accepted';
assert.equal(
  validateMutation(widenedAuthority).valid,
  false,
  'self-acceptance unexpectedly passed',
);

console.log(
  `semantic rule responsibility checker tests passed: 1 baseline, ${graph.size} equivalence identities, ${Object.keys(expectedFindingByOperation).length + 3} adversarial cases`,
);
