#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;
const {
  buildArtifacts,
  countStructure,
  graphFor,
  closure,
  repeatedStringObservation,
  sourceLocationsFor,
  integrityDigest,
  sha256Text,
  sha256Value,
} = require('./generate_semantic_rule_responsibility_candidate.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../../..');
const SCHEMA_PATH = path.join(PACKAGE, 'schemas/semantic-rule-responsibility-policy.schema.json');
const PROPERTY_PATH = path.join(PACKAGE, 'vocabularies/property-semantics.json');
const ROOT_VOCABULARY_PATH = path.join(PACKAGE, 'vocabularies/canonical-root-vocabulary.json');
const PHASE_05_PATH = path.join(
  REPOSITORY_ROOT,
  'artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/examples/artifact-architecture-domain-semantic-ir.candidate.json',
);
const DEFAULT_CANDIDATE_PATH = path.join(
  PACKAGE,
  'examples/artifact-semantic-rule-responsibility-policy.candidate.json',
);
const CHECKER_INVENTORY = [
  'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/scripts/check_semantic_rule_responsibility.cjs',
  'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/scripts/generate_semantic_rule_responsibility_candidate.cjs',
  'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/scripts/test_check_semantic_rule_responsibility.cjs',
];

const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
const schemaValidator = new Ajv2020({ allErrors: true, strict: false }).compile(schema);

function issue(id, reason, pointer = '$', relatedIds = []) {
  return { severity: 'issue', id, reason, pointer, relatedIds: [...new Set(relatedIds)].sort() };
}

function duplicates(values) {
  const seen = new Set();
  const repeated = new Set();
  for (const value of values) {
    if (seen.has(value)) repeated.add(value);
    seen.add(value);
  }
  return [...repeated].sort();
}

function sorted(values) {
  return [...new Set(values)].sort();
}

function same(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function expectedPropertyRows(schemaRecord) {
  const rows = [];
  const visit = (node, pointer) => {
    if (!node || typeof node !== 'object') return;
    const required = new Set(Array.isArray(node.required) ? node.required : []);
    if (node.properties && typeof node.properties === 'object') {
      for (const name of Object.keys(node.properties).sort()) {
        const propertyPointer = `${pointer}/properties/${name}`;
        rows.push({
          propertyPointer,
          requiredState: required.has(name) ? 'required' : 'conditional',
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
  visit(schemaRecord, '#');
  return rows.sort((left, right) => left.propertyPointer.localeCompare(right.propertyPointer));
}

function phase05SecondaryIds(rule) {
  return sorted(
    rule.secondaryDomainRelations
      .map(relation => relation.domainId || relation.secondaryDomainId)
      .filter(Boolean),
  );
}

function phase05Locations(rule) {
  return sorted(rule.sourceLocations.map(location => `${location.sourceRef}${location.pointer}`));
}

function phase05DefermentAspects(rule, source) {
  const byRef = new Map(source.deferments.map(item => [item.defermentRef, item]));
  return sorted(rule.defermentRefs.flatMap(ref => byRef.get(ref)?.aspects || []));
}

function expectedRuleOwner(rule, source) {
  if (rule.ownerDisposition.status === 'bound') {
    return { status: 'bound', ownerRef: rule.ownerDisposition.ownerRef, defermentRef: null };
  }
  const semanticOwnerDeferment = rule.defermentRefs.find(ref =>
    (source.deferments.find(item => item.defermentRef === ref)?.aspects || []).includes(
      'semantic_owner',
    ),
  );
  return { status: 'owner_pending', ownerRef: null, defermentRef: semanticOwnerDeferment };
}

function checkSchema(record, findings) {
  if (!schemaValidator(record)) {
    for (const error of schemaValidator.errors) {
      findings.push(
        issue('SEMRESP-SCHEMA-001', error.message || 'schema failure', error.instancePath || '$'),
      );
    }
  }
}

function checkBindings(record, source, sourceText, findings) {
  const binding = record.phaseBinding;
  const expected = {
    domains: source.populationDigests.domainPopulation,
    rules: source.populationDigests.materialRulePopulation,
    edges: source.populationDigests.contextMapEdgePopulation,
    deferments: source.populationDigests.deferments,
  };
  if (binding.phase05Candidate.rawDigest !== sha256Text(sourceText)) {
    findings.push(
      issue(
        'SEMRESP-SOURCE-001',
        'Phase 05 raw digest drift',
        '$.phaseBinding.phase05Candidate.rawDigest',
      ),
    );
  }
  if (binding.phase05Candidate.internalDigest !== source.integrity.digest) {
    findings.push(
      issue(
        'SEMRESP-SOURCE-002',
        'Phase 05 internal digest drift',
        '$.phaseBinding.phase05Candidate.internalDigest',
      ),
    );
  }
  if (!same(binding.populationDigests, expected)) {
    findings.push(
      issue(
        'SEMRESP-SOURCE-003',
        'Phase 05 population digest projection drift',
        '$.phaseBinding.populationDigests',
      ),
    );
  }
  const populations = binding.preservedPopulations;
  const representedSecondaryDomainCount = new Set(source.materialRules.flatMap(phase05SecondaryIds))
    .size;
  if (
    populations.domainCount !== 14 ||
    populations.ruleCount !== 112 ||
    populations.representedSecondaryDomainCount !== representedSecondaryDomainCount ||
    populations.deferredEdgeCount !== 13 ||
    populations.defermentCount !== 139
  ) {
    findings.push(
      issue(
        'SEMRESP-SOURCE-004',
        'frozen Phase 05 populations were not preserved exactly',
        '$.phaseBinding.preservedPopulations',
      ),
    );
  }
  if (
    binding.externalEvidenceEnvelope.scope !== 'artifacts_only' ||
    binding.externalEvidenceEnvelope.crossRootMode !== 'digest_only_read_only' ||
    binding.externalEvidenceEnvelope.locatorPolicy !== 'runtime_supplied_untracked'
  ) {
    findings.push(
      issue(
        'SEMRESP-BOUNDARY-001',
        'artifact-only and digest-only cross-root boundary must remain closed',
        '$.phaseBinding.externalEvidenceEnvelope',
      ),
    );
  }
}

function checkSharedDefinitions(record, source, findings) {
  const definitions = record.sharedDefinitions;
  const lifecycle = definitions.lifecycleDefinitions;
  const retention = definitions.retentionDefinitions;
  if (
    lifecycle.length !== 1 ||
    lifecycle[0].definitionRef !== 'def:lifecycle:report-only' ||
    lifecycle[0].contentDigest !== sha256Value(lifecycle[0].value)
  )
    findings.push(
      issue(
        'SEMRESP-DEFINITION-001',
        'the report-only lifecycle must resolve through one exact digest-bound definition',
        '$.sharedDefinitions.lifecycleDefinitions',
      ),
    );
  if (
    retention.length !== 1 ||
    retention[0].definitionRef !== 'def:retention:until-superseded' ||
    retention[0].contentDigest !== sha256Value(retention[0].value)
  )
    findings.push(
      issue(
        'SEMRESP-DEFINITION-002',
        'retention and publication prose must resolve through one exact digest-bound definition',
        '$.sharedDefinitions.retentionDefinitions',
      ),
    );
  const locationsByRef = new Map();
  const locationDigests = new Set();
  for (const [index, definition] of definitions.sourceLocationDefinitions.entries()) {
    if (
      locationsByRef.has(definition.definitionRef) ||
      locationDigests.has(definition.contentDigest) ||
      definition.contentDigest !== sha256Value(definition.sourceLocations)
    )
      findings.push(
        issue(
          'SEMRESP-DEFINITION-003',
          'source-location definitions must be unique and digest exact source locations',
          `$.sharedDefinitions.sourceLocationDefinitions[${index}]`,
        ),
      );
    locationsByRef.set(definition.definitionRef, definition);
    locationDigests.add(definition.contentDigest);
  }
  const provenanceByRef = new Map();
  const provenanceDigests = new Set();
  for (const [index, definition] of definitions.sourceProvenanceDefinitions.entries()) {
    const value = {
      phase05RecordRef: definition.phase05RecordRef,
      sourceLocationRef: definition.sourceLocationRef,
      projectionKind: definition.projectionKind,
    };
    if (
      provenanceByRef.has(definition.definitionRef) ||
      provenanceDigests.has(definition.contentDigest) ||
      !locationsByRef.has(definition.sourceLocationRef) ||
      definition.contentDigest !== sha256Value(value)
    )
      findings.push(
        issue(
          'SEMRESP-DEFINITION-004',
          'source-provenance definitions must be unique, digest exact and reference a location definition',
          `$.sharedDefinitions.sourceProvenanceDefinitions[${index}]`,
        ),
      );
    provenanceByRef.set(definition.definitionRef, definition);
    provenanceDigests.add(definition.contentDigest);
  }
  const records = [
    ...record.semanticRules,
    ...record.responsibilityBindings,
    ...record.admissionRecords,
    ...record.conformanceRecords,
  ];
  const responsibilityPolicies = new Map();
  for (const [index, definition] of definitions.responsibilityPolicyDefinitions.entries()) {
    const value = {
      notApplicableDisposition: definition.notApplicableDisposition,
      defaultDisposition: definition.defaultDisposition,
      retirementCondition: definition.retirementCondition,
    };
    if (
      responsibilityPolicies.has(definition.definitionRef) ||
      definition.contentDigest !== sha256Value(value)
    )
      findings.push(
        issue(
          'SEMRESP-DEFINITION-007',
          'responsibility policies must be unique and digest exact reusable disposition prose',
          `$.sharedDefinitions.responsibilityPolicyDefinitions[${index}]`,
        ),
      );
    responsibilityPolicies.set(definition.definitionRef, definition);
  }
  for (const [index, binding] of record.responsibilityBindings.entries())
    if (!responsibilityPolicies.has(binding.payload.policyRef))
      findings.push(
        issue(
          'SEMRESP-DEFINITION-008',
          'every responsibility must resolve one reusable policy definition',
          `$.responsibilityBindings[${index}].payload.policyRef`,
        ),
      );
  const conformanceDefinitions = definitions.conformanceLevelDefinitions;
  if (
    conformanceDefinitions.length !== 1 ||
    conformanceDefinitions[0].definitionRef !== 'def:conformance:declared-only' ||
    conformanceDefinitions[0].contentDigest !== sha256Value(conformanceDefinitions[0].value)
  )
    findings.push(
      issue(
        'SEMRESP-DEFINITION-009',
        'conformance levels must resolve through one exact declared-only definition',
        '$.sharedDefinitions.conformanceLevelDefinitions',
      ),
    );
  for (const [index, item] of records.entries()) {
    if (!provenanceByRef.has(item.envelope.sourceProvenanceRef))
      findings.push(
        issue(
          'SEMRESP-DEFINITION-005',
          'every record envelope must resolve one source-provenance definition',
          `$.records[${index}].envelope.sourceProvenanceRef`,
        ),
      );
  }
  if (
    !same(
      sorted(records.map(item => item.envelope.sourceProvenanceRef)),
      sorted(provenanceByRef.keys()),
    ) ||
    !same(
      sorted([...provenanceByRef.values()].map(item => item.sourceLocationRef)),
      sorted(locationsByRef.keys()),
    )
  )
    findings.push(
      issue(
        'SEMRESP-DEFINITION-010',
        'shared source definitions must be exactly referenced with no copied or unused definition',
        '$.sharedDefinitions',
      ),
    );
  const sourceById = new Map(source.materialRules.map(rule => [rule.ruleId, rule]));
  for (const rule of record.semanticRules) {
    const sourceRule = sourceById.get(rule.payload.ruleId);
    if (
      sourceRule &&
      !same(sourceLocationsFor(record, rule.envelope), phase05Locations(sourceRule))
    )
      findings.push(
        issue(
          'SEMRESP-DEFINITION-006',
          'normalized source locations must preserve exact Phase 05 location parity',
          '$.sharedDefinitions.sourceLocationDefinitions',
          [rule.payload.ruleId],
        ),
      );
  }
}

function checkRootVocabulary(record, rootText, findings) {
  let rootVocabulary;
  try {
    rootVocabulary = JSON.parse(rootText);
  } catch (error) {
    findings.push(issue('SEMRESP-ROOT-002', `root vocabulary is invalid JSON: ${error.message}`));
    return;
  }
  const deprecated = rootVocabulary.roots
    .filter(root => root.admission === 'forbidden_deprecated_root')
    .map(root => [root.rootId, root.pathPrefix]);
  const expected = [
    ['root:retired-loop-architecture-evidence', 'artifacts/loop-architecture/evidence/'],
    ['root:retired-review', 'artifacts/review/'],
  ];
  if (!same(deprecated, expected))
    findings.push(
      issue(
        'SEMRESP-ROOT-003',
        'deprecated roots must exactly match the two roadmap-owned read-only migration roots',
        '$.rootVocabularyBinding',
      ),
    );
}

function checkRules(record, source, findings) {
  const sourceById = new Map(source.materialRules.map(rule => [rule.ruleId, rule]));
  const ruleIds = record.semanticRules.map(rule => rule.payload.ruleId);
  for (const duplicate of duplicates(ruleIds)) {
    findings.push(
      issue(
        'SEMRESP-RULE-001',
        'duplicate or adversarial alias resolves to the same semantic rule id',
        '$.semanticRules',
        [duplicate],
      ),
    );
  }
  if (!same(sorted(ruleIds), sorted(sourceById.keys()))) {
    findings.push(
      issue(
        'SEMRESP-RULE-002',
        'semantic rule population differs from the exact Phase 05 population',
        '$.semanticRules',
      ),
    );
  }
  for (const [index, recordRule] of record.semanticRules.entries()) {
    const pointer = `$.semanticRules[${index}]`;
    const rule = recordRule.payload;
    const sourceRule = sourceById.get(rule.ruleId);
    if (!sourceRule) continue;
    const expectedOwner = expectedRuleOwner(sourceRule, source);
    if (
      !same(recordRule.envelope.semanticOwner, expectedOwner) ||
      !same(rule.sourceSemanticIdentity, sourceRule.sourceSemanticIdentity)
    ) {
      findings.push(
        issue(
          'SEMRESP-OWNER-002',
          'a Phase 05-deferred rule cannot infer a bound owner or change source identity',
          pointer,
          [rule.ruleId],
        ),
      );
    }
    const expectedDisposition = {
      qualificationDisposition: sourceRule.qualificationDisposition,
      ownerStatus: sourceRule.ownerDisposition.status,
      primaryDomainStatus: sourceRule.primaryDomain.status,
      secondaryDomainStatus: sourceRule.secondaryDomainDisposition.status,
    };
    if (
      !same(rule.sourceDisposition, expectedDisposition) ||
      rule.semanticDisposition !== sourceRule.qualificationDisposition
    )
      findings.push(
        issue(
          'SEMRESP-DISPOSITION-001',
          'Phase 10 must preserve the exact Phase 05 reference disposition',
          `${pointer}.payload.sourceDisposition`,
          [rule.ruleId],
        ),
      );
    if (!same(rule.defermentAspects, phase05DefermentAspects(sourceRule, source)))
      findings.push(
        issue(
          'SEMRESP-DEFERMENT-003',
          'Phase 10 must preserve exact Phase 05 per-rule deferment aspects',
          `${pointer}.payload.defermentAspects`,
          [rule.ruleId],
        ),
      );
    const expectedPrimary =
      sourceRule.primaryDomain.status === 'bound' ? [sourceRule.primaryDomain.domainId] : [];
    const expectedPrimaryStatus = sourceRule.primaryDomain.status === 'bound' ? 'bound' : 'pending';
    if (
      !same(rule.primaryDomain.refs, expectedPrimary) ||
      rule.primaryDomain.status !== expectedPrimaryStatus
    ) {
      findings.push(
        issue(
          'SEMRESP-DOMAIN-001',
          'primary-domain projection drift',
          `${pointer}.payload.primaryDomain`,
          [rule.ruleId],
        ),
      );
    }
    const expectedSecondary = phase05SecondaryIds(sourceRule);
    if (
      !same(rule.secondaryDomains.refs, expectedSecondary) ||
      rule.secondaryDomains.status !== sourceRule.secondaryDomainDisposition.status
    ) {
      findings.push(
        issue(
          'SEMRESP-DOMAIN-002',
          'hidden or dropped secondary domain',
          `${pointer}.payload.secondaryDomains`,
          [rule.ruleId],
        ),
      );
    }
    for (const [field, sourceField] of [
      ['providedContracts', 'providedContractRefs'],
      ['consumedContracts', 'consumedContractRefs'],
      ['crossDomainEdges', 'contextMapEdgeRefs'],
      ['consumerBindings', 'consumerRefs'],
    ]) {
      const expectedRefs = sorted(sourceRule[sourceField]);
      const expectedStatus = expectedRefs.length ? 'bound' : 'unavailable';
      if (!same(rule[field].refs, expectedRefs) || rule[field].status !== expectedStatus) {
        findings.push(
          issue('SEMRESP-PARITY-001', `${field} projection drift`, `${pointer}.payload.${field}`, [
            rule.ruleId,
          ]),
        );
      }
    }
    if (!same(rule.defermentRefs, sorted(sourceRule.defermentRefs))) {
      findings.push(
        issue(
          'SEMRESP-DEFERMENT-001',
          'per-rule deferment projection drift',
          `${pointer}.payload.defermentRefs`,
          [rule.ruleId],
        ),
      );
    }
    if (recordRule.envelope.contentDigest !== sha256Value(rule)) {
      findings.push(
        issue(
          'SEMRESP-INTEGRITY-001',
          'rule envelope content digest drift',
          `${pointer}.envelope.contentDigest`,
          [rule.ruleId],
        ),
      );
    }
    if (rule.normativeLevel === 'unavailable' && !rule.defermentRefs.length) {
      findings.push(
        issue(
          'SEMRESP-NORMATIVE-001',
          'unavailable normative force requires an accepted deferment',
          `${pointer}.payload.normativeLevel`,
          [rule.ruleId],
        ),
      );
    }
    if (
      rule.normativeLevel !== 'unavailable' ||
      rule.enforcementState !== 'report_only' ||
      rule.translationOwner.status !== 'owner_pending' ||
      rule.operationalBinding.effectClass.status !== 'unavailable' ||
      [
        rule.operationalBinding.capabilityOwner,
        rule.operationalBinding.evidenceProducer,
        rule.operationalBinding.validator,
        rule.operationalBinding.acceptanceOwner,
      ].some(owner => owner.status !== 'owner_pending') ||
      recordRule.envelope.lifecycleRef !== 'def:lifecycle:report-only'
    )
      findings.push(
        issue(
          'SEMRESP-PROMOTION-001',
          'Phase 05-deferred rules cannot promote normative force, enforcement, effect, lifecycle or acceptance',
          pointer,
          [rule.ruleId],
        ),
      );
    const ownerRefs = [
      recordRule.envelope.semanticOwner.ownerRef,
      rule.translationOwner.ownerRef,
      rule.operationalBinding.capabilityOwner.ownerRef,
      rule.operationalBinding.evidenceProducer.ownerRef,
      rule.operationalBinding.validator.ownerRef,
      rule.operationalBinding.acceptanceOwner.ownerRef,
    ].filter(Boolean);
    if (
      ownerRefs.some(ref =>
        /^(directory|artifact-role|document-role|generated-view|provider|runtime-layer|tool):/.test(
          ref,
        ),
      )
    ) {
      findings.push(
        issue(
          'SEMRESP-OWNER-001',
          'representation or implementation role cannot become a semantic owner',
          pointer,
          [rule.ruleId],
        ),
      );
    }
  }
}

function checkResponsibilities(record, source, findings) {
  const sourceById = new Map(source.materialRules.map(rule => [rule.ruleId, rule]));
  const responsibilityIds = record.responsibilityBindings.map(
    binding => binding.payload.responsibilityId,
  );
  for (const duplicate of duplicates(responsibilityIds)) {
    findings.push(
      issue(
        'SEMRESP-RESPONSIBILITY-001',
        'responsibility ids must be unique',
        '$.responsibilityBindings',
        [duplicate],
      ),
    );
  }
  const ruleResponsibilitySubjects = record.responsibilityBindings
    .filter(binding => binding.payload.responsibilityClass === 'semantic_rule_owner')
    .map(binding => binding.payload.subjectRef);
  if (
    !same(sorted(ruleResponsibilitySubjects), sorted(source.materialRules.map(rule => rule.ruleId)))
  ) {
    findings.push(
      issue(
        'SEMRESP-RESPONSIBILITY-002',
        'every material rule requires exactly one semantic-owner responsibility binding',
        '$.responsibilityBindings',
      ),
    );
  }
  for (const [index, binding] of record.responsibilityBindings.entries()) {
    const owner = binding.payload.owner;
    if (!['bound', 'owner_pending'].includes(owner.status)) {
      findings.push(
        issue(
          'SEMRESP-RESPONSIBILITY-003',
          'material responsibility must have one owner or owner_pending',
          `$.responsibilityBindings[${index}].payload.owner`,
        ),
      );
    }
    if (binding.payload.responsibilityClass === 'semantic_rule_owner') {
      const sourceRule = sourceById.get(binding.payload.subjectRef);
      if (
        !sourceRule ||
        !same(owner, expectedRuleOwner(sourceRule, source)) ||
        !same(binding.payload.ownerEvidenceRefs, [`phase05-rule:${binding.payload.subjectRef}`])
      )
        findings.push(
          issue(
            'SEMRESP-RESPONSIBILITY-005',
            'rule semantic-owner responsibility must preserve the exact Phase 05 owner disposition',
            `$.responsibilityBindings[${index}].payload.owner`,
            [binding.payload.subjectRef],
          ),
        );
    } else if (owner.status === 'bound') {
      const supported = binding.payload.ownerEvidenceRefs.some(ref => {
        const prefix = 'phase05-domain-owner:';
        if (!ref.startsWith(prefix)) return false;
        const domain = source.domains.find(item => item.domainId === ref.slice(prefix.length));
        return (
          domain?.semanticOwner.status === 'bound' &&
          domain.semanticOwner.ownerRef === owner.ownerRef
        );
      });
      if (!supported)
        findings.push(
          issue(
            'SEMRESP-RESPONSIBILITY-006',
            'a bound shared-responsibility owner requires an exact current owner-contract reference',
            `$.responsibilityBindings[${index}].payload.ownerEvidenceRefs`,
            [binding.payload.subjectRef],
          ),
        );
    } else if (
      owner.status !== 'owner_pending' ||
      owner.defermentRef !== 'deferment:phase10-shared-responsibility-owner' ||
      binding.payload.ownerEvidenceRefs.length !== 0
    )
      findings.push(
        issue(
          'SEMRESP-RESPONSIBILITY-007',
          'unbound shared responsibilities must remain typed owner_pending without invented evidence',
          `$.responsibilityBindings[${index}].payload.owner`,
          [binding.payload.subjectRef],
        ),
      );
    if (binding.envelope.contentDigest !== sha256Value(binding.payload)) {
      findings.push(
        issue(
          'SEMRESP-INTEGRITY-002',
          'responsibility envelope content digest drift',
          `$.responsibilityBindings[${index}].envelope.contentDigest`,
        ),
      );
    }
  }
  const requiredSubjects = [
    'work-context:report',
    'work-context:runtime',
    'work-context:evidence',
    'work-context:reference-direction',
    'work-context:retention',
    'work-context:publication',
    'docs/report/<topic>/solution.md',
    'review:independent-investigation',
    'review:semantic-owner-disposition',
    'knowledge:projection',
    'knowledge:publication',
    'tracked-file:admission',
    'deprecated-root:relocation',
    'deprecated-root:deletion',
    'deprecated-root:recreation-gate',
    'operation:common-policy',
    'operation:provider-guide',
    'operation:adapter-manifest',
    'operation:binding',
    'operation:local-execution-envelope',
    'operation:effect-owner',
    'operation:effect-receipt',
    'operation:provider-readback',
    'operation:normalized-receipt',
    'conformance:declaration',
  ];
  const actualSubjects = new Set(
    record.responsibilityBindings.map(binding => binding.payload.subjectRef),
  );
  for (const subject of requiredSubjects.filter(item => !actualSubjects.has(item))) {
    findings.push(
      issue(
        'SEMRESP-RESPONSIBILITY-004',
        'required non-overlapping Phase 10 responsibility is missing',
        '$.responsibilityBindings',
        [subject],
      ),
    );
  }
  for (const checkerPath of CHECKER_INVENTORY) {
    const admission = record.admissionRecords.find(item => item.payload.path === checkerPath);
    if (!admission || admission.payload.indexDisposition !== 'composed_checker')
      findings.push(
        issue(
          'SEMRESP-RESPONSIBILITY-008',
          'the exact checker inventory requires composed-checker admission',
          '$.admissionRecords',
          [checkerPath],
        ),
      );
  }
}

function walkFiles(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walkFiles(absolute));
    else files.push(path.relative(REPOSITORY_ROOT, absolute).split(path.sep).join('/'));
  }
  return files.sort();
}

function checkAdmissions(record, findings) {
  const deprecatedRoots = ['artifacts/loop-architecture/evidence/', 'artifacts/review/'];
  const admissionsByPath = new Map(
    record.admissionRecords.map(admission => [admission.payload.path, admission]),
  );
  const duplicatePaths = duplicates(
    record.admissionRecords.map(admission => admission.payload.path),
  );
  if (duplicatePaths.length)
    findings.push(
      issue(
        'SEMRESP-ADMISSION-001',
        'admission paths must be unique',
        '$.admissionRecords',
        duplicatePaths,
      ),
    );
  for (const packagePath of walkFiles(PACKAGE)) {
    if (!admissionsByPath.has(packagePath)) {
      findings.push(
        issue(
          'SEMRESP-ADMISSION-002',
          'new package file lacks a tracked-file admission record',
          '$.admissionRecords',
          [packagePath],
        ),
      );
    }
  }
  const profilePath =
    'artifacts/agents/agent-operation/agents/semantic-rule-responsibility-curator.yaml';
  if (
    fs.existsSync(path.join(REPOSITORY_ROOT, profilePath)) &&
    !admissionsByPath.has(profilePath)
  ) {
    findings.push(
      issue(
        'SEMRESP-ADMISSION-003',
        'new reusable profile lacks a tracked-file admission record',
        '$.admissionRecords',
        [profilePath],
      ),
    );
  }
  for (const [index, admission] of record.admissionRecords.entries()) {
    const payload = admission.payload;
    const deprecated = deprecatedRoots.some(root => payload.path.startsWith(root));
    if (deprecated && payload.admissionDisposition !== 'forbidden_deprecated_root') {
      findings.push(
        issue(
          'SEMRESP-ADMISSION-004',
          'deprecated roots cannot admit new files or directories',
          `$.admissionRecords[${index}].payload`,
          [payload.path],
        ),
      );
    }
    if (payload.admissionDisposition === 'forbidden_deprecated_root') {
      for (const field of ['relocationOwner', 'deletionOwner', 'recreationGateOwner']) {
        if (payload[field].status !== 'bound')
          findings.push(
            issue(
              'SEMRESP-ADMISSION-005',
              'deprecated root requires relocation, deletion and recreation-gate owners',
              `$.admissionRecords[${index}].payload.${field}`,
              [payload.path],
            ),
          );
      }
    }
    if (admission.envelope.contentDigest !== sha256Value(payload)) {
      findings.push(
        issue(
          'SEMRESP-INTEGRITY-003',
          'admission envelope content digest drift',
          `$.admissionRecords[${index}].envelope.contentDigest`,
        ),
      );
    }
  }
  for (const root of deprecatedRoots) {
    const rootAdmission = admissionsByPath.get(root);
    if (
      !rootAdmission ||
      rootAdmission.payload.admissionDisposition !== 'forbidden_deprecated_root'
    )
      findings.push(
        issue(
          'SEMRESP-ADMISSION-006',
          'each roadmap-owned deprecated root requires an exact no-new-admission tombstone',
          '$.admissionRecords',
          [root],
        ),
      );
  }
  for (const obsolete of ['resources/', '.collab.artifact/'])
    if (admissionsByPath.has(obsolete))
      findings.push(
        issue(
          'SEMRESP-ADMISSION-007',
          'obsolete non-roadmap root vocabulary cannot replace a roadmap-owned deprecated root',
          '$.admissionRecords',
          [obsolete],
        ),
      );
}

function checkConformance(record, source, findings) {
  const sourceById = new Map(source.materialRules.map(rule => [rule.ruleId, rule]));
  const bySubject = new Map(record.conformanceRecords.map(item => [item.payload.subjectRef, item]));
  if (bySubject.size !== record.conformanceRecords.length)
    findings.push(
      issue(
        'SEMRESP-CONFORMANCE-001',
        'conformance subjects must be unique',
        '$.conformanceRecords',
      ),
    );
  if (!same(sorted(bySubject.keys()), sorted(source.materialRules.map(rule => rule.ruleId)))) {
    findings.push(
      issue(
        'SEMRESP-CONFORMANCE-002',
        'every material rule requires one conformance record',
        '$.conformanceRecords',
      ),
    );
  }
  for (const [index, item] of record.conformanceRecords.entries()) {
    const payload = item.payload;
    const sourceRule = sourceById.get(payload.subjectRef);
    if (sourceRule) {
      if (
        payload.sourceRuleRecordRef !== `rule-record:${sourceRule.ruleId}` ||
        payload.levelDefinitionRef !== 'def:conformance:declared-only' ||
        !same(payload.declaredEvidenceRefs, [`phase05-rule:${sourceRule.ruleId}`]) ||
        payload.maximumReportableLevel !== 'declared' ||
        !same(item.envelope.semanticOwner, expectedRuleOwner(sourceRule, source))
      )
        findings.push(
          issue(
            'SEMRESP-CONFORMANCE-006',
            'Phase 05 supplies declaration provenance only; invented delivery or higher evidence cannot promote conformance',
            `$.conformanceRecords[${index}].payload`,
            [payload.subjectRef],
          ),
        );
    }
    if (item.envelope.contentDigest !== sha256Value(payload))
      findings.push(
        issue(
          'SEMRESP-INTEGRITY-004',
          'conformance envelope content digest drift',
          `$.conformanceRecords[${index}].envelope.contentDigest`,
        ),
      );
  }
}

function checkDeferments(record, source, findings) {
  const expected = source.deferments
    .map(deferment => ({
      defermentRef: deferment.defermentRef,
      targetKind: deferment.targetKind,
      targetRef: deferment.targetRef,
      aspects: sorted(deferment.aspects),
      policyRef: deferment.policyRef,
      status: deferment.status,
    }))
    .sort((a, b) => a.defermentRef.localeCompare(b.defermentRef));
  if (!same(record.defermentProjection, expected))
    findings.push(
      issue(
        'SEMRESP-DEFERMENT-002',
        'the exact 139 Phase 05 deferments must be preserved without new owner decisions',
        '$.defermentProjection',
      ),
    );
}

function checkPropertySemantics(record, propertyText, findings) {
  let vocabulary;
  try {
    vocabulary = JSON.parse(propertyText);
  } catch (error) {
    findings.push(
      issue(
        'SEMRESP-PROPERTY-001',
        `property semantics is invalid JSON: ${error.message}`,
        '$.propertySemanticsBinding',
      ),
    );
    return;
  }
  if (record.propertySemanticsBinding.digest !== sha256Text(propertyText))
    findings.push(
      issue(
        'SEMRESP-PROPERTY-002',
        'property-semantics digest drift',
        '$.propertySemanticsBinding.digest',
      ),
    );
  const expected = expectedPropertyRows(schema);
  const actual = vocabulary.properties
    .map(row => ({ propertyPointer: row.propertyPointer, requiredState: row.requiredState }))
    .sort((a, b) => a.propertyPointer.localeCompare(b.propertyPointer));
  if (!same(actual, expected))
    findings.push(
      issue(
        'SEMRESP-PROPERTY-003',
        'every schema property must have exact required/conditional property semantics',
        '$.propertySemanticsBinding',
      ),
    );
  for (const [index, row] of vocabulary.properties.entries()) {
    if (
      !row.semanticOwnerRef ||
      !row.consumerRefs?.length ||
      !row.omissionMeaning ||
      !row.notApplicableMeaning ||
      !row.compatibilityDefault ||
      !row.retirementCondition
    ) {
      findings.push(
        issue(
          'SEMRESP-PROPERTY-004',
          'property semantics requires owner, consumers, omission, not-applicable, default and retirement meaning',
          `propertySemantics.properties[${index}]`,
        ),
      );
    }
  }
}

function expectedMatrixAxis(axisName, inventoryRefs, conflictRefs, omissionRefs, disposition) {
  const inventory = sorted(inventoryRefs);
  const conflicts = sorted(conflictRefs);
  const omissions = sorted(omissionRefs);
  return {
    axis: axisName,
    inventoryCount: inventory.length,
    inventoryDigest: sha256Value(inventory),
    conflictCount: conflicts.length,
    omissionCount: omissions.length,
    conflictSetDigest: sha256Value(conflicts),
    omissionSetDigest: sha256Value(omissions),
    affectedSetDigest: sha256Value(sorted([...conflicts, ...omissions])),
    disposition,
    ownerRef: 'owner:loop-architecture',
    invalidationCondition:
      'The accepted Phase 05 population, disposition, source, owner, consumer, checker or generated-view digest changes.',
  };
}

function checkConflictOmissionMatrix(record, source, findings) {
  const defermentsByRef = new Map(source.deferments.map(item => [item.defermentRef, item]));
  const ruleIds = source.materialRules.map(rule => rule.ruleId);
  const ruleOmissions = source.materialRules.flatMap(rule =>
    rule.defermentRefs.flatMap(ref =>
      (defermentsByRef.get(ref)?.aspects || []).map(aspect => `${rule.ruleId}#${aspect}`),
    ),
  );
  const domainOmissions = source.domains.flatMap(domain =>
    domain.defermentRefs.flatMap(ref =>
      (defermentsByRef.get(ref)?.aspects || []).map(aspect => `${domain.domainId}#${aspect}`),
    ),
  );
  const ownerInventory = record.responsibilityBindings.map(item => item.payload.subjectRef);
  const ownerOmissions = record.responsibilityBindings
    .filter(item => item.payload.owner.status === 'owner_pending')
    .map(item => item.payload.subjectRef);
  const checkerInventory = CHECKER_INVENTORY;
  const generatedViewInventory = [
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/vocabularies/property-semantics.json',
    'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/examples/artifact-semantic-rule-responsibility-policy.candidate.json',
  ];
  const expected = [
    expectedMatrixAxis(
      'rules',
      ruleIds,
      source.materialRules.flatMap(rule => rule.conflictRefs),
      ruleOmissions,
      'accepted_deferment',
    ),
    expectedMatrixAxis(
      'domains',
      source.domains.map(domain => domain.domainId),
      [],
      domainOmissions,
      'accepted_deferment',
    ),
    expectedMatrixAxis('owner_sources', ownerInventory, [], ownerOmissions, 'owner_pending'),
    expectedMatrixAxis(
      'consumers',
      ruleIds,
      [],
      source.materialRules
        .filter(rule => rule.consumerRefs.length === 0)
        .map(rule => `${rule.ruleId}#runtime_consumer`),
      'accepted_deferment',
    ),
    expectedMatrixAxis('checkers', checkerInventory, [], [], 'none'),
    expectedMatrixAxis('generated_views', generatedViewInventory, [], [], 'none'),
  ];
  if (!same(record.conflictOmissionMatrix, expected))
    findings.push(
      issue(
        'SEMRESP-MATRIX-001',
        'conflict and omission axes must derive exactly from complete bound inventories',
        '$.conflictOmissionMatrix',
      ),
    );
}

function checkOptimization(record, recordText, source, sourceText, findings) {
  const measurements = record.optimizationMeasurements;
  const structure = countStructure(record);
  if (
    measurements.candidate.bytes !== Buffer.byteLength(recordText) ||
    measurements.candidate.objectProperties !== structure.objectProperties ||
    measurements.candidate.arrayItems !== structure.arrayItems
  )
    findings.push(
      issue(
        'SEMRESP-OPT-001',
        'candidate byte/property/array observations drift from repository-formatted bytes',
        '$.optimizationMeasurements.candidate',
      ),
    );
  if (
    !same(measurements.rejectedCandidate, {
      bytes: 1568258,
      objectProperties: 30418,
      arrayItems: 3545,
    }) ||
    measurements.candidate.bytes >= measurements.rejectedCandidate.bytes ||
    measurements.candidate.objectProperties >= measurements.rejectedCandidate.objectProperties
  )
    findings.push(
      issue(
        'SEMRESP-OPT-005',
        'normalization must retain the measured rejected baseline and materially reduce bytes and properties',
        '$.optimizationMeasurements',
      ),
    );
  const phase05Structure = countStructure(source);
  if (
    measurements.phase05.bytes !== Buffer.byteLength(sourceText) ||
    measurements.phase05.objectProperties !== phase05Structure.objectProperties ||
    measurements.phase05.arrayItems !== phase05Structure.arrayItems
  )
    findings.push(
      issue(
        'SEMRESP-OPT-002',
        'Phase 05 baseline observations drift',
        '$.optimizationMeasurements.phase05',
      ),
    );
  const graph = graphFor(record, source);
  const counts = [...graph.keys()].sort().map(identity => closure(graph, identity).length);
  const total = counts.reduce((sum, value) => sum + value, 0);
  const distribution = [...new Set(counts)]
    .sort((a, b) => a - b)
    .map(affectedCount => ({
      affectedCount,
      identityCount: counts.filter(value => value === affectedCount).length,
    }));
  const expected = {
    identityCount: counts.length,
    minimum: Math.min(...counts),
    maximum: Math.max(...counts),
    total,
    averageMilli: Math.round((total * 1000) / counts.length),
    distributionDigest: sha256Value(distribution),
  };
  if (!same(measurements.fanOut, expected))
    findings.push(
      issue(
        'SEMRESP-OPT-003',
        'impact fan-out observation drift',
        '$.optimizationMeasurements.fanOut',
      ),
    );
  if (measurements.equivalence.checkedIdentityCount !== graph.size)
    findings.push(
      issue(
        'SEMRESP-OPT-004',
        'equivalence identity count drift',
        '$.optimizationMeasurements.equivalence.checkedIdentityCount',
      ),
    );
  const expectedDuplication = repeatedStringObservation(record);
  if (!same(measurements.duplication, expectedDuplication))
    findings.push(
      issue(
        'SEMRESP-OPT-006',
        'repeated-string observations must be recomputed from the normalized candidate',
        '$.optimizationMeasurements.duplication',
      ),
    );
  const serialized = JSON.stringify(record);
  if (/term_[a-z0-9-]+|ctx_[a-z0-9-]+|dcap_[a-zA-Z0-9_-]+/.test(serialized))
    findings.push(
      issue(
        'SEMRESP-PRIVACY-001',
        'runtime handles or dispatch capabilities cannot enter the tracked catalog',
      ),
    );
  if (/\/(Users|home)\//.test(serialized))
    findings.push(
      issue('SEMRESP-PRIVACY-002', 'absolute local paths cannot enter the tracked catalog'),
    );
}

function impactReport(
  record,
  changedIds = [],
  source = JSON.parse(fs.readFileSync(PHASE_05_PATH, 'utf8')),
) {
  const graph = graphFor(record, source);
  const identities = changedIds.length
    ? sorted(changedIds.flatMap(identity => closure(graph, identity)))
    : [...graph.keys()].sort();
  const included = new Set(identities);
  const records = [
    ...record.semanticRules,
    ...record.responsibilityBindings,
    ...record.conformanceRecords,
    ...record.admissionRecords,
  ]
    .filter(item => {
      const candidates = [
        item.envelope.recordId,
        item.payload.ruleId,
        item.payload.responsibilityId,
        item.payload.subjectRef && `conformance:${item.payload.subjectRef}`,
      ].filter(Boolean);
      return !changedIds.length || candidates.some(candidate => included.has(candidate));
    })
    .map(item => item.envelope.recordId)
    .sort();
  return { mode: changedIds.length ? 'incremental' : 'full', identities, records };
}

function buildIndependentOracle(record, source) {
  const relations = [];
  const identities = new Set();
  const addIdentity = identity => identities.add(identity);
  const relate = (from, to) => {
    identities.add(from);
    identities.add(to);
    relations.push([from, to]);
  };
  for (const domain of source.domains) addIdentity(`domain:${domain.domainId}`);
  for (const edge of source.contextMapEdges) addIdentity(`edge:${edge.edgeRef}`);
  for (const deferment of source.deferments) addIdentity(deferment.defermentRef);
  for (const rule of source.materialRules) {
    addIdentity(rule.ruleId);
    for (const location of phase05Locations(rule)) relate(`source:${location}`, rule.ruleId);
    if (rule.primaryDomain.status === 'bound')
      relate(`domain:${rule.primaryDomain.domainId}`, rule.ruleId);
    for (const domainId of phase05SecondaryIds(rule)) relate(`domain:${domainId}`, rule.ruleId);
    for (const edgeRef of rule.contextMapEdgeRefs) relate(`edge:${edgeRef}`, rule.ruleId);
    for (const defermentRef of rule.defermentRefs) relate(defermentRef, rule.ruleId);
    for (const conflictRef of rule.conflictRefs) relate(conflictRef, rule.ruleId);
    relate(rule.ruleId, `responsibility:semantic-owner:${rule.ruleId}`);
    relate(rule.ruleId, `conformance-record:${rule.ruleId}`);
  }
  for (const domain of source.domains)
    for (const defermentRef of domain.defermentRefs)
      relate(`domain:${domain.domainId}`, defermentRef);
  for (const edge of source.contextMapEdges) {
    const edgeIdentity = `edge:${edge.edgeRef}`;
    relate(`domain:${edge.sourceDomainId}`, edgeIdentity);
    relate(`domain:${edge.targetDomainId}`, edgeIdentity);
    for (const defermentRef of edge.defermentRefs) relate(edgeIdentity, defermentRef);
    for (const ruleRef of edge.ruleRefs) relate(edgeIdentity, ruleRef);
  }
  for (const responsibility of record.responsibilityBindings)
    addIdentity(responsibility.payload.responsibilityId);
  for (const conformance of record.conformanceRecords) addIdentity(conformance.envelope.recordId);
  for (const admission of record.admissionRecords)
    relate(`path:${admission.payload.path}`, admission.envelope.recordId);
  return { identities: [...identities].sort(), relations };
}

function oracleClosure(oracle, start) {
  const affected = new Set([start]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const [from, to] of oracle.relations) {
      if (affected.has(from) && !affected.has(to)) {
        affected.add(to);
        changed = true;
      }
    }
  }
  return [...affected].sort();
}

function recordsForIdentities(record, identities) {
  const included = new Set(identities);
  return [
    ...record.semanticRules,
    ...record.responsibilityBindings,
    ...record.conformanceRecords,
    ...record.admissionRecords,
  ]
    .filter(item =>
      [item.envelope.recordId, item.payload.ruleId, item.payload.responsibilityId]
        .filter(Boolean)
        .some(identity => included.has(identity)),
    )
    .map(item => item.envelope.recordId)
    .sort();
}

function checkEquivalence(record, source, findings) {
  const graph = graphFor(record, source);
  const oracle = buildIndependentOracle(record, source);
  const graphIdentities = [...graph.keys()].sort();
  const full = impactReport(record, [], source);
  const fullOracleRecords = recordsForIdentities(record, oracle.identities);
  if (!same(graphIdentities, oracle.identities) || !same(full.identities, oracle.identities))
    findings.push(
      issue(
        'SEMRESP-EQUIVALENCE-003',
        'graph and full report must cover the independently derived complete identity universe',
        '$.optimizationMeasurements.equivalence',
      ),
    );
  if (!same(full.records, fullOracleRecords))
    findings.push(
      issue(
        'SEMRESP-EQUIVALENCE-004',
        'full report records must equal the independent full-oracle record projection',
        '$.optimizationMeasurements.equivalence',
      ),
    );
  const expectedPopulations = {
    domains: source.domains.length,
    rules: source.materialRules.length,
    edges: source.contextMapEdges.length,
    deferments: source.deferments.length,
    sharedResponsibilities: record.responsibilityBindings.filter(
      item => item.payload.responsibilityClass !== 'semantic_rule_owner',
    ).length,
    admissions: record.admissionRecords.length,
    conformanceRecords: record.conformanceRecords.length,
  };
  const expectedMeasurement = {
    deterministicGeneration: true,
    changeScopedFullEquivalent: true,
    checkedIdentityCount: oracle.identities.length,
    identityUniverseDigest: sha256Value(oracle.identities),
    fullOracleDigest: sha256Value({ identities: oracle.identities, records: fullOracleRecords }),
    populations: expectedPopulations,
  };
  if (!same(record.optimizationMeasurements.equivalence, expectedMeasurement))
    findings.push(
      issue(
        'SEMRESP-EQUIVALENCE-005',
        'stored equivalence observation must bind the independent full oracle and exact populations',
        '$.optimizationMeasurements.equivalence',
      ),
    );
  for (const identity of oracle.identities) {
    const incremental = impactReport(record, [identity], source);
    const expectedIds = oracleClosure(oracle, identity);
    if (!same(incremental.identities, expectedIds)) {
      findings.push(
        issue(
          'SEMRESP-EQUIVALENCE-001',
          'incremental impact differs from full graph closure',
          '$.optimizationMeasurements.equivalence',
          [identity],
        ),
      );
      break;
    }
    const expectedRecords = recordsForIdentities(record, expectedIds);
    if (!same(incremental.records, expectedRecords)) {
      findings.push(
        issue(
          'SEMRESP-EQUIVALENCE-002',
          'change-scoped record projection differs from the independent oracle projection',
          '$.optimizationMeasurements.equivalence',
          [identity],
        ),
      );
      break;
    }
  }
}

function checkIntegrity(record, findings) {
  if (record.integrity.digest !== integrityDigest(record))
    findings.push(
      issue('SEMRESP-INTEGRITY-005', 'catalog internal digest drift', '$.integrity.digest'),
    );
  if (
    record.authorityEffect !== 'none' ||
    record.validation.semanticAcceptance !== 'required_independent' ||
    record.validation.successorActivation !== 'none'
  )
    findings.push(
      issue(
        'SEMRESP-AUTHORITY-001',
        'catalog must remain non-enforcing, independently reviewed and successor-neutral',
        '$.validation',
      ),
    );
}

function validateRecord(record, options = {}) {
  const findings = [];
  const sourceText = options.sourceText || fs.readFileSync(PHASE_05_PATH, 'utf8');
  const source = options.source || JSON.parse(sourceText);
  const recordText = options.recordText || `${JSON.stringify(record, null, 2)}\n`;
  const propertyText = options.propertyText || fs.readFileSync(PROPERTY_PATH, 'utf8');
  const rootText = options.rootText || fs.readFileSync(ROOT_VOCABULARY_PATH, 'utf8');
  checkSchema(record, findings);
  if (!schemaValidator(record)) return { valid: false, findings };
  if (record.rootVocabularyBinding.digest !== sha256Text(rootText))
    findings.push(
      issue(
        'SEMRESP-ROOT-001',
        'canonical-root vocabulary digest drift',
        '$.rootVocabularyBinding.digest',
      ),
    );
  checkRootVocabulary(record, rootText, findings);
  checkBindings(record, source, sourceText, findings);
  checkSharedDefinitions(record, source, findings);
  checkRules(record, source, findings);
  checkResponsibilities(record, source, findings);
  checkAdmissions(record, findings);
  checkConformance(record, source, findings);
  checkDeferments(record, source, findings);
  checkPropertySemantics(record, propertyText, findings);
  checkConflictOmissionMatrix(record, source, findings);
  checkOptimization(record, recordText, source, sourceText, findings);
  checkEquivalence(record, source, findings);
  checkIntegrity(record, findings);
  if (options.checkGeneration) {
    const generated = buildArtifacts();
    if (generated.candidateText !== recordText || generated.propertyVocabularyText !== propertyText)
      findings.push(
        issue(
          'SEMRESP-GENERATION-001',
          'deterministic regeneration differs from tracked artifacts',
        ),
      );
  }
  return {
    valid: findings.length === 0,
    findings,
    observations: {
      domainCount: record.phaseBinding.preservedPopulations.domainCount,
      ruleCount: record.semanticRules.length,
      responsibilityCount: record.responsibilityBindings.length,
      admissionCount: record.admissionRecords.length,
      conformanceCount: record.conformanceRecords.length,
      defermentCount: record.defermentProjection.length,
      candidateDigest: record.integrity.digest,
      candidateRawDigest: sha256Text(recordText),
      optimization: record.optimizationMeasurements,
    },
  };
}

function main(arguments_) {
  const candidateArgument = arguments_.find(argument => !argument.startsWith('--'));
  const candidatePath = path.resolve(candidateArgument || DEFAULT_CANDIDATE_PATH);
  let recordText;
  let record;
  try {
    recordText = fs.readFileSync(candidatePath, 'utf8');
    record = JSON.parse(recordText);
  } catch (error) {
    process.stderr.write(
      `${JSON.stringify({ valid: false, findings: [issue('SEMRESP-JSON-001', error.message)] }, null, 2)}\n`,
    );
    return 1;
  }
  const result = validateRecord(record, {
    recordText,
    checkGeneration: arguments_.includes('--check-generation'),
  });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  return result.valid ? 0 : 1;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { impactReport, validateRecord };
