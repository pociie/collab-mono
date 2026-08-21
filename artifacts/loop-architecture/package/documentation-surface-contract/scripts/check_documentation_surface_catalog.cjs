#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;
const {
  CATALOG_REF,
  VIEW_REFS,
  buildCatalog,
  computedDigest,
  generatedViews,
  registryEntries,
} = require('./build_documentation_surface_catalog.cjs');
const {
  coverageFindings,
} = require('../../architecture-domain-research-contract/scripts/check_architecture_domain_coverage.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const ROOT = path.resolve(PACKAGE, '../../../..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/documentation-surface-catalog.schema.json'), 'utf8'),
);
const COVERAGE_REF = path.resolve(
  ROOT,
  'artifacts/loop-architecture/package/architecture-domain-research-contract/vocabularies/architecture-domain-coverage-index.json',
);

function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}

function sameSet(left, right) {
  return JSON.stringify([...left].sort()) === JSON.stringify([...right].sort());
}

function resolveLink(fromRef, target) {
  const bare = target.split('#', 1)[0];
  if (/^[a-z]+:/i.test(bare) || bare.startsWith('/')) return null;
  return path.posix.normalize(path.posix.join(path.posix.dirname(fromRef), bare));
}

function guaranteedReferenceLinks(surfaceRef) {
  const absolute = path.resolve(ROOT, surfaceRef);
  if (!fs.existsSync(absolute) || !surfaceRef.endsWith('.md')) return [];
  const markdown = fs.readFileSync(absolute, 'utf8');
  const section =
    markdown.match(/## Guaranteed Local References\s+([\s\S]*?)(?=\n## |$)/i)?.[1] || '';
  return [...section.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)]
    .map(match => resolveLink(surfaceRef, match[1]))
    .filter(Boolean);
}

function catalogFindings(record, options = {}) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(SCHEMA);
  if (!validate(record)) {
    return (validate.errors || []).map(error =>
      issue('schema', error.message || 'schema validation failed', `$${error.instancePath}`),
    );
  }
  const findings = [];
  const boundCoverageFindings =
    options.boundCoverageFindings ??
    coverageFindings(JSON.parse(fs.readFileSync(COVERAGE_REF, 'utf8')));
  if (boundCoverageFindings.length)
    findings.push(
      issue(
        'bound_coverage_invalid',
        `bound architecture-domain coverage failed: ${boundCoverageFindings
          .map(finding => finding.id)
          .sort()
          .join(', ')}`,
        '$.bindings.architectureDomainCoverageRef',
      ),
    );
  const surfaces = new Map();
  for (const [index, surface] of record.surfaces.entries()) {
    if (surfaces.has(surface.artifactRef))
      findings.push(issue('duplicate_surface', surface.artifactRef, `$.surfaces.${index}`));
    surfaces.set(surface.artifactRef, surface);
    if (!fs.existsSync(path.resolve(ROOT, surface.artifactRef)))
      findings.push(issue('missing_surface', surface.artifactRef, `$.surfaces.${index}`));
    if (
      ['candidate_plan', 'review_evidence', 'research_reference'].includes(surface.documentRole) &&
      surface.defaultContext
    )
      findings.push(
        issue(
          'evidence_in_default_context',
          `${surface.documentRole} cannot be default context`,
          `$.surfaces.${index}.defaultContext`,
        ),
      );
    if (
      surface.lifecycleStatus === 'candidate' &&
      surface.defaultContext &&
      surface.documentRole !== 'generated_navigation'
    )
      findings.push(
        issue(
          'candidate_in_default_context',
          'candidate owner content cannot be default context',
          `$.surfaces.${index}`,
        ),
      );
  }
  const registeredExpected = new Set(registryEntries().map(entry => entry.artifactRef));
  const registeredActual = new Set(
    record.surfaces.filter(surface => surface.registered).map(surface => surface.artifactRef),
  );
  if (!sameSet(registeredExpected, registeredActual))
    findings.push(
      issue(
        'registered_surface_set_mismatch',
        'registered surfaces must exactly equal registry entries',
      ),
    );

  const responsibilityIds = new Set();
  for (const [index, binding] of record.responsibilityBindings.entries()) {
    if (responsibilityIds.has(binding.responsibilityId))
      findings.push(
        issue(
          'duplicate_canonical_responsibility',
          binding.responsibilityId,
          `$.responsibilityBindings.${index}`,
        ),
      );
    responsibilityIds.add(binding.responsibilityId);
    if (!surfaces.has(binding.canonicalOwnerRef))
      findings.push(
        issue(
          'unknown_canonical_owner',
          binding.canonicalOwnerRef,
          `$.responsibilityBindings.${index}`,
        ),
      );
    for (const consumerRef of binding.consumerRefs) {
      if (!surfaces.has(consumerRef))
        findings.push(
          issue(
            'unknown_responsibility_consumer',
            consumerRef,
            `$.responsibilityBindings.${index}`,
          ),
        );
    }
  }
  const intentIds = new Set();
  for (const [index, route] of record.intentRoutes.entries()) {
    if (intentIds.has(route.intentId))
      findings.push(issue('duplicate_intent', route.intentId, `$.intentRoutes.${index}`));
    intentIds.add(route.intentId);
    for (const ref of [route.entryRef, ...route.nextRefs]) {
      if (!surfaces.has(ref))
        findings.push(issue('unknown_intent_surface', ref, `$.intentRoutes.${index}`));
    }
  }
  const expectedPatterns = new Set(
    JSON.parse(
      fs.readFileSync(path.resolve(ROOT, record.bindings.kernelRegistryRef), 'utf8'),
    ).kernels.map(pattern => pattern.kernelId),
  );
  const actualPatterns = new Set(
    record.patternRepresentation.profiles.map(profile => profile.patternId),
  );
  if (!sameSet(expectedPatterns, actualPatterns))
    findings.push(
      issue('pattern_representation_gap', 'profiles must exactly cover canonical pattern ids'),
    );
  for (const [index, profile] of record.patternRepresentation.profiles.entries()) {
    for (const ref of [profile.protocolRef, profile.exampleRef]) {
      if (!fs.existsSync(path.resolve(ROOT, ref)))
        findings.push(
          issue('missing_pattern_surface', ref, `$.patternRepresentation.profiles.${index}`),
        );
    }
  }
  const evidenceRefs = new Set(
    record.surfaces
      .filter(surface => ['candidate_plan', 'review_evidence'].includes(surface.documentRole))
      .map(surface => surface.artifactRef),
  );
  for (const surface of record.surfaces.filter(
    item => item.registered && item.artifactRef.endsWith('.md'),
  )) {
    for (const linkedRef of guaranteedReferenceLinks(surface.artifactRef)) {
      if (evidenceRefs.has(linkedRef))
        findings.push(
          issue(
            'candidate_evidence_in_guaranteed_references',
            `${surface.artifactRef} exposes ${linkedRef} as guaranteed context`,
          ),
        );
    }
  }
  const expected = buildCatalog();
  if (JSON.stringify(record) !== JSON.stringify(expected))
    findings.push(
      issue('generated_catalog_drift', 'catalog must equal the deterministic source projection'),
    );
  const views = generatedViews(record);
  for (const [ref, expectedContent] of Object.entries(views)) {
    const observed = fs.existsSync(path.resolve(ROOT, ref))
      ? fs.readFileSync(path.resolve(ROOT, ref), 'utf8')
      : null;
    if (observed !== expectedContent)
      findings.push(issue('generated_view_drift', `${ref} is stale or missing`, `$.views.${ref}`));
  }
  if (record.integrity.digest !== computedDigest(record))
    findings.push(issue('integrity_digest_mismatch', 'catalog integrity digest is stale'));
  return findings.sort((a, b) => `${a.pointer}:${a.id}`.localeCompare(`${b.pointer}:${b.id}`));
}

function main(argv) {
  const pretty = argv.includes('--pretty');
  const catalogPath = path.resolve(ROOT, CATALOG_REF);
  const record = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const findings = catalogFindings(record);
  process.stdout.write(
    `${JSON.stringify(
      {
        kind: 'documentation-surface-catalog-check-report/v1',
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

module.exports = { COVERAGE_REF, catalogFindings, guaranteedReferenceLinks };
