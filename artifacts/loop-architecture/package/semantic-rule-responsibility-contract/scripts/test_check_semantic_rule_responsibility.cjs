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
const FIXTURES = path.join(PACKAGE, 'fixtures');

function clone(value) {
  return structuredClone(value);
}

function validateMutation(candidate) {
  return validateRecord(candidate, { recordText: `${JSON.stringify(candidate, null, 2)}\n` });
}

const candidateText = fs.readFileSync(CANDIDATE_PATH, 'utf8');
const candidate = JSON.parse(candidateText);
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

const graph = graphFor(candidate);
const full = impactReport(candidate);
for (const identity of [...graph.keys()].sort()) {
  const incremental = impactReport(candidate, [identity]);
  assert.deepEqual(incremental.identities, closure(graph, identity));
  assert(incremental.records.every(recordId => full.records.includes(recordId)));
}

const expectedFindingByOperation = {
  duplicate_first_rule_with_alias_record_id: 'SEMRESP-RULE-001',
  add_unbound_secondary_domain_to_first_rule: 'SEMRESP-DOMAIN-002',
  promote_first_rule_to_runtime_observed_without_consumer: 'SEMRESP-CONFORMANCE-005',
  admit_new_file_under_resources: 'SEMRESP-ADMISSION-004',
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
  } else if (fixture.operation === 'promote_first_rule_to_runtime_observed_without_consumer') {
    const payload = mutated.conformanceRecords[0].payload;
    payload.maximumReportableLevel = 'runtime_observed';
    payload.levels.runtimeObserved.status = 'supported';
    payload.levels.runtimeObserved.evidenceRefs = ['evidence:synthetic-runtime-claim'];
  } else if (fixture.operation === 'admit_new_file_under_resources') {
    const admission = clone(
      mutated.admissionRecords.find(item => item.payload.admissionDisposition === 'admitted'),
    );
    admission.envelope.recordId = 'admission-record:adversarial-resources-alias';
    admission.payload.path = 'resources/new-rule.json';
    admission.payload.canonicalRoot = 'root:retired-resources';
    mutated.admissionRecords.push(admission);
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
