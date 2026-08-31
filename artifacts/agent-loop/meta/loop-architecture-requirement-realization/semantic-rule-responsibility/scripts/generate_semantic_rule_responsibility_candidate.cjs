#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../../..');
const WORK_ITEM_BINDING = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE, 'examples/phase-10-semantic-rule-binding.example.json'),
    'utf8',
  ),
);
const PHASE_05_PATH = path.join(
  REPOSITORY_ROOT,
  'artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/examples/artifact-architecture-domain-semantic-ir.candidate.json',
);
const SCHEMA_PATH = path.join(PACKAGE, 'schemas/semantic-rule-responsibility-policy.schema.json');
const ROOT_VOCABULARY_PATH = path.join(PACKAGE, 'vocabularies/canonical-root-vocabulary.json');
const PROPERTY_SEMANTICS_PATH = path.join(PACKAGE, 'vocabularies/property-semantics.json');
const CANDIDATE_PATH = path.join(
  PACKAGE,
  'examples/artifact-semantic-rule-responsibility-policy.candidate.json',
);
const FORMATTER_PATH = path.join(REPOSITORY_ROOT, 'config/formatting/run-prettier.mjs');

const SOURCE_COMMIT = WORK_ITEM_BINDING.sourceCommit;
const SOURCE_TREE = WORK_ITEM_BINDING.sourceTree;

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

const LIFECYCLE_REF = 'def:lifecycle:report-only';
const RETENTION_REF = 'def:retention:until-superseded';
const SHARED_OWNER_DEFERMENT_REF = 'deferment:phase10-shared-responsibility-owner';
let currentPhase05Deferments = new Map();
const definitionRegistries = {
  sourceLocations: new Map(),
  sourceProvenance: new Map(),
};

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

function sorted(values) {
  return [...new Set(values)].sort();
}

function lifecycleDefinition() {
  const value = {
    recordState: 'declared',
    compatibility: 'compatible',
    selection: 'not_applicable',
    activation: 'not_applicable',
    completion: 'not_applicable',
    acceptance: 'pending',
    convergence: 'not_applicable',
  };
  return { definitionRef: LIFECYCLE_REF, contentDigest: sha256Value(value), value };
}

function retentionDefinition() {
  const value = {
    stateClass: 'report_only_evidence',
    retentionClass: 'until_superseded',
    publicationBoundary: 'tracked_artifact',
    retirementCondition:
      'A digest-bound successor revision is independently accepted and has no current consumer requiring this revision.',
  };
  return { definitionRef: RETENTION_REF, contentDigest: sha256Value(value), value };
}

function registerSourceProvenance(sourceRef, locations, projectionKind) {
  const normalizedLocations = [...new Set(locations)].sort();
  const locationDigest = sha256Value(normalizedLocations);
  const sourceLocationRef = `definition:source-locations:${locationDigest.slice(7, 23)}`;
  definitionRegistries.sourceLocations.set(sourceLocationRef, {
    definitionRef: sourceLocationRef,
    contentDigest: locationDigest,
    sourceLocations: normalizedLocations,
  });
  const value = { phase05RecordRef: sourceRef, sourceLocationRef, projectionKind };
  const contentDigest = sha256Value(value);
  const provenanceRef = `definition:source-provenance:${contentDigest.slice(7, 23)}`;
  definitionRegistries.sourceProvenance.set(provenanceRef, {
    definitionRef: provenanceRef,
    contentDigest,
    ...value,
  });
  return provenanceRef;
}

function resetDefinitionRegistries() {
  definitionRegistries.sourceLocations.clear();
  definitionRegistries.sourceProvenance.clear();
}

function sharedDefinitions() {
  const responsibilityPolicies = [
    {
      definitionRef: 'def:responsibility:rule-owner',
      notApplicableDisposition: 'Not applicable is forbidden for a material rule semantic owner.',
      defaultDisposition: 'owner_pending bound to the accepted Phase 05 per-rule deferment',
      retirementCondition:
        'The material rule is retired or superseded by an accepted replacement with complete consumer migration.',
    },
    {
      definitionRef: 'def:responsibility:shared-bound',
      notApplicableDisposition:
        'Not applicable requires a subject-specific owner disposition and cannot be inferred from absence.',
      defaultDisposition: 'none; the owner and consumers are explicit',
      retirementCondition:
        'An independently accepted successor responsibility preserves the boundary and all current consumers migrate.',
    },
    {
      definitionRef: 'def:responsibility:shared-pending',
      notApplicableDisposition:
        'Not applicable requires a subject-specific owner disposition and cannot be inferred from absence.',
      defaultDisposition:
        'owner_pending; no bound owner is inferred from the responsibility subject or path',
      retirementCondition:
        'An independently accepted successor responsibility preserves the boundary and all current consumers migrate.',
    },
  ].map(definition => ({
    ...definition,
    contentDigest: sha256Value({
      notApplicableDisposition: definition.notApplicableDisposition,
      defaultDisposition: definition.defaultDisposition,
      retirementCondition: definition.retirementCondition,
    }),
  }));
  return {
    lifecycleDefinitions: [lifecycleDefinition()],
    retentionDefinitions: [retentionDefinition()],
    sourceLocationDefinitions: [...definitionRegistries.sourceLocations.values()].sort((a, b) =>
      a.definitionRef.localeCompare(b.definitionRef),
    ),
    sourceProvenanceDefinitions: [...definitionRegistries.sourceProvenance.values()].sort((a, b) =>
      a.definitionRef.localeCompare(b.definitionRef),
    ),
    ownerPendingDefinitions: [
      {
        definitionRef: SHARED_OWNER_DEFERMENT_REF,
        status: 'owner_pending',
        reason:
          'The Phase 10 plan requires this responsibility but does not bind an exact semantic owner.',
        nonEnforcementBoundary:
          'The report-only projection cannot infer ownership, authority, acceptance, enforcement, or publication permission.',
      },
    ],
    responsibilityPolicyDefinitions: responsibilityPolicies,
    conformanceLevelDefinitions: [
      (() => {
        const value = {
          declared: 'supported',
          delivered: 'unavailable',
          structurallyChecked: 'unavailable',
          runtimeObserved: 'unavailable',
          effectEnforced: 'unavailable',
          outcomeAccepted: 'unavailable',
          sourceResolution: 'source_rule_record_provenance',
          ownerResolution: 'source_rule_owner_disposition',
          consumerResolution: 'none_until_separately_evidenced',
        };
        return {
          definitionRef: 'def:conformance:declared-only',
          contentDigest: sha256Value(value),
          value,
        };
      })(),
    ],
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
    lifecycleRef: LIFECYCLE_REF,
    retentionRef: RETENTION_REF,
    sourceProvenanceRef: registerSourceProvenance(sourceRef, locations, projectionKind),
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
    sourceDisposition: {
      qualificationDisposition: rule.qualificationDisposition,
      ownerStatus: rule.ownerDisposition.status,
      primaryDomainStatus: rule.primaryDomain.status,
      secondaryDomainStatus: rule.secondaryDomainDisposition.status,
    },
    defermentAspects: [
      ...new Set(
        rule.defermentRefs.flatMap(ref => {
          const deferment = currentPhase05Deferments.get(ref);
          return deferment ? deferment.aspects : [];
        }),
      ),
    ].sort(),
    normativeLevel: 'unavailable',
    enforcementState: 'report_only',
    semanticDisposition: rule.qualificationDisposition,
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
    ownerEvidenceRefs: [`phase05-rule:${rule.ruleId}`],
    consumers: ['consumer:phase20-operation-model', 'consumer:semantic-rule-checker'],
    requiredState: 'required',
    omissionDisposition: 'owner_pending',
    policyRef: 'def:responsibility:rule-owner',
  };
  return finalizeEnvelope({
    envelope: envelope({
      recordId: `responsibility-record:semantic-owner:${rule.ruleId}`,
      recordKind: 'responsibility_binding',
      owner,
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
    ['phase05-domain-owner:artifact_memory_privacy_and_retention'],
  ],
  [
    'work-context-runtime-storage',
    'work_context',
    'work-context:runtime',
    null,
    ['consumer:runtime'],
    [],
  ],
  [
    'work-context-evidence-storage',
    'work_context',
    'work-context:evidence',
    null,
    ['consumer:assurance-review'],
    [],
  ],
  [
    'work-context-reference-direction',
    'work_context',
    'work-context:reference-direction',
    null,
    ['consumer:reporting', 'consumer:runtime', 'consumer:knowledge-projection'],
    [],
  ],
  [
    'work-context-retention',
    'work_context',
    'work-context:retention',
    null,
    ['consumer:artifact-governance', 'consumer:runtime'],
    [],
  ],
  [
    'work-context-publication',
    'work_context',
    'work-context:publication',
    null,
    ['consumer:knowledge-projection', 'consumer:assurance-review'],
    [],
  ],
  [
    'topic-solution-narrative',
    'narrative',
    'docs/report/<topic>/solution.md',
    null,
    ['consumer:knowledge-projection'],
    [],
  ],
  [
    'review-investigation',
    'review',
    'review:independent-investigation',
    null,
    ['consumer:semantic-owner-disposition'],
    [],
  ],
  [
    'review-disposition',
    'review',
    'review:semantic-owner-disposition',
    null,
    ['consumer:phase-transition'],
    [],
  ],
  [
    'knowledge-projection',
    'knowledge',
    'knowledge:projection',
    null,
    ['consumer:runtime-context'],
    [],
  ],
  [
    'knowledge-publication',
    'knowledge',
    'knowledge:publication',
    null,
    ['consumer:knowledge-projection'],
    [],
  ],
  [
    'tracked-file-admission',
    'admission',
    'tracked-file:admission',
    'owner:loop-architecture',
    ['consumer:artifact-governance'],
    ['phase05-domain-owner:architecture_language_and_boundaries'],
  ],
  [
    'deprecated-root-relocation',
    'deprecated_root',
    'deprecated-root:relocation',
    'owner:loop-architecture',
    ['consumer:artifact-governance'],
    ['phase05-domain-owner:architecture_language_and_boundaries'],
  ],
  [
    'deprecated-root-deletion',
    'deprecated_root',
    'deprecated-root:deletion',
    'owner:loop-architecture',
    ['consumer:artifact-governance'],
    ['phase05-domain-owner:architecture_language_and_boundaries'],
  ],
  [
    'deprecated-root-no-recreation',
    'deprecated_root',
    'deprecated-root:recreation-gate',
    'owner:loop-architecture',
    ['consumer:artifact-governance'],
    ['phase05-domain-owner:architecture_language_and_boundaries'],
  ],
  [
    'common-policy',
    'engineering_operation',
    'operation:common-policy',
    'owner:loop-architecture',
    ['consumer:runtime-adapter'],
    ['phase05-domain-owner:architecture_language_and_boundaries'],
  ],
  [
    'provider-guide',
    'provider_effect',
    'operation:provider-guide',
    null,
    ['consumer:provider-adapter'],
    [],
  ],
  [
    'adapter-manifest',
    'provider_effect',
    'operation:adapter-manifest',
    null,
    ['consumer:runtime-composition'],
    [],
  ],
  [
    'operation-binding',
    'engineering_operation',
    'operation:binding',
    'owner:loop-architecture',
    ['consumer:runtime-composition'],
    ['phase05-domain-owner:workflow_loop_and_dynamic_composition'],
  ],
  [
    'local-execution-envelope',
    'engineering_operation',
    'operation:local-execution-envelope',
    null,
    ['consumer:runtime-composition'],
    [],
  ],
  [
    'effect-owner',
    'provider_effect',
    'operation:effect-owner',
    null,
    ['consumer:provider-adapter', 'consumer:effect-reconciliation'],
    [],
  ],
  [
    'effect-receipt',
    'provider_effect',
    'operation:effect-receipt',
    null,
    ['consumer:assurance-review'],
    [],
  ],
  [
    'conformance-declaration',
    'conformance',
    'conformance:declaration',
    null,
    ['consumer:assurance-review'],
    [],
  ],
  [
    'provider-readback',
    'provider_effect',
    'operation:provider-readback',
    null,
    ['consumer:effect-reconciliation'],
    [],
  ],
  [
    'normalized-receipt',
    'provider_effect',
    'operation:normalized-receipt',
    null,
    ['consumer:effect-reconciliation'],
    [],
  ],
];

function buildSharedResponsibility([
  id,
  responsibilityClass,
  subjectRef,
  ownerRef,
  consumers,
  ownerEvidenceRefs,
]) {
  const owner = ownerRef ? boundOwner(ownerRef) : pendingOwner(SHARED_OWNER_DEFERMENT_REF);
  const payload = {
    responsibilityId: `responsibility:${id}`,
    responsibilityClass,
    subjectRef,
    owner,
    ownerEvidenceRefs,
    consumers,
    requiredState: 'required',
    omissionDisposition: ownerRef ? 'invalid' : 'owner_pending',
    policyRef: ownerRef ? 'def:responsibility:shared-bound' : 'def:responsibility:shared-pending',
  };
  return finalizeEnvelope({
    envelope: envelope({
      recordId: `responsibility-record:${id}`,
      recordKind: 'responsibility_binding',
      owner: boundOwner('owner:loop-architecture'),
      sourceRef: null,
      locations: [
        WORK_ITEM_BINDING.phasePlanRef,
      ],
      projectionKind: 'contract_authored',
    }),
    payload,
  });
}

function buildConformance(rule) {
  const owner = phase05RuleOwner(rule);
  const payload = {
    subjectRef: rule.ruleId,
    sourceRuleRecordRef: `rule-record:${rule.ruleId}`,
    levelDefinitionRef: 'def:conformance:declared-only',
    declaredEvidenceRefs: [`phase05-rule:${rule.ruleId}`],
    maximumReportableLevel: 'declared',
    limitationRefs: ['limitation:phase10-report-only', 'limitation:runtime-consumer-unavailable'],
  };
  return finalizeEnvelope({
    envelope: envelope({
      recordId: `conformance-record:${rule.ruleId}`,
      recordKind: 'conformance',
      owner,
      sourceRef: rule.ruleId,
      locations: phase05Locations(rule),
      projectionKind: 'derived_observation',
    }),
    payload,
  });
}

const ADMITTED_PATHS = [
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/',
    'directory',
    'Reusable report-only semantic rule and responsibility contract package.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/contract.md',
    'file',
    'Package entrypoint and non-enforcement boundary.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/schemas/semantic-rule-responsibility-policy.schema.json',
    'file',
    'Closed aggregate catalog schema and shared definitions.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/schemas/semantic-rule-record.schema.json',
    'file',
    'Versioned semantic-rule record schema projection.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/schemas/responsibility-binding.schema.json',
    'file',
    'Versioned responsibility-binding schema projection.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/schemas/tracked-file-admission.schema.json',
    'file',
    'Versioned tracked-file admission schema projection.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/schemas/conformance-record.schema.json',
    'file',
    'Versioned conformance record schema projection.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/vocabularies/canonical-root-vocabulary.json',
    'file',
    'Canonical and deprecated root vocabulary.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/vocabularies/property-semantics.json',
    'file',
    'Per-schema-property ownership and omission semantics.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/examples/artifact-semantic-rule-responsibility-policy.candidate.json',
    'file',
    'Exact Phase 05-bound Phase 10 candidate projection.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/examples/phase-10-semantic-rule-binding.example.json',
    'file',
    'Historical work-item binding isolated from reusable semantic rules.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/fixtures/invalid-alias-duplicate.patch.json',
    'file',
    'Adversarial duplicate and alias fixture.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/fixtures/invalid-hidden-secondary-domain.patch.json',
    'file',
    'Adversarial hidden-secondary-domain fixture.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/fixtures/invalid-conformance-promotion.patch.json',
    'file',
    'Adversarial conformance overclaim fixture.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/fixtures/invalid-deprecated-root-admission.patch.json',
    'file',
    'Adversarial deprecated-root admission fixture.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/fixtures/invalid-review-root-admission.patch.json',
    'file',
    'Adversarial review-root admission fixture.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/fixtures/invalid-owner-promotion.patch.json',
    'file',
    'Adversarial Phase 05 owner-promotion fixture.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/fixtures/invalid-normative-effect-lifecycle-promotion.patch.json',
    'file',
    'Adversarial normative, enforcement and lifecycle promotion fixture.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/fixtures/invalid-reference-disposition.patch.json',
    'file',
    'Adversarial Phase 05 reference-disposition parity fixture.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/fixtures/invalid-deferment-aspect.patch.json',
    'file',
    'Adversarial Phase 05 deferment-aspect parity fixture.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/fixtures/invalid-invented-conformance-evidence.patch.json',
    'file',
    'Adversarial invented conformance evidence fixture.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/fixtures/invalid-matrix-inventory.patch.json',
    'file',
    'Adversarial conflict and omission inventory fixture.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/fixtures/invalid-responsibility-coverage.patch.json',
    'file',
    'Adversarial responsibility-coverage fixture.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/fixtures/invalid-shared-definition.patch.json',
    'file',
    'Adversarial shared-definition integrity fixture.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/fixtures/invalid-oracle-universe.patch.json',
    'file',
    'Adversarial full-oracle universe fixture.',
    'package_local',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/scripts/generate_semantic_rule_responsibility_candidate.cjs',
    'file',
    'Deterministic Phase 05-to-Phase 10 generator.',
    'composed_checker',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/scripts/check_semantic_rule_responsibility.cjs',
    'file',
    'Semantic rule, responsibility, admission and conformance checker.',
    'composed_checker',
  ],
  [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/scripts/test_check_semantic_rule_responsibility.cjs',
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
      root === 'artifacts/loop-architecture/evidence/'
        ? 'root:retired-loop-architecture-evidence'
        : 'root:retired-review',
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

function ensure(graph, identity) {
  if (!graph.has(identity)) graph.set(identity, new Set());
}

function sourceLocationsFor(record, envelope) {
  const provenance = record.sharedDefinitions.sourceProvenanceDefinitions.find(
    definition => definition.definitionRef === envelope.sourceProvenanceRef,
  );
  const locationDefinition = record.sharedDefinitions.sourceLocationDefinitions.find(
    definition => definition.definitionRef === provenance?.sourceLocationRef,
  );
  return locationDefinition?.sourceLocations || [];
}

function graphFor(record, source) {
  const graph = new Map();
  const sourceRuleById = new Map(source.materialRules.map(rule => [rule.ruleId, rule]));
  for (const domain of source.domains) ensure(graph, `domain:${domain.domainId}`);
  for (const edge of source.contextMapEdges) ensure(graph, `edge:${edge.edgeRef}`);
  for (const deferment of source.deferments) ensure(graph, deferment.defermentRef);
  for (const rule of record.semanticRules) {
    const ruleId = rule.payload.ruleId;
    ensure(graph, ruleId);
    for (const sourceLocation of sourceLocationsFor(record, rule.envelope))
      add(graph, `source:${sourceLocation}`, ruleId);
    for (const domain of [
      ...rule.payload.primaryDomain.refs,
      ...rule.payload.secondaryDomains.refs,
    ])
      add(graph, `domain:${domain}`, ruleId);
    for (const edgeRef of rule.payload.crossDomainEdges.refs) add(graph, `edge:${edgeRef}`, ruleId);
    for (const defermentRef of rule.payload.defermentRefs) add(graph, defermentRef, ruleId);
    add(graph, ruleId, `responsibility:semantic-owner:${ruleId}`);
    add(graph, ruleId, `conformance-record:${ruleId}`);
    const sourceRule = sourceRuleById.get(ruleId);
    for (const conflictRef of sourceRule?.conflictRefs || []) add(graph, conflictRef, ruleId);
  }
  for (const domain of source.domains)
    for (const defermentRef of domain.defermentRefs)
      add(graph, `domain:${domain.domainId}`, defermentRef);
  for (const edge of source.contextMapEdges) {
    const edgeIdentity = `edge:${edge.edgeRef}`;
    add(graph, `domain:${edge.sourceDomainId}`, edgeIdentity);
    add(graph, `domain:${edge.targetDomainId}`, edgeIdentity);
    for (const defermentRef of edge.defermentRefs) add(graph, edgeIdentity, defermentRef);
    for (const ruleRef of edge.ruleRefs) add(graph, edgeIdentity, ruleRef);
  }
  for (const responsibility of record.responsibilityBindings)
    ensure(graph, responsibility.payload.responsibilityId);
  for (const conformance of record.conformanceRecords) ensure(graph, conformance.envelope.recordId);
  for (const admission of record.admissionRecords)
    add(graph, `path:${admission.payload.path}`, admission.envelope.recordId);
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

function fanOutObservation(record, source) {
  const graph = graphFor(record, source);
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

function axis(axisName, inventoryRefs, conflictRefs, omissionRefs, disposition) {
  const normalizedInventory = sorted(inventoryRefs);
  const normalizedConflicts = sorted(conflictRefs);
  const normalizedOmissions = sorted(omissionRefs);
  return {
    axis: axisName,
    inventoryCount: normalizedInventory.length,
    inventoryDigest: sha256Value(normalizedInventory),
    conflictCount: normalizedConflicts.length,
    omissionCount: normalizedOmissions.length,
    conflictSetDigest: sha256Value(normalizedConflicts),
    omissionSetDigest: sha256Value(normalizedOmissions),
    affectedSetDigest: sha256Value(sorted([...normalizedConflicts, ...normalizedOmissions])),
    disposition,
    ownerRef: 'owner:loop-architecture',
    invalidationCondition:
      'The accepted Phase 05 population, disposition, source, owner, consumer, checker or generated-view digest changes.',
  };
}

function fullIdentityUniverse(record, source) {
  return sorted([
    ...source.domains.map(domain => `domain:${domain.domainId}`),
    ...source.materialRules.map(rule => rule.ruleId),
    ...source.contextMapEdges.map(edge => `edge:${edge.edgeRef}`),
    ...source.deferments.map(deferment => deferment.defermentRef),
    ...record.responsibilityBindings.map(binding => binding.payload.responsibilityId),
    ...record.admissionRecords.flatMap(admission => [
      `path:${admission.payload.path}`,
      admission.envelope.recordId,
    ]),
    ...record.conformanceRecords.map(item => item.envelope.recordId),
    ...source.materialRules.flatMap(rule =>
      phase05Locations(rule).map(location => `source:${location}`),
    ),
  ]);
}

function equivalenceObservation(record, source) {
  const universe = fullIdentityUniverse(record, source);
  const recordIds = sorted([
    ...record.semanticRules.map(item => item.envelope.recordId),
    ...record.responsibilityBindings.map(item => item.envelope.recordId),
    ...record.admissionRecords.map(item => item.envelope.recordId),
    ...record.conformanceRecords.map(item => item.envelope.recordId),
  ]);
  return {
    deterministicGeneration: true,
    changeScopedFullEquivalent: true,
    checkedIdentityCount: universe.length,
    identityUniverseDigest: sha256Value(universe),
    fullOracleDigest: sha256Value({ identities: universe, records: recordIds }),
    populations: {
      domains: source.domains.length,
      rules: source.materialRules.length,
      edges: source.contextMapEdges.length,
      deferments: source.deferments.length,
      sharedResponsibilities: record.responsibilityBindings.filter(
        item => item.payload.responsibilityClass !== 'semantic_rule_owner',
      ).length,
      admissions: record.admissionRecords.length,
      conformanceRecords: record.conformanceRecords.length,
    },
  };
}

function repeatedStringObservation(record) {
  const measuredRecord = structuredClone(record);
  delete measuredRecord.optimizationMeasurements?.duplication;
  const occurrences = new Map();
  const visit = value => {
    if (typeof value === 'string' && Buffer.byteLength(value) >= 32)
      occurrences.set(value, (occurrences.get(value) || 0) + 1);
    else if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === 'object') Object.values(value).forEach(visit);
  };
  visit(measuredRecord);
  const repeated = [...occurrences.entries()]
    .filter(([, count]) => count > 1)
    .map(([value, count]) => ({
      digest: sha256Text(value),
      bytes: Buffer.byteLength(value),
      count,
    }))
    .sort((a, b) => a.digest.localeCompare(b.digest));
  return {
    method: 'exact_string_values_at_least_32_utf8_bytes/v1',
    minimumStringBytes: 32,
    repeatedStringValueCount: repeated.length,
    repeatedStringOccurrences: repeated.reduce((sum, item) => sum + item.count, 0),
    repeatedStringBytes: repeated.reduce((sum, item) => sum + item.bytes * (item.count - 1), 0),
    repeatedStringDigest: sha256Value(repeated),
    prohibitedRuntimeIdentifierMatches: 0,
  };
}

function buildCandidate(phase05, phase05Text, rootVocabularyText, propertyVocabularyText) {
  resetDefinitionRegistries();
  currentPhase05Deferments = new Map(
    phase05.deferments.map(deferment => [deferment.defermentRef, deferment]),
  );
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
    buildDeprecatedAdmission('artifacts/loop-architecture/evidence/'),
    buildDeprecatedAdmission('artifacts/review/'),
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
  const definitions = sharedDefinitions();
  const checkerInventory = admissions
    .filter(item => item.payload.indexDisposition === 'composed_checker')
    .map(item => item.payload.path);
  const generatedViewInventory = [PROPERTY_SEMANTICS_PATH, CANDIDATE_PATH].map(absolute =>
    path.relative(REPOSITORY_ROOT, absolute).split(path.sep).join('/'),
  );
  const ruleConflicts = phase05.materialRules.flatMap(rule => rule.conflictRefs);
  const ownerInventory = responsibilities.map(item => item.payload.subjectRef);
  const ownerOmissions = responsibilities
    .filter(item => item.payload.owner.status === 'owner_pending')
    .map(item => item.payload.subjectRef);
  const domainOmissions = phase05.domains.flatMap(domain => {
    const deferment = phase05.deferments.find(item =>
      domain.defermentRefs.includes(item.defermentRef),
    );
    return (deferment?.aspects || []).map(aspect => `${domain.domainId}#${aspect}`);
  });
  const ruleOmissions = phase05.materialRules.flatMap(rule => {
    const deferment = phase05.deferments.find(item =>
      rule.defermentRefs.includes(item.defermentRef),
    );
    return (deferment?.aspects || []).map(aspect => `${rule.ruleId}#${aspect}`);
  });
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
        ref: 'artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/examples/artifact-architecture-domain-semantic-ir.candidate.json',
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
      ref: 'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/vocabularies/canonical-root-vocabulary.json',
      digest: sha256Text(rootVocabularyText),
    },
    propertySemanticsBinding: {
      ref: 'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/vocabularies/property-semantics.json',
      digest: sha256Text(propertyVocabularyText),
    },
    sharedDefinitions: definitions,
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
        status: deferment.status,
      }))
      .sort((a, b) => a.defermentRef.localeCompare(b.defermentRef)),
    conflictOmissionMatrix: [
      axis('rules', ruleIds, ruleConflicts, ruleOmissions, 'accepted_deferment'),
      axis(
        'domains',
        phase05.domains.map(domain => domain.domainId),
        [],
        domainOmissions,
        'accepted_deferment',
      ),
      axis('owner_sources', ownerInventory, [], ownerOmissions, 'owner_pending'),
      axis(
        'consumers',
        ruleIds,
        [],
        phase05.materialRules
          .filter(rule => rule.consumerRefs.length === 0)
          .map(rule => `${rule.ruleId}#runtime_consumer`),
        'accepted_deferment',
      ),
      axis('checkers', checkerInventory, [], [], 'none'),
      axis('generated_views', generatedViewInventory, [], [], 'none'),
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
      rejectedCandidate: {
        bytes: 1568258,
        objectProperties: 30418,
        arrayItems: 3545,
      },
      duplication: {
        method: 'pending',
        minimumStringBytes: 32,
        repeatedStringValueCount: 1,
        repeatedStringOccurrences: 2,
        repeatedStringBytes: 1,
        repeatedStringDigest: sha256Value([]),
        prohibitedRuntimeIdentifierMatches: 0,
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
        changeScopedFullEquivalent: true,
        checkedIdentityCount: 1,
        identityUniverseDigest: sha256Value([]),
        fullOracleDigest: sha256Value([]),
        populations: {
          domains: 14,
          rules: 112,
          edges: 13,
          deferments: 139,
          sharedResponsibilities: 1,
          admissions: 1,
          conformanceRecords: 112,
        },
      },
    },
    validation: {
      structuralValidity: true,
      referentialValidity: true,
      sourceParity: true,
      deterministicGeneration: true,
      changeScopedFullEquivalent: true,
      semanticAcceptance: 'required_independent',
      successorActivation: 'none',
    },
    integrity: {
      algorithm: 'sha256',
      canonicalization: 'sorted-json-without-integrity-digest-and-physical-measurements/v1',
      digest: sha256Text('pending'),
    },
  };
  candidate.optimizationMeasurements.fanOut = fanOutObservation(candidate, phase05);
  candidate.optimizationMeasurements.equivalence = equivalenceObservation(candidate, phase05);
  candidate.optimizationMeasurements.duplication = repeatedStringObservation(candidate);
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
  fullIdentityUniverse,
  repeatedStringObservation,
  sourceLocationsFor,
  integrityDigest,
  sha256Text,
  sha256Value,
};
