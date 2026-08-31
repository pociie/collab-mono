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
} = require('./build_documentation_surface_policy.cjs');
const {
  DOMAIN_ROUTE_INPUT_PROJECTION_FIELDS,
  SOURCE_REFS,
  digestBytes,
  rawDigest,
  sourceDigest,
} = require('./phase30_documentation_model.cjs');
const {
  coverageFindings,
} = require('../../../meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/check_architecture_domain_coverage.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const ROOT = path.resolve(PACKAGE, '../../../..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/documentation-surface-policy.schema.json'), 'utf8'),
);
const COVERAGE_REF = path.resolve(
  ROOT,
  'artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/vocabularies/architecture-domain-coverage-index.json',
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
  const defaults = record.surfaces.filter(surface => surface.defaultContext);
  if (defaults.length !== 1 || defaults[0]?.artifactRef !== 'artifacts/loop-architecture/README.md')
    findings.push(
      issue(
        'default_router_not_unique',
        'exactly the root operating router must be default context',
        '$.surfaces',
      ),
    );
  const expected = buildCatalog();
  const registeredExpected = new Set(
    expected.surfaces.filter(surface => surface.registered).map(surface => surface.artifactRef),
  );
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
  const phase30 = record.phase30;
  const sourceBindings = new Map(
    phase30.sourceBindings.map(binding => [binding.sourceId, binding]),
  );
  for (const [sourceId, ref] of Object.entries(SOURCE_REFS)) {
    const binding = sourceBindings.get(sourceId);
    if (!binding || binding.ref !== ref || binding.digest !== sourceDigest(sourceId, ref))
      findings.push(issue('phase30_source_digest_drift', ref, '$.phase30.sourceBindings'));
    const expectedDigestKind =
      sourceId === 'domain' ? 'canonical_route_input_projection_sha256' : 'raw_sha256';
    const expectedProjectionFields =
      sourceId === 'domain' ? DOMAIN_ROUTE_INPUT_PROJECTION_FIELDS : ['$rawBytes'];
    if (
      !binding ||
      binding.digestKind !== expectedDigestKind ||
      JSON.stringify(binding.projectionFields || []) !== JSON.stringify(expectedProjectionFields)
    )
      findings.push(issue('phase30_source_projection_drift', ref, '$.phase30.sourceBindings'));
  }
  const acceptedDomain = JSON.parse(
    fs.readFileSync(path.resolve(ROOT, SOURCE_REFS.domain), 'utf8'),
  );
  const acceptedRule = JSON.parse(fs.readFileSync(path.resolve(ROOT, SOURCE_REFS.rule), 'utf8'));
  if (phase30.domainRoutes.length !== acceptedDomain.domains.length)
    findings.push(issue('orphan_domain', 'domain route population is incomplete'));
  if (phase30.relationshipRoutes.length !== acceptedDomain.contextMapEdges.length)
    findings.push(
      issue('orphan_relationship', 'cross-domain relationship route population is incomplete'),
    );
  if (phase30.ruleRoutes.length !== acceptedRule.semanticRules.length)
    findings.push(issue('orphan_rule', 'semantic rule route population is incomplete'));
  const expectedSecondary = new Map(
    acceptedRule.semanticRules.map(item => [
      item.payload.ruleId,
      [...item.payload.secondaryDomains.refs].sort(),
    ]),
  );
  for (const route of phase30.ruleRoutes) {
    if (
      !sameSet(
        new Set(route.secondaryDomainIds),
        new Set(expectedSecondary.get(route.ruleId) || []),
      )
    )
      findings.push(issue('hidden_secondary_domain', route.ruleId, '$.phase30.ruleRoutes'));
    if (
      !route.terminal ||
      !['canonical_owner', 'owner_pending', 'unavailable'].includes(route.terminal.status)
    )
      findings.push(issue('owner_terminal_missing', route.ruleId, '$.phase30.ruleRoutes'));
  }
  for (const route of [...phase30.domainRoutes, ...phase30.relationshipRoutes]) {
    if (
      !route.terminal ||
      !['canonical_owner', 'owner_pending', 'unavailable'].includes(route.terminal.status)
    )
      findings.push(issue('owner_terminal_missing', JSON.stringify(route), '$.phase30'));
    if (route.terminal.status === 'canonical_owner' && !route.terminal.ownerContractRef)
      findings.push(issue('canonical_owner_ref_missing', JSON.stringify(route), '$.phase30'));
  }
  for (const route of phase30.relationshipRoutes) {
    if (!route.translationBoundary || !route.providedContract || !route.consumedContract)
      findings.push(
        issue('contract_translation_hidden', route.relationshipRef, '$.phase30.relationshipRoutes'),
      );
  }
  const requiredFamilies = [
    'byLifecycle',
    'byStage',
    'byEffectiveMode',
    'byRole',
    'byRiskEffect',
    'byToolFamily',
    'byConformance',
    'byRuntimeConsumer',
  ];
  for (const family of requiredFamilies) {
    if (!Array.isArray(phase30.routeFamilies[family]) || !phase30.routeFamilies[family].length)
      findings.push(issue('route_family_missing', family, '$.phase30.routeFamilies'));
  }
  const generatedRefs = new Set(
    record.surfaces
      .filter(surface => surface.authorityClass === 'generated_projection')
      .map(surface => surface.artifactRef),
  );
  const terminals = [
    ...phase30.intentRoutes,
    ...phase30.domainRoutes,
    ...phase30.relationshipRoutes,
    ...phase30.ruleRoutes,
    ...phase30.responsibilityRoutes,
    ...Object.values(phase30.routeFamilies).flat(),
  ].map(route => route.terminal);
  if (
    terminals.some(
      terminal =>
        terminal?.status === 'canonical_owner' && generatedRefs.has(terminal.ownerContractRef),
    )
  )
    findings.push(
      issue(
        'generated_authority_terminal',
        'generated views cannot terminate as semantic authority',
      ),
    );
  for (const finding of phase30.admissionFindings) {
    if (
      (finding.path.startsWith('artifacts/loop-architecture/evidence/') ||
        finding.path.startsWith('artifacts/review/')) &&
      finding.disposition !== 'not_default_not_current_not_new_output'
    )
      findings.push(issue('deprecated_root_admitted', finding.path, '$.phase30.admissionFindings'));
  }
  const requiredAdmissionFields = [
    'path',
    'purpose',
    'semanticOwner',
    'stateClass',
    'lifecycle',
    'authorityEffect',
    'privacyRetention',
    'canonicalRoot',
    'indexDisposition',
  ];
  for (const [index, admission] of phase30.newFileAdmissions.entries()) {
    if (requiredAdmissionFields.some(field => admission[field] == null || admission[field] === ''))
      findings.push(
        issue(
          'new_file_admission_incomplete',
          admission.path,
          `$.phase30.newFileAdmissions.${index}`,
        ),
      );
    if (!fs.existsSync(path.resolve(ROOT, admission.path)))
      findings.push(
        issue(
          'new_file_admission_target_missing',
          admission.path,
          `$.phase30.newFileAdmissions.${index}`,
        ),
      );
  }
  for (const topic of phase30.reportTopics) {
    if (!topic.problemRef || !topic.solutionRef)
      findings.push(issue('report_topic_pair_missing', topic.topicId, '$.phase30.reportTopics'));
    if (!topic.statusBoundary || topic.canonicalNarrativeRef !== topic.solutionRef)
      findings.push(
        issue('report_status_boundary_missing', topic.topicId, '$.phase30.reportTopics'),
      );
    if (!topic.stableProblemIds.length)
      findings.push(issue('report_problem_id_missing', topic.topicId, '$.phase30.reportTopics'));
  }
  if (phase30.coverage.routes.ownerTerminalSuccess !== phase30.coverage.routes.total)
    findings.push(
      issue('route_closure_incomplete', 'every route must reach an owner or typed terminal'),
    );
  if (phase30.readerTasks.some(task => task.success !== true))
    findings.push(
      issue('reader_task_failed', 'representative reader task did not reach its expected terminal'),
    );
  if (Object.values(phase30.optimization.nonCompensatoryGuardrails).some(value => value !== 0))
    findings.push(
      issue('optimization_semantic_loss', 'size reduction cannot compensate for semantic loss'),
    );
  if (!phase30.optimization.fullIncrementalEquivalent)
    findings.push(issue('incremental_full_mismatch', 'incremental and full route findings differ'));
  const fullRouteIds = [
    ...phase30.intentRoutes.map(route => `intent:${route.intentId}`),
    ...phase30.domainRoutes.map(route => `domain:${route.domainId}`),
    ...phase30.relationshipRoutes.map(route => `relationship:${route.relationshipRef}`),
    ...phase30.ruleRoutes.map(route => `rule:${route.ruleId}`),
    ...phase30.responsibilityRoutes.map(route => `responsibility:${route.responsibilityId}`),
    ...Object.entries(phase30.routeFamilies).flatMap(([family, routes]) =>
      routes.map(route => `${family}:${route.routeId}`),
    ),
  ].sort();
  const indexedRouteIds = phase30.incrementalInvalidation.sourceRoutes
    .flatMap(item => item.routeIds)
    .sort();
  if (
    JSON.stringify(fullRouteIds) !== JSON.stringify(indexedRouteIds) ||
    phase30.incrementalInvalidation.fullRouteCount !== fullRouteIds.length ||
    phase30.incrementalInvalidation.indexedRouteCount !== indexedRouteIds.length ||
    phase30.incrementalInvalidation.findingOrderDigest !== digestBytes(fullRouteIds.join('\n'))
  )
    findings.push(
      issue(
        'incremental_full_mismatch',
        'source invalidation index differs from full route closure',
      ),
    );
  const serialized = JSON.stringify(phase30);
  for (const prohibited of ['/Users/', 'term_', 'dispatch-capability', 'BEGIN PRIVATE KEY']) {
    if (serialized.includes(prohibited))
      findings.push(issue('tracked_runtime_private_fact', prohibited, '$.phase30'));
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
  const evidenceRef = path.resolve(
    ROOT,
    'artifacts/agent-loop/document/documentation-surface/vocabularies/documentation-surface-generation-evidence.json',
  );
  if (!fs.existsSync(evidenceRef)) {
    findings.push(issue('generation_evidence_missing', path.relative(ROOT, evidenceRef)));
  } else {
    const evidence = JSON.parse(fs.readFileSync(evidenceRef, 'utf8'));
    const expectedGenerated = Object.entries(views).map(([ref, content]) => ({
      ref,
      bytes: Buffer.byteLength(content),
      digest: digestBytes(content),
    }));
    if (JSON.stringify(evidence.generated) !== JSON.stringify(expectedGenerated))
      findings.push(issue('generation_evidence_drift', 'generated byte/digest evidence is stale'));
    if (evidence.catalogDigest !== record.integrity.digest)
      findings.push(
        issue('generation_catalog_digest_drift', 'generation evidence catalog digest is stale'),
      );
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
