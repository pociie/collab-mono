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
  integrityDigest,
  sha256Text,
  sha256Value,
} = require('./generate_semantic_rule_responsibility_candidate.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../..');
const SCHEMA_PATH = path.join(PACKAGE, 'schemas/semantic-rule-responsibility-catalog.schema.json');
const PROPERTY_PATH = path.join(PACKAGE, 'vocabularies/property-semantics.json');
const ROOT_VOCABULARY_PATH = path.join(PACKAGE, 'vocabularies/canonical-root-vocabulary.json');
const PHASE_05_PATH = path.join(
  REPOSITORY_ROOT,
  'artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json',
);
const DEFAULT_CANDIDATE_PATH = path.join(
  PACKAGE,
  'examples/artifact-semantic-rule-responsibility-catalog.candidate.json',
);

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
    const expectedPrimary =
      sourceRule.primaryDomain.status === 'bound' ? [sourceRule.primaryDomain.domainId] : [];
    if (!same(rule.primaryDomain.refs, expectedPrimary)) {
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
    if (!same(rule.secondaryDomains.refs, expectedSecondary)) {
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
      if (!same(rule[field].refs, sorted(sourceRule[sourceField]))) {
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
    'docs/report/<topic>/solution.md',
    'tracked-file:admission',
    'deprecated-root:relocation',
    'deprecated-root:deletion',
    'deprecated-root:recreation-gate',
    'operation:common-policy',
    'operation:provider-guide',
    'operation:adapter-manifest',
    'operation:binding',
    'operation:local-execution-envelope',
    'operation:effect-receipt',
    'operation:provider-readback',
    'operation:normalized-receipt',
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
    const deprecated =
      payload.path.startsWith('resources/') || payload.path.startsWith('.collab.artifact/');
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
}

const LEVEL_ORDER = [
  'declared',
  'delivered',
  'structurallyChecked',
  'runtimeObserved',
  'effectEnforced',
  'outcomeAccepted',
];
const MAXIMUM_TO_KEY = {
  declared: 'declared',
  delivered: 'delivered',
  structurally_checked: 'structurallyChecked',
  runtime_observed: 'runtimeObserved',
  effect_enforced: 'effectEnforced',
  outcome_accepted: 'outcomeAccepted',
  none: null,
};

function checkConformance(record, source, findings) {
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
    const maximumKey = MAXIMUM_TO_KEY[payload.maximumReportableLevel];
    const maximumIndex = maximumKey === null ? -1 : LEVEL_ORDER.indexOf(maximumKey);
    for (const [levelIndex, levelName] of LEVEL_ORDER.entries()) {
      const level = payload.levels[levelName];
      if (
        level.status === 'supported' &&
        (!level.sourceRefs.length || !level.evidenceRefs.length)
      ) {
        findings.push(
          issue(
            'SEMRESP-CONFORMANCE-003',
            'supported conformance requires exact source and evidence refs',
            `$.conformanceRecords[${index}].payload.levels.${levelName}`,
            [payload.subjectRef],
          ),
        );
      }
      if (levelIndex > maximumIndex && level.status === 'supported') {
        findings.push(
          issue(
            'SEMRESP-CONFORMANCE-004',
            'conformance level exceeds maximum reportable evidence',
            `$.conformanceRecords[${index}].payload.levels.${levelName}`,
            [payload.subjectRef],
          ),
        );
      }
      if (
        levelIndex >= LEVEL_ORDER.indexOf('runtimeObserved') &&
        level.status === 'supported' &&
        !level.consumerRefs.length
      ) {
        findings.push(
          issue(
            'SEMRESP-CONFORMANCE-005',
            'runtime or higher conformance requires an exact consumer ref',
            `$.conformanceRecords[${index}].payload.levels.${levelName}`,
            [payload.subjectRef],
          ),
        );
      }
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
      status: 'accepted_deferment_non_enforcing',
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
  const graph = graphFor(record);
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

function impactReport(record, changedIds = []) {
  const graph = graphFor(record);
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

function checkEquivalence(record, findings) {
  const graph = graphFor(record);
  const full = impactReport(record);
  for (const identity of [...graph.keys()].sort()) {
    const incremental = impactReport(record, [identity]);
    const expectedIds = closure(graph, identity);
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
    if (incremental.records.some(recordId => !full.records.includes(recordId))) {
      findings.push(
        issue(
          'SEMRESP-EQUIVALENCE-002',
          'incremental record projection is not a subset of the deterministic full projection',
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
  checkBindings(record, source, sourceText, findings);
  checkRules(record, source, findings);
  checkResponsibilities(record, source, findings);
  checkAdmissions(record, findings);
  checkConformance(record, source, findings);
  checkDeferments(record, source, findings);
  checkPropertySemantics(record, propertyText, findings);
  checkOptimization(record, recordText, source, sourceText, findings);
  checkEquivalence(record, findings);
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
