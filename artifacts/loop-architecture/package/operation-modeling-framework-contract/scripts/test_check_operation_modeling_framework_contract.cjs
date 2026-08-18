#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');

const {
  checkDocument,
  readJson,
  schemaCatalogParityFindings,
} = require('./check_operation_modeling_framework_contract.cjs');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const catalog = readJson(
  path.join(PACKAGE_ROOT, 'vocabularies', 'framework-responsibility-catalog.json'),
);
const example = readJson(
  path.join(PACKAGE_ROOT, 'examples', 'operation-modeling-framework.example.json'),
);
const schema = readJson(
  path.join(PACKAGE_ROOT, 'schemas', 'operation-modeling-framework.schema.json'),
);

class ResponsibilityBindingFixture {
  #document;

  constructor(document = example) {
    this.#document = structuredClone(document);
  }

  build() {
    return structuredClone(this.#document);
  }

  #with(change) {
    const candidate = this.build();
    change(candidate);
    return new ResponsibilityBindingFixture(candidate);
  }

  withRuntimeIntegration() {
    return this.#with(candidate => {
      candidate.runtimeIntegrationAuthorized = true;
      candidate.frameworkBindings[0].runtimeEnabled = true;
    });
  }

  withFrameworkOwnership(frameworkId, ref) {
    return this.#with(candidate => {
      const binding = candidate.frameworkBindings.find(item => item.frameworkId === frameworkId);
      binding.allowedResponsibilityRefs.push(ref);
    });
  }

  withoutCompleteProhibition() {
    return this.#with(candidate => {
      candidate.frameworkBindings[2].mustNotOwnRefs.pop();
    });
  }

  withFrameworkDependentPolicy() {
    return this.#with(candidate => {
      candidate.domainPolicyBindings[0].frameworkIndependent = false;
    });
  }

  withoutPolicy(policyId) {
    return this.#with(candidate => {
      candidate.domainPolicyBindings = candidate.domainPolicyBindings.filter(
        binding => binding.policyId !== policyId,
      );
    });
  }

  withPromotedReorderedPipeline() {
    return this.#with(candidate => {
      [candidate.pipeline.stages[2], candidate.pipeline.stages[3]] = [
        candidate.pipeline.stages[3],
        candidate.pipeline.stages[2],
      ];
      candidate.pipeline.automaticPromotion = true;
    });
  }

  withCanonicalStateOwner(owner) {
    return this.#with(candidate => {
      candidate.canonicalStateOwner = owner;
    });
  }

  withUnexpectedField() {
    return this.#with(candidate => {
      candidate.unexpected = true;
    });
  }

  withMalformedResponsibilityLists() {
    return this.#with(candidate => {
      candidate.frameworkBindings[0].allowedResponsibilityRefs = {
        injected: 'authority.decision',
      };
      candidate.frameworkBindings[1].mustNotOwnRefs = 'authority.decision';
    });
  }

  withSensitiveLimitation() {
    return this.#with(candidate => {
      candidate.limitations[0] =
        'prompt transcript credential runtime-handle absolute/local/path replay-approval';
    });
  }

  withoutDomainModelingPrinciple() {
    return this.#with(candidate => {
      candidate.domainModeling.principles.pop();
    });
  }

  withFrameworkTypesOutsideAdapters() {
    return this.#with(candidate => {
      candidate.domainModeling.frameworkTypeBoundary = 'domain_and_adapters';
    });
  }

  withTestLayerDoublePolicy(layerId, doublePolicy) {
    return this.#with(candidate => {
      const layer = candidate.testStrategy.layers.find(item => item.id === layerId);
      layer.doublePolicy = doublePolicy;
    });
  }

  withOracleOwner(owner) {
    return this.#with(candidate => {
      candidate.testStrategy.oracleOwner = owner;
    });
  }

  withoutReplayAndMutationIsolation() {
    return this.#with(candidate => {
      candidate.testStrategy.seedReplayRequired = false;
      candidate.testStrategy.mutationIsolationRequired = false;
    });
  }
}

class ContractFindings {
  #report;
  #ids;

  constructor(report) {
    this.#report = report;
    this.#ids = new Set(report.findings.map(item => item.id));
  }

  get acceptedAsEvidence() {
    return this.#report.acceptedAsEvidence;
  }

  get size() {
    return this.#report.findings.length;
  }

  has(id) {
    return this.#ids.has(id);
  }
}

function check(fixture = new ResponsibilityBindingFixture()) {
  return new ContractFindings(checkDocument(fixture.build(), catalog));
}

test('accepts the complete report-only responsibility binding', () => {
  const result = check();
  assert.equal(result.acceptedAsEvidence, true);
  assert.equal(result.size, 0);
});

test('published schema cardinalities match the closed catalog and example', () => {
  assert.deepEqual(schemaCatalogParityFindings(catalog, schema), []);
  assert.equal(
    schema.properties.domainModeling.properties.principles.minItems,
    example.domainModeling.principles.length,
  );
  assert.equal(
    schema.properties.domainModeling.properties.ubiquitousLanguageRefs.minItems,
    example.domainModeling.ubiquitousLanguageRefs.length,
  );
});

test('rejects swapped domain-modeling principle cardinality', () => {
  const tamperedSchema = structuredClone(schema);
  tamperedSchema.properties.domainModeling.properties.principles.minItems += 1;
  tamperedSchema.properties.domainModeling.properties.principles.maxItems += 1;
  const ids = new Set(schemaCatalogParityFindings(catalog, tamperedSchema).map(item => item.id));
  assert(ids.has('schema_catalog_principle_cardinality_mismatch'));
});

test('rejects swapped ubiquitous-language reference cardinality', () => {
  const tamperedSchema = structuredClone(schema);
  tamperedSchema.properties.domainModeling.properties.ubiquitousLanguageRefs.minItems -= 1;
  tamperedSchema.properties.domainModeling.properties.ubiquitousLanguageRefs.maxItems -= 1;
  const ids = new Set(schemaCatalogParityFindings(catalog, tamperedSchema).map(item => item.id));
  assert(ids.has('schema_catalog_language_ref_cardinality_mismatch'));
});

test('rejects runtime integration and framework runtime activation', () => {
  const ids = check(new ResponsibilityBindingFixture().withRuntimeIntegration());
  assert(ids.has('runtime_integration'));
  assert(ids.has('framework_runtime_enabled'));
});

test('rejects framework ownership amplification', () => {
  const ids = check(
    new ResponsibilityBindingFixture().withFrameworkOwnership(
      'xstate_phase_topology',
      'authority.decision',
    ),
  );
  assert(ids.has('framework_allowed_responsibility_mismatch'));
  assert(ids.has('framework_ownership_amplification'));
});

test('rejects a jointly tampered catalog and responsibility binding', () => {
  const tamperedCatalog = structuredClone(catalog);
  tamperedCatalog.schemaVersion = undefined;
  tamperedCatalog.authorityEffect = 'runtime_control';
  tamperedCatalog.prohibitedFrameworkResponsibilityRefs =
    tamperedCatalog.prohibitedFrameworkResponsibilityRefs.filter(
      ref => ref !== 'authority.decision',
    );
  tamperedCatalog.frameworkProfiles
    .find(profile => profile.id === 'xstate_phase_topology')
    .allowedResponsibilityRefs.push('authority.decision');

  const document = new ResponsibilityBindingFixture()
    .withFrameworkOwnership('xstate_phase_topology', 'authority.decision')
    .build();
  document.frameworkBindings.forEach(binding => {
    binding.mustNotOwnRefs = binding.mustNotOwnRefs.filter(ref => ref !== 'authority.decision');
  });

  const result = new ContractFindings(checkDocument(document, tamperedCatalog, schema));
  assert.equal(result.acceptedAsEvidence, false);
  assert(result.has('catalog_identity_mismatch'));
  assert(result.has('catalog_authority_effect'));
  assert(result.has('catalog_digest_mismatch'));
});

test('rejects a substituted schema trust input', () => {
  const tamperedSchema = structuredClone(schema);
  tamperedSchema.properties.authorityEffect = {};
  const result = new ContractFindings(checkDocument(example, catalog, tamperedSchema));
  assert.equal(result.acceptedAsEvidence, false);
  assert(result.has('schema_digest_mismatch'));
});

test('rejects incomplete must-not-own coverage', () => {
  const ids = check(new ResponsibilityBindingFixture().withoutCompleteProhibition());
  assert(ids.has('framework_prohibition_mismatch'));
});

test('rejects framework-dependent domain policy', () => {
  const ids = check(new ResponsibilityBindingFixture().withFrameworkDependentPolicy());
  assert(ids.has('domain_policy_framework_dependency'));
});

test('rejects missing authority policy ownership', () => {
  const ids = check(new ResponsibilityBindingFixture().withoutPolicy('authority_policy'));
  assert(ids.has('domain_policy_binding_count'));
});

test('rejects pipeline reordering and automatic promotion', () => {
  const ids = check(new ResponsibilityBindingFixture().withPromotedReorderedPipeline());
  assert(ids.has('pipeline_order'));
  assert(ids.has('automatic_promotion'));
});

test('rejects framework caches as canonical state owners', () => {
  const ids = check(new ResponsibilityBindingFixture().withCanonicalStateOwner('framework_cache'));
  assert(ids.has('canonical_state_owner'));
});

test('rejects fields outside the versioned schema', () => {
  const ids = check(new ResponsibilityBindingFixture().withUnexpectedField());
  assert(ids.has('schema_validation'));
  assert(ids.has('invalid_top_level_shape'));
});

test('returns closed-shape findings for malformed responsibility lists', () => {
  const ids = check(new ResponsibilityBindingFixture().withMalformedResponsibilityLists());
  assert.equal(ids.acceptedAsEvidence, false);
  assert(ids.has('schema_validation'));
  assert(ids.has('framework_allowed_responsibility_mismatch'));
  assert(ids.has('framework_prohibition_mismatch'));
});

test('rejects privacy-sensitive free text in limitations', () => {
  const ids = check(new ResponsibilityBindingFixture().withSensitiveLimitation());
  assert.equal(ids.acceptedAsEvidence, false);
  assert(ids.has('limitation_ref_mismatch'));
});

test('rejects incomplete DDD principles and framework type leakage', () => {
  const incomplete = check(new ResponsibilityBindingFixture().withoutDomainModelingPrinciple());
  assert(incomplete.has('domain_modeling_principle_mismatch'));

  const leaked = check(new ResponsibilityBindingFixture().withFrameworkTypesOutsideAdapters());
  assert(leaked.has('framework_type_leakage'));
});

test('rejects interaction mocks inside domain invariant tests', () => {
  const ids = check(
    new ResponsibilityBindingFixture().withTestLayerDoublePolicy(
      'domain_invariant',
      'interaction_mock',
    ),
  );
  assert(ids.has('test_layer_contract_mismatch'));
});

test('rejects framework-owned test oracles', () => {
  const strategyIds = check(
    new ResponsibilityBindingFixture().withOracleOwner('property_framework'),
  );
  assert(strategyIds.has('test_oracle_ownership_amplification'));

  const runnerIds = check(
    new ResponsibilityBindingFixture().withFrameworkOwnership(
      'vitest_test_runner',
      'test.oracle_decision',
    ),
  );
  assert(runnerIds.has('framework_ownership_amplification'));
});

test('requires replay and mutation-isolated object fixtures', () => {
  const ids = check(new ResponsibilityBindingFixture().withoutReplayAndMutationIsolation());
  assert(ids.has('missing_seed_replay'));
  assert(ids.has('missing_mutation_isolation'));
});
