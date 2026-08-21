#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../..');
const COVERAGE_SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/architecture-domain-coverage-index.schema.json')),
);
const CATALOG = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'vocabularies/architecture-domain-catalog.json')),
);
const REGISTRY_REF = 'artifacts/loop-architecture/registry/loop-artifact-index.md';
const CATALOG_REF =
  'artifacts/loop-architecture/package/architecture-domain-research-contract/vocabularies/architecture-domain-catalog.json';

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function sha256(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function computedDigest(record) {
  const copy = JSON.parse(JSON.stringify(record));
  if (copy.integrity && typeof copy.integrity === 'object') delete copy.integrity.digest;
  return sha256(JSON.stringify(canonicalize(copy)));
}

function fileDigest(ref) {
  return sha256(fs.readFileSync(path.resolve(REPOSITORY_ROOT, ref)));
}

function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}

function duplicates(values) {
  const seen = new Set();
  const duplicate = new Set();
  for (const value of values) {
    if (seen.has(value)) duplicate.add(value);
    seen.add(value);
  }
  return [...duplicate].sort();
}

function registryArtifactRefs() {
  const registryPath = path.resolve(REPOSITORY_ROOT, REGISTRY_REF);
  const registryDirectory = path.posix.dirname(REGISTRY_REF);
  const refs = [];
  for (const line of fs.readFileSync(registryPath, 'utf8').split('\n')) {
    if (!line.startsWith('|')) continue;
    for (const match of line.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      const target = match[1].split('#', 1)[0];
      if (/^[a-z]+:/i.test(target)) continue;
      const normalized = path.posix.normalize(path.posix.join(registryDirectory, target));
      if (normalized.startsWith('artifacts/')) refs.push(normalized);
    }
  }
  return [...new Set(refs)].sort();
}

function coverageFindings(record) {
  const findings = [];
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(COVERAGE_SCHEMA);
  if (!validate(record)) {
    return (validate.errors || []).map(error =>
      issue('schema', error.message || 'schema validation failed', `$${error.instancePath}`),
    );
  }

  const domains = new Map(CATALOG.domains.map(domain => [domain.id, domain]));
  const dimensions = new Set(CATALOG.traitDimensions.map(item => item.id));
  const groups = record.domainCoverage || [];
  const groupIds = groups.map(group => group.domainId);
  const duplicateDomains = duplicates(groupIds);
  if (duplicateDomains.length)
    findings.push(
      issue(
        'duplicate_domain_coverage',
        `domain coverage must be unique: ${duplicateDomains.join(', ')}`,
        '$.domainCoverage',
      ),
    );

  const expectedDomainIds = [...domains.keys()].sort();
  if (JSON.stringify([...groupIds].sort()) !== JSON.stringify(expectedDomainIds))
    findings.push(
      issue(
        'incomplete_domain_population',
        'domainCoverage must contain every catalog domain exactly once',
        '$.domainCoverage',
      ),
    );

  const coveredRefs = groups.flatMap(group => group.artifactRefs || []);
  const duplicateRefs = duplicates(coveredRefs);
  if (duplicateRefs.length)
    findings.push(
      issue(
        'duplicate_primary_coverage',
        `artifact refs may have one primary domain only: ${duplicateRefs.join(', ')}`,
        '$.domainCoverage',
      ),
    );

  const registryRefs = registryArtifactRefs();
  const missing = registryRefs.filter(ref => !coveredRefs.includes(ref));
  const extra = coveredRefs.filter(ref => !registryRefs.includes(ref));
  if (missing.length)
    findings.push(
      issue(
        'registry_artifact_uncovered',
        `registry artifacts are uncovered: ${missing.join(', ')}`,
        '$.domainCoverage',
      ),
    );
  if (extra.length)
    findings.push(
      issue(
        'coverage_artifact_not_registered',
        `coverage contains non-registry artifacts: ${extra.join(', ')}`,
        '$.domainCoverage',
      ),
    );
  if (record.population.uniqueArtifactCount !== registryRefs.length)
    findings.push(
      issue(
        'population_count_mismatch',
        `uniqueArtifactCount must equal ${registryRefs.length}`,
        '$.population.uniqueArtifactCount',
      ),
    );

  if (record.registryBinding.registryRef !== REGISTRY_REF)
    findings.push(issue('registry_ref_mismatch', `registryRef must equal ${REGISTRY_REF}`));
  const currentRegistryDigest = fileDigest(REGISTRY_REF);
  if (record.registryBinding.registryDigest !== currentRegistryDigest)
    findings.push(
      issue(
        'registry_digest_mismatch',
        `registryDigest must equal ${currentRegistryDigest}`,
        '$.registryBinding.registryDigest',
      ),
    );
  if (record.catalogBinding.catalogRef !== CATALOG_REF)
    findings.push(issue('catalog_ref_mismatch', `catalogRef must equal ${CATALOG_REF}`));
  if (record.catalogBinding.catalogDigest !== CATALOG.integrity.digest)
    findings.push(
      issue(
        'catalog_digest_mismatch',
        `catalogDigest must equal ${CATALOG.integrity.digest}`,
        '$.catalogBinding.catalogDigest',
      ),
    );

  const primaryByRef = new Map();
  for (const [index, group] of groups.entries()) {
    const pointer = `$.domainCoverage.${index}`;
    const domain = domains.get(group.domainId);
    if (!domain) continue;
    for (const secondary of group.secondaryDomainIds || []) {
      if (!domains.has(secondary) || secondary === group.domainId)
        findings.push(
          issue(
            'invalid_secondary_domain',
            `${secondary} must be a distinct catalog domain`,
            `${pointer}.secondaryDomainIds`,
          ),
        );
    }
    for (const dimension of group.traitDimensionIds || []) {
      if (!dimensions.has(dimension) || !(domain.traitDimensionIds || []).includes(dimension))
        findings.push(
          issue(
            'inapplicable_coverage_trait',
            `${dimension} is not applicable to ${group.domainId}`,
            `${pointer}.traitDimensionIds`,
          ),
        );
    }
    for (const ref of group.artifactRefs || []) {
      primaryByRef.set(ref, group.domainId);
      const resolved = path.resolve(REPOSITORY_ROOT, ref);
      if (!resolved.startsWith(path.resolve(REPOSITORY_ROOT, 'artifacts') + path.sep))
        findings.push(issue('coverage_path_escape', `${ref} escapes artifacts`, pointer));
      else if (!fs.existsSync(resolved))
        findings.push(issue('coverage_artifact_missing', `${ref} does not exist`, pointer));
    }
  }

  for (const domain of CATALOG.domains) {
    for (const ref of domain.primaryArtifactRefs || []) {
      if (registryRefs.includes(ref) && primaryByRef.get(ref) !== domain.id)
        findings.push(
          issue(
            'catalog_primary_owner_mismatch',
            `${ref} must have primary domain ${domain.id}`,
            '$.domainCoverage',
          ),
        );
    }
  }

  const expectedDigest = computedDigest(record);
  if (record.integrity.digest !== expectedDigest)
    findings.push(
      issue(
        'coverage_integrity_digest_mismatch',
        `coverage digest must equal ${expectedDigest}`,
        '$.integrity.digest',
      ),
    );
  return findings.sort((left, right) =>
    `${left.pointer}:${left.id}:${left.reason}`.localeCompare(
      `${right.pointer}:${right.id}:${right.reason}`,
    ),
  );
}

function main(argv) {
  const pretty = argv.includes('--pretty');
  const digestOnly = argv.includes('--digest-only');
  const registryDigestOnly = argv.includes('--registry-digest-only');
  const positional = argv.filter(arg => !arg.startsWith('--'));
  if (registryDigestOnly) {
    process.stdout.write(`${fileDigest(REGISTRY_REF)}\n`);
    return 0;
  }
  if (positional.length !== 1) {
    process.stderr.write(
      'usage: check_architecture_domain_coverage.cjs [--pretty|--digest-only] <coverage.json> | --registry-digest-only\n',
    );
    return 2;
  }
  const file = path.resolve(positional[0]);
  const record = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (digestOnly) {
    process.stdout.write(`${computedDigest(record)}\n`);
    return 0;
  }
  const findings = coverageFindings(record);
  const report = {
    kind: 'architecture-domain-coverage-check-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    file,
    acceptedAsEvidence: findings.length === 0,
    findings,
  };
  process.stdout.write(`${JSON.stringify(report, null, pretty ? 2 : 0)}\n`);
  return findings.length ? 1 : 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = {
  CATALOG,
  computedDigest,
  coverageFindings,
  fileDigest,
  registryArtifactRefs,
};
