'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  CATALOG,
  catalogFindings,
  computedDigest,
  packetFindings,
} = require('./check_architecture_domain_research.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const EXAMPLE = path.join(PACKAGE, 'examples/artifact-architecture-research-packet.example.json');

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadExample() {
  return JSON.parse(fs.readFileSync(EXAMPLE, 'utf8'));
}

function redigest(record) {
  record.integrity.digest = computedDigest(record);
  return record;
}

function redigestApplication(packet, index = 0) {
  const { computedApplicationDigest } = require('./check_architecture_domain_research.cjs');
  packet.workApplications[index].applicationDigest = computedApplicationDigest(
    packet.workApplications[index],
  );
  for (const gate of packet.gateMatrix) {
    if (gate.subjectRef === packet.workApplications[index].applicationRef)
      gate.subjectDigest = packet.workApplications[index].applicationDigest;
  }
  return packet;
}

function ids(record) {
  return packetFindings(record).map(finding => finding.id);
}

function catalogIds(catalog) {
  return catalogFindings(catalog).map(finding => finding.id);
}

test('catalog and example satisfy the complete contract', () => {
  assert.deepEqual(catalogFindings(CATALOG), []);
  assert.deepEqual(packetFindings(loadExample()), []);
});

test('catalog rejects unknown responsibility classes', () => {
  const catalog = clone(CATALOG);
  catalog.domains[0].artifactClassIds.push('unknown_class');
  redigest(catalog);
  assert(catalogIds(catalog).includes('unknown_artifact_class'));
});

test('catalog rejects collapsed opposing trait poles', () => {
  const catalog = clone(CATALOG);
  catalog.traitDimensions[0].rightPole = catalog.traitDimensions[0].leftPole;
  redigest(catalog);
  assert(catalogIds(catalog).includes('collapsed_trait_poles'));
});

test('catalog rejects missing primary artifacts', () => {
  const catalog = clone(CATALOG);
  catalog.domains[0].primaryArtifactRefs[0] = 'artifacts/missing-domain-source.md';
  redigest(catalog);
  assert(catalogIds(catalog).includes('missing_primary_artifact'));
});

test('catalog rejects an unsealed mutation', () => {
  const catalog = clone(CATALOG);
  catalog.scope.purpose = 'mutated';
  assert(catalogIds(catalog).includes('catalog_integrity_digest_mismatch'));
});

test('packet rejects a stale catalog binding', () => {
  const packet = loadExample();
  packet.catalogBinding.catalogDigest = 'sha256:' + 'a'.repeat(64);
  redigest(packet);
  assert(ids(packet).includes('catalog_binding_digest_mismatch'));
});

test('packet rejects a stale checked catalog digest', () => {
  const packet = loadExample();
  packet.validation.checkedCatalogDigest = 'sha256:' + 'a'.repeat(64);
  redigest(packet);
  assert(ids(packet).includes('validation_catalog_digest_mismatch'));
});

test('packet rejects source content digest drift', () => {
  const packet = loadExample();
  packet.sourceSnapshot.sources[0].digest = 'sha256:' + 'a'.repeat(64);
  packet.sourceSnapshot.snapshotDigest =
    require('./check_architecture_domain_research.cjs').computedSourceSnapshotDigest(
      packet.sourceSnapshot.sources,
    );
  redigest(packet);
  assert(ids(packet).includes('source_digest_mismatch'));
});

test('packet rejects source revision drift from the snapshot commit', () => {
  const packet = loadExample();
  packet.sourceSnapshot.sources[0].sourceRevision = 'a'.repeat(40);
  packet.sourceSnapshot.snapshotDigest =
    require('./check_architecture_domain_research.cjs').computedSourceSnapshotDigest(
      packet.sourceSnapshot.sources,
    );
  redigest(packet);
  assert(ids(packet).includes('source_revision_commit_mismatch'));
});

test('packet rejects evidence and authority-class mismatch', () => {
  const packet = loadExample();
  packet.sourceSnapshot.sources[0].authorityClass = 'deterministic_validator';
  packet.sourceSnapshot.snapshotDigest =
    require('./check_architecture_domain_research.cjs').computedSourceSnapshotDigest(
      packet.sourceSnapshot.sources,
    );
  redigest(packet);
  assert(ids(packet).includes('source_authority_kind_mismatch'));
});

test('packet rejects access weaker than source sensitivity', () => {
  const packet = loadExample();
  packet.sourceSnapshot.sources[0].sensitivityClass = 'restricted';
  packet.sourceSnapshot.sources[0].accessClass = 'public';
  packet.sourceSnapshot.snapshotDigest =
    require('./check_architecture_domain_research.cjs').computedSourceSnapshotDigest(
      packet.sourceSnapshot.sources,
    );
  redigest(packet);
  assert(ids(packet).includes('source_access_weakened'));
});

test('packet rejects unavailable evidence presented as current', () => {
  const packet = loadExample();
  packet.sourceSnapshot.sources[0].evidenceKind = 'unavailable';
  packet.sourceSnapshot.sources[0].authorityClass = 'unavailable';
  packet.sourceSnapshot.snapshotDigest =
    require('./check_architecture_domain_research.cjs').computedSourceSnapshotDigest(
      packet.sourceSnapshot.sources,
    );
  redigest(packet);
  assert(ids(packet).includes('unavailable_source_claimed_available'));
});

test('packet rejects a stale source snapshot digest', () => {
  const packet = loadExample();
  packet.sourceSnapshot.snapshotDigest = 'sha256:' + 'a'.repeat(64);
  redigest(packet);
  assert(ids(packet).includes('source_snapshot_digest_mismatch'));
});

test('packet rejects missing domain evidence kinds', () => {
  const packet = loadExample();
  packet.sourceSnapshot.sources[1].evidenceKind = 'declared_contract';
  packet.sourceSnapshot.snapshotDigest =
    require('./check_architecture_domain_research.cjs').computedSourceSnapshotDigest(
      packet.sourceSnapshot.sources,
    );
  redigest(packet);
  assert(ids(packet).includes('required_evidence_kind_missing'));
});

test('packet rejects unknown domain assessment ids', () => {
  const packet = loadExample();
  packet.domainAssessments[0].domainId = 'unknown_domain';
  redigest(packet);
  assert(ids(packet).includes('unknown_domain'));
});

test('packet rejects finding objectives outside the selected set', () => {
  const packet = loadExample();
  packet.domainAssessments[0].findings[0].objectiveIds.push('alb_boundary_conflict');
  redigest(packet);
  assert(ids(packet).includes('finding_objective_not_selected'));
});

test('packet rejects evidence omitted from the immutable source snapshot', () => {
  const packet = loadExample();
  packet.domainAssessments[0].findings[0].evidenceRefs[0] =
    'artifacts/agent-loop/management/loop-governance-management/governance.md';
  redigest(packet);
  assert(ids(packet).includes('unbound_finding_evidence'));
});

test('packet rejects trait dimensions that are not applicable to the domain', () => {
  const packet = loadExample();
  packet.domainAssessments[1].traitAssessments[0].dimensionId = 'reusable_run_bound';
  redigest(packet);
  assert(ids(packet).includes('inapplicable_trait_dimension'));
});

test('packet rejects lossy claim synthesis', () => {
  const packet = loadExample();
  packet.synthesis.claimDispositions.pop();
  redigest(packet);
  assert(ids(packet).includes('lossy_claim_synthesis'));
});

test('packet rejects hidden unknowns and conflicts', () => {
  const packet = loadExample();
  packet.synthesis.unknownDispositionRefs = [];
  redigest(packet);
  assert(ids(packet).includes('lossy_unknown_synthesis'));
});

test('packet rejects cross-domain relationships outside selected domains', () => {
  const packet = loadExample();
  packet.crossDomainAnalysis.relationships[0].toDomainId = 'routing_and_pattern_selection';
  redigest(packet);
  assert(ids(packet).includes('invalid_relationship_domain'));
});

test('packet rejects trait composition without each domain assessment', () => {
  const packet = loadExample();
  packet.crossDomainAnalysis.traitCompositions[0].dimensionId = 'deterministic_semantic';
  redigest(packet);
  assert(ids(packet).includes('unbound_trait_composition_domain'));
});

test('packet rejects work derived from rejected claims', () => {
  const packet = loadExample();
  packet.synthesis.claimDispositions[0].disposition = 'rejected';
  redigest(packet);
  assert(ids(packet).includes('work_from_unaccepted_claim'));
});

test('packet rejects forward and cyclic work dependencies', () => {
  const packet = loadExample();
  packet.workApplications[0].dependsOn = [packet.workApplications[0].applicationRef];
  redigest(packet);
  assert(ids(packet).includes('forward_or_unknown_work_dependency'));
});

test('packet rejects selected pattern listed as rejected', () => {
  const packet = loadExample();
  packet.workApplications[0].patternCandidate.rejectedPatternIds.push('fan_out_fan_in');
  redigest(packet);
  assert(ids(packet).includes('selected_pattern_also_rejected'));
});

test('packet rejects a stale work application digest', () => {
  const packet = loadExample();
  packet.workApplications[0].title = 'mutated application';
  redigest(packet);
  assert(ids(packet).includes('work_application_digest_mismatch'));
});

test('packet rejects fabricated externally validated route binding', () => {
  const packet = loadExample();
  packet.workApplications[0].patternCandidate.routeDecisionBinding.status = 'validated_external';
  redigestApplication(packet);
  redigest(packet);
  assert(ids(packet).includes('validated_route_without_evidence'));
});

test('packet rejects activation evidence without external route validation', () => {
  const packet = loadExample();
  packet.workApplications[0].patternCandidate.activationEvidenceRefs.push('activation:fabricated');
  redigestApplication(packet);
  redigest(packet);
  assert(ids(packet).includes('unvalidated_route_activation_evidence'));
});

test('packet requires exact prompt-contract coverage for model-backed consumers', () => {
  const packet = loadExample();
  packet.promptQuality.bindings.pop();
  redigest(packet);
  assert(ids(packet).includes('prompt_binding_coverage_mismatch'));
});

test('packet rejects fabricated validated prompt bindings', () => {
  const packet = loadExample();
  packet.promptQuality.bindings[0].bindingState = 'validated_external';
  redigest(packet);
  assert(ids(packet).includes('validated_prompt_binding_without_evidence'));
});

test('packet requires all seven independent gate identities', () => {
  const packet = loadExample();
  packet.gateMatrix[6].gateId = 'ownership';
  redigest(packet);
  const findings = ids(packet);
  assert(findings.includes('duplicate_gate'));
  assert(findings.includes('incomplete_gate_matrix'));
});

test('packet rejects gate subject digest mismatch', () => {
  const packet = loadExample();
  packet.gateMatrix[0].subjectDigest = `sha256:${'a'.repeat(64)}`;
  redigest(packet);
  assert(ids(packet).includes('gate_subject_mismatch'));
});

test('packet cannot claim that an externally owned gate is satisfied', () => {
  const packet = loadExample();
  packet.gateMatrix[0].status = 'satisfied';
  redigest(packet);
  assert(ids(packet).includes('schema'));
});

test('packet rejects author self-validation', () => {
  const packet = loadExample();
  packet.validation.validatorOwnerRef = packet.domainAssessments[0].ownerRef;
  redigest(packet);
  assert(ids(packet).includes('validator_is_author'));
});

test('packet rejects unqualified acceptance with unresolved context', () => {
  const packet = loadExample();
  packet.validation.decision = 'accepted';
  redigest(packet);
  assert(ids(packet).includes('unqualified_acceptance_with_open_context'));
});

test('packet rejects absolute local paths in tracked content', () => {
  const packet = loadExample();
  packet.domainAssessments[0].findings[0].statement = 'Read /Users/example/private.txt';
  redigest(packet);
  assert(ids(packet).includes('absolute_local_path'));
});

test('schema rejects prompt bodies and private transcript fields', () => {
  const packet = loadExample();
  packet.promptQuality.promptBody = 'do not retain this';
  redigest(packet);
  const findings = ids(packet);
  assert(findings.includes('schema'));
  assert(findings.includes('prohibited_retained_field'));
});

test('packet rejects provider-private locator fields even when the schema is closed', () => {
  const packet = loadExample();
  packet.objective.providerLocator = 'provider-private:workspace:123';
  redigest(packet);
  const findings = ids(packet);
  assert(findings.includes('schema'));
  assert(findings.includes('prohibited_retained_field'));
});

test('packet rejects bearer credentials in otherwise valid text', () => {
  const packet = loadExample();
  packet.domainAssessments[0].findings[0].statement = 'Authorization Bearer abcdefghijklmnop';
  redigest(packet);
  assert(ids(packet).includes('bearer_credential_like_value'));
});

test('packet rejects credential query parameters in otherwise valid text', () => {
  const packet = loadExample();
  packet.domainAssessments[0].findings[0].statement =
    'https://provider.invalid/result?access_token=opaque-private-value';
  redigest(packet);
  assert(ids(packet).includes('credential_query_parameter'));
});

test('packet rejects raw provider response retention', () => {
  const packet = loadExample();
  packet.rawResponse = 'provider response body';
  redigest(packet);
  assert(ids(packet).includes('prohibited_retained_field'));
});

test('packet rejects an unsealed mutation', () => {
  const packet = loadExample();
  packet.objective.objectiveRevision = 'objective-revision:artifact-architecture:r2';
  assert(ids(packet).includes('packet_integrity_digest_mismatch'));
});
