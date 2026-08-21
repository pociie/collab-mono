'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { computedDigest, coverageFindings } = require('./check_architecture_domain_coverage.cjs');

const EXAMPLE = path.resolve(__dirname, '../vocabularies/architecture-domain-coverage-index.json');

function load() {
  return JSON.parse(fs.readFileSync(EXAMPLE, 'utf8'));
}

function redigest(record) {
  record.integrity.digest = computedDigest(record);
  return record;
}

function ids(record) {
  return coverageFindings(record).map(finding => finding.id);
}

test('complete registry coverage is accepted', () => {
  assert.deepEqual(coverageFindings(load()), []);
});

test('missing registry coverage is rejected', () => {
  const record = load();
  record.domainCoverage[0].artifactRefs.pop();
  redigest(record);
  assert(ids(record).includes('registry_artifact_uncovered'));
});

test('non-registry coverage is rejected', () => {
  const record = load();
  record.domainCoverage[0].artifactRefs.push('artifacts/unregistered.example.md');
  redigest(record);
  assert(ids(record).includes('coverage_artifact_not_registered'));
});

test('duplicate primary coverage is rejected', () => {
  const record = load();
  record.domainCoverage[1].artifactRefs.push(record.domainCoverage[0].artifactRefs[0]);
  redigest(record);
  assert(ids(record).includes('duplicate_primary_coverage'));
});

test('stale registry digest is rejected', () => {
  const record = load();
  record.registryBinding.registryDigest = `sha256:${'a'.repeat(64)}`;
  redigest(record);
  assert(ids(record).includes('registry_digest_mismatch'));
});

test('population count drift is rejected', () => {
  const record = load();
  record.population.uniqueArtifactCount += 1;
  redigest(record);
  assert(ids(record).includes('population_count_mismatch'));
});

test('catalog primary ownership mismatch is rejected', () => {
  const record = load();
  const ref = 'artifacts/loop-architecture/core/ubiquitous-language-governance.md';
  record.domainCoverage[0].artifactRefs = record.domainCoverage[0].artifactRefs.filter(
    item => item !== ref,
  );
  record.domainCoverage[1].artifactRefs.push(ref);
  redigest(record);
  assert(ids(record).includes('catalog_primary_owner_mismatch'));
});

test('inapplicable trait dimension is rejected', () => {
  const record = load();
  record.domainCoverage[0].traitDimensionIds[0] = 'provider_neutral_provider_bound';
  redigest(record);
  assert(ids(record).includes('inapplicable_coverage_trait'));
});

test('self secondary domain is rejected', () => {
  const record = load();
  record.domainCoverage[0].secondaryDomainIds.push(record.domainCoverage[0].domainId);
  redigest(record);
  assert(ids(record).includes('invalid_secondary_domain'));
});

test('unsealed coverage mutation is rejected', () => {
  const record = load();
  record.population.limitations.push('mutated without resealing');
  assert(ids(record).includes('coverage_integrity_digest_mismatch'));
});
