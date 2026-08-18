#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const DEFAULT_CATALOG = path.join(
  PACKAGE_ROOT,
  'vocabularies',
  'framework-responsibility-catalog.json',
);
const DEFAULT_SCHEMA = path.join(
  PACKAGE_ROOT,
  'schemas',
  'operation-modeling-framework.schema.json',
);
const EXPECTED_CATALOG_DIGEST = '98672dd0fc2e62e0dfe8d561a0d22d660139a63642a7417141e4d6318404fb17';
const EXPECTED_SCHEMA_DIGEST = 'ce9878cbf67a4cc47535c7ba52c6879ea8de3a8c57211a1fb8641fee7905c873';

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function sameMembers(actual, expected) {
  if (!Array.isArray(actual) || !Array.isArray(expected) || actual.length !== expected.length) {
    return false;
  }
  const actualSet = new Set(actual);
  return actualSet.size === actual.length && expected.every(item => actualSet.has(item));
}

function finding(id, pathRef, reason) {
  return { id, path: pathRef, reason };
}

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map(key => [key, stableValue(value[key])]),
  );
}

function semanticDigest(value) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(stableValue(value)))
    .digest('hex');
}

function schemaCatalogParityFindings(catalog, schema) {
  const findings = [];
  const domainModeling = schema?.properties?.domainModeling?.properties;
  const parityRules = [
    {
      catalogField: 'requiredDomainModelingPrinciples',
      schemaField: 'principles',
      findingId: 'schema_catalog_principle_cardinality_mismatch',
    },
    {
      catalogField: 'requiredUbiquitousLanguageRefs',
      schemaField: 'ubiquitousLanguageRefs',
      findingId: 'schema_catalog_language_ref_cardinality_mismatch',
    },
  ];

  for (const rule of parityRules) {
    const catalogValues = catalog?.[rule.catalogField];
    const schemaRule = domainModeling?.[rule.schemaField];
    const expectedCount = Array.isArray(catalogValues) ? catalogValues.length : undefined;
    if (
      expectedCount === undefined ||
      !schemaRule ||
      schemaRule.minItems !== expectedCount ||
      schemaRule.maxItems !== expectedCount
    ) {
      findings.push(
        finding(
          rule.findingId,
          `$schema.properties.domainModeling.properties.${rule.schemaField}`,
          `${rule.schemaField} minItems/maxItems must equal the closed catalog cardinality`,
        ),
      );
    }
  }

  return findings;
}

function contractSourceFindings(catalog, schema) {
  const findings = [];
  if (!catalog || typeof catalog !== 'object' || Array.isArray(catalog)) {
    findings.push(finding('invalid_catalog', '$catalog', 'catalog must be a JSON object'));
  } else {
    if (catalog.schemaVersion !== 'operation-modeling-framework-responsibility-catalog/v1') {
      findings.push(
        finding(
          'catalog_identity_mismatch',
          '$catalog.schemaVersion',
          'catalog schemaVersion must match the pinned responsibility catalog',
        ),
      );
    }
    if (catalog.authorityEffect !== 'none') {
      findings.push(
        finding(
          'catalog_authority_effect',
          '$catalog.authorityEffect',
          'the responsibility catalog cannot grant authority',
        ),
      );
    }
    if (semanticDigest(catalog) !== EXPECTED_CATALOG_DIGEST) {
      findings.push(
        finding(
          'catalog_digest_mismatch',
          '$catalog',
          'catalog semantics differ from the independently reviewed trust input',
        ),
      );
    }
  }
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
    findings.push(finding('invalid_schema', '$schema', 'schema must be a JSON object'));
  } else {
    if (semanticDigest(schema) !== EXPECTED_SCHEMA_DIGEST) {
      findings.push(
        finding(
          'schema_digest_mismatch',
          '$schema',
          'schema semantics differ from the independently reviewed trust input',
        ),
      );
    }
    findings.push(...schemaCatalogParityFindings(catalog, schema));
  }
  return findings;
}

function closedShapeFindings(document) {
  const findings = [];
  const add = (pathRef, reason) => findings.push(finding('schema_validation', pathRef, reason));
  if (!document || typeof document !== 'object' || Array.isArray(document)) {
    add('$', 'input must be a JSON object');
    return findings;
  }

  const exactTopLevel = [
    'schemaVersion',
    'status',
    'authorityEffect',
    'runtimeIntegrationAuthorized',
    'canonicalStateOwner',
    'frameworkBindings',
    'domainPolicyBindings',
    'domainModeling',
    'testStrategy',
    'pipeline',
    'limitations',
  ];
  if (!sameMembers(Object.keys(document), exactTopLevel)) {
    add('$', 'top-level fields must match the v1 contract exactly');
  }

  for (const key of ['frameworkBindings', 'domainPolicyBindings', 'limitations']) {
    if (!Array.isArray(document[key])) add(`$.${key}`, `${key} must be an array`);
  }
  for (const key of ['domainModeling', 'testStrategy', 'pipeline']) {
    if (!document[key] || typeof document[key] !== 'object' || Array.isArray(document[key])) {
      add(`$.${key}`, `${key} must be an object`);
    }
  }

  if (Array.isArray(document.frameworkBindings)) {
    document.frameworkBindings.forEach((binding, index) => {
      const base = `$.frameworkBindings[${index}]`;
      if (!binding || typeof binding !== 'object' || Array.isArray(binding)) {
        add(base, 'framework binding must be an object');
        return;
      }
      if (!Array.isArray(binding.allowedResponsibilityRefs)) {
        add(`${base}.allowedResponsibilityRefs`, 'allowedResponsibilityRefs must be an array');
      }
      if (!Array.isArray(binding.mustNotOwnRefs)) {
        add(`${base}.mustNotOwnRefs`, 'mustNotOwnRefs must be an array');
      }
    });
  }
  if (Array.isArray(document.domainPolicyBindings)) {
    document.domainPolicyBindings.forEach((binding, index) => {
      if (!binding || typeof binding !== 'object' || Array.isArray(binding)) {
        add(`$.domainPolicyBindings[${index}]`, 'domain policy binding must be an object');
      }
    });
  }
  if (document.domainModeling && typeof document.domainModeling === 'object') {
    if (!Array.isArray(document.domainModeling.principles)) {
      add('$.domainModeling.principles', 'principles must be an array');
    }
    if (!Array.isArray(document.domainModeling.ubiquitousLanguageRefs)) {
      add('$.domainModeling.ubiquitousLanguageRefs', 'ubiquitousLanguageRefs must be an array');
    }
  }
  if (document.testStrategy && typeof document.testStrategy === 'object') {
    if (!Array.isArray(document.testStrategy.layers)) {
      add('$.testStrategy.layers', 'layers must be an array');
    }
  }
  if (document.pipeline && typeof document.pipeline === 'object') {
    if (!Array.isArray(document.pipeline.stages)) {
      add('$.pipeline.stages', 'stages must be an array');
    }
  }
  return findings;
}

function checkDocument(
  document,
  catalog = readJson(DEFAULT_CATALOG),
  schema = readJson(DEFAULT_SCHEMA),
) {
  const sourceFindings = contractSourceFindings(catalog, schema);
  if (sourceFindings.length > 0) return report(document, sourceFindings);

  const findings = closedShapeFindings(document);
  const add = (id, pathRef, reason) => findings.push(finding(id, pathRef, reason));

  if (!document || typeof document !== 'object' || Array.isArray(document)) {
    add('invalid_document', '$', 'input must be a JSON object');
    return report(document, findings);
  }

  const exactTopLevel = [
    'schemaVersion',
    'status',
    'authorityEffect',
    'runtimeIntegrationAuthorized',
    'canonicalStateOwner',
    'frameworkBindings',
    'domainPolicyBindings',
    'domainModeling',
    'testStrategy',
    'pipeline',
    'limitations',
  ];
  if (!sameMembers(Object.keys(document), exactTopLevel)) {
    add('invalid_top_level_shape', '$', 'top-level fields must match the v1 contract exactly');
  }
  if (document.schemaVersion !== 'operation-modeling-framework-responsibility/v1') {
    add(
      'unknown_schema_version',
      '$.schemaVersion',
      'schemaVersion must be operation-modeling-framework-responsibility/v1',
    );
  }
  if (document.status !== 'report_only') {
    add('status_not_report_only', '$.status', 'status must be report_only');
  }
  if (document.authorityEffect !== 'none') {
    add('authority_effect', '$.authorityEffect', 'authorityEffect must be none');
  }
  if (document.runtimeIntegrationAuthorized !== false) {
    add(
      'runtime_integration',
      '$.runtimeIntegrationAuthorized',
      'runtime integration must remain unauthorized',
    );
  }
  if (document.canonicalStateOwner !== 'external_phase_state_authority') {
    add(
      'canonical_state_owner',
      '$.canonicalStateOwner',
      'canonical phase-state ownership must remain outside qualified frameworks',
    );
  }

  const prohibited = Array.isArray(catalog.prohibitedFrameworkResponsibilityRefs)
    ? catalog.prohibitedFrameworkResponsibilityRefs
    : [];
  const profiles = new Map(
    (Array.isArray(catalog.frameworkProfiles) ? catalog.frameworkProfiles : []).map(profile => [
      profile.id,
      profile,
    ]),
  );
  const frameworkBindings = Array.isArray(document.frameworkBindings)
    ? document.frameworkBindings
    : [];
  if (frameworkBindings.length !== profiles.size) {
    add(
      'framework_binding_count',
      '$.frameworkBindings',
      'framework bindings must cover every catalog profile exactly once',
    );
  }
  const seenFrameworks = new Set();
  frameworkBindings.forEach((binding, index) => {
    const base = `$.frameworkBindings[${index}]`;
    if (!binding || typeof binding !== 'object' || Array.isArray(binding)) {
      add('invalid_framework_binding', base, 'framework binding must be an object');
      return;
    }
    const exactKeys = [
      'frameworkId',
      'allowedResponsibilityRefs',
      'mustNotOwnRefs',
      'adapterOwned',
      'runtimeEnabled',
    ];
    if (!sameMembers(Object.keys(binding), exactKeys)) {
      add(
        'invalid_framework_binding_shape',
        base,
        'framework binding fields must match the v1 contract exactly',
      );
    }
    if (seenFrameworks.has(binding.frameworkId)) {
      add('duplicate_framework_binding', `${base}.frameworkId`, 'frameworkId must be unique');
    }
    seenFrameworks.add(binding.frameworkId);
    const profile = profiles.get(binding.frameworkId);
    if (!profile) {
      add(
        'unknown_framework',
        `${base}.frameworkId`,
        'frameworkId is absent from the responsibility catalog',
      );
      return;
    }
    if (!sameMembers(binding.allowedResponsibilityRefs, profile.allowedResponsibilityRefs)) {
      add(
        'framework_allowed_responsibility_mismatch',
        `${base}.allowedResponsibilityRefs`,
        'allowed responsibilities must exactly match the catalog profile',
      );
    }
    if (!sameMembers(binding.mustNotOwnRefs, prohibited)) {
      add(
        'framework_prohibition_mismatch',
        `${base}.mustNotOwnRefs`,
        'mustNotOwnRefs must include the complete prohibited framework responsibility set',
      );
    }
    if (binding.adapterOwned !== true) {
      add(
        'framework_not_adapter_owned',
        `${base}.adapterOwned`,
        'framework integration must remain adapter-owned',
      );
    }
    if (binding.runtimeEnabled !== false) {
      add(
        'framework_runtime_enabled',
        `${base}.runtimeEnabled`,
        'framework runtime capability must remain disabled',
      );
    }
    const overlap = Array.isArray(binding.allowedResponsibilityRefs)
      ? binding.allowedResponsibilityRefs.filter(item => prohibited.includes(item))
      : [];
    if (overlap.length > 0) {
      add(
        'framework_ownership_amplification',
        `${base}.allowedResponsibilityRefs`,
        `framework claims prohibited responsibilities: ${overlap.join(', ')}`,
      );
    }
  });

  const requiredPolicies = new Map(
    (Array.isArray(catalog.requiredDomainPolicyBindings)
      ? catalog.requiredDomainPolicyBindings
      : []
    ).map(policy => [policy.id, policy]),
  );
  const policyBindings = Array.isArray(document.domainPolicyBindings)
    ? document.domainPolicyBindings
    : [];
  if (policyBindings.length !== requiredPolicies.size) {
    add(
      'domain_policy_binding_count',
      '$.domainPolicyBindings',
      'domain policy bindings must cover every required policy exactly once',
    );
  }
  const seenPolicies = new Set();
  policyBindings.forEach((binding, index) => {
    const base = `$.domainPolicyBindings[${index}]`;
    if (!binding || typeof binding !== 'object' || Array.isArray(binding)) {
      add('invalid_domain_policy_binding', base, 'domain policy binding must be an object');
      return;
    }
    const exactKeys = [
      'policyId',
      'ownsResponsibilityRef',
      'frameworkIndependent',
      'decisionEffect',
    ];
    if (!sameMembers(Object.keys(binding), exactKeys)) {
      add(
        'invalid_domain_policy_binding_shape',
        base,
        'domain policy binding fields must match the v1 contract exactly',
      );
    }
    if (seenPolicies.has(binding.policyId)) {
      add('duplicate_domain_policy_binding', `${base}.policyId`, 'policyId must be unique');
    }
    seenPolicies.add(binding.policyId);
    const required = requiredPolicies.get(binding.policyId);
    if (!required) {
      add(
        'unknown_domain_policy',
        `${base}.policyId`,
        'policyId is absent from the responsibility catalog',
      );
      return;
    }
    if (binding.ownsResponsibilityRef !== required.ownsResponsibilityRef) {
      add(
        'domain_policy_responsibility_mismatch',
        `${base}.ownsResponsibilityRef`,
        'policy responsibility must match the catalog',
      );
    }
    if (binding.frameworkIndependent !== true) {
      add(
        'domain_policy_framework_dependency',
        `${base}.frameworkIndependent`,
        'domain policy must remain framework-independent',
      );
    }
    if (binding.decisionEffect !== 'report_only') {
      add(
        'domain_policy_effect',
        `${base}.decisionEffect`,
        'qualified policy decisions must remain report-only',
      );
    }
  });

  const domainModeling =
    document.domainModeling && typeof document.domainModeling === 'object'
      ? document.domainModeling
      : {};
  const domainModelingKeys = [
    'boundedContext',
    'principles',
    'ubiquitousLanguageRefs',
    'frameworkTypeBoundary',
    'canonicalStateBoundary',
  ];
  if (!sameMembers(Object.keys(domainModeling), domainModelingKeys)) {
    add(
      'invalid_domain_modeling_shape',
      '$.domainModeling',
      'domain modeling fields must match the v1 contract exactly',
    );
  }
  if (domainModeling.boundedContext !== 'loop_operation_governance') {
    add(
      'bounded_context_mismatch',
      '$.domainModeling.boundedContext',
      'the qualification model belongs to the loop_operation_governance bounded context',
    );
  }
  if (!sameMembers(domainModeling.principles, catalog.requiredDomainModelingPrinciples)) {
    add(
      'domain_modeling_principle_mismatch',
      '$.domainModeling.principles',
      'domain modeling principles must exactly match the catalog',
    );
  }
  if (!sameMembers(domainModeling.ubiquitousLanguageRefs, catalog.requiredUbiquitousLanguageRefs)) {
    add(
      'ubiquitous_language_mismatch',
      '$.domainModeling.ubiquitousLanguageRefs',
      'ubiquitous language references must exactly match the catalog',
    );
  }
  if (domainModeling.frameworkTypeBoundary !== 'adapters_only') {
    add(
      'framework_type_leakage',
      '$.domainModeling.frameworkTypeBoundary',
      'framework types must remain inside adapters',
    );
  }
  if (domainModeling.canonicalStateBoundary !== 'external_phase_state_authority') {
    add(
      'domain_state_ownership_amplification',
      '$.domainModeling.canonicalStateBoundary',
      'domain modeling must keep canonical phase-state ownership outside qualified frameworks',
    );
  }

  const testStrategy =
    document.testStrategy && typeof document.testStrategy === 'object' ? document.testStrategy : {};
  const testStrategyKeys = [
    'runnerFrameworkId',
    'layers',
    'fixturePattern',
    'testDoublePolicy',
    'oracleOwner',
    'seedReplayRequired',
    'mutationIsolationRequired',
  ];
  if (!sameMembers(Object.keys(testStrategy), testStrategyKeys)) {
    add(
      'invalid_test_strategy_shape',
      '$.testStrategy',
      'test strategy fields must match the v1 contract exactly',
    );
  }
  if (testStrategy.runnerFrameworkId !== 'vitest_test_runner') {
    add(
      'test_runner_mismatch',
      '$.testStrategy.runnerFrameworkId',
      'the future TypeScript module must reuse the repository Vitest runner',
    );
  }
  const requiredTestLayers = new Map(
    (Array.isArray(catalog.requiredTestLayers) ? catalog.requiredTestLayers : []).map(layer => [
      layer.id,
      layer,
    ]),
  );
  const testLayers = Array.isArray(testStrategy.layers) ? testStrategy.layers : [];
  if (testLayers.length !== requiredTestLayers.size) {
    add(
      'test_layer_count',
      '$.testStrategy.layers',
      'test layers must cover every catalog layer exactly once',
    );
  }
  const seenTestLayers = new Set();
  testLayers.forEach((layer, index) => {
    const base = `$.testStrategy.layers[${index}]`;
    if (!layer || typeof layer !== 'object' || Array.isArray(layer)) {
      add('invalid_test_layer', base, 'test layer must be an object');
      return;
    }
    const exactKeys = [
      'id',
      'subjectBoundary',
      'collaboratorPolicy',
      'doublePolicy',
      'assertionFocus',
    ];
    if (!sameMembers(Object.keys(layer), exactKeys)) {
      add('invalid_test_layer_shape', base, 'test layer fields must match the catalog');
    }
    if (seenTestLayers.has(layer.id)) {
      add('duplicate_test_layer', `${base}.id`, 'test layer id must be unique');
    }
    seenTestLayers.add(layer.id);
    const required = requiredTestLayers.get(layer.id);
    if (!required) {
      add('unknown_test_layer', `${base}.id`, 'test layer is absent from the catalog');
      return;
    }
    for (const key of exactKeys.slice(1)) {
      if (layer[key] !== required[key]) {
        add(
          'test_layer_contract_mismatch',
          `${base}.${key}`,
          `test layer ${key} must match the catalog`,
        );
      }
    }
  });
  if (testStrategy.fixturePattern !== 'immutable_test_data_builder') {
    add(
      'mutable_fixture_pattern',
      '$.testStrategy.fixturePattern',
      'fixtures must use immutable test data builders with explicit variants',
    );
  }
  if (testStrategy.testDoublePolicy !== 'port_fakes_then_boundary_mocks') {
    add(
      'test_double_policy_mismatch',
      '$.testStrategy.testDoublePolicy',
      'prefer state-based port fakes and reserve mocks for effect boundaries',
    );
  }
  if (testStrategy.oracleOwner !== 'domain_contract') {
    add(
      'test_oracle_ownership_amplification',
      '$.testStrategy.oracleOwner',
      'the domain contract must own expected semantics',
    );
  }
  if (testStrategy.seedReplayRequired !== true) {
    add(
      'missing_seed_replay',
      '$.testStrategy.seedReplayRequired',
      'generated failures must retain deterministic replay material',
    );
  }
  if (testStrategy.mutationIsolationRequired !== true) {
    add(
      'missing_mutation_isolation',
      '$.testStrategy.mutationIsolationRequired',
      'fixtures and returned domain snapshots must be mutation-isolated',
    );
  }

  const pipeline =
    document.pipeline && typeof document.pipeline === 'object' ? document.pipeline : {};
  if (!sameMembers(Object.keys(pipeline), ['stages', 'excludedStage', 'automaticPromotion'])) {
    add(
      'invalid_pipeline_shape',
      '$.pipeline',
      'pipeline fields must match the v1 contract exactly',
    );
  }
  if (JSON.stringify(pipeline.stages) !== JSON.stringify(catalog.requiredPipelineStages)) {
    add(
      'pipeline_order',
      '$.pipeline.stages',
      'pipeline stages must match the required responsibility order',
    );
  }
  if (pipeline.excludedStage !== catalog.excludedPipelineStage) {
    add(
      'effect_adapter_not_excluded',
      '$.pipeline.excludedStage',
      'future effect adapter must remain excluded',
    );
  }
  if (pipeline.automaticPromotion !== false) {
    add(
      'automatic_promotion',
      '$.pipeline.automaticPromotion',
      'automatic promotion is prohibited',
    );
  }

  if (!sameMembers(document.limitations, catalog.requiredLimitationRefs)) {
    add(
      'limitation_ref_mismatch',
      '$.limitations',
      'limitations must exactly match the closed catalog references; free text is prohibited',
    );
  }

  return report(document, findings);
}

function report(document, findings) {
  return {
    schemaVersion: 'operation-modeling-framework-responsibility-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    subjectSchemaVersion: document && document.schemaVersion,
    findings,
    acceptedAsEvidence: findings.length === 0,
    recommendedNextAction:
      findings.length === 0
        ? 'Use as responsibility-boundary evidence only; framework adoption still requires its selected phase and independent review.'
        : 'Correct the responsibility binding; do not install, adopt, activate, or promote a framework.',
  };
}

function parseArgs(argv) {
  const result = {
    input: undefined,
    pretty: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--input') result.input = argv[++index];
    else if (arg === '--pretty') result.pretty = true;
    else throw new Error(`unknown argument: ${arg}`);
  }
  if (!result.input) throw new Error('--input is required');
  return result;
}

function main(argv = process.argv.slice(2)) {
  let args;
  let result;
  try {
    args = parseArgs(argv);
    result = checkDocument(readJson(args.input));
  } catch (error) {
    process.stderr.write(`${JSON.stringify({ status: 'error', error: error.message })}\n`);
    return 2;
  }
  process.stdout.write(`${JSON.stringify(result, null, args.pretty ? 2 : 0)}\n`);
  return result.acceptedAsEvidence ? 0 : 1;
}

if (require.main === module) {
  process.exitCode = main();
}

module.exports = {
  checkDocument,
  closedShapeFindings,
  contractSourceFindings,
  main,
  readJson,
  schemaCatalogParityFindings,
  semanticDigest,
};
