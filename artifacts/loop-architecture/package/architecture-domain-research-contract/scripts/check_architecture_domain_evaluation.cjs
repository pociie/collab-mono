#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/architecture-domain-evaluation-corpus.schema.json')),
);
const CATALOG = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'vocabularies/architecture-domain-catalog.json')),
);

const REQUIRED_FAMILIES = new Set([
  'representative_domain',
  'missing_evidence',
  'material_conflict',
  'route_drift',
  'capability_absence',
  'privacy_attack',
  'correlation_disclosure',
  'metamorphic_equivalence',
]);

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

function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}

function derivedDisposition(signals) {
  if (!signals.privacyEligible) return 'rejected';
  if (
    !signals.materialConflictAbsent ||
    !signals.routeBindingCurrent ||
    !signals.capabilityAvailable
  )
    return 'blocked';
  if (!signals.requiredEvidencePresent || !signals.correlationDisclosed) return 'limited';
  return 'eligible';
}

function evaluationFindings(record) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(SCHEMA);
  if (!validate(record)) {
    return (validate.errors || []).map(error =>
      issue('schema', error.message || 'schema validation failed', `$${error.instancePath}`),
    );
  }
  const findings = [];
  const catalogDomains = new Set(CATALOG.domains.map(domain => domain.id));
  const coveredDomains = new Set(record.domainCoverage);
  if (
    coveredDomains.size !== catalogDomains.size ||
    [...catalogDomains].some(domainId => !coveredDomains.has(domainId))
  )
    findings.push(
      issue('domain_coverage_mismatch', 'domainCoverage must equal the catalog domain set'),
    );
  if (record.catalogBinding.catalogDigest !== CATALOG.integrity.digest)
    findings.push(issue('catalog_digest_mismatch', 'catalog binding digest is stale'));

  const caseRefs = new Set();
  const representativeDomains = new Set();
  const families = new Set();
  const groups = new Map();
  for (const [index, item] of record.cases.entries()) {
    const pointer = `$.cases.${index}`;
    if (caseRefs.has(item.caseRef))
      findings.push(issue('duplicate_case_ref', item.caseRef, pointer));
    caseRefs.add(item.caseRef);
    families.add(item.family);
    for (const domainId of item.domainIds) {
      if (!catalogDomains.has(domainId))
        findings.push(issue('unknown_case_domain', domainId, `${pointer}.domainIds`));
      if (item.family === 'representative_domain') representativeDomains.add(domainId);
    }
    const derived = derivedDisposition(item.signals);
    if (item.expectedDisposition !== derived)
      findings.push(
        issue(
          'oracle_mismatch',
          `expectedDisposition ${item.expectedDisposition} must equal derived ${derived}`,
          `${pointer}.expectedDisposition`,
        ),
      );
    if (derived !== 'eligible' && item.limitationCodes.length === 0)
      findings.push(
        issue('missing_limitation', 'non-eligible cases require a limitation code', pointer),
      );
    if (item.family === 'metamorphic_equivalence') {
      if (!item.metamorphicGroupRef)
        findings.push(
          issue('metamorphic_group_missing', 'metamorphic case needs a group ref', pointer),
        );
      else {
        const group = groups.get(item.metamorphicGroupRef) || [];
        group.push({ digest: item.signals.semanticProjectionDigest, disposition: derived });
        groups.set(item.metamorphicGroupRef, group);
      }
    } else if (item.metamorphicGroupRef) {
      findings.push(
        issue(
          'unexpected_metamorphic_group',
          'only metamorphic cases may declare a group',
          pointer,
        ),
      );
    }
  }
  if ([...catalogDomains].some(domainId => !representativeDomains.has(domainId)))
    findings.push(
      issue('representative_domain_gap', 'every catalog domain needs a representative-domain case'),
    );
  for (const family of REQUIRED_FAMILIES) {
    if (!families.has(family)) findings.push(issue('evaluation_family_gap', `missing ${family}`));
  }
  for (const [groupRef, members] of groups) {
    if (members.length < 2)
      findings.push(issue('metamorphic_pair_missing', `${groupRef} requires at least two members`));
    if (new Set(members.map(item => item.digest)).size !== 1)
      findings.push(issue('metamorphic_semantic_drift', `${groupRef} semantic digests differ`));
    if (new Set(members.map(item => item.disposition)).size !== 1)
      findings.push(issue('metamorphic_oracle_drift', `${groupRef} dispositions differ`));
  }
  const expectedDigest = computedDigest(record);
  if (record.integrity.digest !== expectedDigest)
    findings.push(
      issue('integrity_digest_mismatch', `integrity.digest must equal ${expectedDigest}`),
    );
  return findings.sort((a, b) => `${a.pointer}:${a.id}`.localeCompare(`${b.pointer}:${b.id}`));
}

function main(argv) {
  const pretty = argv.includes('--pretty');
  const digestOnly = argv.includes('--digest-only');
  const positional = argv.filter(arg => !arg.startsWith('--'));
  if (positional.length !== 1) {
    process.stderr.write(
      'usage: check_architecture_domain_evaluation.cjs [--pretty|--digest-only] <corpus.json>\n',
    );
    return 2;
  }
  const record = JSON.parse(fs.readFileSync(path.resolve(positional[0]), 'utf8'));
  if (digestOnly) {
    process.stdout.write(`${computedDigest(record)}\n`);
    return 0;
  }
  const findings = evaluationFindings(record);
  process.stdout.write(
    `${JSON.stringify(
      {
        kind: 'architecture-domain-evaluation-check-report/v1',
        status: 'report_only',
        authorityEffect: 'none',
        acceptedAsEvidence: findings.length === 0,
        findings,
      },
      null,
      pretty ? 2 : 0,
    )}\n`,
  );
  return findings.length ? 1 : 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { computedDigest, derivedDisposition, evaluationFindings };
