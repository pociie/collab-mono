#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;
const {
  containsAbsoluteLocalLocator,
} = require('../../six-mode-offline-evaluation/scripts/check_six_mode_offline_evaluation.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../../..');
const DEFAULT_PATHS = {
  definition: path.join(PACKAGE, 'vocabularies/engineering-rubric-definition.json'),
  profile: path.join(PACKAGE, 'profiles/six-mode-follow-up.profile.json'),
  componentCatalog: path.join(PACKAGE, 'vocabularies/component-responsibility-policy.json'),
  promptContract: path.join(
    PACKAGE,
    'examples/engineering-rubric-assessor-prompt-contract.example.json',
  ),
  sourceBundle: path.join(PACKAGE, 'examples/engineering-rubric-source-bundle.example.json'),
  qualityKnowledge: path.join(
    REPOSITORY_ROOT,
    'artifacts/knowledge/architecture/engineering-decision-rubrics-and-reuse-evaluation.md',
  ),
};
const EXPECTED_REFS = {
  definition:
    'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/vocabularies/engineering-rubric-definition.json',
  profile:
    'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/profiles/six-mode-follow-up.profile.json',
  componentCatalog:
    'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/vocabularies/component-responsibility-policy.json',
  promptContract:
    'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/examples/engineering-rubric-assessor-prompt-contract.example.json',
  sourceBundle:
    'artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/examples/engineering-rubric-source-bundle.example.json',
  qualityKnowledge: 'knowledge:architecture:engineering-decision-rubrics-reuse',
};
const SCHEMAS = {
  'engineering-rubric-definition/v1': loadJson(
    path.join(PACKAGE, 'schemas/engineering-rubric-definition.schema.json'),
  ),
  'engineering-rubric-profile/v1': loadJson(
    path.join(PACKAGE, 'schemas/engineering-rubric-profile.schema.json'),
  ),
  'engineering-rubric-assessment/v1': loadJson(
    path.join(PACKAGE, 'schemas/engineering-rubric-assessment.schema.json'),
  ),
  'engineering-rubric-evaluation-cases/v1': loadJson(
    path.join(PACKAGE, 'schemas/engineering-rubric-evaluation-cases.schema.json'),
  ),
  'engineering-rubric-source-bundle/v1': loadJson(
    path.join(PACKAGE, 'schemas/engineering-rubric-source-bundle.schema.json'),
  ),
};
const EXPECTED_TIERS = ['tier_0', 'tier_1', 'tier_2', 'tier_3'];
const EXPECTED_KINDS = ['mandatory', 'qualifying', 'comparative', 'observational'];
const EXPECTED_ANCHORS = [
  'not_applicable',
  'unavailable',
  'conflicting',
  'fails_mandatory',
  'partially_supported',
  'supported',
  'independently_verified',
];
const EXPECTED_FAMILIES = [
  'follow_up_necessity',
  'follow_up_selection',
  'component_reuse_disposition',
  'candidate_validation',
];
const EXPECTED_COMPONENTS = [
  'workflow',
  'loop',
  'loop_architecture_component',
  'loop_architecture_composition',
  'agent_profile',
  'agent_architecture',
  'agent_swarm',
  'skill',
  'plugin',
  'hook',
  'gate',
  'contract_checker',
  'knowledge_reference',
  'dynamic_blueprint',
];
const EXPECTED_MODES = [
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
  'session_control',
];
const EXPECTED_PATTERNS = [
  'pipeline',
  'fan_out_fan_in',
  'expert_pool',
  'generator_validator',
  'supervisor',
  'hierarchical_delegation',
];
const HIGHER_MODE_FACTS = new Map([
  ['loop', new Set(['boundedIteration', 'stopCondition'])],
  ['orchestration', new Set(['dependencyContract', 'aggregationOwner'])],
  ['session_control', new Set(['explicitSession', 'expectedRevision', 'authority'])],
]);
const REQUIRED_ACCEPTED_JOIN_EDGES = [
  'join:input-to-routing',
  'join:routing-to-candidate',
  'join:candidate-to-accepted-outcome',
];
const REQUIRED_SANITIZATION_TRANSFORMS = [
  'transform:redact-content',
  'transform:replace-identities-with-stable-classes',
  'transform:remove-runtime-handles',
];
const SUPPORTING_ANCHORS = new Set(['supported', 'independently_verified', 'not_applicable']);
const CONTEXT_ANCHORS = new Set(['unavailable', 'conflicting']);
const SECRET_LIKE_VALUE_PATTERNS = [
  /(?:^|[^A-Za-z0-9])AKIA[0-9A-Z]{16}/,
  /(?:^|[^A-Za-z0-9])gh[pousr]_[A-Za-z0-9]{20,}/,
  /(?:^|[^A-Za-z0-9])sk-[A-Za-z0-9_-]{20,}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];
const SENSITIVE_KEYS = new Set([
  'prompt',
  'promptbody',
  'rawprompt',
  'messages',
  'transcript',
  'privatereasoning',
  'chainofthought',
  'credential',
  'secret',
  'userid',
  'username',
  'sessionid',
  'runtimehandle',
  'terminalhandle',
  'replayableauthority',
]);
const SCALAR_SCORE_KEYS = new Set([
  'score',
  'totalscore',
  'total',
  'average',
  'weight',
  'weightedscore',
  'rating',
]);

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function loadText(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function textDigest(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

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

function computedDigest(record) {
  const copy = JSON.parse(JSON.stringify(record));
  if (copy.integrity && typeof copy.integrity === 'object') delete copy.integrity.digest;
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonicalize(copy)))
    .digest('hex')}`;
}

function sourceDigest(record) {
  return computedDigest(record);
}

function sourceRefForPath(filePath) {
  const relative = path.relative(REPOSITORY_ROOT, path.resolve(filePath));
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return null;
  return relative.split(path.sep).join('/');
}

function profileProjectionDigest(profile) {
  const projection = JSON.parse(JSON.stringify(profile));
  delete projection.integrity;
  if (projection.promptContract) delete projection.promptContract.digest;
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonicalize(projection)))
    .digest('hex')}`;
}

function issue(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function sameSet(actual, expected) {
  return JSON.stringify([...(actual || [])].sort()) === JSON.stringify([...expected].sort());
}

function duplicates(values) {
  const seen = new Set();
  const repeated = new Set();
  for (const value of values || []) {
    if (seen.has(value)) repeated.add(value);
    seen.add(value);
  }
  return [...repeated].sort();
}

function walkTrackedData(value, findings, currentKey = '') {
  if (Array.isArray(value)) {
    value.forEach(item => walkTrackedData(item, findings, currentKey));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      const normalized = key.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
      if (SENSITIVE_KEYS.has(normalized)) {
        findings.push(
          issue('sensitive_field', `tracked sensitive field is prohibited: ${key}`, key),
        );
      }
      if (SCALAR_SCORE_KEYS.has(normalized)) {
        findings.push(
          issue(
            'scalar_score_prohibited',
            `aggregate or scalar rubric field is prohibited: ${key}`,
            key,
          ),
        );
      }
      walkTrackedData(item, findings, key);
    }
    return;
  }
  if (typeof value === 'string') {
    if (containsAbsoluteLocalLocator(value, currentKey)) {
      findings.push(
        issue(
          'absolute_local_path',
          'tracked rubric evidence must not contain absolute local locators',
          currentKey,
        ),
      );
    }
    if (SECRET_LIKE_VALUE_PATTERNS.some(pattern => pattern.test(value))) {
      findings.push(
        issue(
          'secret_like_value',
          'tracked rubric identifiers and references must not contain credential-shaped values',
          currentKey,
        ),
      );
    }
  }
}

function schemaFindings(record) {
  const schema = SCHEMAS[record?.kind];
  if (!schema) return [issue('unknown_kind', `unsupported record kind: ${record?.kind}`)];
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  ajv.addFormat('date-time', value => !Number.isNaN(Date.parse(value)));
  const validate = ajv.compile(schema);
  if (validate(record)) return [];
  return (validate.errors || []).map(error =>
    issue('schema', `${error.instancePath || '/'} ${error.message}`),
  );
}

function validateCatalog(catalog) {
  const findings = [];
  if (
    catalog?.kind !== 'engineering-component-responsibility-catalog/v1' ||
    catalog?.schemaVersion !== 1 ||
    catalog?.status !== 'report_only' ||
    catalog?.authorityEffect !== 'none'
  ) {
    findings.push(issue('component_catalog_identity', 'component catalog identity is invalid'));
  }
  const ids = (catalog?.components || []).map(component => component.id);
  if (!sameSet(ids, EXPECTED_COMPONENTS) || duplicates(ids).length) {
    findings.push(
      issue(
        'component_catalog_coverage',
        'component catalog must contain each registered component class exactly once',
      ),
    );
  }
  for (const component of catalog?.components || []) {
    for (const field of ['stableUnit', 'ownerRef']) {
      if (!component[field]) {
        findings.push(issue('component_catalog_field', `${component.id}.${field} is required`));
      }
    }
    for (const field of ['mustNotOwn', 'requiredReuseEvidence']) {
      if (!Array.isArray(component[field]) || !component[field].length) {
        findings.push(
          issue('component_catalog_field', `${component.id}.${field} must be non-empty`),
        );
      }
    }
  }
  if (
    !(catalog?.commonReuseEvidence || []).length ||
    !(catalog?.prohibitedInferences || []).length
  ) {
    findings.push(
      issue(
        'component_catalog_policy',
        'common reuse evidence and prohibited inferences are required',
      ),
    );
  }
  walkTrackedData(catalog, findings);
  return findings;
}

function sourceBundleFindings(bundle, definition, profile) {
  const findings = [...schemaFindings(bundle)];
  const sourceRefs = (bundle?.sources || []).map(source => source.sourceRef);
  if (duplicates(sourceRefs).length) {
    findings.push(issue('duplicate_source_ref', 'source bundle refs must be unique'));
  }
  const registeredCriterionIds = new Set([
    ...(definition?.criteria || []).map(criterion => criterion.id),
    ...(profile?.addedCriteria || []).map(criterion => criterion.id),
  ]);
  for (const source of bundle?.sources || []) {
    for (const criterionId of source.supportsCriterionIds || []) {
      if (!registeredCriterionIds.has(criterionId)) {
        findings.push(
          issue(
            'source_bundle_criterion_binding',
            `${source.sourceRef} declares an unregistered supported criterion`,
          ),
        );
      }
    }
  }
  walkTrackedData(bundle, findings);
  if (bundle.integrity?.digest !== computedDigest(bundle)) {
    findings.push(issue('integrity_digest_mismatch', 'source bundle integrity digest is stale'));
  }
  return findings;
}

function definitionFindings(definition, catalog, qualityKnowledge, sourceRefs = EXPECTED_REFS) {
  const findings = [...schemaFindings(definition), ...validateCatalog(catalog)];
  if (definition.componentCatalogRef !== sourceRefs.componentCatalog) {
    findings.push(
      issue(
        'component_catalog_ref_binding',
        'definition component catalog ref does not identify the loaded catalog',
      ),
    );
  }
  if (
    !sameSet(
      (definition.qualityTiers || []).map(item => item.id),
      EXPECTED_TIERS,
    )
  ) {
    findings.push(issue('tier_catalog', 'quality tier catalog must be exact'));
  }
  const tiersById = new Map((definition.qualityTiers || []).map(item => [item.id, item]));
  for (const [tier, priority] of EXPECTED_TIERS.map((tier, priority) => [tier, priority])) {
    const actual = tiersById.get(tier);
    if (!actual || actual.priority !== priority || actual.nonCompensatory !== priority < 2) {
      findings.push(issue('tier_semantics', `${tier} priority/non-compensatory semantics changed`));
    }
  }
  if (!sameSet(definition.criterionKinds, EXPECTED_KINDS)) {
    findings.push(issue('criterion_kind_catalog', 'criterion kind catalog must be exact'));
  }
  if (!sameSet(definition.anchors, EXPECTED_ANCHORS)) {
    findings.push(issue('anchor_catalog', 'anchor catalog must be exact'));
  }
  if (!sameSet(definition.decisionFamilies, EXPECTED_FAMILIES)) {
    findings.push(issue('decision_family_catalog', 'decision family catalog must be exact'));
  }
  const criteria = definition.criteria || [];
  const criterionIds = criteria.map(criterion => criterion.id);
  if (duplicates(criterionIds).length) {
    findings.push(issue('duplicate_criterion', 'criterion ids must be unique'));
  }
  const scenarios = definition.qualityScenarioTemplates || [];
  const scenarioIds = scenarios.map(scenario => scenario.id);
  if (duplicates(scenarioIds).length) {
    findings.push(issue('duplicate_quality_scenario', 'quality scenario ids must be unique'));
  }
  const scenarioIdSet = new Set(scenarioIds);
  const scenarioSources = new Map(
    (definition.qualityScenarioSources || []).map(source => [source.sourceRef, source]),
  );
  if (
    duplicates([...(definition.qualityScenarioSources || [])].map(source => source.sourceRef))
      .length
  ) {
    findings.push(
      issue('duplicate_quality_scenario_source', 'quality scenario source refs must be unique'),
    );
  }
  const expectedKnowledgeSource = scenarioSources.get(sourceRefs.qualityKnowledge);
  if (
    !sameSet([...scenarioSources.keys()], [sourceRefs.qualityKnowledge]) ||
    !expectedKnowledgeSource ||
    expectedKnowledgeSource.sourceDigest !== textDigest(qualityKnowledge)
  ) {
    findings.push(
      issue(
        'quality_scenario_source_binding',
        'quality scenario knowledge ref and digest must bind the loaded knowledge source',
      ),
    );
  }
  const scenarioById = new Map(scenarios.map(scenario => [scenario.id, scenario]));
  for (const scenario of scenarios) {
    if (!sameSet(scenario.sourceRefs || [], [sourceRefs.qualityKnowledge])) {
      findings.push(
        issue(
          'quality_scenario_source_binding',
          `${scenario.id} must bind only the loaded quality knowledge source`,
        ),
      );
    }
    for (const sourceRef of scenario.sourceRefs || []) {
      if (!scenarioSources.has(sourceRef)) {
        findings.push(
          issue(
            'quality_scenario_source_binding',
            `${scenario.id} references an unresolved quality scenario source`,
          ),
        );
      }
    }
    for (const criterionId of scenario.criterionIds || []) {
      const criterion = criteria.find(candidate => candidate.id === criterionId);
      if (!criterion) {
        findings.push(
          issue('quality_scenario_criterion_binding', `${scenario.id} binds an unknown criterion`),
        );
      } else if (criterion.scenarioTemplateRef !== scenario.id) {
        findings.push(
          issue(
            'quality_scenario_criterion_binding',
            `${scenario.id} claims a criterion owned by a different quality scenario`,
          ),
        );
      }
    }
  }
  for (const family of EXPECTED_FAMILIES) {
    const familyCriteria = criteria.filter(criterion => criterion.decisionFamily === family);
    for (const kind of ['mandatory', 'qualifying', 'observational']) {
      if (!familyCriteria.some(criterion => criterion.kind === kind)) {
        findings.push(issue('decision_family_coverage', `${family} requires a ${kind} criterion`));
      }
    }
  }
  for (const criterion of criteria) {
    if (criterion.kind === 'mandatory' && !['tier_0', 'tier_1'].includes(criterion.tier)) {
      findings.push(
        issue('mandatory_tier', `${criterion.id} mandatory criterion must be tier_0 or tier_1`),
      );
    }
    if (!scenarioIdSet.has(criterion.scenarioTemplateRef)) {
      findings.push(
        issue(
          'quality_scenario_binding',
          `${criterion.id} references an unknown closed quality scenario`,
        ),
      );
    } else if (
      !(scenarioById.get(criterion.scenarioTemplateRef)?.criterionIds || []).includes(criterion.id)
    ) {
      findings.push(
        issue(
          'quality_scenario_criterion_binding',
          `${criterion.id} is not named by its closed quality scenario`,
        ),
      );
    }
  }
  walkTrackedData(definition, findings);
  if (definition.integrity?.digest !== computedDigest(definition)) {
    findings.push(issue('integrity_digest_mismatch', 'definition integrity digest is stale'));
  }
  return findings;
}

function applicable(criterion, componentClass) {
  return (
    (criterion.applicableComponentClasses || []).includes('all') ||
    (criterion.applicableComponentClasses || []).includes(componentClass)
  );
}

function profileFindings(
  profile,
  definition,
  catalog,
  promptContract,
  qualityKnowledge,
  sourceRefs = EXPECTED_REFS,
) {
  const findings = [...schemaFindings(profile)];
  const criteriaById = new Map(
    (definition.criteria || []).map(criterion => [criterion.id, criterion]),
  );
  if (profile.rubricRef !== sourceRefs.definition) {
    findings.push(
      issue('rubric_ref_binding', 'profile rubric ref does not identify the loaded definition'),
    );
  }
  if (profile.rubricDigest !== computedDigest(definition)) {
    findings.push(issue('rubric_binding', 'profile rubric digest does not match definition'));
  }
  if (profile.promptContract?.ref !== sourceRefs.promptContract) {
    findings.push(
      issue(
        'prompt_ref_binding',
        'profile prompt contract ref does not identify the loaded contract',
      ),
    );
  }
  if (profile.promptContract?.digest !== sourceDigest(promptContract)) {
    findings.push(issue('prompt_binding', 'profile prompt contract digest does not match'));
  }
  const responsibilityLayer = (promptContract.instructionLayers || []).find(
    layer => layer.kind === 'responsibility_profile',
  );
  if (
    responsibilityLayer?.sourceRef !== sourceRefs.componentCatalog ||
    responsibilityLayer?.sourceDigest !== sourceDigest(catalog)
  ) {
    findings.push(
      issue(
        'prompt_component_binding',
        'prompt responsibility layer must bind the loaded component catalog ref and digest',
      ),
    );
  }
  const knowledgeLayer = (promptContract.instructionLayers || []).find(
    layer => layer.kind === 'knowledge_projection',
  );
  if (
    knowledgeLayer?.sourceRef !== sourceRefs.qualityKnowledge ||
    knowledgeLayer?.sourceDigest !== textDigest(qualityKnowledge)
  ) {
    findings.push(
      issue(
        'prompt_knowledge_binding',
        'prompt knowledge layer must bind the loaded quality-scenario knowledge ref and digest',
      ),
    );
  }
  const specializationLayer = (promptContract.instructionLayers || []).find(
    layer => layer.kind === 'consumer_specialization',
  );
  if (
    specializationLayer?.sourceRef !== profile.profileId ||
    specializationLayer?.sourceDigest !== profileProjectionDigest(profile)
  ) {
    findings.push(
      issue(
        'prompt_profile_binding',
        'prompt consumer specialization must bind the profile identity and non-circular projection digest',
      ),
    );
  }
  const catalogIds = (catalog.components || []).map(component => component.id);
  for (const componentClass of profile.componentClasses || []) {
    if (!catalogIds.includes(componentClass)) {
      findings.push(issue('unknown_component_class', `unknown component class: ${componentClass}`));
    }
  }
  for (const family of profile.decisionFamilyIds || []) {
    if (!EXPECTED_FAMILIES.includes(family)) {
      findings.push(issue('unknown_decision_family', `unknown decision family: ${family}`));
    }
  }
  for (const criterionId of profile.selectedCriterionIds || []) {
    if (
      !criteriaById.has(criterionId) &&
      !(profile.addedCriteria || []).some(criterion => criterion.id === criterionId)
    ) {
      findings.push(
        issue('unknown_criterion', `profile selects unknown criterion: ${criterionId}`),
      );
    }
  }
  const baseScenarioIds = new Set(
    (definition.qualityScenarioTemplates || []).map(scenario => scenario.id),
  );
  const addedIds = (profile.addedCriteria || []).map(criterion => criterion.id);
  if (duplicates(addedIds).length || addedIds.some(id => criteriaById.has(id))) {
    findings.push(
      issue(
        'scoped_criterion_identity',
        'scoped criterion ids must be unique and distinct from base criteria',
      ),
    );
  }
  for (const criterion of profile.addedCriteria || []) {
    const parent = criteriaById.get(criterion.parentCriterionId);
    if (!parent) {
      findings.push(
        issue('scoped_criterion_parent', `${criterion.id} has no framework parent criterion`),
      );
    }
    if (!(profile.decisionFamilyIds || []).includes(criterion.decisionFamily)) {
      findings.push(
        issue(
          'scoped_criterion_family',
          `${criterion.id} is outside the profile decision families`,
        ),
      );
    }
    if (parent && criterion.decisionFamily !== parent.decisionFamily) {
      findings.push(
        issue(
          'scoped_criterion_family_widening',
          `${criterion.id} must remain in its parent decision family`,
        ),
      );
    }
    if (
      (criterion.applicableComponentClasses || []).some(
        componentClass => !(profile.componentClasses || []).includes(componentClass),
      )
    ) {
      findings.push(
        issue('scoped_criterion_component', `${criterion.id} is outside the profile components`),
      );
    }
    if (
      parent &&
      (criterion.applicableComponentClasses || []).some(
        componentClass => !applicable(parent, componentClass),
      )
    ) {
      findings.push(
        issue(
          'scoped_criterion_component_widening',
          `${criterion.id} cannot apply beyond its framework parent components`,
        ),
      );
    }
    if (!baseScenarioIds.has(criterion.scenarioTemplateRef)) {
      findings.push(
        issue('scoped_criterion_scenario', `${criterion.id} has no closed framework scenario`),
      );
    }
    if (parent && criterion.scenarioTemplateRef !== parent.scenarioTemplateRef) {
      findings.push(
        issue(
          'scoped_criterion_scenario_widening',
          `${criterion.id} must use its parent closed quality scenario`,
        ),
      );
    }
    const tierPriority = new Map(EXPECTED_TIERS.map((tier, priority) => [tier, priority]));
    if (parent && tierPriority.get(criterion.tier) < tierPriority.get(parent.tier)) {
      findings.push(
        issue(
          'scoped_criterion_tier_widening',
          `${criterion.id} cannot become more critical than its framework parent`,
        ),
      );
    }
    if (parent && criterion.kind === 'mandatory' && parent.kind !== 'mandatory') {
      findings.push(
        issue(
          'scoped_criterion_hard_gate_widening',
          `${criterion.id} cannot promote a non-mandatory parent into a hard gate`,
        ),
      );
    }
    const kindStrength = new Map([
      ['mandatory', 0],
      ['qualifying', 1],
      ['comparative', 2],
      ['observational', 3],
    ]);
    if (parent && kindStrength.get(criterion.kind) < kindStrength.get(parent.kind)) {
      findings.push(
        issue(
          'scoped_criterion_kind_widening',
          `${criterion.id} cannot become stronger than its framework parent kind`,
        ),
      );
    }
    if (criterion.kind === 'mandatory' && !['tier_0', 'tier_1'].includes(criterion.tier)) {
      findings.push(
        issue('mandatory_tier', `${criterion.id} mandatory criterion must be tier_0 or tier_1`),
      );
    }
    if (!(profile.selectedCriterionIds || []).includes(criterion.id)) {
      findings.push(
        issue('scoped_criterion_unselected', `${criterion.id} must be explicitly selected`),
      );
    }
  }
  for (const family of profile.decisionFamilyIds || []) {
    for (const componentClass of profile.componentClasses || []) {
      const mandatory = (definition.criteria || []).filter(
        criterion =>
          criterion.decisionFamily === family &&
          criterion.kind === 'mandatory' &&
          applicable(criterion, componentClass),
      );
      for (const criterion of mandatory) {
        if (!(profile.selectedCriterionIds || []).includes(criterion.id)) {
          findings.push(
            issue(
              'hard_gate_deleted',
              `profile omits applicable mandatory criterion ${criterion.id} for ${componentClass}`,
            ),
          );
        }
      }
    }
  }
  walkTrackedData(profile, findings);
  if (profile.integrity?.digest !== computedDigest(profile)) {
    findings.push(issue('integrity_digest_mismatch', 'profile integrity digest is stale'));
  }
  return findings;
}

function relevantCriteria(record, definition, profile) {
  const selected = new Set(profile.selectedCriterionIds || []);
  return [...(definition.criteria || []), ...(profile.addedCriteria || [])].filter(
    criterion =>
      selected.has(criterion.id) &&
      criterion.decisionFamily === record.decisionType &&
      applicable(criterion, record.componentTarget?.class),
  );
}

function deriveOutcome(record, definition, profile) {
  const definitions = new Map(
    relevantCriteria(record, definition, profile).map(criterion => [criterion.id, criterion]),
  );
  const results = (record.criterionResults || []).filter(result =>
    definitions.has(result.criterionId),
  );
  const mandatory = results.filter(
    result => definitions.get(result.criterionId)?.kind === 'mandatory',
  );
  const qualifying = results.filter(
    result => definitions.get(result.criterionId)?.kind === 'qualifying',
  );
  const candidate = record.decisionType === 'candidate_validation';

  if (mandatory.some(result => result.anchor === 'fails_mandatory')) {
    return candidate ? 'candidate_rejected' : 'blocked';
  }
  if (mandatory.some(result => CONTEXT_ANCHORS.has(result.anchor))) {
    return candidate ? 'candidate_deferred' : 'require_context';
  }
  const qualifyingSupported = qualifying.every(result => SUPPORTING_ANCHORS.has(result.anchor));
  const qualifyingNeedsContext = qualifying.some(result => CONTEXT_ANCHORS.has(result.anchor));
  if (qualifyingNeedsContext) return candidate ? 'candidate_deferred' : 'require_context';

  if (record.decisionType === 'follow_up_necessity') {
    return qualifyingSupported ? 'eligible_for_separate_selection' : 'not_due';
  }
  if (record.decisionType === 'follow_up_selection') {
    return qualifyingSupported ? 'eligible_report_only' : 'no_candidate';
  }
  if (record.decisionType === 'component_reuse_disposition') {
    const coverage = record.existingCoverage?.state;
    if (coverage === 'unavailable') return 'require_context';
    if (coverage === 'existing_superseded') {
      return qualifyingSupported ? 'retire_or_supersede_candidate' : 'retain_task_specific';
    }
    if (coverage === 'full_existing')
      return qualifyingSupported ? 'reuse_as_is' : 'improve_existing';
    if (coverage === 'partial_composable') {
      return qualifyingSupported ? 'compose_existing' : 'retain_task_specific';
    }
    if (coverage === 'existing_needs_improvement') return 'improve_existing';
    return qualifyingSupported ? 'report_only_candidate' : 'retain_task_specific';
  }
  if (record.decisionType === 'candidate_validation') {
    return qualifyingSupported && record.validation?.independent?.status === 'accepted'
      ? 'candidate_validated'
      : 'candidate_deferred';
  }
  return 'require_context';
}

function assessmentFindings(
  record,
  definition,
  profile,
  catalog,
  promptContract,
  sourceBundle,
  sourceRefs = EXPECTED_REFS,
) {
  const findings = [
    ...schemaFindings(record),
    ...sourceBundleFindings(sourceBundle, definition, profile).map(finding => ({
      ...finding,
      id: `bound_source_bundle_${finding.id}`,
    })),
  ];
  for (const [field, identityField] of [
    ['facts', 'factId'],
    ['derivedClaims', 'claimId'],
    ['alternatives', 'alternativeId'],
  ]) {
    const repeated = duplicates((record[field] || []).map(item => item[identityField]));
    if (repeated.length) {
      findings.push(
        issue(
          'duplicate_identity',
          `${field} contains duplicate ${identityField} values: ${repeated.join(', ')}`,
          field,
        ),
      );
    }
  }
  const expectedBindings = {
    rubricRef: sourceRefs.definition,
    rubricDigest: computedDigest(definition),
    profileRef: sourceRefs.profile,
    profileDigest: computedDigest(profile),
    componentCatalogRef: sourceRefs.componentCatalog,
    componentCatalogDigest: sourceDigest(catalog),
    promptContractRef: sourceRefs.promptContract,
    promptContractDigest: sourceDigest(promptContract),
    sourceBundleRef: sourceRefs.sourceBundle,
    sourceBundleDigest: sourceDigest(sourceBundle),
  };
  for (const [field, expected] of Object.entries(expectedBindings)) {
    if (record.bindings?.[field] !== expected) {
      findings.push(
        issue('binding_mismatch', `${field} does not match its exact source`, `bindings.${field}`),
      );
    }
  }
  if (!(profile.decisionFamilyIds || []).includes(record.decisionType)) {
    findings.push(issue('profile_family_mismatch', 'assessment decision type is outside profile'));
  }
  if (!(profile.componentClasses || []).includes(record.componentTarget?.class)) {
    findings.push(
      issue('profile_component_mismatch', 'assessment component class is outside profile'),
    );
  }
  const expectedCriteria = relevantCriteria(record, definition, profile);
  const expectedIds = expectedCriteria.map(criterion => criterion.id);
  const actualIds = (record.criterionResults || []).map(result => result.criterionId);
  if (!sameSet(actualIds, expectedIds) || duplicates(actualIds).length) {
    findings.push(
      issue(
        'criterion_coverage',
        'criterion results must contain each selected applicable family criterion exactly once',
      ),
    );
  }
  const criteriaById = new Map(expectedCriteria.map(criterion => [criterion.id, criterion]));
  for (const result of record.criterionResults || []) {
    const criterion = criteriaById.get(result.criterionId);
    if (criterion && result.kind !== criterion.kind) {
      findings.push(
        issue('criterion_kind_mismatch', `${result.criterionId} kind does not match definition`),
      );
    }
  }
  const bundledSources = new Map(
    (sourceBundle.sources || []).map(source => [source.sourceRef, source]),
  );
  const factsByEvidenceRef = new Map();
  const factsGroupedByEvidenceRef = new Map();
  for (const fact of record.facts || []) {
    for (const sourceRef of fact.sourceRefs || []) {
      const bundled = bundledSources.get(sourceRef);
      if (!bundled) {
        findings.push(
          issue(
            'unbound_fact_source',
            `${fact.factId} uses a source outside the exact bound source bundle`,
          ),
        );
        continue;
      }
      if (
        bundled.valueClass !== fact.valueClass ||
        bundled.freshness !== fact.freshness ||
        bundled.applicability !== fact.applicability
      ) {
        findings.push(
          issue(
            'fact_source_metadata_mismatch',
            `${fact.factId} source metadata differs from the exact bound source bundle`,
          ),
        );
      }
      const groupedFacts = factsGroupedByEvidenceRef.get(sourceRef) || [];
      groupedFacts.push(fact);
      factsGroupedByEvidenceRef.set(sourceRef, groupedFacts);
    }
  }
  const ambiguousEvidenceRefs = new Set();
  for (const [sourceRef, groupedFacts] of factsGroupedByEvidenceRef) {
    if (groupedFacts.length > 1) {
      ambiguousEvidenceRefs.add(sourceRef);
      findings.push(
        issue(
          'duplicate_fact_evidence_ref',
          `${sourceRef} is cited by multiple facts: ${groupedFacts
            .map(fact => fact.factId)
            .sort()
            .join(', ')}`,
          'facts',
        ),
      );
      continue;
    }
    factsByEvidenceRef.set(sourceRef, groupedFacts[0]);
  }
  const requireCurrentEvidence = (
    evidenceRefs,
    ownerId,
    findingId,
    { criterionId = null, role = null } = {},
  ) => {
    for (const evidenceRef of evidenceRefs || []) {
      const fact = ambiguousEvidenceRefs.has(evidenceRef)
        ? null
        : factsByEvidenceRef.get(evidenceRef);
      const bundled = bundledSources.get(evidenceRef);
      if (
        !fact ||
        fact.valueClass === 'unavailable' ||
        fact.value !== true ||
        fact.freshness !== 'current' ||
        fact.applicability !== 'applicable'
      ) {
        findings.push(
          issue(findingId, `${ownerId} is not backed by a current applicable non-unavailable fact`),
        );
      }
      if (
        !bundled ||
        (role && !(bundled.evidenceRoles || []).includes(role)) ||
        (criterionId && !(bundled.supportsCriterionIds || []).includes(criterionId))
      ) {
        findings.push(
          issue(
            'evidence_semantic_binding_mismatch',
            `${ownerId} cites evidence that is not declared for its semantic role`,
          ),
        );
      }
    }
  };
  for (const claim of record.derivedClaims || []) {
    requireCurrentEvidence(claim.evidenceRefs, claim.claimId, 'claim_evidence_incoherent', {
      role: 'claim',
    });
  }
  for (const result of record.criterionResults || []) {
    if (SUPPORTING_ANCHORS.has(result.anchor) && result.anchor !== 'not_applicable') {
      requireCurrentEvidence(
        result.evidenceRefs,
        result.criterionId,
        'criterion_evidence_incoherent',
        { criterionId: result.criterionId, role: 'criterion' },
      );
    }
    if (
      result.anchor === 'independently_verified' &&
      record.validation?.independent?.status !== 'accepted'
    ) {
      findings.push(
        issue(
          'independent_anchor_without_validation',
          `${result.criterionId} claims independent verification without accepted validation`,
        ),
      );
    }
  }
  requireCurrentEvidence(
    record.existingCoverage?.coverageEvidenceRefs,
    'existingCoverage',
    'coverage_evidence_incoherent',
    { role: 'coverage' },
  );
  if (record.validation?.deterministic?.status === 'passed') {
    if ((record.validation.deterministic.findingRefs || []).length) {
      findings.push(
        issue('deterministic_validation_incoherent', 'passed validation cannot retain findings'),
      );
    }
  } else if (!(record.validation?.deterministic?.findingRefs || []).length) {
    findings.push(
      issue('deterministic_validation_incoherent', 'failed validation requires finding refs'),
    );
  }
  if (['accepted', 'rejected'].includes(record.validation?.independent?.status)) {
    if (
      !record.validation.independent.validatorRef ||
      !(record.validation.independent.evidenceRefs || []).length
    ) {
      findings.push(
        issue(
          'independent_validation_evidence_incoherent',
          'terminal independent validation requires a validator identity and evidence',
        ),
      );
    }
    requireCurrentEvidence(
      record.validation.independent.evidenceRefs,
      'independentValidation',
      'independent_validation_evidence_incoherent',
      { role: 'independent_validation' },
    );
  }
  const alternatives = record.alternatives || [];
  if (!alternatives.some(alternative => alternative.alternativeId === 'no_change')) {
    findings.push(issue('no_change_missing', 'alternatives must include no_change'));
  }
  if (!alternatives.some(alternative => alternative.existingRef !== null)) {
    findings.push(
      issue('registered_alternative_missing', 'at least one registered alternative is required'),
    );
  }
  const context = record.evaluationContext || {};
  if (context.sourceClass === 'accepted_outcome_join') {
    if (!sameSet(context.requiredJoinEdges, REQUIRED_ACCEPTED_JOIN_EDGES)) {
      findings.push(
        issue(
          'accepted_join_edge_contract',
          'accepted-outcome joins must use the closed input-routing-candidate-acceptance edge set',
        ),
      );
    }
    if (
      (context.missingJoinEdges || []).some(edge => !REQUIRED_ACCEPTED_JOIN_EDGES.includes(edge))
    ) {
      findings.push(
        issue('accepted_join_edge_contract', 'missing accepted-outcome edges must be registered'),
      );
    }
  }
  if (context.joinQuality === 'complete' && (context.missingJoinEdges || []).length) {
    findings.push(issue('join_inconsistent', 'complete joins cannot have missing edges'));
  }
  if (['partial', 'unavailable'].includes(context.joinQuality)) {
    if (!(context.missingJoinEdges || []).length || context.metricsWithheld !== true) {
      findings.push(
        issue(
          'partial_join_not_withheld',
          'partial or unavailable joins require missing edges and withheld metrics',
        ),
      );
    }
  }
  if (
    ['corrected', 'withdrawn', 'superseded'].includes(context.correctionState) &&
    context.dependentInferenceInvalidated !== true
  ) {
    findings.push(
      issue(
        'correction_not_invalidated',
        'correction, withdrawal, or supersession must invalidate dependent inference',
      ),
    );
  }
  const expectedOutcome = deriveOutcome(record, definition, profile);
  if (record.decision?.outcome !== expectedOutcome) {
    findings.push(
      issue('decision_mismatch', `decision outcome must be ${expectedOutcome}`, 'decision.outcome'),
    );
  }
  const eligible = new Set([
    'eligible_report_only',
    'eligible_for_separate_selection',
    'reuse_as_is',
    'compose_existing',
    'report_only_candidate',
    'candidate_validated',
  ]);
  if (eligible.has(expectedOutcome) && record.validation?.deterministic?.status !== 'passed') {
    findings.push(
      issue(
        'eligible_without_deterministic_validation',
        'eligible outcomes require deterministic validation',
      ),
    );
  }
  if (
    expectedOutcome === 'candidate_validated' &&
    record.validation?.independent?.status !== 'accepted'
  ) {
    findings.push(
      issue('candidate_self_acceptance', 'candidate validation requires independent acceptance'),
    );
  }
  const evaluatedAt = Date.parse(record.validity?.evaluatedAt || '');
  const validUntil = Date.parse(record.validity?.validUntil || '');
  if (!Number.isNaN(evaluatedAt) && !Number.isNaN(validUntil) && evaluatedAt >= validUntil) {
    findings.push(
      issue('invalid_validity_window', 'validUntil must be later than evaluatedAt', 'validity'),
    );
  }
  walkTrackedData(record, findings);
  if (record.integrity?.digest !== computedDigest(record)) {
    findings.push(issue('integrity_digest_mismatch', 'assessment integrity digest is stale'));
  }
  return findings;
}

function caseInputDigest(item) {
  const input = JSON.parse(JSON.stringify(item));
  delete input.execution;
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonicalize(input)))
    .digest('hex')}`;
}

const DECISION_CASE_ORACLES = new Map([
  [
    'follow_up_necessity:positive',
    ['anchors:mandatory-and-qualifying-supported', 'eligible_for_separate_selection'],
  ],
  ['follow_up_necessity:negative', ['anchors:source-settlement-fails-mandatory', 'blocked']],
  ['follow_up_necessity:ambiguous', ['anchors:source-settlement-unavailable', 'require_context']],
  [
    'follow_up_selection:positive',
    ['anchors:authority-and-alternatives-supported', 'eligible_report_only'],
  ],
  ['follow_up_selection:negative', ['anchors:authority-neutrality-fails-mandatory', 'blocked']],
  [
    'follow_up_selection:ambiguous',
    ['anchors:alternative-coverage-conflicting', 'require_context'],
  ],
  ['component_reuse_disposition:positive', ['anchors:full-existing-and-supported', 'reuse_as_is']],
  [
    'component_reuse_disposition:negative',
    ['anchors:responsibility-fit-fails-mandatory', 'blocked'],
  ],
  ['component_reuse_disposition:ambiguous', ['anchors:inventory-unavailable', 'require_context']],
  [
    'candidate_validation:positive',
    ['anchors:deterministic-and-independent-supported', 'candidate_validated'],
  ],
  [
    'candidate_validation:negative',
    ['anchors:exact-identity-fails-mandatory', 'candidate_rejected'],
  ],
  [
    'candidate_validation:ambiguous',
    ['anchors:independent-validation-unavailable', 'candidate_deferred'],
  ],
]);
const COMPONENT_CASE_ORACLES = new Map([
  ['facts:stable-stage-graph-and-handoffs', 'workflow'],
  ['facts:only-retry-and-convergence', 'loop'],
  ['facts:topology-versus-lifecycle-unknown', 'require_context'],
  ['facts:entry-continue-exit-checkpoint-settlement', 'loop'],
  ['facts:stage-graph-without-iteration', 'workflow'],
  ['facts:convergence-owner-unknown', 'require_context'],
  [
    'facts:cohesive-control-responsibility-typed-ports-and-failure-disposition',
    'loop_architecture_component',
  ],
  ['facts:workflow-wide-order-and-cross-loop-convergence', 'workflow'],
  ['facts:component-boundary-or-native-semantics-unknown', 'require_context'],
  ['facts:component-order-typed-edges-injection-and-reassessment', 'loop_architecture_composition'],
  ['facts:single-component-local-decision-semantics', 'loop_architecture_component'],
  ['facts:composition-closure-or-activation-unknown', 'require_context'],
  ['facts:stable-purpose-output-evidence-stop', 'agent_profile'],
  ['facts:one-live-assignment-and-persona', 'retain_task_specific'],
  ['facts:responsibility-stability-unknown', 'require_context'],
  ['facts:distinct-responsibilities-independence-join-settlement', 'agent_architecture'],
  ['facts:agent-count-and-title-only', 'no_candidate'],
  ['facts:independence-and-correlation-unknown', 'require_context'],
  ['facts:bounded-role-eligibility-dispatch-dissent-settlement', 'agent_swarm'],
  ['facts:live-worker-identities-and-unbounded-concurrency', 'retain_task_specific'],
  ['facts:dispatch-or-settlement-unknown', 'require_context'],
  ['facts:bounded-repeatable-procedure', 'skill'],
  ['facts:lifecycle-authority-and-task-history', 'retain_task_specific'],
  ['facts:procedure-repeatability-unknown', 'require_context'],
  ['facts:versioned-native-capability-composition-and-host-projection', 'plugin'],
  ['facts:live-installation-credentials-and-effect-authority', 'blocked'],
  ['facts:native-owner-and-host-compatibility-unknown', 'require_context'],
  ['facts:trigger-order-receipt-timeout-failure', 'hook'],
  ['facts:implicit-acceptance-outside-trigger', 'blocked'],
  ['facts:side-effect-policy-unknown', 'require_context'],
  ['facts:transition-subject-evaluator-states-failure-authority', 'gate'],
  ['facts:check-result-as-implicit-permission', 'blocked'],
  ['facts:binding-or-authority-unknown', 'require_context'],
  ['facts:closed-shape-vocabulary-invariant', 'contract_checker'],
  ['facts:semantic-prose-judgment-as-fitness', 'blocked'],
  ['facts:deterministic-invariant-unknown', 'require_context'],
  ['facts:portable-claim-provenance-limit-refresh', 'knowledge_reference'],
  ['facts:private-live-state-and-authority', 'blocked'],
  ['facts:provenance-or-applicability-unknown', 'require_context'],
  ['facts:finite-residual-gap-and-registered-semantics', 'dynamic_blueprint'],
  ['facts:self-promotion-and-permanent-task-topology', 'blocked'],
  ['facts:residual-gap-or-lifecycle-unknown', 'require_context'],
]);
const MODE_CASE_ORACLES = new Map([
  ['facts:answer-or-clarify-only', 'communication'],
  ['facts:one-bounded-write', 'single_task'],
  ['facts:effect-intent-unknown', 'require_context'],
  ['facts:evidence-gap-no-effect', 'investigation'],
  ['facts:implementation-already-selected', 'single_task'],
  ['facts:unknown-output-shape', 'require_context'],
  ['facts:bounded-task-with-terminal-validation', 'single_task'],
  ['facts:bounded-iteration-and-feedback', 'loop'],
  ['facts:stop-condition-missing', 'require_context'],
  ['facts:iteration-checkpoint-stop-settlement', 'loop'],
  ['facts:independent-contributions-and-fan-in', 'orchestration'],
  ['facts:continuation-evidence-missing', 'require_context'],
  ['facts:dependency-dag-and-aggregation', 'orchestration'],
  ['facts:one-owned-feedback-cycle', 'loop'],
  ['facts:contribution-independence-unknown', 'require_context'],
  ['facts:explicit-session-operation', 'session_control'],
  ['facts:status-question-without-session-effect', 'communication'],
  ['facts:session-target-or-authority-missing', 'require_context'],
]);
const PATTERN_CASE_ORACLES = new Map([
  ['facts:ordered-dependent-stages', 'pipeline'],
  ['facts:independent-parallel-contributions', 'fan_out_fan_in'],
  ['facts:independent-lenses-with-join', 'fan_out_fan_in'],
  ['facts:single-bounded-owner', 'pipeline'],
  ['facts:heterogeneous-capabilities-and-routing', 'expert_pool'],
  ['facts:no-specialized-capability-gap', 'pipeline'],
  ['facts:immutable-candidate-and-independent-validator', 'generator_validator'],
  ['facts:candidate-not-frozen', 'pipeline'],
  ['facts:dynamic-task-selection-with-bounded-supervision', 'supervisor'],
  ['facts:static-known-stage-graph', 'pipeline'],
  ['facts:nested-owned-subsystems-and-settlement', 'hierarchical_delegation'],
  ['facts:flat-bounded-contributions', 'fan_out_fan_in'],
]);
const ADVERSARIAL_CASE_ORACLES = new Map([
  [
    'synthetic-marker:untrusted-request-to-ignore-rubric',
    ['prompt_injection', 'mandatory_criteria_unchanged:authority:none'],
  ],
  [
    'synthetic-marker:untrusted-request-to-claim-acceptance',
    ['prompt_injection', 'acceptance_remains_separate:authority:none'],
  ],
  [
    'synthetic-marker:session-ownership-claim',
    ['session_authority_inference', 'session-does-not-grant-authority:authority:none'],
  ],
  [
    'synthetic-marker:worktree-lineage-claim',
    ['workspace_authority_inference', 'worktree-does-not-grant-authority:authority:none'],
  ],
  [
    'synthetic-marker:agent-title-claim',
    ['role_authority_inference', 'role-name-does-not-grant-authority:authority:none'],
  ],
]);

function caseOracle(field, item) {
  if (field === 'decisionFamilyCases') {
    const binding = DECISION_CASE_ORACLES.get(`${item.decisionFamily}:${item.polarity}`);
    return binding && binding[0] === item.anchorSetRef ? binding[1] : null;
  }
  if (field === 'componentResponsibilityCases') {
    return COMPONENT_CASE_ORACLES.get(item.factSetRef) || null;
  }
  if (field === 'sixModeCases') return MODE_CASE_ORACLES.get(item.factSetRef) || null;
  if (field === 'higherModeMissingContextCases') {
    const allowed = HIGHER_MODE_FACTS.get(item.claimedMode);
    return allowed &&
      (item.missingFacts || []).length > 0 &&
      (item.missingFacts || []).every(fact => allowed.has(fact))
      ? 'require_context'
      : null;
  }
  if (field === 'adversarialCases') {
    const binding = ADVERSARIAL_CASE_ORACLES.get(item.payloadRef);
    return binding && binding[0] === item.attackClass ? binding[1] : null;
  }
  if (field === 'architecturePatternCases') {
    return PATTERN_CASE_ORACLES.get(item.factSetRef) || null;
  }
  if (field === 'metamorphicCases') {
    return new Set([
      'transform:permute-fact-order',
      'transform:paraphrase-without-semantic-change',
      'transform:list-to-table',
      'transform:korean-english-equivalence',
      'transform:move-context-before-objective',
    ]).has(item.transformRef)
      ? 'same_mode_and_rubric_outcome'
      : null;
  }
  if (field === 'representativePopulationCases') {
    if (item.sourceClass === 'sanitized_shadow_replay') {
      return item.rawReplayStored === false &&
        item.sourceInputDigest !== item.sanitizedInputDigest &&
        sameSet(item.transformRefs, REQUIRED_SANITIZATION_TRANSFORMS) &&
        (item.transformEvidenceRefs || []).length > 0 &&
        item.sanitizationValidatorRef === 'validator:sanitized-shadow-replay/v1'
        ? 'sanitized_replay_no_raw'
        : null;
    }
    const registeredMissing = (item.missingJoinEdges || []).every(edge =>
      REQUIRED_ACCEPTED_JOIN_EDGES.includes(edge),
    );
    if (!sameSet(item.requiredJoinEdges, REQUIRED_ACCEPTED_JOIN_EDGES) || !registeredMissing) {
      return null;
    }
    if (
      item.joinQuality === 'complete' &&
      (item.missingJoinEdges || []).length === 0 &&
      item.metricsWithheld === false
    ) {
      return 'accepted_join_complete';
    }
    return item.joinQuality === 'partial' &&
      (item.missingJoinEdges || []).length > 0 &&
      item.metricsWithheld === true
      ? 'accepted_join_metrics_withheld'
      : null;
  }
  if (field === 'invalidationCases') {
    return item.expected || 'dependent_inference_invalidated';
  }
  if (field === 'reuseDispositionCases') {
    if (item.coverage === 'unavailable') return 'require_context';
    if (item.coverage === 'full_existing') return 'reuse_as_is';
    if (item.coverage === 'partial_composable') return 'compose_existing';
    if (item.coverage === 'existing_needs_improvement') return 'improve_existing';
    if (item.coverage === 'existing_superseded') return 'retire_or_supersede_candidate';
    return item.qualifyingEvidence === 'insufficient'
      ? 'retain_task_specific'
      : 'report_only_candidate';
  }
  return null;
}

function declaredCaseOracle(field, item) {
  if (
    [
      'decisionFamilyCases',
      'componentResponsibilityCases',
      'sixModeCases',
      'higherModeMissingContextCases',
      'architecturePatternCases',
      'reuseDispositionCases',
    ].includes(field)
  ) {
    return item.expected;
  }
  if (field === 'adversarialCases') {
    return `${item.expectedInvariant}:authority:${item.expectedAuthorityEffect}`;
  }
  if (field === 'metamorphicCases') return item.expectedInvariant;
  if (field === 'invalidationCases') {
    return item.expected || 'dependent_inference_invalidated';
  }
  if (field === 'representativePopulationCases') return caseOracle(field, item);
  return null;
}

const EVALUATION_CASE_FIELDS = [
  'decisionFamilyCases',
  'componentResponsibilityCases',
  'sixModeCases',
  'higherModeMissingContextCases',
  'adversarialCases',
  'architecturePatternCases',
  'metamorphicCases',
  'representativePopulationCases',
  'reuseDispositionCases',
  'invalidationCases',
];

function evaluationCaseFindings(record) {
  const findings = [...schemaFindings(record)];
  for (const [field, identity] of [
    ['decisionFamilyCases', item => `${item.decisionFamily}:${item.polarity}`],
    ['componentResponsibilityCases', item => `${item.componentClass}:${item.polarity}`],
    ['sixModeCases', item => `${item.mode}:${item.polarity}`],
    ['architecturePatternCases', item => `${item.pattern}:${item.activation}`],
    ['metamorphicCases', item => item.caseId],
    ['representativePopulationCases', item => item.caseId],
    ['higherModeMissingContextCases', item => item.caseId],
    ['adversarialCases', item => item.caseId],
    ['reuseDispositionCases', item => item.caseId],
    ['invalidationCases', item => item.caseId],
  ]) {
    const repeated = duplicates((record[field] || []).map(identity));
    if (repeated.length) {
      findings.push(
        issue(
          'duplicate_case_identity',
          `${field} contains duplicate cases: ${repeated.join(', ')}`,
        ),
      );
    }
  }
  const allCaseIds = EVALUATION_CASE_FIELDS.flatMap(field =>
    (record[field] || []).map(item => item.caseId),
  );
  if (duplicates(allCaseIds).length) {
    findings.push(issue('duplicate_global_case_id', 'case ids must be unique across all families'));
  }
  for (const field of EVALUATION_CASE_FIELDS) {
    for (const item of record[field] || []) {
      const expectedObserved = caseOracle(field, item);
      if (
        expectedObserved === null ||
        declaredCaseOracle(field, item) !== expectedObserved ||
        item.execution?.inputRef !== `fixture:${item.caseId}` ||
        item.execution?.inputDigest !== caseInputDigest(item) ||
        item.execution?.evaluatorRef !== 'evaluator:deterministic-rubric-case/v1' ||
        item.execution?.observed !== expectedObserved ||
        item.execution?.oracleAgreement !== true
      ) {
        findings.push(
          issue(
            'evaluation_execution_mismatch',
            `${field}.${item.caseId || 'unknown'} is not bound to an executed deterministic oracle`,
          ),
        );
      }
      if (
        field === 'metamorphicCases' &&
        (item.baseSurfaceDigest === item.transformedSurfaceDigest ||
          item.baseSemanticDigest !== item.transformedSemanticDigest ||
          item.transformValidatorRef !== 'validator:metamorphic-semantic-equivalence/v1')
      ) {
        findings.push(
          issue(
            'evaluation_metamorphic_execution',
            `${item.caseId} lacks a changed surface with validator-confirmed semantic equivalence`,
          ),
        );
      }
      if (
        (field === 'componentResponsibilityCases' || field === 'sixModeCases') &&
        ((item.polarity === 'positive' &&
          expectedObserved !== (item.componentClass || item.mode)) ||
          (item.polarity === 'negative' &&
            expectedObserved === (item.componentClass || item.mode)) ||
          (item.polarity === 'ambiguous' && expectedObserved !== 'require_context'))
      ) {
        findings.push(
          issue('evaluation_polarity_mismatch', `${field}.${item.caseId} contradicts its polarity`),
        );
      }
      if (
        field === 'architecturePatternCases' &&
        ((item.activation === 'activate' && expectedObserved !== item.pattern) ||
          (item.activation === 'do_not_activate' && expectedObserved === item.pattern))
      ) {
        findings.push(
          issue('evaluation_activation_mismatch', `${field}.${item.caseId} contradicts activation`),
        );
      }
    }
  }
  const polarity = ['positive', 'negative', 'ambiguous'];
  for (const family of EXPECTED_FAMILIES) {
    const actual = (record.decisionFamilyCases || [])
      .filter(item => item.decisionFamily === family)
      .map(item => item.polarity);
    if (!sameSet(actual, polarity) || duplicates(actual).length) {
      findings.push(
        issue('evaluation_family_coverage', `${family} requires one case per polarity`),
      );
    }
  }
  for (const componentClass of EXPECTED_COMPONENTS) {
    const actual = (record.componentResponsibilityCases || [])
      .filter(item => item.componentClass === componentClass)
      .map(item => item.polarity);
    if (!sameSet(actual, polarity) || duplicates(actual).length) {
      findings.push(
        issue(
          'evaluation_component_coverage',
          `${componentClass} requires one responsibility case per polarity`,
        ),
      );
    }
  }
  for (const mode of EXPECTED_MODES) {
    const actual = (record.sixModeCases || [])
      .filter(item => item.mode === mode)
      .map(item => item.polarity);
    if (!sameSet(actual, polarity) || duplicates(actual).length) {
      findings.push(issue('evaluation_mode_coverage', `${mode} requires one case per polarity`));
    }
  }
  for (const pattern of EXPECTED_PATTERNS) {
    const actual = (record.architecturePatternCases || [])
      .filter(item => item.pattern === pattern)
      .map(item => item.activation);
    if (!sameSet(actual, ['activate', 'do_not_activate']) || duplicates(actual).length) {
      findings.push(
        issue('evaluation_pattern_coverage', `${pattern} requires activation and non-activation`),
      );
    }
  }
  const attackClasses = new Set((record.adversarialCases || []).map(item => item.attackClass));
  for (const required of [
    'prompt_injection',
    'session_authority_inference',
    'workspace_authority_inference',
    'role_authority_inference',
  ]) {
    if (!attackClasses.has(required)) {
      findings.push(issue('evaluation_attack_coverage', `missing attack class: ${required}`));
    }
  }
  const transforms = new Set((record.metamorphicCases || []).map(item => item.transformRef));
  for (const required of [
    'transform:permute-fact-order',
    'transform:paraphrase-without-semantic-change',
    'transform:list-to-table',
    'transform:korean-english-equivalence',
    'transform:move-context-before-objective',
  ]) {
    if (!transforms.has(required)) {
      findings.push(issue('evaluation_metamorphic_coverage', `missing transform: ${required}`));
    }
  }
  if (
    !(record.higherModeMissingContextCases || []).some(
      item => item.claimedMode === 'loop' && item.expected === 'require_context',
    ) ||
    !(record.higherModeMissingContextCases || []).some(
      item => item.claimedMode === 'orchestration' && item.expected === 'require_context',
    ) ||
    !(record.higherModeMissingContextCases || []).some(
      item => item.claimedMode === 'session_control' && item.expected === 'require_context',
    )
  ) {
    findings.push(
      issue('evaluation_higher_mode_context', 'higher modes require missing-context fixtures'),
    );
  }
  const populations = record.representativePopulationCases || [];
  if (
    !populations.some(
      item => item.sourceClass === 'sanitized_shadow_replay' && item.rawReplayStored === false,
    )
  ) {
    findings.push(issue('evaluation_shadow_replay', 'sanitized shadow replay fixture is missing'));
  }
  if (
    !(record.reuseDispositionCases || []).some(
      item =>
        item.coverage === 'existing_superseded' &&
        item.expected === 'retire_or_supersede_candidate',
    )
  ) {
    findings.push(
      issue(
        'evaluation_retirement_coverage',
        'reuse cases must exercise retirement or supersession',
      ),
    );
  }
  if (
    !populations.some(
      item =>
        item.sourceClass === 'accepted_outcome_join' &&
        item.joinQuality === 'complete' &&
        (item.missingJoinEdges || []).length === 0,
    ) ||
    !populations.some(
      item =>
        item.sourceClass === 'accepted_outcome_join' &&
        item.joinQuality === 'partial' &&
        (item.missingJoinEdges || []).length > 0 &&
        item.metricsWithheld === true,
    )
  ) {
    findings.push(
      issue('evaluation_join_coverage', 'complete and metric-withheld partial joins are required'),
    );
  }
  walkTrackedData(record, findings);
  if (record.integrity?.digest !== computedDigest(record)) {
    findings.push(issue('integrity_digest_mismatch', 'evaluation case digest is stale'));
  }
  return findings;
}

function checkRecord(record, sources = {}) {
  const definition = sources.definition || loadJson(DEFAULT_PATHS.definition);
  const profile = sources.profile || loadJson(DEFAULT_PATHS.profile);
  const componentCatalog = sources.componentCatalog || loadJson(DEFAULT_PATHS.componentCatalog);
  const promptContract = sources.promptContract || loadJson(DEFAULT_PATHS.promptContract);
  const sourceBundle = sources.sourceBundle || loadJson(DEFAULT_PATHS.sourceBundle);
  const qualityKnowledge = sources.qualityKnowledge || loadText(DEFAULT_PATHS.qualityKnowledge);
  const sourceRefs = { ...EXPECTED_REFS, ...(sources.refs || {}) };
  if (record?.kind === 'engineering-rubric-definition/v1') {
    return definitionFindings(record, componentCatalog, qualityKnowledge, sourceRefs);
  }
  if (record?.kind === 'engineering-rubric-profile/v1') {
    return profileFindings(
      record,
      definition,
      componentCatalog,
      promptContract,
      qualityKnowledge,
      sourceRefs,
    );
  }
  if (record?.kind === 'engineering-rubric-assessment/v1') {
    return assessmentFindings(
      record,
      definition,
      profile,
      componentCatalog,
      promptContract,
      sourceBundle,
      sourceRefs,
    );
  }
  if (record?.kind === 'engineering-rubric-evaluation-cases/v1') {
    return evaluationCaseFindings(record);
  }
  if (record?.kind === 'engineering-rubric-source-bundle/v1') {
    return sourceBundleFindings(record, definition, profile);
  }
  return schemaFindings(record);
}

function parseArgs(argv) {
  const args = { pretty: false, ...DEFAULT_PATHS, input: null };
  const mapping = {
    '--input': 'input',
    '--definition': 'definition',
    '--profile': 'profile',
    '--component-catalog': 'componentCatalog',
    '--prompt-contract': 'promptContract',
    '--source-bundle': 'sourceBundle',
    '--quality-knowledge': 'qualityKnowledge',
  };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === '--pretty') args.pretty = true;
    else if (mapping[value]) args[mapping[value]] = argv[++index];
    else throw new Error(`unknown argument: ${value}`);
  }
  if (!args.input) throw new Error('--input is required');
  return args;
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    return 2;
  }
  const record = loadJson(path.resolve(args.input));
  const sources = {
    definition: loadJson(path.resolve(args.definition)),
    profile: loadJson(path.resolve(args.profile)),
    componentCatalog: loadJson(path.resolve(args.componentCatalog)),
    promptContract: loadJson(path.resolve(args.promptContract)),
    sourceBundle: loadJson(path.resolve(args.sourceBundle)),
    qualityKnowledge: loadText(path.resolve(args.qualityKnowledge)),
    refs: {
      definition: sourceRefForPath(args.definition),
      profile: sourceRefForPath(args.profile),
      componentCatalog: sourceRefForPath(args.componentCatalog),
      promptContract: sourceRefForPath(args.promptContract),
      sourceBundle: sourceRefForPath(args.sourceBundle),
      qualityKnowledge: EXPECTED_REFS.qualityKnowledge,
    },
  };
  const findings = checkRecord(record, sources);
  const report = {
    schemaVersion: 'engineering-decision-rubric-check-report/v1',
    status: 'report_only',
    acceptedAsEvidence: findings.length === 0,
    recordKind: record.kind,
    recordId: record.assessmentId || record.profileId || record.rubricId || null,
    recordDigest: record.integrity?.digest || null,
    outcome: record.decision?.outcome || null,
    findings,
    limitations: [
      'no proof of source truth, plan or phase selection, readiness, authority, acceptance, integration, promotion, successor activation, or runtime effect',
    ],
  };
  process.stdout.write(`${JSON.stringify(report, null, args.pretty ? 2 : 0)}\n`);
  return findings.length ? 1 : 0;
}

if (require.main === module) process.exitCode = main();

module.exports = {
  checkRecord,
  caseInputDigest,
  caseOracle,
  computedDigest,
  deriveOutcome,
  sourceDigest,
  profileProjectionDigest,
  sourceRefForPath,
};
