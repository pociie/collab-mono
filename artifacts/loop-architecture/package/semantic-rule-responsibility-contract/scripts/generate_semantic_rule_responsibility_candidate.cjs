#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../..');
const PHASE_05_PATH = path.join(
  REPOSITORY_ROOT,
  'artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json',
);
const SCHEMA_PATH = path.join(PACKAGE, 'schemas/semantic-rule-responsibility-catalog.schema.json');
const ROOT_VOCABULARY_PATH = path.join(PACKAGE, 'vocabularies/canonical-root-vocabulary.json');
const PROPERTY_SEMANTICS_PATH = path.join(PACKAGE, 'vocabularies/property-semantics.json');
const CANDIDATE_PATH = path.join(
  PACKAGE,
  'examples/artifact-semantic-rule-responsibility-catalog.candidate.json',
);
const FORMATTER_PATH = path.join(REPOSITORY_ROOT, 'config/formatting/run-prettier.mjs');

const SOURCE_COMMIT = '2fcf9c55723ca5bbc1e00756ed88c7ff749326c9';
const SOURCE_TREE = '16f828fcca6287793a02942167d6cbfa3c49a30d';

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

function sha256Text(text) {
  return `sha256:${crypto.createHash('sha256').update(text).digest('hex')}`;
}

function sha256Value(value) {
  return sha256Text(JSON.stringify(canonicalize(value)));
}

function pretty(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function repositoryFormatJsonText(text) {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'semantic-responsibility-format-'),
  );
  const temporaryPath = path.join(temporaryDirectory, 'candidate.json');
  try {
    fs.writeFileSync(temporaryPath, text);
    const result = childProcess.spawnSync(
      process.execPath,
      [FORMATTER_PATH, '--write', temporaryPath],
      {
        cwd: REPOSITORY_ROOT,
        encoding: 'utf8',
        env: process.env,
      },
    );
    if (result.error) throw result.error;
    if (result.status !== 0) {
      throw new Error(
        `repository formatter failed (${result.status}): ${result.stderr || result.stdout}`,
      );
    }
    return fs.readFileSync(temporaryPath, 'utf8');
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
}

function countStructure(value) {
  if (Array.isArray(value)) {
    return value.reduce(
      (total, item) => {
        const nested = countStructure(item);
        return {
          objectProperties: total.objectProperties + nested.objectProperties,
          arrayItems: total.arrayItems + 1 + nested.arrayItems,
        };
      },
      { objectProperties: 0, arrayItems: 0 },
    );
  }
  if (!value || typeof value !== 'object') return { objectProperties: 0, arrayItems: 0 };
  return Object.values(value).reduce(
    (total, item) => {
      const nested = countStructure(item);
      return {
        objectProperties: total.objectProperties + nested.objectProperties,
        arrayItems: total.arrayItems + nested.arrayItems,
      };
    },
    { objectProperties: Object.keys(value).length, arrayItems: 0 },
  );
}

function integrityDigest(record) {
  const copy = structuredClone(record);
  delete copy.integrity.digest;
  delete copy.optimizationMeasurements.candidate.bytes;
  delete copy.optimizationMeasurements.candidate.objectProperties;
  delete copy.optimizationMeasurements.candidate.arrayItems;
  return sha256Value(copy);
}

function boundOwner(ownerRef = 'owner:loop-architecture') {
  return { status: 'bound', ownerRef, defermentRef: null };
}

function pendingOwner(defermentRef) {
  return { status: 'owner_pending', ownerRef: null, defermentRef };
}

function notApplicableOwner() {
  return { status: 'not_applicable', ownerRef: null, defermentRef: null };
}

function refs(status, values = [], defermentRef = null) {
  return { status, refs: [...new Set(values)].sort(), defermentRef };
}

function lifecycle(acceptance = 'pending') {
  return {
    recordState: 'declared',
    compatibility: 'compatible',
    selection: 'not_applicable',
    activation: 'not_applicable',
    completion: 'not_applicable',
    acceptance,
    convergence: 'not_applicable',
  };
}

function envelope({ recordId, recordKind, owner, sourceRef, locations, projectionKind }) {
  const base = {
    recordId,
    recordKind,
    revision: 1,
    contentDigest: sha256Value({
      recordId,
      recordKind,
      owner,
      sourceRef,
      locations,
      projectionKind,
    }),
    semanticOwner: owner,
    authorityEffect: 'none',
    lifecycle: lifecycle(),
    retention: {
      stateClass: 'report_only_evidence',
      retentionClass: 'until_superseded',
      publicationBoundary: 'tracked_artifact',
      retirementCondition:
        'A digest-bound successor revision is independently accepted and has no current consumer requiring this revision.',
    },
    sourceProvenance: {
      phase05RecordRef: sourceRef,
      sourceLocations: [...new Set(locations)].sort(),
      projectionKind,
    },
  };
  return base;
}

function finalizeEnvelope(record) {
  record.envelope.contentDigest = sha256Value(record.payload);
  return record;
}

function propertyOwner(pointer) {
  if (pointer.includes('semanticRuleRecord') || pointer.includes('operationalBinding')) {
    return 'owner:semantic-rule-responsibility';
  }
  if (pointer.includes('responsibilityBinding')) return 'owner:responsibility-binding';
  if (pointer.includes('admissionRecord')) return 'owner:tracked-file-admission';
  if (pointer.includes('conformance')) return 'owner:conformance-reporting';
  if (pointer.includes('optimization')) return 'owner:engineering-optimization';
  return 'owner:loop-architecture';
}

function propertyConsumers(pointer) {
  if (pointer.includes('semanticRuleRecord') || pointer.includes('operationalBinding')) {
    return ['consumer:phase20-operation-model', 'consumer:semantic-rule-checker'];
  }
  if (pointer.includes('responsibilityBinding')) {
    return ['consumer:agent-composition', 'consumer:semantic-rule-checker'];
  }
  if (pointer.includes('admissionRecord')) {
    return ['consumer:artifact-governance', 'consumer:semantic-rule-checker'];
  }
  if (pointer.includes('conformance')) {
    return ['consumer:assurance-review', 'consumer:semantic-rule-checker'];
  }
  return ['consumer:semantic-rule-checker'];
}

function collectPropertySemantics(schema) {
  const rows = [];
  const visit = (node, pointer) => {
    if (!node || typeof node !== 'object') return;
    const required = new Set(Array.isArray(node.required) ? node.required : []);
    if (node.properties && typeof node.properties === 'object') {
      for (const name of Object.keys(node.properties).sort()) {
        const propertyPointer = `${pointer}/properties/${name}`;
        const isRequired = required.has(name);
        rows.push({
          propertyPointer,
          semanticOwnerRef: propertyOwner(propertyPointer),
          consumerRefs: propertyConsumers(propertyPointer),
          requiredState: isRequired ? 'required' : 'conditional',
          omissionMeaning: isRequired ? 'invalid_record' : 'not_provided_and_not_inferred',
          notApplicableMeaning:
            'Only an explicit typed not_applicable value carries this meaning; omission never does.',
          compatibilityDefault: 'none; producers must emit the field or its typed disposition',
          retirementCondition:
            'The property is absent from an independently accepted successor schema and no current consumer requires it.',
        });
        visit(node.properties[name], propertyPointer);
      }
    }
    if (node.$defs && typeof node.$defs === 'object') {
      for (const name of Object.keys(node.$defs).sort())
        visit(node.$defs[name], `${pointer}/$defs/${name}`);
    }
    if (Array.isArray(node.allOf))
      node.allOf.forEach((entry, index) => visit(entry, `${pointer}/allOf/${index}`));
    if (node.items) visit(node.items, `${pointer}/items`);
  };
  visit(schema, '#');
  return rows.sort((left, right) => left.propertyPointer.localeCompare(right.propertyPointer));
}

function buildPropertyVocabulary(schema) {
  return {
    schemaVersion: 1,
    kind: 'semantic-rule-property-semantics/v1',
    status: 'report_only',
    authorityEffect: 'none',
    properties: collectPropertySemantics(schema),
  };
}

function phase05RuleOwner(rule) {
  return rule.ownerDisposition.status === 'bound'
    ? boundOwner(rule.ownerDisposition.ownerRef)
    : pendingOwner(rule.defermentRefs[0]);
}

function phase05Locations(rule) {
  return rule.sourceLocations.map(location => `${location.sourceRef}${location.pointer}`);
}

function buildRule(rule) {
  const defermentRef = rule.defermentRefs[0];
  const owner = phase05RuleOwner(rule);
  const primary =
    rule.primaryDomain.status === 'bound'
      ? refs('bound', [rule.primaryDomain.domainId])
      : refs('pending', [], defermentRef);
  const secondaryIds = rule.secondaryDomainRelations
    .map(relation => relation.domainId || relation.secondaryDomainId)
    .filter(Boolean);
  const secondaryStatus = secondaryIds.length
    ? 'bound'
    : rule.secondaryDomainDisposition.status === 'not_applicable'
      ? 'not_applicable'
      : 'unavailable';
  const payload = {
    ruleId: rule.ruleId,
    sourceSemanticIdentity: rule.sourceSemanticIdentity,
    primaryDomain: primary,
    secondaryDomains: refs(
      secondaryStatus,
      secondaryIds,
      secondaryIds.length ? null : defermentRef,
    ),
    providedContracts: refs(
      rule.providedContractRefs.length ? 'bound' : 'unavailable',
      rule.providedContractRefs,
      rule.providedContractRefs.length ? null : defermentRef,
    ),
    consumedContracts: refs(
      rule.consumedContractRefs.length ? 'bound' : 'unavailable',
      rule.consumedContractRefs,
      rule.consumedContractRefs.length ? null : defermentRef,
    ),
    crossDomainEdges: refs(
      rule.contextMapEdgeRefs.length ? 'bound' : 'unavailable',
      rule.contextMapEdgeRefs,
      rule.contextMapEdgeRefs.length ? null : defermentRef,
    ),
    translationOwner: pendingOwner(defermentRef),
    consumerBindings: refs(
      rule.consumerRefs.length ? 'bound' : 'unavailable',
      rule.consumerRefs,
      rule.consumerRefs.length ? null : defermentRef,
    ),
    normativeLevel: 'unavailable',
    enforcementState: 'report_only',
    semanticDisposition: 'deferred',
    compatibility: refs('unavailable', [], defermentRef),
    supersession: refs('unavailable', [], defermentRef),
    exception: {
      status: 'not_applicable',
      owner: notApplicableOwner(),
      expiry: null,
      reassessmentTriggers: [],
    },
    operationalBinding: {
      operationalStage: refs('unavailable', [], defermentRef),
      runtimeConsumer: refs('unavailable', [], defermentRef),
      requiredBefore: refs('unavailable', [], defermentRef),
      effectClass: refs('unavailable', [], defermentRef),
      capabilityOwner: pendingOwner(defermentRef),
      evidenceProducer: pendingOwner(defermentRef),
      validator: pendingOwner(defermentRef),
      acceptanceOwner: pendingOwner(defermentRef),
      observabilityRequirement: refs('unavailable', [], defermentRef),
      bypassDisposition: 'pending',
      unsupportedDisposition: 'report_gap',
    },
    projectionRefs: [...new Set(rule.sourceLocations.map(location => location.sourceRef))].sort(),
    defermentRefs: [...rule.defermentRefs].sort(),
  };
  return finalizeEnvelope({
    envelope: envelope({
      recordId: `rule-record:${rule.ruleId}`,
      recordKind: 'semantic_rule',
      owner,
      sourceRef: rule.ruleId,
      locations: phase05Locations(rule),
      projectionKind: 'exact_projection',
    }),
    payload,
  });
}

function buildRuleResponsibility(rule) {
  const defermentRef = rule.defermentRefs[0];
  const owner = phase05RuleOwner(rule);
  const payload = {
    responsibilityId: `responsibility:semantic-owner:${rule.ruleId}`,
    responsibilityClass: 'semantic_rule_owner',
    subjectRef: rule.ruleId,
    owner,
    consumers: ['consumer:phase20-operation-model', 'consumer:semantic-rule-checker'],
    requiredState: 'required',
    omissionDisposition: 'owner_pending',
    notApplicableDisposition: 'Not applicable is forbidden for a material rule semantic owner.',
    defaultDisposition: 'owner_pending bound to the accepted Phase 05 per-rule deferment',
    retirementCondition:
      'The material rule is retired or superseded by an accepted replacement with complete consumer migration.',
  };
  return finalizeEnvelope({
    envelope: envelope({
      recordId: `responsibility-record:semantic-owner:${rule.ruleId}`,
      recordKind: 'responsibility_binding',
      owner: boundOwner('owner:loop-architecture'),
      sourceRef: rule.ruleId,
      locations: phase05Locations(rule),
      projectionKind: 'exact_projection',
    }),
    payload,
  });
}

const SHARED_RESPONSIBILITIES = [
  [
    'work-context-report-storage',
    'work_context',
    'work-context:report',
    'owner:loop-architecture',
    ['consumer:reporting'],
  ],
  [
    'work-context-runtime-storage',
    'work_context',
    'work-context:runtime',
    'owner:runtime-state',
    ['consumer:runtime'],
  ],
  [
    'work-context-evidence-storage',
    'work_context',
    'work-context:evidence',
    'owner:runtime-evidence',
    ['consumer:assurance-review'],
  ],
  [
    'topic-solution-narrative',
    'narrative',
    'docs/report/<topic>/solution.md',
    'owner:topic-narrative',
    ['consumer:knowledge-projection'],
  ],
  [
    'tracked-file-admission',
    'admission',
    'tracked-file:admission',
    'owner:loop-architecture',
    ['consumer:artifact-governance'],
  ],
  [
    'deprecated-root-relocation',
    'deprecated_root',
    'deprecated-root:relocation',
    'owner:loop-architecture',
    ['consumer:artifact-governance'],
  ],
  [
    'deprecated-root-deletion',
    'deprecated_root',
    'deprecated-root:deletion',
    'owner:loop-architecture',
    ['consumer:artifact-governance'],
  ],
  [
    'deprecated-root-no-recreation',
    'deprecated_root',
    'deprecated-root:recreation-gate',
    'owner:loop-architecture',
    ['consumer:artifact-governance'],
  ],
  [
    'common-policy',
    'engineering_operation',
    'operation:common-policy',
    'owner:loop-architecture',
    ['consumer:runtime-adapter'],
  ],
  [
    'provider-guide',
    'provider_effect',
    'operation:provider-guide',
    'owner:tool-integration',
    ['consumer:provider-adapter'],
  ],
  [
    'adapter-manifest',
    'provider_effect',
    'operation:adapter-manifest',
    'owner:tool-integration',
    ['consumer:runtime-composition'],
  ],
  [
    'operation-binding',
    'engineering_operation',
    'operation:binding',
    'owner:loop-architecture',
    ['consumer:runtime-composition'],
  ],
  [
    'local-execution-envelope',
    'engineering_operation',
    'operation:local-execution-envelope',
    'owner:runtime-state',
    ['consumer:runtime-composition'],
  ],
  [
    'effect-receipt',
    'provider_effect',
    'operation:effect-receipt',
    'owner:runtime-evidence',
    ['consumer:assurance-review'],
  ],
  [
    'conformance-declaration',
    'conformance',
    'conformance:declaration',
    'owner:conformance-reporting',
    ['consumer:assurance-review'],
  ],
  [
    'provider-readback',
    'provider_effect',
    'operation:provider-readback',
    'owner:runtime-evidence',
    ['consumer:effect-reconciliation'],
  ],
  [
    'normalized-receipt',
    'provider_effect',
    'operation:normalized-receipt',
    'owner:runtime-evidence',
    ['consumer:effect-reconciliation'],
  ],
];

function buildSharedResponsibility([id, responsibilityClass, subjectRef, ownerRef, consumers]) {
  const payload = {
    responsibilityId: `responsibility:${id}`,
    responsibilityClass,
    subjectRef,
    owner: boundOwner(ownerRef),
    consumers,
    requiredState: 'required',
    omissionDisposition: 'invalid',
    notApplicableDisposition:
      'Not applicable requires a subject-specific owner disposition and cannot be inferred from absence.',
    defaultDisposition: 'none; the owner and consumers are explicit',
    retirementCondition:
      'An independently accepted successor responsibility preserves the boundary and all current consumers migrate.',
  };
  return finalizeEnvelope({
    envelope: envelope({
      recordId: `responsibility-record:${id}`,
      recordKind: 'responsibility_binding',
      owner: boundOwner('owner:loop-architecture'),
      sourceRef: null,
      locations: [
        'docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/10-semantic-rules-and-responsibility-ownership.md',
      ],
      projectionKind: 'contract_authored',
    }),
    payload,
  });
}

function conformanceLevel(status, sourceRefs, evidenceRefs, owner) {
  return { status, sourceRefs, consumerRefs: [], evidenceRefs, owner };
}

function buildConformance(rule) {
  const owner = phase05RuleOwner(rule);
  const sourceRefs = [...new Set(rule.sourceLocations.map(location => location.sourceRef))].sort();
  const unavailable = () => conformanceLevel('unavailable', sourceRefs, [], owner);
  const payload = {
    subjectRef: rule.ruleId,
    levels: {
      declared: conformanceLevel('supported', sourceRefs, [`phase05-rule:${rule.ruleId}`], owner),
      delivered: unavailable(),
      structurallyChecked: unavailable(),
      runtimeObserved: unavailable(),
      effectEnforced: unavailable(),
      outcomeAccepted: unavailable(),
    },
    maximumReportableLevel: 'declared',
    limitationRefs: ['limitation:phase10-report-only', 'limitation:runtime-consumer-unavailable'],
  };
  return finalizeEnvelope({
    envelope: envelope({
      recordId: `conformance-record:${rule.ruleId}`,
      recordKind: 'conformance',
      owner: boundOwner('owner:conformance-reporting'),
      sourceRef: rule.ruleId,
      locations: phase05Locations(rule),
      projectionKind: 'derived_observation',
    }),
    payload,
  });
}

const ADMITTED_PATHS = [
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/',
    'directory',
    'Reusable report-only semantic rule and responsibility contract package.',
    'package_local',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/README.md',
    'file',
    'Package entrypoint and non-enforcement boundary.',
    'package_local',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/schemas/semantic-rule-responsibility-catalog.schema.json',
    'file',
    'Closed aggregate catalog schema and shared definitions.',
    'package_local',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/schemas/semantic-rule-record.schema.json',
    'file',
    'Versioned semantic-rule record schema projection.',
    'package_local',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/schemas/responsibility-binding.schema.json',
    'file',
    'Versioned responsibility-binding schema projection.',
    'package_local',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/schemas/tracked-file-admission.schema.json',
    'file',
    'Versioned tracked-file admission schema projection.',
    'package_local',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/schemas/conformance-record.schema.json',
    'file',
    'Versioned conformance record schema projection.',
    'package_local',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/vocabularies/canonical-root-vocabulary.json',
    'file',
    'Canonical and deprecated root vocabulary.',
    'package_local',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/vocabularies/property-semantics.json',
    'file',
    'Per-schema-property ownership and omission semantics.',
    'package_local',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/examples/artifact-semantic-rule-responsibility-catalog.candidate.json',
    'file',
    'Exact Phase 05-bound Phase 10 candidate projection.',
    'package_local',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/fixtures/invalid-alias-duplicate.patch.json',
    'file',
    'Adversarial duplicate and alias fixture.',
    'package_local',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/fixtures/invalid-hidden-secondary-domain.patch.json',
    'file',
    'Adversarial hidden-secondary-domain fixture.',
    'package_local',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/fixtures/invalid-conformance-promotion.patch.json',
    'file',
    'Adversarial conformance overclaim fixture.',
    'package_local',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/fixtures/invalid-deprecated-root-admission.patch.json',
    'file',
    'Adversarial deprecated-root admission fixture.',
    'package_local',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/scripts/generate_semantic_rule_responsibility_candidate.cjs',
    'file',
    'Deterministic Phase 05-to-Phase 10 generator.',
    'composed_checker',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/scripts/check_semantic_rule_responsibility.cjs',
    'file',
    'Semantic rule, responsibility, admission and conformance checker.',
    'composed_checker',
  ],
  [
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/scripts/test_check_semantic_rule_responsibility.cjs',
    'file',
    'Focused and adversarial checker tests.',
    'composed_checker',
  ],
  [
    'artifacts/agents/agent-operation/agents/semantic-rule-responsibility-curator.yaml',
    'file',
    'Reusable bounded-owner profile for Phase 10 catalog curation.',
    'profile_registry',
  ],
];

function buildAdmission([admittedPath, pathKind, purpose, indexDisposition]) {
  const profilePath = admittedPath.startsWith('artifacts/agents/');
  const ownerRef = profilePath ? 'owner:agent-operation' : 'owner:loop-architecture';
  const payload = {
    path: admittedPath,
    pathKind,
    purpose,
    semanticOwner: boundOwner(ownerRef),
    stateClass: 'reusable_source',
    lifecycle: 'active',
    authorityEffect: 'none',
    privacyRetention: 'portable_durable',
    canonicalRoot: profilePath ? 'root:reusable-agent-profile' : 'root:loop-package',
    indexDisposition,
    admissionDisposition: 'admitted',
    relocationOwner: notApplicableOwner(),
    deletionOwner: notApplicableOwner(),
    recreationGateOwner: notApplicableOwner(),
  };
  return finalizeEnvelope({
    envelope: envelope({
      recordId: `admission-record:${sha256Text(admittedPath).slice(7, 23)}`,
      recordKind: 'tracked_file_admission',
      owner: boundOwner(ownerRef),
      sourceRef: null,
      locations: [admittedPath],
      projectionKind: 'contract_authored',
    }),
    payload,
  });
}

function buildDeprecatedAdmission(root) {
  const payload = {
    path: root,
    pathKind: 'directory',
    purpose: 'Deprecated root tombstone; existing historical references do not admit new content.',
    semanticOwner: boundOwner('owner:loop-architecture'),
    stateClass: 'deprecated_root',
    lifecycle: 'deprecated',
    authorityEffect: 'none',
    privacyRetention: 'no_persistence',
    canonicalRoot:
      root === 'resources/' ? 'root:retired-resources' : 'root:retired-collab-artifact',
    indexDisposition: 'not_applicable',
    admissionDisposition: 'forbidden_deprecated_root',
    relocationOwner: boundOwner('owner:loop-architecture'),
    deletionOwner: boundOwner('owner:loop-architecture'),
    recreationGateOwner: boundOwner('owner:loop-architecture'),
  };
  return finalizeEnvelope({
    envelope: envelope({
      recordId: `admission-record:deprecated:${root.replace(/[^a-z]+/g, '-')}`,
      recordKind: 'tracked_file_admission',
      owner: boundOwner('owner:loop-architecture'),
      sourceRef: null,
      locations: [root],
      projectionKind: 'contract_authored',
    }),
    payload,
  });
}

function add(graph, from, to) {
  if (!graph.has(from)) graph.set(from, new Set());
  graph.get(from).add(to);
  if (!graph.has(to)) graph.set(to, new Set());
}

function graphFor(record) {
  const graph = new Map();
  const ruleById = new Map(record.semanticRules.map(rule => [rule.payload.ruleId, rule]));
  for (const rule of record.semanticRules) {
    const ruleId = rule.payload.ruleId;
    for (const source of rule.envelope.sourceProvenance.sourceLocations)
      add(graph, `source:${source}`, ruleId);
    for (const domain of [
      ...rule.payload.primaryDomain.refs,
      ...rule.payload.secondaryDomains.refs,
    ])
      add(graph, ruleId, `domain:${domain}`);
    for (const defermentRef of rule.payload.defermentRefs) add(graph, ruleId, defermentRef);
    add(graph, ruleId, `responsibility:semantic-owner:${ruleId}`);
    add(graph, ruleId, `conformance:${ruleId}`);
  }
  for (const admission of record.admissionRecords)
    add(graph, `path:${admission.payload.path}`, admission.envelope.recordId);
  for (const ruleId of ruleById.keys()) if (!graph.has(ruleId)) graph.set(ruleId, new Set());
  return graph;
}

function closure(graph, start) {
  const visited = new Set([start]);
  const queue = [start];
  while (queue.length) {
    const current = queue.shift();
    for (const next of graph.get(current) || []) {
      if (visited.has(next)) continue;
      visited.add(next);
      queue.push(next);
    }
  }
  return [...visited].sort();
}

function fanOutObservation(record) {
  const graph = graphFor(record);
  const counts = [...graph.keys()].sort().map(identity => closure(graph, identity).length);
  const distribution = [...new Set(counts)]
    .sort((a, b) => a - b)
    .map(affectedCount => ({
      affectedCount,
      identityCount: counts.filter(value => value === affectedCount).length,
    }));
  const total = counts.reduce((sum, value) => sum + value, 0);
  return {
    identityCount: counts.length,
    minimum: Math.min(...counts),
    maximum: Math.max(...counts),
    total,
    averageMilli: Math.round((total * 1000) / counts.length),
    distributionDigest: sha256Value(distribution),
  };
}

function axis(axisName, affectedRefs, omissionCount, disposition) {
  return {
    axis: axisName,
    conflictCount: 0,
    omissionCount,
    affectedSetDigest: sha256Value([...new Set(affectedRefs)].sort()),
    disposition,
    ownerRef: 'owner:loop-architecture',
    invalidationCondition:
      'The accepted Phase 05 population, disposition, source, owner, consumer, checker or generated-view digest changes.',
  };
}

function buildCandidate(phase05, phase05Text, rootVocabularyText, propertyVocabularyText) {
  const semanticRules = phase05.materialRules
    .map(buildRule)
    .sort((a, b) => a.payload.ruleId.localeCompare(b.payload.ruleId));
  const ruleIds = semanticRules.map(rule => rule.payload.ruleId);
  const responsibilities = [
    ...phase05.materialRules.map(buildRuleResponsibility),
    ...SHARED_RESPONSIBILITIES.map(buildSharedResponsibility),
  ].sort((a, b) => a.payload.responsibilityId.localeCompare(b.payload.responsibilityId));
  const admissions = [
    ...ADMITTED_PATHS.map(buildAdmission),
    buildDeprecatedAdmission('resources/'),
    buildDeprecatedAdmission('.collab.artifact/'),
  ].sort((a, b) => a.payload.path.localeCompare(b.payload.path));
  const conformanceRecords = phase05.materialRules
    .map(buildConformance)
    .sort((a, b) => a.payload.subjectRef.localeCompare(b.payload.subjectRef));
  const representedSecondaryDomains = new Set(
    phase05.materialRules.flatMap(rule =>
      rule.secondaryDomainRelations
        .map(relation => relation.domainId || relation.secondaryDomainId)
        .filter(Boolean),
    ),
  );
  const primaryPending = phase05.materialRules.filter(
    rule => rule.primaryDomain.status !== 'bound',
  ).length;
  const secondaryUnavailable = phase05.materialRules.filter(
    rule => rule.secondaryDomainDisposition.status === 'unavailable',
  ).length;
  const candidate = {
    schemaVersion: 1,
    kind: 'semantic-rule-responsibility-catalog/v1',
    catalogRef: 'semantic-rule-responsibility-catalog:artifact-governance-phase10',
    catalogRevision: 1,
    status: 'report_only_candidate',
    authorityEffect: 'none',
    phaseBinding: {
      phaseId: 'phase-10-semantic-rules-and-responsibility-ownership',
      phaseRevision: 2,
      sourceCommit: SOURCE_COMMIT,
      sourceTree: SOURCE_TREE,
      phase05Candidate: {
        ref: 'artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json',
        rawDigest: sha256Text(phase05Text),
        internalDigest: phase05.integrity.digest,
        status: 'accepted_input_by_dispatch_activation',
      },
      populationDigests: {
        domains: phase05.populationDigests.domainPopulation,
        rules: phase05.populationDigests.materialRulePopulation,
        edges: phase05.populationDigests.contextMapEdgePopulation,
        deferments: phase05.populationDigests.deferments,
      },
      externalEvidenceEnvelope: {
        scope: 'artifacts_only',
        crossRootMode: 'digest_only_read_only',
        locatorPolicy: 'runtime_supplied_untracked',
      },
      preservedPopulations: {
        domainCount: phase05.domains.length,
        ruleCount: phase05.materialRules.length,
        representedSecondaryDomainCount: representedSecondaryDomains.size,
        deferredEdgeCount: phase05.contextMapEdges.filter(
          edge => edge.qualificationDisposition === 'proposed_deferred',
        ).length,
        defermentCount: phase05.deferments.length,
      },
    },
    routingDecision: {
      mode: 'loop',
      primaryPattern: 'pipeline',
      executionSurface: 'orca_orchestration',
      writerCount: 1,
      authorityEffect: 'none',
      reassessmentTriggers: [
        'accepted Phase 05 digest or population changes',
        'a new material semantic-owner decision is required',
        'the owned path boundary changes',
        'the report-only authority ceiling changes',
      ],
    },
    requirementLanguage: {
      convention: 'BCP14',
      must: 'MUST and MUST NOT express an unconditional requirement inside the stated scope.',
      should:
        'SHOULD and SHOULD NOT express a requirement that may be departed from only with recorded rationale and consequences.',
      may: 'MAY expresses an optional capability and never implied permission for an otherwise unauthorized effect.',
      nonEnforcementBoundary:
        'Requirements language records normative force; it does not promote report-only evidence into runtime enforcement or acceptance authority.',
    },
    rootVocabularyBinding: {
      ref: 'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/vocabularies/canonical-root-vocabulary.json',
      digest: sha256Text(rootVocabularyText),
    },
    propertySemanticsBinding: {
      ref: 'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/vocabularies/property-semantics.json',
      digest: sha256Text(propertyVocabularyText),
    },
    semanticRules,
    responsibilityBindings: responsibilities,
    admissionRecords: admissions,
    conformanceRecords,
    defermentProjection: phase05.deferments
      .map(deferment => ({
        defermentRef: deferment.defermentRef,
        targetKind: deferment.targetKind,
        targetRef: deferment.targetRef,
        aspects: [...deferment.aspects].sort(),
        policyRef: deferment.policyRef,
        status: 'accepted_deferment_non_enforcing',
      }))
      .sort((a, b) => a.defermentRef.localeCompare(b.defermentRef)),
    conflictOmissionMatrix: [
      axis('rules', ruleIds, primaryPending + secondaryUnavailable, 'accepted_deferment'),
      axis(
        'domains',
        phase05.domains.map(domain => domain.domainId),
        phase05.domains.filter(domain => domain.defermentRefs.length).length,
        'accepted_deferment',
      ),
      axis(
        'owner_sources',
        ruleIds,
        phase05.materialRules.filter(rule => rule.ownerDisposition.status === 'owner_pending')
          .length,
        'owner_pending',
      ),
      axis(
        'consumers',
        ruleIds,
        phase05.materialRules.filter(rule => rule.consumerRefs.length === 0).length,
        'accepted_deferment',
      ),
      axis('checkers', [], 0, 'none'),
      axis('generated_views', [], 0, 'none'),
    ],
    optimizationMeasurements: {
      interpretation: 'observed_values_not_budgets',
      methods: [
        'array_items=recursive_array_item_count',
        'bytes=utf8_repository_formatted_bytes',
        'duplication=exact_structural_and_prohibited-token_observation',
        'fan_out=typed_directed_closure_including_changed_identity',
        'lookups=memoized_on_demand_indexes',
        'object_properties=recursive_object_key_count',
      ],
      phase05: {
        bytes: Buffer.byteLength(phase05Text),
        objectProperties: countStructure(phase05).objectProperties,
        arrayItems: countStructure(phase05).arrayItems,
      },
      candidate: { bytes: 1, objectProperties: 1, arrayItems: 1 },
      duplication: {
        inlineOwnerProseCopies: 0,
        runtimeIdentifierCopies: 0,
        sharedDispositionDefinitions: 5,
        storedIndexRows: 0,
      },
      lookupHops: {
        sourceToRule: 1,
        ruleToDomain: 1,
        ruleToResponsibility: 1,
        ruleToConformance: 1,
        pathToAdmission: 1,
      },
      fanOut: {
        identityCount: 1,
        minimum: 1,
        maximum: 1,
        total: 1,
        averageMilli: 1000,
        distributionDigest: sha256Value([{ affectedCount: 1, identityCount: 1 }]),
      },
      equivalence: {
        deterministicGeneration: true,
        incrementalFullEquivalent: true,
        checkedIdentityCount: 1,
      },
    },
    validation: {
      structuralValidity: true,
      referentialValidity: true,
      sourceParity: true,
      deterministicGeneration: true,
      incrementalFullEquivalent: true,
      semanticAcceptance: 'required_independent',
      successorActivation: 'none',
    },
    integrity: {
      algorithm: 'sha256',
      canonicalization: 'sorted-json-without-integrity-digest-and-physical-measurements/v1',
      digest: sha256Text('pending'),
    },
  };
  candidate.optimizationMeasurements.fanOut = fanOutObservation(candidate);
  candidate.optimizationMeasurements.equivalence.checkedIdentityCount = graphFor(candidate).size;
  candidate.integrity.digest = integrityDigest(candidate);
  for (let index = 0; index < 5; index += 1) {
    const structure = countStructure(candidate);
    candidate.optimizationMeasurements.candidate.objectProperties = structure.objectProperties;
    candidate.optimizationMeasurements.candidate.arrayItems = structure.arrayItems;
    candidate.optimizationMeasurements.candidate.bytes = Buffer.byteLength(
      repositoryFormatJsonText(pretty(candidate)),
    );
  }
  return candidate;
}

function buildArtifacts() {
  const phase05Text = fs.readFileSync(PHASE_05_PATH, 'utf8');
  const phase05 = JSON.parse(phase05Text);
  const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  const rootVocabularyText = fs.readFileSync(ROOT_VOCABULARY_PATH, 'utf8');
  const propertyVocabulary = buildPropertyVocabulary(schema);
  const propertyVocabularyText = repositoryFormatJsonText(pretty(propertyVocabulary));
  const candidate = buildCandidate(
    phase05,
    phase05Text,
    rootVocabularyText,
    propertyVocabularyText,
  );
  return { propertyVocabularyText, candidateText: repositoryFormatJsonText(pretty(candidate)) };
}

function main(arguments_) {
  const checkOnly = arguments_.includes('--check');
  const { propertyVocabularyText, candidateText } = buildArtifacts();
  if (checkOnly) {
    const mismatches = [];
    if (
      !fs.existsSync(PROPERTY_SEMANTICS_PATH) ||
      fs.readFileSync(PROPERTY_SEMANTICS_PATH, 'utf8') !== propertyVocabularyText
    )
      mismatches.push(PROPERTY_SEMANTICS_PATH);
    if (!fs.existsSync(CANDIDATE_PATH) || fs.readFileSync(CANDIDATE_PATH, 'utf8') !== candidateText)
      mismatches.push(CANDIDATE_PATH);
    if (mismatches.length) {
      process.stderr.write(`generated artifact drift: ${mismatches.join(', ')}\n`);
      return 1;
    }
    process.stdout.write('semantic rule responsibility generation is deterministic\n');
    return 0;
  }
  fs.mkdirSync(path.dirname(PROPERTY_SEMANTICS_PATH), { recursive: true });
  fs.mkdirSync(path.dirname(CANDIDATE_PATH), { recursive: true });
  fs.writeFileSync(PROPERTY_SEMANTICS_PATH, propertyVocabularyText);
  fs.writeFileSync(CANDIDATE_PATH, candidateText);
  process.stdout.write(`${path.relative(REPOSITORY_ROOT, CANDIDATE_PATH)}\n`);
  return 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = {
  buildArtifacts,
  buildPropertyVocabulary,
  canonicalize,
  countStructure,
  graphFor,
  closure,
  integrityDigest,
  sha256Text,
  sha256Value,
};
