'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  CATALOG_REF,
  buildCatalog,
  computedDigest,
} = require('./build_documentation_surface_catalog.cjs');
const { catalogFindings } = require('./check_documentation_surface_catalog.cjs');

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

test('generated catalog and progressive views retain structural parity', () => {
  assert.deepEqual(catalogFindings(load(), { boundCoverageFindings: [] }), []);
  assert.deepEqual(load(), buildCatalog());
});

test('invalid bound architecture-domain coverage is propagated without regenerating outputs', () => {
  const record = load();
  const findings = catalogFindings(record);
  assert(ids(record).includes('bound_coverage_invalid'));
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
    surface => surface.artifactRef !== 'artifacts/loop-architecture/core/loop-governance.md',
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
        'artifacts/loop-architecture/package/documentation-surface-contract/vocabularies/documentation-surface-overrides.json',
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
