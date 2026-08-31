'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  CATALOG_REF,
  buildCatalog,
  computedDigest,
} = require('./build_documentation_surface_policy.cjs');
const { catalogFindings } = require('./check_documentation_surface_policy.cjs');
const {
  DOMAIN_ROUTE_INPUT_PROJECTION_FIELDS,
  SOURCE_REFS,
  canonicalRouteInputDigest,
} = require('./phase30_documentation_model.cjs');

const ROOT = path.resolve(__dirname, '../../../../..');

function load() {
  return JSON.parse(fs.readFileSync(path.resolve(ROOT, CATALOG_REF), 'utf8'));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function redigest(record) {
  record.integrity.digest = computedDigest(record);
  return record;
}

function ids(record, options) {
  return catalogFindings(record, options).map(finding => finding.id);
}

test('documentation policy and native inventory projection retain structural parity', () => {
  assert.deepEqual(catalogFindings(load(), { boundCoverageFindings: [] }), []);
  assert.deepEqual(load(), buildCatalog());
});

test('domain route-input projection excludes source-binding, validation, integrity, and byte churn', () => {
  const source = JSON.parse(fs.readFileSync(path.resolve(ROOT, SOURCE_REFS.domain), 'utf8'));
  const baseline = canonicalRouteInputDigest(source);
  const changed = clone(source);
  changed.sourceSnapshot.artifactBindings[0].digest = `sha256:${'1'.repeat(64)}`;
  changed.validation.structuralValidity = 'changed_without_route_input_effect';
  changed.integrity.digest = `sha256:${'2'.repeat(64)}`;
  changed.optimizationMeasurements.candidate.bytes += 1;
  assert.equal(canonicalRouteInputDigest(changed), baseline);
});

test('every consumed domain route-input population invalidates its projection digest', () => {
  const source = JSON.parse(fs.readFileSync(path.resolve(ROOT, SOURCE_REFS.domain), 'utf8'));
  const baseline = canonicalRouteInputDigest(source);
  for (const field of DOMAIN_ROUTE_INPUT_PROJECTION_FIELDS) {
    const changed = clone(source);
    if (field === 'conflicts') changed[field].push({ conflictId: 'projection-regression' });
    else changed[field][0] = { ...changed[field][0], projectionRegression: true };
    assert.notEqual(canonicalRouteInputDigest(changed), baseline, field);
  }
});

test('source projection metadata and checker digest calculation remain in parity', () => {
  const record = clone(load());
  const domainBinding = record.phase30.sourceBindings.find(
    binding => binding.sourceId === 'domain',
  );
  assert.equal(domainBinding.digestKind, 'canonical_route_input_projection_sha256');
  assert.deepEqual(domainBinding.projectionFields, DOMAIN_ROUTE_INPUT_PROJECTION_FIELDS);
  domainBinding.projectionFields = ['domains'];
  assert(
    ids(redigest(record), { boundCoverageFindings: [] }).includes(
      'phase30_source_projection_drift',
    ),
  );
});

test('invalid bound architecture-domain coverage is propagated without regenerating outputs', () => {
  const record = load();
  const options = { boundCoverageFindings: [{ id: 'registry_digest_mismatch' }] };
  const findings = catalogFindings(record, options);
  assert(ids(record, options).includes('bound_coverage_invalid'));
  assert.equal(
    findings.find(finding => finding.id === 'bound_coverage_invalid').reason,
    'bound architecture-domain coverage failed: registry_digest_mismatch',
  );
  assert.deepEqual(record, load());
  assert.deepEqual(record, buildCatalog());
});

test('registered surface omission is rejected', () => {
  const record = clone(load());
  record.surfaces = record.surfaces.filter(
    surface =>
      surface.artifactRef !==
      'artifacts/agent-loop/management/loop-governance-management/governance.md',
  );
  redigest(record);
  assert(ids(record).includes('registered_surface_set_mismatch'));
});

test('candidate evidence cannot become default context', () => {
  const record = clone(load());
  record.surfaces.find(surface => surface.documentRole === 'candidate_plan').defaultContext = true;
  redigest(record);
  assert(ids(record).includes('evidence_in_default_context'));
});

test('canonical responsibility ids are unique', () => {
  const record = clone(load());
  record.responsibilityBindings.push(clone(record.responsibilityBindings[0]));
  redigest(record);
  assert(ids(record).includes('duplicate_canonical_responsibility'));
});

test('unknown intent surfaces are rejected', () => {
  const record = clone(load());
  record.intentRoutes[0].nextRefs.push('artifacts/loop-architecture/missing.md');
  redigest(record);
  assert(ids(record).includes('unknown_intent_surface'));
});

test('all canonical patterns require representation', () => {
  const record = clone(load());
  record.patternRepresentation.profiles.pop();
  redigest(record);
  assert(ids(record).includes('pattern_representation_gap'));
});

test('editorial pattern overrides do not duplicate registry-owned truth', () => {
  const overrides = JSON.parse(
    fs.readFileSync(
      path.resolve(
        ROOT,
        'artifacts/agent-loop/document/documentation-surface/vocabularies/documentation-surface-overrides.json',
      ),
      'utf8',
    ),
  );
  for (const profile of overrides.patternProfiles) {
    assert.deepEqual(Object.keys(profile).sort(), ['patternId', 'selectionSignal']);
  }
});

test('unsealed catalog mutation is rejected', () => {
  const record = clone(load());
  record.surfaces[0].title = 'mutated';
  assert(ids(record).includes('generated_catalog_drift'));
  assert(ids(record).includes('integrity_digest_mismatch'));
});

test('exactly one operating default router is required', () => {
  const record = clone(load());
  record.surfaces.find(surface =>
    surface.artifactRef.endsWith('/registry/reusable-artifact-inventory.json'),
  ).defaultContext = true;
  assert(
    ids(redigest(record), { boundCoverageFindings: [] }).includes('default_router_not_unique'),
  );
});

test('domain, rule, and relationship closure are independent', () => {
  for (const [field, expected] of [
    ['domainRoutes', 'orphan_domain'],
    ['ruleRoutes', 'orphan_rule'],
    ['relationshipRoutes', 'orphan_relationship'],
  ]) {
    const record = clone(load());
    record.phase30[field].pop();
    assert(ids(redigest(record), { boundCoverageFindings: [] }).includes(expected));
  }
});

test('hidden secondary domains and missing owner terminals are rejected', () => {
  const record = clone(load());
  record.phase30.ruleRoutes[0].secondaryDomainIds.push('knowledge_context_and_evidence');
  delete record.phase30.ruleRoutes[0].terminal;
  const findings = ids(redigest(record), { boundCoverageFindings: [] });
  assert(findings.includes('hidden_secondary_domain'));
  assert(findings.includes('owner_terminal_missing'));
});

test('cross-domain translation and generated-authority termination are enforced', () => {
  const record = clone(load());
  delete record.phase30.relationshipRoutes[0].translationBoundary;
  record.phase30.intentRoutes[0].terminal.ownerContractRef =
    'artifacts/loop-architecture/registry/reusable-artifact-inventory.json';
  const findings = ids(redigest(record), { boundCoverageFindings: [] });
  assert(findings.includes('contract_translation_hidden'));
  assert(findings.includes('generated_authority_terminal'));
});

test('deprecated roots and incomplete report topics remain typed findings', () => {
  const record = clone(load());
  record.phase30.admissionFindings.push({
    path: 'artifacts/review/recreated-live-output.json',
    finding: 'deprecated_root_read_only_source',
    disposition: 'current',
  });
  record.phase30.reportTopics[0].solutionRef = null;
  const findings = ids(redigest(record), { boundCoverageFindings: [] });
  assert(findings.includes('deprecated_root_admitted'));
  assert(findings.includes('report_topic_pair_missing'));
});

test('optimization cannot compensate for semantic loss or incremental mismatch', () => {
  const record = clone(load());
  record.phase30.optimization.nonCompensatoryGuardrails.ownerTerminalLoss = 1;
  record.phase30.optimization.fullIncrementalEquivalent = false;
  const findings = ids(redigest(record), { boundCoverageFindings: [] });
  assert(findings.includes('optimization_semantic_loss'));
  assert(findings.includes('incremental_full_mismatch'));
});

test('adversarial fixture catalog names every exercised invariant', () => {
  const fixture = JSON.parse(
    fs.readFileSync(
      path.resolve(
        ROOT,
        'artifacts/agent-loop/document/documentation-surface/fixtures/adversarial-route-fixtures.json',
      ),
      'utf8',
    ),
  );
  assert.equal(fixture.fixtures.length, 12);
  assert.equal(new Set(fixture.fixtures.map(item => item.expectedFinding)).size, 12);
});
